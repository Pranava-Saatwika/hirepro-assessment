import { after, before, beforeEach, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { Candidate } from '../src/models/Candidate.js';

let mongo;
let app;

before(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = createApp();
});

beforeEach(async () => {
  await Candidate.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});

const validCandidate = {
  name: 'Taylor Kim',
  email: 'taylor.kim@example.com',
  role: 'Frontend Engineer',
  experience: 4,
  location: 'Remote',
};

test('health endpoint responds with service status', async () => {
  const response = await request(app).get('/api/health').expect(200);
  assert.equal(response.body.status, 'ok');
});

test('candidate can be created, moved through stages, listed, and removed', async () => {
  const created = await request(app).post('/api/candidates').send(validCandidate).expect(201);
  assert.equal(created.body.candidate.status, 'Applied');
  assert.equal(created.body.candidate.email, 'taylor.kim@example.com');

  const moved = await request(app)
    .patch(`/api/candidates/${created.body.candidate._id}`)
    .send({ status: 'Interview' })
    .expect(200);
  assert.equal(moved.body.candidate.status, 'Interview');

  const filtered = await request(app).get('/api/candidates?status=Interview&q=taylor').expect(200);
  assert.equal(filtered.body.candidates.length, 1);
  const roleFiltered = await request(app).get('/api/candidates?role=Frontend%20Engineer').expect(200);
  assert.equal(roleFiltered.body.candidates.length, 1);

  const removed = await request(app).delete(`/api/candidates/${created.body.candidate._id}`).expect(200);
  assert.equal(removed.body.message, 'Candidate removed.');
  await request(app).get('/api/candidates').expect(200).expect(({ body }) => assert.equal(body.candidates.length, 0));
});

test('validation rejects missing fields, malformed email, and unknown status', async () => {
  await request(app).post('/api/candidates').send({ ...validCandidate, email: 'nope' }).expect(400);
  await request(app).post('/api/candidates').send({ name: '', email: '', role: '' }).expect(400);
  const created = await request(app).post('/api/candidates').send(validCandidate).expect(201);
  await request(app).patch(`/api/candidates/${created.body.candidate._id}`).send({ status: 'Ghosted' }).expect(400);
});

test('duplicate emails and invalid IDs return clear client errors', async () => {
  await request(app).post('/api/candidates').send(validCandidate).expect(201);
  await request(app).post('/api/candidates').send(validCandidate).expect(409);
  await request(app).patch('/api/candidates/not-an-id').send({ status: 'Hired' }).expect(400);
  await request(app).delete('/api/candidates/000000000000000000000000').expect(404);
});

test('stats summarize candidates by stage', async () => {
  await Candidate.create([
    validCandidate,
    { ...validCandidate, name: 'Jamie Park', email: 'jamie.park@example.com', status: 'Interview' },
    { ...validCandidate, name: 'Riley Jones', email: 'riley.jones@example.com', status: 'Hired' },
  ]);
  const response = await request(app).get('/api/stats').expect(200);
  assert.equal(response.body.total, 3);
  assert.equal(response.body.active, 2);
  assert.equal(response.body.interviewing, 1);
  assert.equal(response.body.hired, 1);
});
