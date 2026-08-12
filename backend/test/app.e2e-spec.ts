/**
 * Integration / system tests (TC-I series in the Testing Report).
 * Boots the full NestJS app against an in-memory MongoDB and exercises the
 * complete value loop end-to-end over real HTTP:
 *   donor registers → hospital registers → admin approves → request posted →
 *   matching + notification → pledge (contact reveal) → fulfil (rest period).
 *
 * Run: npm run test:e2e
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { AllExceptionsFilter } from '../src/common/filters/http-exception.filter';

jest.setTimeout(120_000);

describe('LifeLink end-to-end value loop', () => {
  let app: INestApplication;
  let mongod: MongoMemoryServer;
  let http: any;

  let donorToken = '';
  let hospitalToken = '';
  let adminToken = '';
  let hospitalId = '';
  let requestId = '';
  let notificationId = '';
  let donorId = '';

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    process.env.MONGO_URI = mongod.getUri('lifelink-test');
    process.env.JWT_SECRET = 'test-secret';

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, transformOptions: { enableImplicitConversion: true } }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
    http = app.getHttpServer();

    // Seed an admin directly through the registration path is not allowed;
    // insert via the model like the seed script does.
    const bcrypt = require('bcryptjs');
    const mongoose = require('mongoose');
    const conn = app.get(require('@nestjs/mongoose').getConnectionToken());
    await conn.collection('users').insertOne({
      role: 'ADMIN',
      name: 'Test Admin',
      email: 'admin@test.local',
      passwordHash: await bcrypt.hash('Admin!Pass1', 10),
      phone: '+233200000000',
      region: 'Greater Accra',
      isActive: true,
    });
  });

  afterAll(async () => {
    await app?.close();
    await mongod?.stop();
  });

  // ---------- TC-I1: registration & validation ----------
  it('TC-I1a rejects invalid donor registration (bad blood type, short password)', async () => {
    const res = await request(http).post('/auth/register/donor').send({
      name: 'Bad', email: 'bad@test.local', password: 'short',
      phone: '0244000000', bloodType: 'Z+', region: 'Greater Accra',
    });
    expect(res.status).toBe(400);
    expect(res.body.message.join(' ')).toMatch(/Password/);
    expect(res.body.message.join(' ')).toMatch(/Blood type/);
  });

  it('TC-I1b registers an O- donor in Greater Accra', async () => {
    const res = await request(http).post('/auth/register/donor').send({
      name: 'Ama Donor', email: 'ama@test.local', password: 'Donor!Pass1',
      phone: '0244000001', bloodType: 'O-', region: 'Greater Accra',
    });
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toBeDefined();
    donorToken = res.body.accessToken;
    donorId = res.body.user.id;
  });

  it('TC-I1c rejects duplicate e-mail', async () => {
    const res = await request(http).post('/auth/register/donor').send({
      name: 'Ama Again', email: 'ama@test.local', password: 'Donor!Pass1',
      phone: '0244000001', bloodType: 'O-', region: 'Greater Accra',
    });
    expect(res.status).toBe(409);
  });

  // ---------- TC-I2: hospital verification workflow ----------
  it('TC-I2a registers a hospital (starts PENDING)', async () => {
    const res = await request(http).post('/auth/register/hospital').send({
      hospitalName: 'Test General Hospital', name: 'Dr. Mensah',
      email: 'hosp@test.local', password: 'Hosp!Pass11',
      phone: '0302000000', region: 'Greater Accra',
    });
    expect(res.status).toBe(201);
    hospitalToken = res.body.accessToken;
    hospitalId = res.body.user.id;
    expect(res.body.user.verification).toBe('PENDING');
  });

  it('TC-I2b unverified hospital cannot post a request (403)', async () => {
    const res = await request(http)
      .post('/requests')
      .set('Authorization', `Bearer ${hospitalToken}`)
      .send({ bloodTypeNeeded: 'A+', units: 2, urgency: 'URGENT', neededBy: '2027-01-01' });
    expect(res.status).toBe(403);
  });

  it('TC-I2c admin approves the hospital', async () => {
    const login = await request(http).post('/auth/login').send({ email: 'admin@test.local', password: 'Admin!Pass1' });
    expect(login.status).toBe(200);
    adminToken = login.body.accessToken;

    const res = await request(http)
      .patch(`/admin/hospitals/${hospitalId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ action: 'APPROVE' });
    expect(res.status).toBe(200);
  });

  // ---------- TC-I3: RBAC ----------
  it('TC-I3a donor cannot access admin endpoints (403)', async () => {
    const res = await request(http).get('/admin/stats').set('Authorization', `Bearer ${donorToken}`);
    expect(res.status).toBe(403);
  });

  it('TC-I3b unauthenticated request is rejected (401)', async () => {
    const res = await request(http).get('/users/me');
    expect(res.status).toBe(401);
  });

  // ---------- TC-I4: request → matching → notification ----------
  it('TC-I4a A+ request matches the O- donor (compatibility) and notifies them', async () => {
    const res = await request(http)
      .post('/requests')
      .set('Authorization', `Bearer ${hospitalToken}`)
      .send({ bloodTypeNeeded: 'A+', units: 2, urgency: 'CRITICAL', neededBy: '2027-01-01', note: 'e2e test' });
    expect(res.status).toBe(201);
    expect(res.body.matchCount).toBe(1); // only the O- donor exists & O- can give to A+
    requestId = res.body.request._id;
  });

  it('TC-I4b B- request matches nobody (O- eligible but... O- CAN give to B-; donor already notified once — new request should match again)', async () => {
    const res = await request(http)
      .post('/requests')
      .set('Authorization', `Bearer ${hospitalToken}`)
      .send({ bloodTypeNeeded: 'B-', units: 1, urgency: 'ROUTINE', neededBy: '2027-01-01' });
    expect(res.status).toBe(201);
    expect(res.body.matchCount).toBe(1); // O- donates to B- too
  });

  it('TC-I4c AB- request from a region with no donors matches zero and returns hint', async () => {
    const res = await request(http)
      .post('/requests')
      .set('Authorization', `Bearer ${hospitalToken}`)
      .send({ bloodTypeNeeded: 'AB-', units: 1, urgency: 'URGENT', neededBy: '2027-01-01', region: 'Ashanti' });
    expect(res.status).toBe(201);
    expect(res.body.matchCount).toBe(0);
    expect(res.body.hint).toMatch(/No eligible/);
  });

  it('TC-I4d donor sees the notifications in their inbox', async () => {
    const res = await request(http).get('/notifications/me').set('Authorization', `Bearer ${donorToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(2);
    const critical = res.body.find((n: any) => n.requestId._id === requestId);
    expect(critical).toBeDefined();
    notificationId = critical._id;
    // FR-M3: notification carries hospital + request info, never patient data
    expect(critical.requestId.hospitalId.hospitalName).toBe('Test General Hospital');
  });

  // ---------- TC-I5: pledge & contact reveal ----------
  it('TC-I5a before pledge, hospital sees no donor contact', async () => {
    const res = await request(http).get(`/requests/${requestId}`).set('Authorization', `Bearer ${hospitalToken}`);
    expect(res.status).toBe(200);
    expect(res.body.pledges).toHaveLength(0);
  });

  it('TC-I5b donor pledges', async () => {
    const res = await request(http)
      .patch(`/notifications/${notificationId}/respond`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ action: 'PLEDGE' });
    expect(res.status).toBe(200);
  });

  it('TC-I5c pledge is idempotent-guarded (second respond rejected)', async () => {
    const res = await request(http)
      .patch(`/notifications/${notificationId}/respond`)
      .set('Authorization', `Bearer ${donorToken}`)
      .send({ action: 'DECLINE' });
    expect(res.status).toBe(400);
  });

  it('TC-I5d after pledge, hospital sees donor name + phone; request is PARTIALLY_PLEDGED', async () => {
    const res = await request(http).get(`/requests/${requestId}`).set('Authorization', `Bearer ${hospitalToken}`);
    expect(res.body.status).toBe('PARTIALLY_PLEDGED');
    expect(res.body.pledges).toHaveLength(1);
    expect(res.body.pledges[0].donor.phone).toBe('0244000001');
  });

  // ---------- TC-I6: fulfilment & rest period ----------
  it('TC-I6a fulfil records donation and starts the 90-day rest period', async () => {
    const res = await request(http)
      .patch(`/requests/${requestId}/fulfil`)
      .set('Authorization', `Bearer ${hospitalToken}`)
      .send({ donatedDonorIds: [donorId] });
    expect(res.status).toBe(200);

    const me = await request(http).get('/users/me').set('Authorization', `Bearer ${donorToken}`);
    expect(me.body.eligibility.eligible).toBe(false);
    expect(me.body.eligibility.reason).toBe('RESTING');
  });

  it('TC-I6b resting donor is excluded from new matching', async () => {
    const res = await request(http)
      .post('/requests')
      .set('Authorization', `Bearer ${hospitalToken}`)
      .send({ bloodTypeNeeded: 'O-', units: 1, urgency: 'CRITICAL', neededBy: '2027-01-01' });
    expect(res.status).toBe(201);
    expect(res.body.matchCount).toBe(0); // the only O- donor is now resting
  });

  it('TC-I6c donation appears in donor history', async () => {
    const res = await request(http).get('/users/me/donations').set('Authorization', `Bearer ${donorToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].hospitalId.hospitalName).toBe('Test General Hospital');
  });

  // ---------- TC-I7: admin stats ----------
  it('TC-I7 admin stats reflect the activity', async () => {
    const res = await request(http).get('/admin/stats').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.donors).toBe(1);
    expect(res.body.hospitals).toBe(1);
    expect(res.body.totalDonations).toBe(1);
    expect(res.body.donorsByBloodType['O-']).toBe(1);
  });

  // ---------- TC-I8: health ----------
  it('TC-I8 health endpoint reports connected database', async () => {
    const res = await request(http).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.database).toBe('connected');
  });
});
