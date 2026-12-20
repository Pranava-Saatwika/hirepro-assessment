import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
import { Candidate } from './models/Candidate.js';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });
const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);
const examples = [
  { name: 'Maya Patel', email: 'maya.patel@example.com', role: 'Product Designer', status: 'Interview', experience: 5, location: 'Austin, TX', appliedAt: daysAgo(2) },
  { name: 'Jordan Lee', email: 'jordan.lee@example.com', role: 'Frontend Engineer', status: 'Screening', experience: 4, location: 'Remote', appliedAt: daysAgo(4) },
  { name: 'Avery Morgan', email: 'avery.morgan@example.com', role: 'Product Designer', status: 'Applied', experience: 3, location: 'Brooklyn, NY', appliedAt: daysAgo(6) },
  { name: 'Sam Rivera', email: 'sam.rivera@example.com', role: 'Backend Engineer', status: 'Offer', experience: 7, location: 'Denver, CO', appliedAt: daysAgo(8) },
  { name: 'Noah Williams', email: 'noah.williams@example.com', role: 'Frontend Engineer', status: 'Hired', experience: 6, location: 'Chicago, IL', appliedAt: daysAgo(11) },
];

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const ops = examples.map((candidate) => ({
    updateOne: { filter: { email: candidate.email }, update: { $setOnInsert: candidate }, upsert: true },
  }));
  const result = await Candidate.bulkWrite(ops);
  console.log(`Seed complete. Added ${result.upsertedCount} sample candidates; existing examples were kept.`);
} catch (error) {
  console.error(`Seed failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
