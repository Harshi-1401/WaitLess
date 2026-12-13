import mongoose from 'mongoose';

const serviceCentreSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 1000, default: '' },
  address: { type: String, required: true, trim: true, maxlength: 300 },
  category: {
    type: String,
    required: true,
    enum: ['Clinic', 'Salon', 'College Office', 'Service Centre'],
  },
  contactNumber: { type: String, required: true, trim: true, maxlength: 40 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

const ServiceCentre = mongoose.model('ServiceCentre', serviceCentreSchema);

export default ServiceCentre;
