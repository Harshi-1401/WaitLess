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
const suffix = randomUUID();
const emails = [`token-a-${suffix}@example.com`, `token-b-${suffix}@example.com`];
let centre;
let service;
const ids = [];
async function request(path, { token, ...options } = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}
function check(condition, description) { assert.ok(condition, description); console.log(`PASS ${description}`); }

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const [customer, otherCustomer, staff] = await Promise.all([
    User.create({ name: 'Token Customer', email: emails[0], password: 'WaitLess-token-482!' }),
    User.create({ name: 'Other Customer', email: emails[1], password: 'WaitLess-token-482!' }),
    User.create({ name: 'Token Staff', email: `token-staff-${suffix}@example.com`, password: 'WaitLess-token-482!', role: 'staff' }),
  ]);
  const customerToken = createAuthToken(customer); const otherToken = createAuthToken(otherCustomer); const staffToken = createAuthToken(staff);
  centre = await ServiceCentre.create({ name: 'Token Test Centre', address: '1 Test Road', category: 'Clinic', contactNumber: '555-0100' });
  service = await Service.create({ centreId: centre._id, name: 'Token Test Service', averageServiceTime: 12 });

  check((await request('/api/tokens/book', { method: 'POST', body: JSON.stringify({ centreId: centre.id, serviceId: service.id }) })).status === 401, 'booking requires authentication');
  check((await request('/api/tokens/book', { method: 'POST', token: staffToken, body: JSON.stringify({ centreId: centre.id, serviceId: service.id }) })).status === 403, 'staff cannot use customer booking APIs');

  const first = await request('/api/tokens/book', { method: 'POST', token: customerToken, body: JSON.stringify({ centreId: centre.id, serviceId: service.id }) });
  check(first.status === 201, 'customer can successfully book a token'); ids.push(first.body.booking.token._id);
  const second = await request('/api/tokens/book', { method: 'POST', token: otherToken, body: JSON.stringify({ centreId: centre.id, serviceId: service.id }) });
  check(second.status === 201 && second.body.booking.token.tokenNumber !== first.body.booking.token.tokenNumber, 'token numbers are unique for the service and booking date'); ids.push(second.body.booking.token._id);
  check(second.body.booking.queuePosition === 2 && second.body.booking.customersAhead === 1, 'queue position and customers ahead are calculated');
  check(second.body.booking.estimatedWaitingTimeMinutes === 12, 'waiting time uses customers ahead multiplied by average service duration');
  const duplicate = await request('/api/tokens/book', { method: 'POST', token: customerToken, body: JSON.stringify({ centreId: centre.id, serviceId: service.id }) });
  check(duplicate.status === 409, 'duplicate active booking is prevented');
  const forbidden = await request(`/api/tokens/${first.body.booking.token._id}`, { token: otherToken });
  check(forbidden.status === 404, 'customer cannot view another customer booking');
  const forbiddenCancel = await request(`/api/tokens/${first.body.booking.token._id}/cancel`, { method: 'PATCH', token: otherToken });
  check(forbiddenCancel.status === 404, 'customer cannot cancel another customer booking');
  const cancelled = await request(`/api/tokens/${first.body.booking.token._id}/cancel`, { method: 'PATCH', token: customerToken });
  check(cancelled.status === 200 && cancelled.body.booking.token.status === 'Cancelled', 'customer can cancel an active booking');
  const refreshed = await request(`/api/tokens/${second.body.booking.token._id}`, { token: otherToken });
  check(refreshed.status === 200 && refreshed.body.booking.queuePosition === 1 && refreshed.body.booking.customersAhead === 0 && refreshed.body.booking.estimatedWaitingTimeMinutes === 0, 'cancellation updates queue position and waiting estimate');
  check((await request(`/api/tokens/${first.body.booking.token._id}/cancel`, { method: 'PATCH', token: customerToken })).status === 409, 'cancelled booking cannot be cancelled again');
  const myBookings = await request('/api/tokens/my-bookings', { token: otherToken });
  check(myBookings.status === 200 && myBookings.body.bookings.length === 1, 'customer can list their own bookings');
  const raceCustomers = await Promise.all(Array.from({ length: 4 }, (_, index) => User.create({ name: 'Race Customer', email: `token-race-${index}-${suffix}@example.com`, password: 'WaitLess-token-482!' })));
  const simultaneous = await Promise.all(raceCustomers.map((user) => request('/api/tokens/book', {
    method: 'POST', token: createAuthToken(user), body: JSON.stringify({ centreId: centre.id, serviceId: service.id }),
  })));
  simultaneous.forEach((result) => { if (result.status === 201) ids.push(result.body.booking.token._id); });
  const simultaneousNumbers = simultaneous.map((result) => result.body.booking?.token.tokenNumber);
  check(simultaneous.every((result) => result.status === 201) && new Set(simultaneousNumbers).size === simultaneousNumbers.length, 'simultaneous bookings receive distinct token numbers');
} finally {
  if (mongoose.connection.readyState !== 0) {
    if (ids.length) await QueueToken.deleteMany({ _id: { $in: ids } });
    if (service) { await TokenCounter.deleteMany({ serviceId: service._id }); await Service.deleteOne({ _id: service._id }); }
    if (centre) await ServiceCentre.deleteOne({ _id: centre._id });
    await User.deleteMany({ email: { $regex: `^token-.*${suffix}@example\\.com$` } });
    await mongoose.disconnect();
  }
}
