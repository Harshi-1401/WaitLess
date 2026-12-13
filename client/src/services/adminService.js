import api from './api.js';

export async function getAdminCentres() { return (await api.get('/admin/centres')).data.centres; }
export async function createAdminCentre(details) { return (await api.post('/admin/centres', details)).data.centre; }
export async function updateAdminCentre(id, details) { return (await api.patch(`/admin/centres/${id}`, details)).data.centre; }
export async function getAdminServices(centreId) { return (await api.get(`/admin/centres/${centreId}/services`)).data.services; }
export async function createAdminService(centreId, details) { return (await api.post(`/admin/centres/${centreId}/services`, details)).data.service; }
export async function updateAdminService(id, details) { return (await api.patch(`/admin/services/${id}`, details)).data.service; }
export async function getAdminStaff() { return (await api.get('/admin/staff')).data.staff; }
export async function createAdminStaff(details) { return (await api.post('/admin/staff', details)).data.staff; }
export async function reviewAdminStaff(id, action, centreIds) { return (await api.patch(`/admin/staff/${id}/review`, { action, centreIds })).data.staff; }
