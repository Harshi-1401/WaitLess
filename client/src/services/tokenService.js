import api from './api.js';

export async function bookToken(details) { return (await api.post('/tokens/book', details)).data.booking; }
export async function getMyBookings() { return (await api.get('/tokens/my-bookings')).data.bookings; }
export async function getBooking(id) { return (await api.get(`/tokens/${id}`)).data.booking; }
export async function cancelBooking(id) { return (await api.patch(`/tokens/${id}/cancel`)).data.booking; }
