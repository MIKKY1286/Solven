process.env.NODE_ENV = 'test';
process.env.PAYSTACK_WEBHOOK_SECRET = 'solven_test_secret_123';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { Writable } = require('stream');
const request = require('supertest');

const app = require('../app');
const paystackService = require('../services/paystackService');
const { isValidMeetUrl } = require('../services/calendarService');
const { toCsv } = require('../utils/csv');
const { generateCertificatePdfStream } = require('../services/certificatePdfService');
const { requireRole, requirePermission } = require('../middleware/authMiddleware');
const { ROLES } = require('../utils/constants');

describe('SOLVENN Backend Unit & Security Verification', () => {
  it('GET /api/health returns operational status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.status, 'ok');
  });

  it('Protected routes reject unauthenticated requests with 401', async () => {
    const endpoints = [
      '/api/auth/me',
      '/api/users/students',
      '/api/users/administrators',
      '/api/applications',
      '/api/classes',
      '/api/reports/overview',
    ];
    for (const ep of endpoints) {
      const res = await request(app).get(ep);
      assert.equal(res.status, 401, `Expected 401 on ${ep}`);
    }
  });

  it('Paystack HMAC-SHA512 webhook rejects invalid signatures and validates authentic signatures', async () => {
    const payload = Buffer.from(JSON.stringify({ event: 'charge.success', data: { reference: 'REF-1' } }));
    const validSig = crypto
      .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex');

    assert.equal(paystackService.verifyWebhookSignature(payload, validSig), true);
    assert.equal(paystackService.verifyWebhookSignature(payload, 'bad_signature'), false);

    const httpRes = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-paystack-signature', 'invalid_signature')
      .send(payload.toString());
    assert.equal(httpRes.status, 401);
  });

  it('RBAC middleware enforces role and granular admin permissions strictly', () => {
    const superAdminOnly = requireRole(ROLES.SUPER_ADMIN);
    let errCaptured = null;
    superAdminOnly({ user: { role: ROLES.ADMIN } }, {}, (err) => {
      errCaptured = err;
    });
    assert.equal(errCaptured?.statusCode, 403);

    const permGuard = requirePermission('manage_payments');
    let deniedErr = null;
    permGuard({ user: { role: ROLES.ADMIN, permissions: ['manage_applications'] } }, {}, (err) => {
      deniedErr = err;
    });
    assert.equal(deniedErr?.statusCode, 403);

    let allowedErr = 'not_called';
    permGuard({ user: { role: ROLES.ADMIN, permissions: ['manage_payments'] } }, {}, (err) => {
      allowedErr = err;
    });
    assert.equal(allowedErr, undefined);

    let superAllowedErr = 'not_called';
    permGuard({ user: { role: ROLES.SUPER_ADMIN, permissions: [] } }, {}, (err) => {
      superAllowedErr = err;
    });
    assert.equal(superAllowedErr, undefined);
  });

  it('Google Meet URL validator and CSV exporter work accurately', () => {
    assert.equal(isValidMeetUrl('https://meet.google.com/abc-defg-hij'), true);
    assert.equal(isValidMeetUrl('not-a-url'), false);

    const csv = toCsv(
      [{ name: 'Ada, Jr.', amount: 250000 }],
      [
        { label: 'Name', key: 'name' },
        { label: 'Amount', key: 'amount' },
      ]
    );
    assert.equal(csv, 'Name,Amount\n"Ada, Jr.",250000');
  });

  it('Certificate PDF generator streams valid PDF binary output', async () => {
    const chunks = [];
    const mockRes = new Writable({
      write(chunk, encoding, callback) {
        chunks.push(chunk);
        callback();
      },
    });
    mockRes.headers = {};
    mockRes.setHeader = (k, v) => {
      mockRes.headers[k] = v;
    };

    await new Promise((resolve, reject) => {
      mockRes.on('finish', resolve);
      mockRes.on('error', reject);
      generateCertificatePdfStream(
        {
          certificateId: 'SOL-CERT-2026-TEST01',
          studentName: 'Chinedu Okafor',
          programmeName: 'Frontend Development',
          cohortName: 'Frontend Cohort 01',
          completionDate: new Date(),
          verificationUrl: 'https://solvenn.academy/verify/SOL-CERT-2026-TEST01',
        },
        mockRes
      );
    });

    const buf = Buffer.concat(chunks);
    assert.equal(mockRes.headers['Content-Type'], 'application/pdf');
    assert.equal(buf.slice(0, 5).toString('utf8'), '%PDF-');
    assert.ok(buf.length > 1000);
  });

  it('Zod validation rejects invalid contact form submissions with 400', async () => {
    const res = await request(app).post('/api/public/contact').send({
      fullName: 'A',
      email: 'not-an-email',
      subject: 'Hi',
      message: 'short',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.code, 'VALIDATION_ERROR');
  });
});
