import api from './api.js';

export async function registerAccount(details) {
  const response = await api.post('/auth/register', details);
  return response.data;
}

export async function loginAccount(details) {
  const response = await api.post('/auth/login', details);
  return response.data;
}

export async function getCurrentAccount() {
  const response = await api.get('/auth/me');
  return response.data;
}
