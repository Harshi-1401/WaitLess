import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import ServiceCentre from '../src/models/ServiceCentre.js';
import Service from '../src/models/Service.js';
import QueueToken from '../src/models/QueueToken.js';
import TokenCounter from '../src/models/TokenCounter.js';
import { createAuthToken } from '../src/services/auth.service.js';

const baseUrl = process.env.API_URL || 'http://localhost:5000';
const suffix = randomUUID(); let centre; let otherCentre; let service; let otherService; const userIds = []; const tokenIds = [];
async function request(path, { token, ...options } = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  return { status: response.status, body: await response.json() };
}
function check(condition, description) { assert.ok(condition, description); console.log(`PASS ${description}`); }

try {
  await mongoose.connect(process.env.MONGODB_URI);
  [centre, otherCentre] = await Promise.all([
    ServiceCentre.create({ name: 'Staff Queue Centre', address: '1 Staff Road', category: 'Clinic', contactNumber: '555-0120' }),
    ServiceCentre.create({ name: 'Other Staff Centre', address: '2 Staff Road', category: 'Salon', contactNumber: '555-0121' }),
  ]);
  [service, otherService] = await Promise.all([
    Service.create({ centreId: centre._id, name: 'Managed Service', averageServiceTime: 10 }),
    Service.create({ centreId: otherCentre._id, name: 'Unmanaged Service', averageServiceTime: 15 }),
  ]);
  const [staff, unassignedStaff, customer] = await Promise.all([
    User.create({ name: 'Assigned Staff', email: `staff-${suffix}@example.com`, password: 'WaitLess-staff-482!', role: 'staff', staffStatus: 'approved', assignedCentreIds: [centre._id] }),
    User.create({ name: 'Other Staff', email: `other-staff-${suffix}@example.com`, password: 'WaitLess-staff-482!', role: 'staff', staffStatus: 'approved', assignedCentreIds: [otherCentre._id] }),
    User.create({ name: 'Queue Customer', email: `queue-customer-${suffix}@example.com`, password: 'WaitLess-customer-482!' }),
  ]);
  userIds.push(staff._id, unassignedStaff._id, customer._id);
  const staffToken = createAuthToken(staff); const otherStaffToken = createAuthToken(unassignedStaff); const customerToken = createAuthToken(customer);
  const unauth = await request(`/api/staff/queue/${service.id}`);
  check(unauth.status === 401, 'staff queue requires authentication');
  const customerDenied = await request(`/api/staff/queue/${service.id}`, { token: customerToken });
  check(customerDenied.status === 403, 'customer cannot access staff queue');
  const unauthorizedStaff = await request(`/api/staff/queue/${service.id}`, { token: otherStaffToken });
  check(unauthorizedStaff.status === 403, 'staff cannot manage an unassigned centre service');
  const dashboard = await request('/api/staff/services', { token: staffToken });
  check(dashboard.status === 200 && dashboard.body.services.some((entry) => entry._id === service.id) && !dashboard.body.services.some((entry) => entry._id === otherService.id), 'staff dashboard lists only assigned services');

  const bookings = await Promise.all(Array.from({ length: 3 }, (_, index) => User.create({ name: `Queue User ${index}`, email: `queue-${index}-${suffix}@example.com`, password: 'WaitLess-customer-482!' })));
  userIds.push(...bookings.map((user) => user._id));
  const bookingResults = await Promise.all(bookings.map((user) => request('/api/tokens/book', { method: 'POST', token: createAuthToken(user), body: JSON.stringify({ centreId: centre.id, serviceId: service.id }) })));
  bookingResults.forEach((result) => { assert.equal(result.status, 201); tokenIds.push(result.body.booking.token._id); });
  const initial = await request(`/api/staff/queue/${service.id}`, { token: staffToken });
  check(initial.status === 200 && initial.body.queue.waitingTokens.length === 3 && initial.body.queue.status === 'Waiting', 'authorized staff can see waiting tokens and queue status');
  const invalid = await request(`/api/staff/tokens/${tokenIds[0]}/complete`, { method: 'PATCH', token: staffToken });
  check(invalid.status === 409, 'waiting token cannot be completed without being served');
  const called = await request(`/api/staff/queue/${service.id}/next`, { method: 'PATCH', token: staffToken });
  check(called.status === 200 && called.body.token._id === tokenIds[0] && called.body.token.status === 'Serving', 'call next serves the lowest waiting token');
  check(called.body.queue.waitingTokens.length === 2 && called.body.queue.customerEstimates[0].estimatedWaitingTimeMinutes === 0, 'queue and customer wait estimates update after call next');
  const secondCall = await request(`/api/staff/queue/${service.id}/next`, { method: 'PATCH', token: staffToken });
  check(secondCall.status === 409, 'a second serving token cannot be called');
  const completed = await request(`/api/staff/tokens/${tokenIds[0]}/complete`, { method: 'PATCH', token: staffToken });
  check(completed.status === 200 && completed.body.queue.completedTokens.length === 1 && completed.body.queue.servingToken === null, 'serving token can be completed and queue refreshes');
  const simultaneousCalls = await Promise.all(Array.from({ length: 2 }, () => request(`/api/staff/queue/${service.id}/next`, { method: 'PATCH', token: staffToken })));
  const successfulCall = simultaneousCalls.find((result) => result.status === 200);
  check(simultaneousCalls.filter((result) => result.status === 200).length === 1 && simultaneousCalls.filter((result) => result.status === 409).length === 1 && successfulCall.body.token._id === tokenIds[1], 'concurrent call-next actions serve only one next token in order');
  check(await QueueToken.countDocuments({ serviceId: service._id, status: 'Serving' }) === 1, 'database constraint prevents multiple serving tokens during concurrent actions');
  const skipped = await request(`/api/staff/tokens/${tokenIds[1]}/skip`, { method: 'PATCH', token: staffToken });
  check(skipped.status === 200 && skipped.body.queue.skippedTokens.length === 1 && skipped.body.queue.servingToken === null, 'serving token can be skipped');
  const invalidTransition = await request(`/api/staff/tokens/${tokenIds[1]}/complete`, { method: 'PATCH', token: staffToken });
  check(invalidTransition.status === 409, 'skipped token cannot transition to completed');
  const finalQueue = await request(`/api/staff/queue/${service.id}`, { token: staffToken });
  check(finalQueue.body.queue.waitingTokens.length === 1 && finalQueue.body.queue.completedTokens.length === 1 && finalQueue.body.queue.skippedTokens.length === 1, 'queue separates waiting, completed, and skipped tokens');
} finally {
  if (mongoose.connection.readyState !== 0) {
    if (tokenIds.length) await QueueToken.deleteMany({ _id: { $in: tokenIds } });
    for (const svc of [service, otherService].filter(Boolean)) { await TokenCounter.deleteMany({ serviceId: svc._id }); await Service.deleteOne({ _id: svc._id }); }
    for (const item of [centre, otherCentre].filter(Boolean)) await ServiceCentre.deleteOne({ _id: item._id });
    if (userIds.length) await User.deleteMany({ _id: { $in: userIds } });
    await User.deleteMany({ email: { $regex: `^(queue-[0-9]+|staff|other-staff|queue-customer)-.*${suffix}@example\\.com$` } });
    await mongoose.disconnect();
  }
}
