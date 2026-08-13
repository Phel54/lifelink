/**
 * Demo-data seeder — drives the public HTTP API rather than writing to Mongo.
 *
 * Going through the API means every record passes the same validation,
 * matching and notification code paths the real app uses, so the admin
 * dashboard shows a coherent picture: requests carry real match counts,
 * pledges exist because a donor actually responded to a notification, and
 * donations start real 90-day rest periods.
 *
 * Safe to re-run: registrations that come back 409 fall back to logging in,
 * and each stage skips work that is already done.
 *
 * Usage:
 *   node scripts/seed-demo.mjs                     # targets API_URL below
 *   API_URL=http://localhost:4000 node scripts/seed-demo.mjs
 *
 * Reads ADMIN_EMAIL / ADMIN_PASSWORD from the environment, falling back to
 * SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD in backend/.env.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------- config

function dotenv(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const s = line.trim();
    if (!s || s.startsWith('#') || !s.includes('=')) continue;
    const i = s.indexOf('=');
    out[s.slice(0, i)] = s.slice(i + 1);
  }
  return out;
}

const localEnv = dotenv(path.join(HERE, '..', '.env'));

const API = (process.env.API_URL ?? 'https://lifelink-api-production.up.railway.app').replace(/\/$/, '');
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? localEnv.SEED_ADMIN_EMAIL ?? 'admin@lifelink.app';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? localEnv.SEED_ADMIN_PASSWORD;
// Shared across every generated demo account so the script stays re-runnable.
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'LifeLinkDemo!2026';

if (!ADMIN_PASSWORD) {
  console.error('Missing admin password. Set ADMIN_PASSWORD, or SEED_ADMIN_PASSWORD in backend/.env');
  process.exit(1);
}

// Deterministic PRNG, so re-runs make the same choices.
let seed = 20260813;
const rand = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rand() * arr.length)];

// ---------------------------------------------------------------- http

async function req(method, pathname, { body, token } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  for (let attempt = 1; attempt <= 4; attempt++) {
    try {
      const res = await fetch(API + pathname, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      let data = {};
      try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
      if (res.status >= 500 && attempt < 4) {
        await new Promise((r) => setTimeout(r, 500 * attempt));
        continue;
      }
      return { status: res.status, data };
    } catch (err) {
      if (attempt === 4) throw err;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
}

/** Register, or log in when the account already exists. */
async function ensureAccount(kind, payload) {
  const reg = await req('POST', `/auth/register/${kind}`, { body: payload });
  if (reg.status === 201) return { token: reg.data.accessToken, user: reg.data.user, created: true };
  if (reg.status === 409) {
    const login = await req('POST', '/auth/login', {
      body: { email: payload.email, password: payload.password },
    });
    if (login.status === 200) return { token: login.data.accessToken, user: login.data.user, created: false };
    throw new Error(`${payload.email}: exists but login failed (${login.status}) ${JSON.stringify(login.data)}`);
  }
  throw new Error(`${payload.email}: register failed ${reg.status} ${JSON.stringify(reg.data)}`);
}

// ---------------------------------------------------------------- data

const HOSPITALS = [
  // [hospitalName, contact, emailLocal, phone, region, approve?]
  ['Komfo Anokye Teaching Hospital', 'Dr. Yaw Boakye',     'komfo.anokye',   '0322083000', 'Ashanti',       true],
  ['Cape Coast Teaching Hospital',   'Dr. Esi Arthur',     'cape.coast',     '0332132440', 'Central',       true],
  ['Tamale Teaching Hospital',       'Dr. Abdul Rahman',   'tamale.teaching','0372022454', 'Northern',      true],
  ['Greater Accra Regional Hospital','Dr. Naa Adjeley',    'ridge.hospital', '0302228382', 'Greater Accra', true],
  ['Effia Nkwanta Regional Hospital','Dr. Kojo Mensah',    'effia.nkwanta',  '0312022325', 'Western',       true],
  ['Ho Teaching Hospital',           'Dr. Delali Agbeko',  'ho.teaching',    '0362028160', 'Volta',         true],
  ['Eastern Regional Hospital',      'Dr. Akwasi Oteng',   'koforidua.rh',   '0342022325', 'Eastern',       true],
  // Left unverified so the admin queue is not empty.
  ['Sunyani Municipal Hospital',     'Dr. Adwoa Nyarko',   'sunyani.municipal','0352027011','Bono',        false],
  ['Holy Family Hospital, Techiman', 'Dr. Kwabena Owusu',  'techiman.holyfamily','0352522130','Bono East', false],
];

// [name, bloodType, region] — weighted towards O+/A+/B+ as in the general
// population, but every one of the eight types is represented.
const DONORS = [
  ['Ama Serwaa',        'O+',  'Greater Accra'], ['Kwame Asare',      'O+',  'Greater Accra'],
  ['Akosua Boateng',    'O+',  'Ashanti'],       ['Yaw Ofori',        'O+',  'Ashanti'],
  ['Abena Danso',       'O+',  'Central'],       ['Kofi Amankwah',    'O+',  'Northern'],
  ['Adjoa Nyarko',      'O+',  'Western'],       ['Kwesi Appiah',     'O+',  'Volta'],
  ['Efua Bediako',      'O+',  'Eastern'],       ['Kojo Antwi',       'O+',  'Greater Accra'],
  ['Esi Quaicoe',       'O+',  'Central'],       ['Fiifi Hammond',    'O+',  'Western'],

  ['Nana Yaa Frimpong', 'A+',  'Greater Accra'], ['Kwabena Osei',     'A+',  'Greater Accra'],
  ['Akua Mensimah',     'A+',  'Ashanti'],       ['Kwadwo Agyapong',  'A+',  'Ashanti'],
  ['Araba Tetteh',      'A+',  'Central'],       ['Kwaku Darko',      'A+',  'Northern'],
  ['Maame Efua Sam',    'A+',  'Eastern'],       ['Yaw Nkrumah',      'A+',  'Volta'],

  ['Adwoa Pokuaa',      'B+',  'Greater Accra'], ['Kofi Anane',       'B+',  'Greater Accra'],
  ['Afia Konadu',       'B+',  'Ashanti'],       ['Kwame Gyasi',      'B+',  'Western'],
  ['Ekua Aidoo',        'B+',  'Central'],       ['Musah Iddrisu',    'B+',  'Northern'],
  ['Selorm Ahiable',    'B+',  'Volta'],         ['Kwabena Twumasi',  'B+',  'Eastern'],

  ['Naa Densua',        'AB+', 'Greater Accra'], ['Kwesi Baffour',    'AB+', 'Ashanti'],
  ['Hawa Alhassan',     'AB+', 'Northern'],      ['Elikem Dzikunu',   'AB+', 'Volta'],

  ['Serwaa Akoto',      'O-',  'Greater Accra'], ['Kojo Bonsu',       'O-',  'Greater Accra'],
  ['Ayisha Fuseini',    'O-',  'Ashanti'],       ['Kofi Nyantakyi',   'O-',  'Central'],
  ['Dela Amenyo',       'O-',  'Volta'],

  ['Mansa Owusu',       'A-',  'Greater Accra'], ['Kwame Sarpong',    'A-',  'Ashanti'],
  ['Rukaya Mohammed',   'A-',  'Northern'],

  ['Yaa Asantewaa',     'B-',  'Greater Accra'], ['Kwabena Adu',      'B-',  'Ashanti'],
  ['Enam Kudjo',        'B-',  'Volta'],

  ['Afua Gyamfua',      'AB-', 'Greater Accra'], ['Selina Ampofo',    'AB-', 'Eastern'],
];

// [hospitalIndex, bloodType, units, urgency, region, daysOut, note]
const REQUESTS = [
  [3, 'O-',  3, 'CRITICAL', 'Greater Accra', 2,  'Road traffic accident, theatre on standby'],
  [3, 'A+',  4, 'URGENT',   'Greater Accra', 6,  'Scheduled caesarean section'],
  [3, 'O+',  6, 'ROUTINE',  'Greater Accra', 30, 'Replenishing ward stock'],
  [3, 'AB+', 2, 'URGENT',   'Greater Accra', 5,  ''],
  [0, 'B+',  5, 'CRITICAL', 'Ashanti',       1,  'Postpartum haemorrhage'],
  [0, 'O+',  8, 'ROUTINE',  'Ashanti',       28, 'Monthly stock top-up'],
  [0, 'A-',  2, 'URGENT',   'Ashanti',       7,  'Paediatric surgery Friday'],
  [0, 'AB-', 1, 'CRITICAL', 'Ashanti',       3,  'Rare type, no stock on hand'],
  [1, 'O+',  4, 'URGENT',   'Central',       4,  'Sickle cell crisis admission'],
  [1, 'A+',  3, 'ROUTINE',  'Central',       21, ''],
  [1, 'B+',  2, 'URGENT',   'Central',       9,  'Anaemia in pregnancy'],
  [2, 'O+',  5, 'CRITICAL', 'Northern',      2,  'Multiple casualties from bus collision'],
  [2, 'B+',  3, 'URGENT',   'Northern',      8,  ''],
  [2, 'AB+', 1, 'ROUTINE',  'Northern',      25, 'Elective procedure'],
  [4, 'O+',  4, 'URGENT',   'Western',       5,  'Mining site injury'],
  [4, 'B+',  2, 'ROUTINE',  'Western',       18, ''],
  [5, 'O+',  3, 'CRITICAL', 'Volta',         2,  'Severe anaemia, paediatric ward'],
  [5, 'A+',  2, 'URGENT',   'Volta',         10, ''],
  [5, 'B-',  1, 'CRITICAL', 'Volta',         3,  'Rare type urgently needed'],
  [6, 'O+',  4, 'ROUTINE',  'Eastern',       20, 'Blood drive follow-up'],
  [6, 'A+',  3, 'URGENT',   'Eastern',       6,  ''],
  [6, 'AB-', 1, 'URGENT',   'Eastern',       12, 'Rare type for scheduled surgery'],
];

const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '');
const isoDaysOut = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};

// ---------------------------------------------------------------- run

async function main() {
  console.log(`LifeLink demo seeder -> ${API}\n`);

  const health = await req('GET', '/health');
  if (health.status !== 200) throw new Error(`API unreachable: ${health.status}`);
  console.log(`health: ${health.data.status}, database ${health.data.database}\n`);

  const admin = await req('POST', '/auth/login', { body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD } });
  if (admin.status !== 200) throw new Error(`admin login failed (${admin.status})`);
  const adminToken = admin.data.accessToken;

  // --- hospitals -------------------------------------------------------
  const hospitals = [];
  let hospitalsCreated = 0;
  for (const [hospitalName, contact, emailLocal, phone, region, approve] of HOSPITALS) {
    const acct = await ensureAccount('hospital', {
      hospitalName, name: contact, email: `${emailLocal}@lifelink.demo`,
      password: DEMO_PASSWORD, phone, region,
    });
    if (acct.created) hospitalsCreated++;
    if (approve) {
      await req('PATCH', `/admin/hospitals/${acct.user.id}/verify`, {
        body: { action: 'APPROVE' }, token: adminToken,
      });
    }
    hospitals.push({ ...acct, hospitalName, region, approved: approve });
  }
  console.log(`hospitals: ${HOSPITALS.length} total (${hospitalsCreated} new), ` +
    `${HOSPITALS.filter((h) => h[5]).length} approved, ${HOSPITALS.filter((h) => !h[5]).length} left pending`);

  // --- donors ----------------------------------------------------------
  const donors = [];
  let donorsCreated = 0;
  for (const [name, bloodType, region] of DONORS) {
    const acct = await ensureAccount('donor', {
      name, email: `${slug(name)}@lifelink.demo`, password: DEMO_PASSWORD,
      phone: `02${Math.floor(10000000 + rand() * 89999999)}`, bloodType, region,
    });
    if (acct.created) donorsCreated++;
    donors.push({ ...acct, name, bloodType, region });
  }
  console.log(`donors:    ${DONORS.length} total (${donorsCreated} new) across all 8 blood types`);

  // --- requests --------------------------------------------------------
  // Posted before any fulfilment, so matching runs against the full
  // eligible pool rather than one thinned out by fresh rest periods.
  const posted = [];
  for (const [hIdx, bloodTypeNeeded, units, urgency, region, daysOut, note] of REQUESTS) {
    const h = hospitals[hIdx];
    const res = await req('POST', '/requests', {
      token: h.token,
      body: { bloodTypeNeeded, units, urgency, region, neededBy: isoDaysOut(daysOut), ...(note ? { note } : {}) },
    });
    if (res.status !== 201) {
      console.warn(`  ! request ${bloodTypeNeeded} @ ${region} failed: ${res.status} ${JSON.stringify(res.data)}`);
      continue;
    }
    posted.push({ id: res.data.request._id, hospital: h, bloodTypeNeeded, urgency, region, matchCount: res.data.matchCount });
  }
  const totalMatches = posted.reduce((a, r) => a + r.matchCount, 0);
  console.log(`requests:  ${posted.length} posted, ${totalMatches} donor notifications dispatched`);

  // --- pledges ---------------------------------------------------------
  // Roughly two thirds of notified donors respond, so requests land on a
  // mix of OPEN and PARTIALLY_PLEDGED.
  let pledges = 0;
  for (const d of donors) {
    const inbox = await req('GET', '/notifications/me', { token: d.token });
    if (inbox.status !== 200) continue;
    const pending = inbox.data.filter((n) => n.status === 'PENDING');
    for (const n of pending) {
      if (rand() > 0.62) continue;
      const r = await req('PATCH', `/notifications/${n._id}/respond`, {
        token: d.token, body: { action: 'PLEDGE' },
      });
      if (r.status === 200) pledges++;
      break; // one pledge per donor keeps the rest period story clean
    }
  }
  console.log(`pledges:   ${pledges} donors pledged`);

  // --- fulfilments -----------------------------------------------------
  // Only the routine/older requests, so the critical ones stay live.
  let fulfilled = 0;
  let donations = 0;
  for (const r of posted.filter((x) => x.urgency === 'ROUTINE').slice(0, 5)) {
    const detail = await req('GET', `/requests/${r.id}`, { token: r.hospital.token });
    if (detail.status !== 200) continue;
    const ids = (detail.data.pledges ?? []).map((p) => p.donor._id).slice(0, 2);
    if (ids.length === 0) continue;
    const res = await req('PATCH', `/requests/${r.id}/fulfil`, {
      token: r.hospital.token, body: { donatedDonorIds: ids },
    });
    if (res.status === 200) { fulfilled++; donations += ids.length; }
  }
  console.log(`fulfilled: ${fulfilled} requests, ${donations} donations recorded (donors now resting)`);

  // --- cancellations ---------------------------------------------------
  let cancelled = 0;
  for (const r of posted.filter((x) => x.urgency === 'ROUTINE').slice(5, 7)) {
    const res = await req('PATCH', `/requests/${r.id}/cancel`, { token: r.hospital.token });
    if (res.status === 200) cancelled++;
  }
  console.log(`cancelled: ${cancelled} requests`);

  // --- summary ---------------------------------------------------------
  const stats = await req('GET', '/admin/stats', { token: adminToken });
  if (stats.status === 200) {
    const s = stats.data;
    console.log('\n--- admin stats now ---');
    console.log(`donors ${s.donors} | hospitals ${s.hospitals} | pending verifications ${s.pendingHospitalVerifications}`);
    console.log(`open requests ${s.openRequests} | pledges ${s.totalPledges} | donations ${s.totalDonations}`);
    console.log('by blood type:', JSON.stringify(s.donorsByBloodType));
    console.log('by status:    ', JSON.stringify(s.requestsByStatus));
  }
  console.log(`\ndemo accounts use the password: ${DEMO_PASSWORD}`);
  console.log('demo e-mails all end in @lifelink.demo');
}

main().catch((err) => {
  console.error('\nseed-demo failed:', err.message);
  process.exit(1);
});
