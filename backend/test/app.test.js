const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const { app } = require('../server');
const bcrypt = require('bcrypt');
const {
  calculateConsultationFee,
} = require('../controllers/appointmentController');
const validateAppointment = require('../middleware/validateAppointment');
const { doctorCache } = require('../services/cacheService');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  });
});

test('health endpoint reports API status without claiming a database connection', async () => {
  const response = await fetch(`${baseUrl}/api/v1/health`);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.databaseConnected, false);
});

test('public registration rejects attempts to self-assign a doctor role', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Clinic User',
      email: 'doctor@example.com',
      password: 'password123',
      role: 'doctor',
    }),
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /only available for patient accounts/i);
});

test('login rejects missing fields in an empty JSON object', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /email and password are required/i);
});

test('malformed JSON receives a 400 response', async () => {
  const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{',
  });
  const body = await response.json();

  assert.equal(response.status, 400);
  assert.match(body.message, /invalid JSON/i);
});

test('unknown API routes return 404', async () => {
  const response = await fetch(`${baseUrl}/api/v1/missing`);
  assert.equal(response.status, 404);
});

test('consultation fees use the required percentages and rupee rounding', () => {
  assert.equal(calculateConsultationFee(1000, 'in-person'), 1000);
  assert.equal(calculateConsultationFee(1001, 'video'), 801);
});

test('bcrypt stores a hash that verifies the original password', async () => {
  const password = 'medislot-test-password';
  const hash = await bcrypt.hash(password, 4);

  assert.notEqual(hash, password);
  assert.equal(await bcrypt.compare(password, hash), true);
});

test('doctor cache uses a 60-second TTL', () => {
  assert.equal(doctorCache.options.stdTTL, 60);
});

test('appointment validation rejects impossible dates and accepts valid future dates', () => {
  const validateDate = (date) => {
    let responseStatus;
    let responseBody;
    let nextCalled = false;
    const req = {
      body: {
        doctorId: '507f1f77bcf86cd799439011',
        date,
        slot: '09:00',
        consultationType: 'video',
      },
    };
    const res = {
      status(code) {
        responseStatus = code;
        return this;
      },
      json(body) {
        responseBody = body;
        return this;
      },
    };

    validateAppointment(req, res, () => {
      nextCalled = true;
    });

    return { responseStatus, responseBody, nextCalled };
  };

  const impossibleDate = validateDate('2099-02-31');
  assert.equal(impossibleDate.responseStatus, 400);
  assert.match(impossibleDate.responseBody.message, /valid calendar date/i);

  const validDate = validateDate('2099-02-28');
  assert.equal(validDate.nextCalled, true);
});
