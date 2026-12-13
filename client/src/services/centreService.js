import api from './api.js';

export async function getCentres() {
  const response = await api.get('/centres');
  return response.data.centres;
}

export async function getCentre(id) {
  const response = await api.get(`/centres/${id}`);
  return response.data.centre;
}

export async function getCentreServices(id) {
  const response = await api.get(`/centres/${id}/services`);
  return response.data.services;
}
