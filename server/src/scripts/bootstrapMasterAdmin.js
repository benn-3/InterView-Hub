import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDatabase, closeDatabase } from '../config/database.js';
import { bootstrapMasterAdmin } from '../services/masterAdminBootstrapService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

function getArgEmail() {
  const emailArg = process.argv.find((arg) => arg.startsWith('--email='));
  return emailArg ? emailArg.slice('--email='.length).trim() : '';
}

async function run() {
  const email = getArgEmail() || process.env.MASTER_ADMIN_EMAIL || '';
  if (!email) {
    console.error('❌ [Bootstrap] Set MASTER_ADMIN_EMAIL in server/.env or pass --email=<address>');
    process.exit(1);
  }

  const connected = await connectDatabase();
  if (!connected) {
    console.error('❌ [Bootstrap] Could not connect to MongoDB. Configure MONGODB_URI in server/.env first.');
    process.exit(1);
  }

  try {
    const promoted = await bootstrapMasterAdmin({ email });
    console.log(`✅ [Bootstrap] Master Admin initialized for: ${promoted.email} (id: ${promoted._id})`);
  } catch (err) {
    console.error(`❌ [Bootstrap] ${err.message}`);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}

run();
