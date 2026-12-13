import mongoose from 'mongoose';
import ServiceCentre from '../models/ServiceCentre.js';
import Service from '../models/Service.js';

const categories = ['Clinic', 'Salon', 'College Office', 'Service Centre'];
const centreFields = ['name', 'description', 'address', 'category', 'contactNumber', 'isActive'];

function sendError(response, status, message) {
  return response.status(status).json({ success: false, message });
}

function validId(id) {
  return mongoose.isValidObjectId(id);
}

function cleanCentreInput(body, partial = false) {
  const input = {};
  for (const field of centreFields) {
    if (Object.hasOwn(body, field)) input[field] = body[field];
  }

  if (!partial && (!input.name || !input.address || !input.category || !input.contactNumber)) {
    return { error: 'Name, address, category, and contact number are required.' };
  }
  if (input.name !== undefined && (typeof input.name !== 'string' || !input.name.trim())) {
    return { error: 'Name is required.' };
  }
  if (input.address !== undefined && (typeof input.address !== 'string' || !input.address.trim())) {
    return { error: 'Address is required.' };
  }
  if (input.contactNumber !== undefined && (typeof input.contactNumber !== 'string' || !input.contactNumber.trim())) {
    return { error: 'Contact number is required.' };
  }
  if (input.category !== undefined && !categories.includes(input.category)) {
    return { error: `Category must be one of: ${categories.join(', ')}.` };
  }
  if (input.description !== undefined && typeof input.description !== 'string') {
    return { error: 'Description must be text.' };
  }
  if (input.isActive !== undefined && typeof input.isActive !== 'boolean') {
    return { error: 'isActive must be true or false.' };
  }

  for (const field of ['name', 'address', 'contactNumber', 'description']) {
    if (typeof input[field] === 'string') input[field] = input[field].trim();
  }
  return { value: input };
}

export async function listCentres(_request, response) {
  try {
    const centres = await ServiceCentre.find({ isActive: true }).sort({ createdAt: -1 });
    return response.json({ success: true, centres });
  } catch (error) {
    console.error('Could not list service centres:', error.message);
    return sendError(response, 500, 'Could not load service centres. Please try again.');
  }
}

export async function getCentre(request, response) {
  if (!validId(request.params.id)) return sendError(response, 400, 'Service centre ID is invalid.');
  try {
    const centre = await ServiceCentre.findOne({ _id: request.params.id, isActive: true });
    if (!centre) return sendError(response, 404, 'Service centre was not found.');
    return response.json({ success: true, centre });
  } catch (error) {
    console.error('Could not load service centre:', error.message);
    return sendError(response, 500, 'Could not load this service centre. Please try again.');
  }
}

export async function createCentre(request, response) {
  const cleaned = cleanCentreInput(request.body ?? {});
  if (cleaned.error) return sendError(response, 400, cleaned.error);
  try {
    const centre = await ServiceCentre.create(cleaned.value);
    return response.status(201).json({ success: true, centre });
  } catch (error) {
    console.error('Could not create service centre:', error.message);
    return sendError(response, 400, 'Could not create service centre. Check the supplied details.');
  }
}

export async function updateCentre(request, response) {
  if (!validId(request.params.id)) return sendError(response, 400, 'Service centre ID is invalid.');
  const cleaned = cleanCentreInput(request.body ?? {}, true);
  if (cleaned.error) return sendError(response, 400, cleaned.error);
  if (Object.keys(cleaned.value).length === 0) return sendError(response, 400, 'Provide at least one field to update.');
  try {
    const centre = await ServiceCentre.findByIdAndUpdate(request.params.id, cleaned.value, {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!centre) return sendError(response, 404, 'Service centre was not found.');
    return response.json({ success: true, centre });
  } catch (error) {
    console.error('Could not update service centre:', error.message);
    return sendError(response, 400, 'Could not update service centre. Check the supplied details.');
  }
}

export async function deleteCentre(request, response) {
  if (!validId(request.params.id)) return sendError(response, 400, 'Service centre ID is invalid.');
  try {
    const centre = await ServiceCentre.findByIdAndDelete(request.params.id);
    if (!centre) return sendError(response, 404, 'Service centre was not found.');
    await Service.deleteMany({ centreId: centre._id });
    return response.status(204).end();
  } catch (error) {
    console.error('Could not delete service centre:', error.message);
    return sendError(response, 500, 'Could not delete service centre. Please try again.');
  }
}

export async function listCentreServices(request, response) {
  if (!validId(request.params.id)) return sendError(response, 400, 'Service centre ID is invalid.');
  try {
    const centre = await ServiceCentre.findOne({ _id: request.params.id, isActive: true });
    if (!centre) return sendError(response, 404, 'Service centre was not found.');
    const services = await Service.find({ centreId: centre._id, isActive: true }).sort({ createdAt: -1 });
    return response.json({ success: true, services });
  } catch (error) {
    console.error('Could not list services:', error.message);
    return sendError(response, 500, 'Could not load services. Please try again.');
  }
}

