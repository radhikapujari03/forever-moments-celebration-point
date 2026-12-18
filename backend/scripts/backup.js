import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from '../config/db.js';
import {
  AddOn,
  AdminAuditLog,
  Booking,
  BusinessSettings,
  Customer,
  Enquiry,
  Gallery,
  Package,
  Review,
} from '../models/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backupsRoot = path.resolve(__dirname, '..', 'backups');

const COLLECTIONS = [
  ['packages', Package],
  ['addons', AddOn],
  ['businesssettings', BusinessSettings],
  ['galleries', Gallery],
  ['customers', Customer],
  ['bookings', Booking],
  ['enquiries', Enquiry],
  ['reviews', Review],
  ['adminauditlogs', AdminAuditLog],
];

async function runBackup() {
  await connectDB();

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const targetDir = path.join(backupsRoot, stamp);
  await fs.mkdir(targetDir, { recursive: true });

  const manifest = { createdAt: new Date().toISOString(), counts: {} };

  for (const [name, Model] of COLLECTIONS) {
    const docs = await Model.find().lean();
    manifest.counts[name] = docs.length;
    await fs.writeFile(
      path.join(targetDir, `${name}.json`),
      JSON.stringify(docs, null, 2),
      'utf8'
    );
  }

  await fs.writeFile(
    path.join(targetDir, 'manifest.json'),
    JSON.stringify(manifest, null, 2),
    'utf8'
  );

  console.log(`[Backup] Exported collections to ${targetDir}`);
  console.log('[Backup] Counts:', manifest.counts);
}

runBackup()
  .catch((error) => {
    console.error(`[Backup Error] ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
