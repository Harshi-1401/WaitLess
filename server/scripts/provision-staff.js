import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import ServiceCentre from '../src/models/ServiceCentre.js';

const [emailInput, nameInput, ...centreIds] = process.argv.slice(2);
const email = emailInput?.trim().toLowerCase();
const name = nameInput?.trim();

async function readHiddenPassword() {
  if (!process.stdin.isTTY || !process.stdin.setRawMode) throw new Error('Run this command in an interactive terminal so the password can be entered without echo.');
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    let password = '';
    process.stdout.write('Initial password (8 or more characters): ');
    stdin.setRawMode(true);
    stdin.resume();
    const onData = (chunk) => {
      for (const character of chunk.toString()) {
        if (character === '\u0003') { cleanup(); reject(new Error('Cancelled.')); return; }
        if (character === '\r' || character === '\n') { cleanup(); process.stdout.write('\n'); resolve(password); return; }
        if (character === '\u007f' || character === '\b') password = password.slice(0, -1);
        else if (character >= ' ') password += character;
      }
    };
    function cleanup() { stdin.off('data', onData); stdin.setRawMode(false); stdin.pause(); }
    stdin.on('data', onData);
  });
}

try {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || name.length > 80 || !centreIds.length || centreIds.some((id) => !mongoose.isValidObjectId(id))) {
    throw new Error('Usage: npm run provision:staff -- <email> <name> <centreObjectId> [moreCentreIds...]');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  if (await User.exists({ email })) throw new Error('An account with this email already exists.');
  const centres = await ServiceCentre.find({ _id: { $in: centreIds }, isActive: true }).select('_id');
  if (centres.length !== new Set(centreIds.map(String)).size) throw new Error('Every supplied centre ID must identify an active service centre.');
  const password = await readHiddenPassword();
  if (password.length < 8) throw new Error('Password must be at least 8 characters.');
  const staff = await User.create({ name, email, password, role: 'staff', staffStatus: 'approved', assignedCentreIds: centres.map((centre) => centre._id) });
  console.log(`Created staff account ${staff.email} assigned to ${centres.length} service centre(s).`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
