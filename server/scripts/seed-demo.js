import 'dotenv/config';
import mongoose from 'mongoose';
import ServiceCentre from '../src/models/ServiceCentre.js';
import Service from '../src/models/Service.js';

try {
  await mongoose.connect(process.env.MONGODB_URI);
  const centre = await ServiceCentre.findOneAndUpdate(
    { name: 'WaitLess Demo Centre', address: '100 Sample Avenue' },
    { $set: { description: 'A sample centre for exploring the WaitLess queue flow.', category: 'Service Centre', contactNumber: '555-0100', isActive: true } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
  const demoServices = [
    { name: 'General Consultation', description: 'A sample appointment service.', averageServiceTime: 15 },
    { name: 'Document Services', description: 'A sample document help desk.', averageServiceTime: 10 },
  ];
  for (const item of demoServices) {
    await Service.findOneAndUpdate(
      { centreId: centre._id, name: item.name },
      { $set: { description: item.description, averageServiceTime: item.averageServiceTime, isActive: true } },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
    );
  }
  console.log(`Demo data is ready at centre ${centre._id}. Running this command again updates the same centre and services.`);
} catch (error) {
  console.error('Could not seed demo data:', error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
