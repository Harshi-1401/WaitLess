import mongoose from 'mongoose';

const queueTokenSchema = new mongoose.Schema({
  tokenNumber: { type: Number, required: true, min: 1 },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  centreId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceCentre', required: true },
  serviceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
  status: { type: String, enum: ['Waiting', 'Serving', 'Completed', 'Cancelled', 'Skipped'], default: 'Waiting', required: true },
  bookingDate: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now },
  startedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
});

queueTokenSchema.index({ serviceId: 1, bookingDate: 1, tokenNumber: 1 }, { unique: true });
queueTokenSchema.index({ customerId: 1, serviceId: 1, bookingDate: 1 }, {
  unique: true, partialFilterExpression: { status: { $in: ['Waiting', 'Serving'] } },
});
queueTokenSchema.index({ serviceId: 1, bookingDate: 1 }, {
  unique: true, partialFilterExpression: { status: 'Serving' },
});

export default mongoose.model('QueueToken', queueTokenSchema);
