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
const accounts = [`admin-${suffix}@example.com`, `customer-${suffix}@example.com`, `staff-${suffix}@example.com`];
const staffEmail = `provisioned-${suffix}@example.com`; const staffPassword = 'WaitLess-provisioned-482!';
let centreId; let serviceId; let provisionedStaffId;
async function request(path, { token, ...options } = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers });
  return { status: response.status, body: response.status === 204 ? null : await response.json() };
}
function check(condition, description) { assert.ok(condition, description); console.log(`PASS ${description}`); }

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const [admin, customer, staff] = await Promise.all([
    User.create({ name: 'Admin Test', email: accounts[0], password: 'WaitLess-admin-482!', role: 'admin' }),
    User.create({ name: 'Customer Test', email: accounts[1], password: 'WaitLess-customer-482!' }),
    User.create({ name: 'Staff Test', email: accounts[2], password: 'WaitLess-staff-482!', role: 'staff' }),
  ]);
  const adminToken = createAuthToken(admin); const customerToken = createAuthToken(customer); const staffToken = createAuthToken(staff);
  const centres = await request('/api/admin/centres', { token: adminToken });
  check(centres.status === 200 && Array.isArray(centres.body.centres), 'admin can access the admin centre dashboard API');
  check((await request('/api/admin/centres', { token: customerToken })).status === 403, 'customer cannot access admin APIs');
  check((await request('/api/admin/centres', { token: staffToken })).status === 403, 'staff cannot access admin APIs');

  const centre = await request('/api/admin/centres', { method: 'POST', token: adminToken, body: JSON.stringify({ name: `Admin Test Centre ${suffix}`, address: '5 Admin Road', category: 'Clinic', contactNumber: '555-0123' }) });
  check(centre.status === 201, 'admin can create a centre'); centreId = centre.body.centre._id;
  const invalidService = await request(`/api/admin/centres/${centreId}/services`, { method: 'POST', token: adminToken, body: JSON.stringify({ name: 'Service', averageServiceTime: -2 }) });
  check(invalidService.status === 400, 'admin service creation validates service duration');
  const createdService = await request(`/api/admin/centres/${centreId}/services`, { method: 'POST', token: adminToken, body: JSON.stringify({ name: 'Admin Test Service', description: 'Created by admin', averageServiceTime: 8 }) });
  check(createdService.status === 201, 'admin can add a service'); serviceId = createdService.body.service._id;
  const serviceList = await request(`/api/admin/centres/${centreId}/services`, { token: adminToken });
  check(serviceList.status === 200 && serviceList.body.services.length === 1, 'admin can list active and inactive services');
  const serviceUpdate = await request(`/api/admin/services/${serviceId}`, { method: 'PATCH', token: adminToken, body: JSON.stringify({ name: 'Renamed Admin Service', averageServiceTime: 11 }) });
  check(serviceUpdate.status === 200 && serviceUpdate.body.service.name === 'Renamed Admin Service' && serviceUpdate.body.service.averageServiceTime === 11, 'admin can edit a service');
  const deactivatedService = await request(`/api/admin/services/${serviceId}`, { method: 'PATCH', token: adminToken, body: JSON.stringify({ isActive: false }) });
  check(deactivatedService.status === 200 && deactivatedService.body.service.isActive === false, 'admin can deactivate a service');
  check((await request(`/api/centres/${centreId}/services`)).body.services.length === 0, 'deactivated service is hidden from customer browsing');

  const noCentres = await request('/api/admin/staff', { method: 'POST', token: adminToken, body: JSON.stringify({ name: 'Invalid Staff', email: staffEmail, password: staffPassword, centreIds: [] }) });
  check(noCentres.status === 400, 'staff provisioning requires an active centre assignment');
  const provisioned = await request('/api/admin/staff', { method: 'POST', token: adminToken, body: JSON.stringify({ name: 'Provisioned Staff', email: staffEmail, password: staffPassword, centreIds: [centreId] }) });
  check(provisioned.status === 201 && provisioned.body.staff.assignedCentreIds.length === 1, 'admin can provision staff and assign a centre');
  provisionedStaffId = provisioned.body.staff.id;
  const savedStaff = await User.findById(provisionedStaffId).select('+password');
  check(savedStaff.role === 'staff' && savedStaff.password !== staffPassword, 'provisioned staff password is hashed and role is fixed to staff');
  check(savedStaff.staffStatus === 'approved', 'trusted admin provisioning creates approved staff');
  const staffLogin = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: staffEmail, password: staffPassword }) });
  check(staffLogin.status === 200 && staffLogin.body.user.role === 'staff', 'provisioned staff can sign in with the staff role');
  const assignment = await request(`/api/admin/staff/${provisionedStaffId}/centres`, { method: 'PATCH', token: adminToken, body: JSON.stringify({ centreIds: [centreId] }) });
  check(assignment.status === 200 && assignment.body.staff.assignedCentreIds[0]._id === centreId, 'admin can update staff centre assignments');
  const staffList = await request('/api/admin/staff', { token: adminToken });
  check(staffList.status === 200 && staffList.body.staff.some((entry) => entry.email === staffEmail), 'admin can list provisioned staff accounts');

  const pendingEmail = `pending-admin-${suffix}@example.com`;
  const pendingRegistration = await request('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Pending Admin Review', email: pendingEmail, password: staffPassword, role: 'staff' }) });
  const pendingId = pendingRegistration.body.user.id;
  const pendingUser = await User.findById(pendingId);
  const pendingToken = createAuthToken(pendingUser);
  check((await request('/api/staff/services', { token: pendingToken })).status === 403, 'pending staff cannot access staff APIs');
  const approved = await request(`/api/admin/staff/${pendingId}/review`, { method: 'PATCH', token: adminToken, body: JSON.stringify({ action: 'approve', centreIds: [centreId] }) });
  check(approved.status === 200 && approved.body.staff.staffStatus === 'approved' && approved.body.staff.assignedCentreIds.length === 1, 'admin approval requires and assigns an active centre');
  check((await request('/api/staff/services', { token: pendingToken })).status === 200, 'approved staff can access staff APIs');
  const rejectedRegistration = await request('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Rejected Staff', email: `rejected-${suffix}@example.com`, password: staffPassword, role: 'staff' }) });
  const rejectedId = rejectedRegistration.body.user.id;
  const rejectedToken = createAuthToken(await User.findById(rejectedId));
  const rejected = await request(`/api/admin/staff/${rejectedId}/review`, { method: 'PATCH', token: adminToken, body: JSON.stringify({ action: 'reject' }) });
  check(rejected.status === 200 && rejected.body.staff.staffStatus === 'rejected', 'admin can reject a pending staff request');
  check((await request('/api/staff/services', { token: rejectedToken })).status === 403, 'rejected staff cannot access staff features');

  const deactivateCentre = await request(`/api/admin/centres/${centreId}`, { method: 'PATCH', token: adminToken, body: JSON.stringify({ isActive: false }) });
  check(deactivateCentre.status === 200 && deactivateCentre.body.centre.isActive === false, 'admin can deactivate a centre');
  check(!(await request('/api/centres')).body.centres.some((entry) => entry._id === centreId), 'deactivated centre is hidden from customer browsing');
  check((await request('/api/admin/centres', { token: adminToken })).body.centres.some((entry) => entry._id === centreId), 'admin dashboard retains visibility of inactive centres');
} finally {
  if (mongoose.connection.readyState !== 0) {
    if (provisionedStaffId) await User.deleteOne({ _id: provisionedStaffId });
    if (serviceId) await Service.deleteOne({ _id: serviceId });
    if (centreId) await ServiceCentre.deleteOne({ _id: centreId });
    await User.deleteMany({ email: { $in: [...accounts, staffEmail] } });
    await User.deleteMany({ email: { $in: [`pending-admin-${suffix}@example.com`, `rejected-${suffix}@example.com`] } });
    await mongoose.disconnect();
  }
}
