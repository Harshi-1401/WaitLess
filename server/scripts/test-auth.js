import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import { allowRoles } from '../src/middleware/auth.middleware.js';

const baseUrl = process.env.API_URL || 'http://localhost:5000';
const email = `phase2-${randomUUID()}@example.com`;
const staffEmail = `pending-${randomUUID()}@example.com`;
const password = 'WaitLess-test-482!';

async function request(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  return { status: response.status, body: await response.json() };
}

function check(condition, message) {
  assert.ok(condition, message);
  console.log(`PASS ${message}`);
}

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const missingFields = await request('/api/auth/register', {
    method: 'POST', body: JSON.stringify({ name: 'Test User' }),
  });
  check(missingFields.status === 400, 'registration rejects missing fields');

  const malformedJsonResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"email":',
  });
  const malformedJson = await malformedJsonResponse.json();
  check(malformedJsonResponse.status === 400 && malformedJson.success === false, 'malformed JSON returns a consistent API error');

  const unknownRoute = await request('/api/does-not-exist');
  check(unknownRoute.status === 404 && unknownRoute.body.success === false, 'unknown API routes return a consistent JSON error');

  const registration = await request('/api/auth/register', {
    method: 'POST', body: JSON.stringify({ name: 'Phase Two Test', email, password }),
  });
  check(registration.status === 201 && registration.body.user.role === 'customer', 'registration creates a customer account');
  check(registration.body.user.staffStatus === 'not-applicable', 'customer registration creates an active customer account');
  check(!('password' in registration.body.user), 'registration response does not expose a password');

  const staffRegistration = await request('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Pending Staff', email: staffEmail, password, role: 'staff' }) });
  check(staffRegistration.status === 201 && staffRegistration.body.user.role === 'staff' && staffRegistration.body.user.staffStatus === 'pending', 'staff registration creates a pending staff request');
  const pendingLogin = await request('/api/auth/login', { method: 'POST', body: JSON.stringify({ email: staffEmail, password }) });
  check(pendingLogin.status === 403 && /pending/i.test(pendingLogin.body.message), 'pending staff cannot sign in');
  const adminAttempt = await request('/api/auth/register', { method: 'POST', body: JSON.stringify({ name: 'Admin Attempt', email: `admin-attempt-${randomUUID()}@example.com`, password, role: 'admin' }) });
  check(adminAttempt.status === 400, 'public users cannot create admin accounts');

  const savedUser = await User.findOne({ email }).select('+password');
  check(Boolean(savedUser) && savedUser.password !== password, 'password is stored as a bcrypt hash');

  const duplicate = await request('/api/auth/register', {
    method: 'POST', body: JSON.stringify({ name: 'Duplicate', email, password }),
  });
  check(duplicate.status === 409, 'registration reports duplicate email');

  const badLogin = await request('/api/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password: 'incorrect-password' }),
  });
  check(badLogin.status === 401, 'login rejects an incorrect password');

  const login = await request('/api/auth/login', {
    method: 'POST', body: JSON.stringify({ email, password }),
  });
  check(login.status === 200 && typeof login.body.token === 'string', 'login returns a JWT');

  const unauthorized = await request('/api/auth/me');
  check(unauthorized.status === 401, 'protected current-user route rejects requests without a token');

  const currentUser = await request('/api/auth/me', {
    headers: { Authorization: `Bearer ${login.body.token}` },
  });
  check(currentUser.status === 200 && currentUser.body.user.email === email, 'protected current-user route accepts a valid token');

  let roleStatus = 200;
  allowRoles('staff')({ user: { role: 'customer' } }, { status(code) { roleStatus = code; return this; }, json() {} }, () => {});
  check(roleStatus === 403, 'role middleware rejects customers from staff-only access');
} finally {
  try {
    if (process.env.MONGODB_URI) {
      if (mongoose.connection.readyState === 0) await mongoose.connect(process.env.MONGODB_URI);
      await User.deleteOne({ email });
      await User.deleteOne({ email: staffEmail });
    }
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  }
}
