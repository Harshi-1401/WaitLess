import 'dotenv/config';
import mongoose from 'mongoose';
import User from '../src/models/User.js';

const [emailInput, nameInput] = process.argv.slice(2);
const email = emailInput?.trim().toLowerCase();
const name = nameInput?.trim();

async function readHiddenPassword() {
  if (!process.stdin.isTTY || !process.stdin.setRawMode) throw new Error('Run this command in an interactive terminal so the password can be entered without echo.');
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    let password = '';
    process.stdout.write('Initial admin password (8 or more characters): ');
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
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !name || name.length > 80) {
    throw new Error('Usage: npm run provision:admin -- <email> <name>');
  }
  await mongoose.connect(process.env.MONGODB_URI);
  if (await User.exists({ email })) throw new Error('An account with this email already exists.');
  const password = await readHiddenPassword();
  if (password.length < 8) throw new Error('Password must be at least 8 characters.');
  const admin = await User.create({ name, email, password, role: 'admin' });
  console.log(`Created admin account ${admin.email}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
}
