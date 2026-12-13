import User from '../models/User.js';
import { createAuthToken } from '../services/auth.service.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sendError(response, status, message) {
  return response.status(status).json({ success: false, message });
}

export async function register(request, response) {
  const { name, email, password } = request.body ?? {};
  const role = request.body?.role ?? 'customer';
  if (!['customer', 'staff'].includes(role)) return sendError(response, 400, 'Choose Customer or Staff for your account.');

  if (![name, email, password].every((value) => typeof value === 'string' && value.trim())) {
    return sendError(response, 400, 'Name, email, and password are required.');
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();

  if (cleanName.length > 80) return sendError(response, 400, 'Name must be 80 characters or fewer.');
  if (cleanEmail.length > 254 || !emailPattern.test(cleanEmail)) {
    return sendError(response, 400, 'Enter a valid email address.');
  }
  if (password.length < 8) return sendError(response, 400, 'Password must be at least 8 characters.');

  try {
    const user = await User.create({ name: cleanName, email: cleanEmail, password, role, staffStatus: role === 'staff' ? 'pending' : 'not-applicable' });
    return response.status(201).json({
      success: true,
      message: role === 'staff' ? 'Staff registration submitted. An administrator must approve your account before you can access staff features.' : 'Account created. You can now sign in.',
      user: { id: user._id, name: user.name, email: user.email, role: user.role, staffStatus: user.staffStatus, createdAt: user.createdAt },
    });
  } catch (error) {
    if (error.code === 11000) return sendError(response, 409, 'An account with this email already exists.');
    if (error.name === 'ValidationError') return sendError(response, 400, error.message);
    console.error('Registration failed:', error.message);
    return sendError(response, 500, 'Could not create your account. Please try again.');
  }
}

export async function login(request, response) {
  const { email, password } = request.body ?? {};

  if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
    return sendError(response, 400, 'Email and password are required.');
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return sendError(response, 401, 'Email or password is incorrect.');
    }

    if (user.role === 'staff' && user.staffStatus !== 'approved') return sendError(response, 403, user.staffStatus === 'rejected' ? 'Your staff registration was not approved.' : 'Your staff registration is pending administrator approval.');

    const token = createAuthToken(user);
    return response.json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, staffStatus: user.staffStatus, createdAt: user.createdAt },
    });
  } catch (error) {
    console.error('Login failed:', error.message);
    return sendError(response, 500, 'Could not sign in. Please try again.');
  }
}

export async function getCurrentUser(request, response) {
  try {
    const user = await User.findById(request.user.id);
    if (!user) return sendError(response, 401, 'This account is no longer available.');
    return response.json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role, staffStatus: user.staffStatus, createdAt: user.createdAt },
    });
  } catch (error) {
    console.error('Could not load current user:', error.message);
    return sendError(response, 500, 'Could not load your account. Please try again.');
  }
}
