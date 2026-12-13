import api from './api.js';

export async function getAssignedServices() { return (await api.get('/staff/services')).data.services; }
export async function getStaffQueue(serviceId) { return (await api.get(`/staff/queue/${serviceId}`)).data.queue; }
export async function callNextCustomer(serviceId) { return (await api.patch(`/staff/queue/${serviceId}/next`)).data; }
export async function completeCustomer(tokenId) { return (await api.patch(`/staff/tokens/${tokenId}/complete`)).data; }
export async function skipCustomer(tokenId) { return (await api.patch(`/staff/tokens/${tokenId}/skip`)).data; }
