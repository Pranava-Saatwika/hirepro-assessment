import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { Candidate } from './models/Candidate.js';
import { createApp } from './app.js';

const mongo = await MongoMemoryServer.create();
const port = Number(process.env.PORT) || 5000;
const now = Date.now();
const daysAgo = (days) => new Date(now - days * 24 * 60 * 60 * 1000);

try {
  await mongoose.connect(mongo.getUri());
  await Candidate.insertMany([
    { name: 'Maya Patel', email: 'maya.patel@example.com', role: 'Product Designer', status: 'Interview', experience: 5, location: 'Austin, TX', appliedAt: daysAgo(2), notes: 'Portfolio review complete.' },
    { name: 'Jordan Lee', email: 'jordan.lee@example.com', role: 'Frontend Engineer', status: 'Screening', experience: 4, location: 'Remote', appliedAt: daysAgo(4) },
    { name: 'Avery Morgan', email: 'avery.morgan@example.com', role: 'Product Designer', status: 'Applied', experience: 3, location: 'Brooklyn, NY', appliedAt: daysAgo(6) },
    { name: 'Sam Rivera', email: 'sam.rivera@example.com', role: 'Backend Engineer', status: 'Offer', experience: 7, location: 'Denver, CO', appliedAt: daysAgo(8) },
    { name: 'Noah Williams', email: 'noah.williams@example.com', role: 'Frontend Engineer', status: 'Hired', experience: 6, location: 'Chicago, IL', appliedAt: daysAgo(11) },
    { name: 'Priya Nair', email: 'priya.nair@example.com', role: 'Product Manager', status: 'Interview', experience: 8, location: 'Seattle, WA', appliedAt: daysAgo(13) },
  ]);
  const server = createApp().listen(port, () => {
    console.log(`HirePro demo API ready at http://localhost:${port}`);
    console.log('Using a temporary in-memory MongoDB with sample candidates.');
  });
  const shutdown = async () => {
    server.close();
    await mongoose.disconnect();
    await mongo.stop();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch (error) {
  console.error(`Could not start the demo database: ${error.message}`);
  await mongoose.disconnect();
  await mongo.stop();
  process.exit(1);
}
