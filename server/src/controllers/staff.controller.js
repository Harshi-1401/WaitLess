import mongoose from 'mongoose';
import QueueToken from '../models/QueueToken.js';
import Service from '../models/Service.js';
import User from '../models/User.js';
import { addQueueDetails, dayStart } from '../services/queue.service.js';

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const today = () => dayStart();

async function staffCanManage(req, service) {
  const staff = await User.findById(req.user.id).select('assignedCentreIds');
  return Boolean(staff && staff.assignedCentreIds.some((id) => String(id) === String(service.centreId)));
}

async function queueSnapshot(service) {
  const bookingDate = today();
  const filter = { serviceId: service._id, bookingDate };
  const [tokens, centre] = await Promise.all([
    QueueToken.find(filter).populate('customerId', 'name').sort({ tokenNumber: 1 }),
    service.populate('centreId', 'name'),
  ]);
  const waitingTokens = tokens.filter((token) => token.status === 'Waiting');
  const servingToken = tokens.find((token) => token.status === 'Serving') ?? null;
  const completedTokens = tokens.filter((token) => token.status === 'Completed');
  const skippedTokens = tokens.filter((token) => token.status === 'Skipped');
  const queue = { service: { _id: service._id, name: service.name, averageServiceTime: service.averageServiceTime }, centre: service.centreId, bookingDate, waitingTokens, servingToken, completedTokens, skippedTokens, status: servingToken ? 'Serving' : waitingTokens.length ? 'Waiting' : 'Idle' };
  queue.customerEstimates = await Promise.all([...waitingTokens, ...(servingToken ? [servingToken] : [])].map(addQueueDetails));
  return queue;
}

export async function listStaffServices(req, res) {
  try {
    const staff = await User.findById(req.user.id).select('assignedCentreIds');
    const services = await Service.find({ centreId: { $in: staff?.assignedCentreIds ?? [] }, isActive: true }).populate('centreId', 'name').sort({ createdAt: -1 });
    return res.json({ success: true, services });
  } catch (error) { console.error('Could not load staff services:', error.message); return fail(res, 500, 'Could not load your assigned services.'); }
}

export async function getStaffQueue(req, res) {
  if (!mongoose.isValidObjectId(req.params.serviceId)) return fail(res, 400, 'Service ID is invalid.');
  try {
    const service = await Service.findOne({ _id: req.params.serviceId, isActive: true });
    if (!service) return fail(res, 404, 'Active service was not found.');
    if (!(await staffCanManage(req, service))) return fail(res, 403, 'You are not assigned to manage this service centre.');
    return res.json({ success: true, queue: await queueSnapshot(service) });
  } catch (error) { console.error('Could not load staff queue:', error.message); return fail(res, 500, 'Could not load this queue.'); }
}

export async function callNext(req, res) {
  if (!mongoose.isValidObjectId(req.params.serviceId)) return fail(res, 400, 'Service ID is invalid.');
  try {
    const service = await Service.findOne({ _id: req.params.serviceId, isActive: true });
    if (!service) return fail(res, 404, 'Active service was not found.');
    if (!(await staffCanManage(req, service))) return fail(res, 403, 'You are not assigned to manage this service centre.');
    const bookingDate = today();
    const alreadyServing = await QueueToken.exists({ serviceId: service._id, bookingDate, status: 'Serving' });
    if (alreadyServing) return fail(res, 409, 'Complete or skip the currently serving customer before calling the next token.');
    const token = await QueueToken.findOneAndUpdate(
      { serviceId: service._id, bookingDate, status: 'Waiting' },
      { $set: { status: 'Serving', startedAt: new Date() } },
      { sort: { tokenNumber: 1 }, returnDocument: 'after' },
    );
    if (!token) return fail(res, 409, 'There are no waiting customers to call.');
    return res.json({ success: true, message: `Token #${token.tokenNumber} is now serving.`, token, queue: await queueSnapshot(service) });
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, 'A customer is already being served. Refresh the queue.');
    console.error('Could not call next token:', error.message);
    return fail(res, 500, 'Could not call the next customer.');
  }
}

async function changeServingToken(req, res, status) {
  if (!mongoose.isValidObjectId(req.params.tokenId)) return fail(res, 400, 'Token ID is invalid.');
  try {
    const token = await QueueToken.findById(req.params.tokenId);
    if (!token) return fail(res, 404, 'Token was not found.');
    const service = await Service.findById(token.serviceId);
    if (!service || !(await staffCanManage(req, service))) return fail(res, 403, 'You are not assigned to manage this service centre.');
    if (token.status !== 'Serving') return fail(res, 409, `Only a serving token can be marked ${status.toLowerCase()}.`);
    const fields = { status };
    if (status === 'Completed') fields.completedAt = new Date();
    const changed = await QueueToken.findOneAndUpdate({ _id: token._id, status: 'Serving' }, { $set: fields }, { returnDocument: 'after' });
    if (!changed) return fail(res, 409, 'Token status changed. Refresh the queue and try again.');
    return res.json({ success: true, message: `Token #${changed.tokenNumber} marked ${status.toLowerCase()}.`, token: changed, queue: await queueSnapshot(service) });
  } catch (error) { console.error(`Could not mark token ${status.toLowerCase()}:`, error.message); return fail(res, 500, 'Could not update token status.'); }
}

export const completeToken = (req, res) => changeServingToken(req, res, 'Completed');
export const skipToken = (req, res) => changeServingToken(req, res, 'Skipped');
