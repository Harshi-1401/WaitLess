import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import mongoose from 'mongoose';
import ServiceCentre from '../src/models/ServiceCentre.js';
import Service from '../src/models/Service.js';

const suffix = randomUUID().replaceAll('-', '');
const testUri = new URL(process.env.MONGODB_URI);
testUri.pathname = `${testUri.pathname.replace(/\/$/, '')}-seed-${suffix}`;

try {
  for (let run = 0; run < 2; run += 1) {
    const result = spawnSync(process.execPath, ['scripts/seed-demo.js'], { cwd: process.cwd(), env: { ...process.env, MONGODB_URI: testUri.toString() }, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr || result.stdout || 'Demo seed command failed.');
  }
  await mongoose.connect(testUri.toString());
  const centres = await ServiceCentre.find({ name: 'WaitLess Demo Centre', address: '100 Sample Avenue' });
  assert.equal(centres.length, 1, 'Repeated seed runs should create one demo centre.');
  assert.equal(await Service.countDocuments({ centreId: centres[0]._id }), 2, 'Repeated seed runs should keep exactly two demo services.');
  console.log('PASS demo seed can run repeatedly without duplicate centres or services');
} finally {
  if (mongoose.connection.readyState === 0) await mongoose.connect(testUri.toString());
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}
