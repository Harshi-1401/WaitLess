import mongoose from 'mongoose';
import QueueToken from '../models/QueueToken.js';
import TokenCounter from '../models/TokenCounter.js';
import Service from '../models/Service.js';
import ServiceCentre from '../models/ServiceCentre.js';
import { addQueueDetails, dayStart } from '../services/queue.service.js';

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const activeStatuses = ['Waiting', 'Serving'];

export async function bookToken(req, res) {
  const { centreId, serviceId } = req.body ?? {};
  if (!mongoose.isValidObjectId(centreId) || !mongoose.isValidObjectId(serviceId)) return fail(res, 400, 'A valid centreId and serviceId are required.');
  try {
    const [centre, service] = await Promise.all([
      ServiceCentre.findOne({ _id: centreId, isActive: true }),
      Service.findOne({ _id: serviceId, centreId, isActive: true }),
    ]);
    if (!centre) return fail(res, 404, 'Active service centre was not found.');
    if (!service) return fail(res, 404, 'Active service was not found at this centre.');
    const bookingDate = dayStart();
    if (await QueueToken.exists({ customerId: req.user.id, serviceId, bookingDate, status: { $in: activeStatuses } })) return fail(res, 409, 'You already have an active booking for this service today.');
    let counter;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        counter = await TokenCounter.findOneAndUpdate({ serviceId, bookingDate }, { $inc: { value: 1 } }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true });
        break;
      } catch (error) {
        if (error.code !== 11000 || attempt === 2) throw error;
      }
    }
    const token = await QueueToken.create({ tokenNumber: counter.value, customerId: req.user.id, centreId, serviceId, bookingDate });
    return res.status(201).json({ success: true, booking: await addQueueDetails(token) });
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, 'An active booking already exists or the token number was just assigned. Please refresh.');
    console.error('Could not book token:', error.message);
    return fail(res, 500, 'Could not book your token. Please try again.');
  }
}

export async function myBookings(req, res) {
  try {
    const tokens = await QueueToken.find({ customerId: req.user.id }).sort({ createdAt: -1 });
    const bookings = await Promise.all(tokens.map(addQueueDetails));
    return res.json({ success: true, bookings });
  } catch (error) { console.error('Could not load bookings:', error.message); return fail(res, 500, 'Could not load your bookings.'); }
}

export async function getToken(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, 'Token ID is invalid.');
  try {
    const token = await QueueToken.findOne({ _id: req.params.id, customerId: req.user.id });
    if (!token) return fail(res, 404, 'Booking was not found.');
    return res.json({ success: true, booking: await addQueueDetails(token) });
  } catch (error) { console.error('Could not load token:', error.message); return fail(res, 500, 'Could not load this booking.'); }
}

export async function cancelToken(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) return fail(res, 400, 'Token ID is invalid.');
  try {
    const token = await QueueToken.findOneAndUpdate(
      { _id: req.params.id, customerId: req.user.id, status: { $in: activeStatuses } },
      { $set: { status: 'Cancelled' } },
      { returnDocument: 'after' },
    );
    if (!token) {
      const existing = await QueueToken.findOne({ _id: req.params.id, customerId: req.user.id });
      if (!existing) return fail(res, 404, 'Booking was not found.');
      return fail(res, 409, `A ${existing.status.toLowerCase()} booking cannot be cancelled.`);
    }
    return res.json({ success: true, booking: await addQueueDetails(token) });
  } catch (error) { console.error('Could not cancel token:', error.message); return fail(res, 500, 'Could not cancel this booking.'); }
}
