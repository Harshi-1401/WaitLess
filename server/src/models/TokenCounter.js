import mongoose from 'mongoose';

const tokenCounterSchema = new mongoose.Schema({
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  bookingDate: { type: Date, required: true },
  value: { type: Number, default: 0 },
});
tokenCounterSchema.index({ serviceId: 1, bookingDate: 1 }, { unique: true });

export default mongoose.model('TokenCounter', tokenCounterSchema);
