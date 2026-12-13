import QueueToken from '../models/QueueToken.js';

export function dayStart(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export async function addQueueDetails(token) {
  const [service, centre] = await Promise.all([
    token.populate('serviceId', 'name averageServiceTime'),
    token.populate('centreId', 'name'),
  ]);
  const serviceId = service.serviceId._id;
  const filter = { serviceId, bookingDate: token.bookingDate, status: { $in: ['Waiting', 'Serving'] } };
  const [active, serving] = await Promise.all([
    QueueToken.find(filter).sort({ tokenNumber: 1 }),
    QueueToken.findOne({ ...filter, status: 'Serving' }).sort({ tokenNumber: 1 }),
  ]);
  const currentTokenNumber = serving?.tokenNumber ?? active.find((item) => item.status === 'Waiting')?.tokenNumber ?? null;
  const activeIndex = active.findIndex((item) => String(item._id) === String(token._id));
  const ahead = activeIndex < 0 ? 0 : active.slice(0, activeIndex).filter((item) => item.status === 'Waiting').length;
  const waitingMinutes = ahead * service.serviceId.averageServiceTime;
  const estimatedServiceTime = new Date(Date.now() + waitingMinutes * 60_000);
  return {
    token: token.toJSON(), service: service.serviceId, centre: centre.centreId,
    currentTokenNumber, queuePosition: activeIndex < 0 ? null : activeIndex + 1,
    customersAhead: ahead, estimatedWaitingTimeMinutes: waitingMinutes,
    estimatedServiceTime,
  };
}
