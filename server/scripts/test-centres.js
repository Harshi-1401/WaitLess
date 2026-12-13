import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import ServiceCentre from '../src/models/ServiceCentre.js';
import Service from '../src/models/Service.js';
import { createAuthToken } from '../src/services/auth.service.js';

const baseUrl = process.env.API_URL || 'http://localhost:5000';
const suffix = randomUUID();
const emails = [`phase3-staff-${suffix}@example.com`, `phase3-customer-${suffix}@example.com`, `phase3-admin-${suffix}@example.com`];
let centreId;

async function request(path, { token, ...options } = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}
function check(condition, message) { assert.ok(condition, message); console.log(`PASS ${message}`); }

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const [staff, customer, admin] = await Promise.all([
    User.create({ name: 'Phase Three Staff', email: emails[0], password: 'WaitLess-staff-482!', role: 'staff' }),
    User.create({ name: 'Phase Three Customer', email: emails[1], password: 'WaitLess-customer-482!' }),
    User.create({ name: 'Phase Three Admin', email: emails[2], password: 'WaitLess-admin-482!', role: 'admin' }),
  ]);
  const staffToken = createAuthToken(staff); const customerToken = createAuthToken(customer); const adminToken = createAuthToken(admin);
  check((await request('/api/centres')).status === 200, 'customers can browse the centre listing');
  check((await request('/api/admin/centres', { method: 'POST', body: JSON.stringify({}) })).status === 401, 'centre creation requires authentication');
  const centreBody = { name: 'Phase Three Test Centre', description: 'Temporary API test centre', address: '25 Test Road', category: 'Clinic', contactNumber: '555-0199' };
  check((await request('/api/admin/centres', { method: 'POST', token: customerToken, body: JSON.stringify(centreBody) })).status === 403, 'customers cannot create centres');
  check((await request('/api/admin/centres', { method: 'POST', token: staffToken, body: JSON.stringify(centreBody) })).status === 403, 'staff cannot create centres');
  const created = await request('/api/admin/centres', { method: 'POST', token: adminToken, body: JSON.stringify(centreBody) });
  check(created.status === 201 && created.body.centre.name === centreBody.name, 'admins can create a centre');
  centreId = created.body.centre._id;
  check((await request('/api/centres')).body.centres.some((item) => item._id === centreId), 'created active centre appears in public listing');
  check((await request(`/api/centres/${centreId}`)).status === 200, 'customers can view centre details');
  const serviceBody = { name: 'General consultation', description: 'A friendly first visit.', averageServiceTime: 20 };
  check((await request(`/api/admin/centres/${centreId}/services`, { method: 'POST', token: customerToken, body: JSON.stringify(serviceBody) })).status === 403, 'customers cannot create services');
  check((await request(`/api/admin/centres/${centreId}/services`, { method: 'POST', token: staffToken, body: JSON.stringify(serviceBody) })).status === 403, 'staff cannot create services');
  const service = await request(`/api/admin/centres/${centreId}/services`, { method: 'POST', token: adminToken, body: JSON.stringify(serviceBody) });
  check(service.status === 201 && service.body.service.centreId === centreId, 'admins can create a service for a centre');
  check((await request(`/api/centres/${centreId}/services`)).body.services.length === 1, 'customers can browse active services');
  check((await request(`/api/admin/centres/${centreId}`, { method: 'PUT', token: customerToken, body: JSON.stringify({ name: 'Customer edit attempt' }) })).status === 403, 'customers cannot update centres');
  check((await request(`/api/admin/centres/${centreId}`, { method: 'PUT', token: staffToken, body: JSON.stringify({ name: 'Staff edit attempt' }) })).status === 403, 'staff cannot update centres');
  const update = await request(`/api/admin/centres/${centreId}`, { method: 'PUT', token: adminToken, body: JSON.stringify({ description: 'Updated by admin.' }) });
  check(update.status === 200 && update.body.centre.description === 'Updated by admin.', 'admins can update centres');
  check((await request(`/api/admin/centres/${centreId}`, { method: 'DELETE', token: customerToken })).status === 403, 'customers cannot delete centres');
  check((await request(`/api/admin/centres/${centreId}`, { method: 'DELETE', token: staffToken })).status === 403, 'staff cannot delete centres');
  const deleted = await request(`/api/admin/centres/${centreId}`, { method: 'DELETE', token: adminToken });
  check(deleted.status === 204, 'admins can delete a centre');
  check(await Service.countDocuments({ centreId }) === 0, 'deleting a centre also removes its services');
  centreId = undefined;
} finally {
  if (mongoose.connection.readyState !== 0) {
    if (centreId) { await Service.deleteMany({ centreId }); await ServiceCentre.deleteOne({ _id: centreId }); }
    await User.deleteMany({ email: { $in: emails } });
    await mongoose.disconnect();
  }
}
