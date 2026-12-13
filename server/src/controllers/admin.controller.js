import mongoose from 'mongoose';
import Service from '../models/Service.js';
import ServiceCentre from '../models/ServiceCentre.js';
import User from '../models/User.js';

const fail = (res, status, message) => res.status(status).json({ success: false, message });
const validId = (id) => mongoose.isValidObjectId(id);
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function listAdminCentres(_req, res) {
  try {
    const centres = await ServiceCentre.find().sort({ createdAt: -1 });
    return res.json({ success: true, centres });
  } catch (error) { console.error('Could not load admin centres:', error.message); return fail(res, 500, 'Could not load service centres.'); }
}

export async function listAdminServices(req, res) {
  if (!validId(req.params.centreId)) return fail(res, 400, 'Service centre ID is invalid.');
  try {
    const centre = await ServiceCentre.findById(req.params.centreId);
    if (!centre) return fail(res, 404, 'Service centre was not found.');
    const services = await Service.find({ centreId: centre._id }).sort({ createdAt: -1 });
    return res.json({ success: true, services });
  } catch (error) { console.error('Could not load admin services:', error.message); return fail(res, 500, 'Could not load services.'); }
}

function cleanService(body, partial = false) {
  const result = {};
  for (const key of ['name', 'description', 'averageServiceTime', 'isActive']) if (Object.hasOwn(body, key)) result[key] = body[key];
  if (!partial && (typeof result.name !== 'string' || !result.name.trim())) return { error: 'Service name is required.' };
  if (result.name !== undefined && (typeof result.name !== 'string' || !result.name.trim())) return { error: 'Service name is required.' };
  if (result.description !== undefined && typeof result.description !== 'string') return { error: 'Description must be text.' };
  if (result.averageServiceTime !== undefined && (!Number.isFinite(result.averageServiceTime) || result.averageServiceTime < 1)) return { error: 'Average service time must be a positive number of minutes.' };
  if (result.isActive !== undefined && typeof result.isActive !== 'boolean') return { error: 'isActive must be true or false.' };
  if (typeof result.name === 'string') result.name = result.name.trim();
  if (typeof result.description === 'string') result.description = result.description.trim();
  return { value: result };
}

export async function createAdminService(req, res) {
  if (!validId(req.params.centreId)) return fail(res, 400, 'Service centre ID is invalid.');
  const clean = cleanService(req.body ?? {});
  if (clean.error) return fail(res, 400, clean.error);
  try {
    const centre = await ServiceCentre.findById(req.params.centreId);
    if (!centre) return fail(res, 404, 'Service centre was not found.');
    const service = await Service.create({ ...clean.value, centreId: centre._id });
    return res.status(201).json({ success: true, service });
  } catch (error) { console.error('Could not create admin service:', error.message); return fail(res, 400, 'Could not create service. Check the supplied details.'); }
}

export async function updateAdminService(req, res) {
  if (!validId(req.params.serviceId)) return fail(res, 400, 'Service ID is invalid.');
  const clean = cleanService(req.body ?? {}, true);
  if (clean.error) return fail(res, 400, clean.error);
  if (!Object.keys(clean.value).length) return fail(res, 400, 'Provide at least one service field to update.');
  try {
    const service = await Service.findByIdAndUpdate(req.params.serviceId, clean.value, { returnDocument: 'after', runValidators: true });
    if (!service) return fail(res, 404, 'Service was not found.');
    return res.json({ success: true, service });
  } catch (error) { console.error('Could not update admin service:', error.message); return fail(res, 400, 'Could not update service. Check the supplied details.'); }
}

export async function listAdminStaff(_req, res) {
  try {
    const staff = await User.find({ role: 'staff' }).select('name email staffStatus assignedCentreIds createdAt').populate('assignedCentreIds', 'name isActive').sort({ createdAt: -1 });
    return res.json({ success: true, staff });
  } catch (error) { console.error('Could not load staff:', error.message); return fail(res, 500, 'Could not load staff accounts.'); }
}

export async function reviewStaffRegistration(req, res) {
  if (!validId(req.params.staffId)) return fail(res, 400, 'Staff account ID is invalid.');
  const { action, centreIds } = req.body ?? {};
  if (!['approve', 'reject'].includes(action)) return fail(res, 400, 'Choose approve or reject.');
  try {
    if (action === 'reject') {
      const staff = await User.findOneAndUpdate({ _id: req.params.staffId, role: 'staff', staffStatus: 'pending' }, { $set: { staffStatus: 'rejected', assignedCentreIds: [] } }, { returnDocument: 'after' }).select('name email staffStatus assignedCentreIds');
      if (!staff) return fail(res, 404, 'Pending staff request was not found.');
      return res.json({ success: true, staff });
    }
    const centres = await validCentres(centreIds);
    if (!centres) return fail(res, 400, 'Select one or more active service centres.');
    const staff = await User.findOneAndUpdate({ _id: req.params.staffId, role: 'staff', staffStatus: 'pending' }, { $set: { staffStatus: 'approved', assignedCentreIds: centres.map((centre) => centre._id) } }, { returnDocument: 'after' }).select('name email staffStatus assignedCentreIds').populate('assignedCentreIds', 'name isActive');
    if (!staff) return fail(res, 404, 'Pending staff request was not found.');
    return res.json({ success: true, staff });
  } catch (error) { console.error('Could not review staff registration:', error.message); return fail(res, 500, 'Could not review this staff request.'); }
}

async function validCentres(centreIds) {
  if (!Array.isArray(centreIds) || !centreIds.length || centreIds.some((id) => !validId(id))) return null;
  const uniqueIds = [...new Set(centreIds.map(String))];
  const centres = await ServiceCentre.find({ _id: { $in: uniqueIds }, isActive: true }).select('_id');
  return centres.length === uniqueIds.length ? centres : null;
}

export async function createAdminStaff(req, res) {
  const { name, email, password, centreIds } = req.body ?? {};
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80) return fail(res, 400, 'A name of 1 to 80 characters is required.');
  if (typeof email !== 'string' || email.trim().length > 254 || !emailPattern.test(email.trim())) return fail(res, 400, 'Enter a valid email address.');
  if (typeof password !== 'string' || password.length < 8) return fail(res, 400, 'Password must be at least 8 characters.');
  try {
    const centres = await validCentres(centreIds);
    if (!centres) return fail(res, 400, 'Select one or more active service centres.');
    const staff = await User.create({ name: name.trim(), email: email.trim().toLowerCase(), password, role: 'staff', staffStatus: 'approved', assignedCentreIds: centres.map((centre) => centre._id) });
    const populatedStaff = await staff.populate('assignedCentreIds', 'name isActive');
    return res.status(201).json({ success: true, staff: { id: staff._id, name: staff.name, email: staff.email, assignedCentreIds: populatedStaff.assignedCentreIds } });
  } catch (error) {
    if (error.code === 11000) return fail(res, 409, 'An account with this email already exists.');
    if (error.name === 'ValidationError') return fail(res, 400, error.message);
    console.error('Could not create staff account:', error.message);
    return fail(res, 500, 'Could not create the staff account.');
  }
}

export async function updateStaffCentres(req, res) {
  if (!validId(req.params.staffId)) return fail(res, 400, 'Staff account ID is invalid.');
  try {
    const centres = await validCentres(req.body?.centreIds);
    if (!centres) return fail(res, 400, 'Select one or more active service centres.');
    const staff = await User.findOneAndUpdate({ _id: req.params.staffId, role: 'staff', staffStatus: 'approved' }, { $set: { assignedCentreIds: centres.map((centre) => centre._id) } }, { returnDocument: 'after' }).select('name email staffStatus assignedCentreIds');
    if (!staff) return fail(res, 404, 'Staff account was not found.');
    return res.json({ success: true, staff: await staff.populate('assignedCentreIds', 'name isActive') });
  } catch (error) { console.error('Could not update staff centre assignment:', error.message); return fail(res, 500, 'Could not update staff assignments.'); }
}

