/**
 * FR-X5 — deployment seed script.
 * Creates the admin account plus demo/test accounts for the assessor.
 * Idempotent: safe to run repeatedly (upserts by e-mail).
 *
 * Run: npm run build && npm run seed   (requires MONGO_URI in env)
 */
import 'reflect-metadata';
import mongoose from 'mongoose';
import * as bcrypt from 'bcryptjs';

const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://localhost:27017/lifelink';

/**
 * Credentials come from the environment only — never hardcoded in this public
 * repository. SEED_TEST_PASSWORD is shared by the assessor-facing test accounts
 * (hospital, pending hospital, donor) and supplied via Deployment_and_Source_Links.txt.
 * Demo donors get a random throwaway password: they exist as matching targets and
 * are never logged into.
 */
function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(
      'SEED_ADMIN_PASSWORD, SEED_HOSPITAL_PASSWORD and SEED_DONOR_PASSWORD must be set in the environment.',
    );
    process.exit(1);
  }
  return value;
}
const ADMIN_PASSWORD = requiredEnv('SEED_ADMIN_PASSWORD');
const HOSPITAL_PASSWORD = requiredEnv('SEED_HOSPITAL_PASSWORD');
const DONOR_PASSWORD = requiredEnv('SEED_DONOR_PASSWORD');
const THROWAWAY = () => require('crypto').randomBytes(18).toString('base64');

const userSchema = new mongoose.Schema({}, { strict: false, timestamps: true, collection: 'users' });
const User = mongoose.model('SeedUser', userSchema);

async function upsertUser(doc: Record<string, unknown> & { email: string; password: string }) {
  const { password, ...rest } = doc;
  const passwordHash = await bcrypt.hash(password, 10);
  await User.updateOne(
    { email: doc.email.toLowerCase() },
    { $setOnInsert: { ...rest, email: doc.email.toLowerCase(), passwordHash, isActive: true } },
    { upsert: true },
  );
  console.log(`seeded: ${doc.email}`);
}

async function main() {
  await mongoose.connect(MONGO_URI);
  console.log('connected to', MONGO_URI.replace(/\/\/.*@/, '//<credentials>@'));

  // ---- Admin (credentials supplied to the assessor) ----
  await upsertUser({
    role: 'ADMIN',
    name: 'System Administrator',
    email: process.env.SEED_ADMIN_EMAIL ?? 'admin@lifelink.app',
    password: ADMIN_PASSWORD,
    phone: '+233200000000',
    region: 'Greater Accra',
  });

  // ---- Verified test hospital ----
  await upsertUser({
    role: 'HOSPITAL',
    name: 'Test Coordinator',
    hospitalName: 'Korle Bu Teaching Hospital (Test)',
    email: 'hospital@lifelink.app',
    password: HOSPITAL_PASSWORD,
    phone: '+233200000001',
    region: 'Greater Accra',
    verification: 'APPROVED',
  });

  // ---- Pending hospital (demonstrates the verification workflow) ----
  await upsertUser({
    role: 'HOSPITAL',
    name: 'Pending Coordinator',
    hospitalName: "St. Mary's Clinic (Pending Demo)",
    email: 'pending.hospital@lifelink.app',
    password: HOSPITAL_PASSWORD,
    phone: '+233200000002',
    region: 'Greater Accra',
    verification: 'PENDING',
  });

  // ---- Test donor (assessor account) ----
  await upsertUser({
    role: 'DONOR',
    name: 'Test Donor',
    email: 'donor@lifelink.app',
    password: DONOR_PASSWORD,
    phone: '+233200000003',
    region: 'Greater Accra',
    bloodType: 'O-',
    available: true,
    lastDonationDate: null,
  });

  // ---- Demo donors across blood types & states ----
  const demo: Array<[string, string, string, Date | null, boolean]> = [
    ['Ama Mensah', 'ama.mensah@example.com', 'O+', null, true],
    ['Kofi Boateng', 'kofi.boateng@example.com', 'A+', null, true],
    ['Efua Owusu', 'efua.owusu@example.com', 'B+', null, true],
    ['Yaw Darko', 'yaw.darko@example.com', 'AB+', null, true],
    ['Akosua Asante', 'akosua.asante@example.com', 'A-', null, true],
    ['Kwame Adjei', 'kwame.adjei@example.com', 'O-', new Date(Date.now() - 30 * 86400000), true], // resting
    ['Abena Frimpong', 'abena.frimpong@example.com', 'B-', null, false], // unavailable
  ];
  for (const [name, email, bloodType, lastDonationDate, available] of demo) {
    await upsertUser({
      role: 'DONOR',
      name,
      email,
      password: THROWAWAY(),
      phone: '+2332000000' + Math.floor(10 + Math.random() * 89),
      region: 'Greater Accra',
      bloodType,
      available,
      lastDonationDate,
    });
  }

  await mongoose.disconnect();
  console.log('Seed complete.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
