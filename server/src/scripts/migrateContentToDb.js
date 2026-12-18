import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDatabase, closeDatabase } from '../config/database.js';
import { migrateCanonicalContentToDb } from '../services/contentManagementService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

async function run() {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('❌ [Migration] MONGODB_URI must be connected before migrating content.');
    process.exit(1);
  }

  try {
    const result = await migrateCanonicalContentToDb(null);
    console.log('✅ [Migration] Canonical content sync completed:', JSON.stringify(result));
  } catch (err) {
    console.error('❌ [Migration] Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await closeDatabase();
  }
}

run();
