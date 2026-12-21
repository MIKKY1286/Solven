process.env.NODE_ENV = 'test';
process.env.PAYSTACK_WEBHOOK_SECRET = 'test_webhook_secret_key';
process.env.FRONTEND_URL = 'http://localhost:5173';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../app');
const { setTestTokenVerifier } = require('../middleware/authMiddleware');
const {
  User,
  Programme,
  LearningModule,
  Cohort,
  Payment,
  Setting,
} = require('../models');
const { ROLES, APPLICATION_STATUSES, PAYMENT_STATUSES } = require('../utils/constants');

let mongoServer;

// Token map for mocked Firebase ID token verification in test mode ONLY
const tokenMap = {
  'token-superadmin': { uid: 'uid-superadmin', email: 'superadmin@solvenn.academy', name: 'Super Admin' },
  'token-admin-limited': { uid: 'uid-admin-limited', email: 'ops@solvenn.academy', name: 'Ops Admin' },
  'token-instructor': { uid: 'uid-instructor', email: 'instructor@solvenn.academy', name: 'Ada Instructor' },
  'token-instructor-other': { uid: 'uid-instructor-other', email: 'other.inst@solvenn.academy', name: 'Other Instructor' },
  'token-student': { uid: 'uid-student', email: 'student@solvenn.academy', name: 'Tunde Student' },
};

describe('SOLVENN Backend End-to-End Integration Suite', () => {
  let superAdmin;
  let limitedAdmin;
  let instructor;
  let otherInstructor;
  let programme;
  let module1;
  let cohort;
  let applicationId;
  let enrollmentId;
  let classSessionId;
  let assignmentId;
  let submissionId;
  let certificateId;

  before(async () => {
    if (process.env.TEST_MONGODB_URI) {
      await mongoose.connect(process.env.TEST_MONGODB_URI);
      await mongoose.connection.db.dropDatabase();
    } else {
      mongoServer = await MongoMemoryServer.create();
      await mongoose.connect(mongoServer.getUri());
    }

    setTestTokenVerifier(async (token) => {
      if (!tokenMap[token]) throw new Error('Invalid token');
      return tokenMap[token];
    });

    await Setting.create({
      key: 'platform',
      certificateEligibility: {
        minAttendancePercentage: 50,
        minProgressPercentage: 50,
        minAverageGrade: 50,
        requireFullPayment: true,
      },
    });

    superAdmin = await User.create({
      firebaseUid: 'uid-superadmin',
      email: 'superadmin@solvenn.academy',
      fullName: 'Super Admin',
      role: ROLES.SUPER_ADMIN,
      status: 'active',
    });

    limitedAdmin = await User.create({
      firebaseUid: 'uid-admin-limited',
      email: 'ops@solvenn.academy',
      fullName: 'Ops Admin',
      role: ROLES.ADMIN,
      permissions: ['manage_applications'],
      status: 'active',
    });

    instructor = await User.create({
      firebaseUid: 'uid-instructor',
      email: 'instructor@solvenn.academy',
      fullName: 'Ada Instructor',
      role: ROLES.INSTRUCTOR,
      status: 'active',
    });

    otherInstructor = await User.create({
      firebaseUid: 'uid-instructor-other',
      email: 'other.inst@solvenn.academy',
      fullName: 'Other Instructor',
      role: ROLES.INSTRUCTOR,
      status: 'active',
    });
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  it('WORKFLOW D: Super Admin creates Programme, Module, Cohort and enforces Admin RBAC', async () => {
    // 1. Limited admin cannot create programmes (lacks manage_programmes)
    const forbiddenProg = await request(app)
      .post('/api/programmes')
      .set('Authorization', 'Bearer token-admin-limited')
      .send({
        title: 'Unauthorized Prog',
        shortDescription: 'Short',
        description: 'Desc',
        durationWeeks: 12,
        durationLabel: '12 Weeks',
        fee: 100000,
      });
    assert.equal(forbiddenProg.status, 403);

    // 2. Super Admin creates Frontend Development programme
    const progRes = await request(app)
      .post('/api/programmes')
      .set('Authorization', 'Bearer token-superadmin')
      .send({
        title: 'Frontend Development',
        shortDescription: 'Learn modern frontend engineering.',
        description: 'Full practical training in React, Tailwind CSS, and APIs.',
        durationWeeks: 16,
        durationLabel: '16 Weeks',
        fee: 250000,
        currency: 'NGN',
        technologies: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Tailwind CSS'],
        outcomes: ['Build production React applications'],
        modules: [
          { order: 1, title: 'Introduction to Web Development', summary: 'Foundations' },
          { order: 2, title: 'React Development', summary: 'Modern UI architecture' },
        ],
      });
    assert.equal(progRes.status, 201);
    programme = progRes.body.data;
    module1 = programme.modules[0];

    // 3. Super Admin creates Cohort and assigns instructor
    const now = Date.now();
    const cohortRes = await request(app)
      .post('/api/cohorts')
      .set('Authorization', 'Bearer token-superadmin')
      .send({
        name: 'Frontend Cohort 01',
        code: 'SOL-FE-01',
        programme: programme._id,
        startDate: new Date(now + 86400000 * 10).toISOString(),
        endDate: new Date(now + 86400000 * 120).toISOString(),
        registrationDeadline: new Date(now + 86400000 * 5).toISOString(),
        capacity: 30,
        instructors: [instructor._id],
        status: 'upcoming',
      });
    assert.equal(cohortRes.status, 201);
    cohort = cohortRes.body.data;

    // 4. Limited admin cannot list administrators (Super Admin ONLY)
    const adminListForbidden = await request(app)
      .get('/api/users/administrators')
      .set('Authorization', 'Bearer token-admin-limited');
    assert.equal(adminListForbidden.status, 403);

    // 5. Public home endpoint exposes published programme & open cohort
    const publicHome = await request(app).get('/api/public/home');
    assert.equal(publicHome.status, 200);
    assert.equal(publicHome.body.data.programmes.length, 1);
    assert.equal(publicHome.body.data.cohorts.length, 1);
  });

  it('WORKFLOW A: Student syncs, applies, pays via verified webhook (NOT auto-approved), then Admin approves', async () => {
    // 1. Student syncs (attempting role escalation via body must be ignored!)
    const syncRes = await request(app)
      .post('/api/auth/sync')
      .set('Authorization', 'Bearer token-student')
      .send({ fullName: 'Tunde Student', phone: '+2348012345678', role: 'super_admin' });
    assert.equal(syncRes.status, 200);
    assert.equal(syncRes.body.data.user.role, ROLES.STUDENT);
    assert.equal(syncRes.body.data.hasApprovedEnrollment, false);

    // 2. Profile update cannot escalate role
    const profRes = await request(app)
      .patch('/api/auth/profile')
      .set('Authorization', 'Bearer token-student')
      .send({ fullName: 'Tunde Adeyemi', role: 'super_admin', permissions: ['manage_settings'] });
    assert.equal(profRes.status, 200);
    assert.equal(profRes.body.data.user.role, ROLES.STUDENT);

    // 3. Unapproved student is blocked from learning endpoints
    const blockedClasses = await request(app)
      .get('/api/classes')
      .set('Authorization', 'Bearer token-student');
    assert.equal(blockedClasses.status, 403);
    assert.equal(blockedClasses.body.code, 'ADMISSION_PENDING');

    // 4. Student submits application
    const appRes = await request(app)
      .post('/api/applications')
      .set('Authorization', 'Bearer token-student')
      .send({
        fullName: 'Tunde Adeyemi',
        phone: '+2348012345678',
        programmeId: programme._id,
        cohortId: cohort._id,
        paymentPlan: 'full',
      });
    assert.equal(appRes.status, 201);
    applicationId = appRes.body.data._id;
    assert.equal(appRes.body.data.status, APPLICATION_STATUSES.PENDING_PAYMENT);

    // 5. Create pending Payment record and verify via HMAC-SHA512 Paystack webhook
    const studentUser = await User.findOne({ firebaseUid: 'uid-student' });
    const paymentRef = 'SOLPAY-TEST-001';
    await Payment.create({
      reference: paymentRef,
      user: studentUser._id,
      application: applicationId,
      programme: programme._id,
      cohort: cohort._id,
      amount: 250000,
      currency: 'NGN',
      paymentType: 'full',
      status: PAYMENT_STATUSES.PENDING,
    });

    const webhookPayload = JSON.stringify({
      event: 'charge.success',
      data: {
        id: 999888,
        reference: paymentRef,
        amount: 250000 * 100,
        channel: 'card',
        paid_at: new Date().toISOString(),
      },
    });
    const signature = crypto
      .createHmac('sha512', process.env.PAYSTACK_WEBHOOK_SECRET)
      .update(webhookPayload)
      .digest('hex');

    // Invalid signature must be rejected
    const badWebhook = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-paystack-signature', 'invalid_sig')
      .send(webhookPayload);
    assert.equal(badWebhook.status, 401);

    // Valid signature confirms payment
    const goodWebhook = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-paystack-signature', signature)
      .send(webhookPayload);
    assert.equal(goodWebhook.status, 200);

    // Duplicate webhook must be idempotent (amountPaid must not double!)
    const dupWebhook = await request(app)
      .post('/api/payments/webhook')
      .set('Content-Type', 'application/json')
      .set('x-paystack-signature', signature)
      .send(webhookPayload);
    assert.equal(dupWebhook.status, 200);

    // Verify application is PAYMENT_CONFIRMED and STILL NOT APPROVED
    const myApps = await request(app)
      .get('/api/applications/me')
      .set('Authorization', 'Bearer token-student');
    assert.equal(myApps.body.data[0].status, APPLICATION_STATUSES.PAYMENT_CONFIRMED);
    assert.equal(myApps.body.data[0].amountPaid, 250000);

    // Student still blocked until Admin approves
    const stillBlocked = await request(app)
      .get('/api/classes')
      .set('Authorization', 'Bearer token-student');
    assert.equal(stillBlocked.status, 403);

    // 6. Permitted Admin approves admission -> unlocks student portal
    const approveRes = await request(app)
      .post(`/api/applications/${applicationId}/approve`)
      .set('Authorization', 'Bearer token-admin-limited')
      .send({ note: 'Verified payment and credentials.' });
    assert.equal(approveRes.status, 200);
    enrollmentId = approveRes.body.data.enrollment._id;

    const meAfterApproval = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer token-student');
    assert.equal(meAfterApproval.body.data.hasApprovedEnrollment, true);
  });

  it('WORKFLOW B: Instructor manages assigned cohort; unassigned instructor is blocked', async () => {
    // 1. Unassigned instructor blocked from scheduling class for this cohort
    const blockedClassCreate = await request(app)
      .post('/api/classes')
      .set('Authorization', 'Bearer token-instructor-other')
      .send({
        title: 'Unauthorized Class',
        cohortId: cohort._id,
        scheduledDate: new Date(Date.now() + 86400000).toISOString(),
        startTime: '19:00',
        durationMinutes: 90,
        meetLink: 'https://meet.google.com/abc-defg-hij',
      });
    assert.equal(blockedClassCreate.status, 403);

    // 2. Assigned instructor schedules class with Google Meet link
    const classRes = await request(app)
      .post('/api/classes')
      .set('Authorization', 'Bearer token-instructor')
      .send({
        title: 'Week 1: Modern Web Architecture',
        description: 'Live interactive architecture session',
        cohortId: cohort._id,
        scheduledDate: new Date(Date.now() + 86400000).toISOString(),
        startTime: '19:00 WAT',
        durationMinutes: 90,
        meetLink: 'https://meet.google.com/sol-ven-live',
      });
    assert.equal(classRes.status, 201);
    classSessionId = classRes.body.data._id;

    // 3. Assigned instructor adds external learning material
    const matRes = await request(app)
      .post('/api/materials')
      .set('Authorization', 'Bearer token-instructor')
      .send({
        title: 'MDN HTML5 Reference Guide',
        description: 'Official web standards reading',
        cohortId: cohort._id,
        resourceType: 'link',
        externalUrl: 'https://developer.mozilla.org/en-US/docs/Web/HTML',
      });
    assert.equal(matRes.status, 201);

    // 4. Assigned instructor creates assignment
    const assignRes = await request(app)
      .post('/api/assignments')
      .set('Authorization', 'Bearer token-instructor')
      .send({
        title: 'Build Semantic Landing Page',
        instructions: 'Create a responsive semantic HTML5 & Tailwind CSS landing page.',
        cohortId: cohort._id,
        dueDate: new Date(Date.now() + 86400000 * 7).toISOString(),
        maxScore: 100,
      });
    assert.equal(assignRes.status, 201);
    assignmentId = assignRes.body.data._id;

    // 5. Assigned instructor marks attendance twice (upsert prevents duplicates!)
    const studentUser = await User.findOne({ firebaseUid: 'uid-student' });
    const att1 = await request(app)
      .post('/api/attendance/mark')
      .set('Authorization', 'Bearer token-instructor')
      .send({
        classSessionId,
        records: [{ studentId: String(studentUser._id), status: 'present', remarks: 'Active participation' }],
      });
    assert.equal(att1.status, 200);

    const att2 = await request(app)
      .post('/api/attendance/mark')
      .set('Authorization', 'Bearer token-instructor')
      .send({
        classSessionId,
        records: [{ studentId: String(studentUser._id), status: 'present', remarks: 'Updated remark' }],
      });
    assert.equal(att2.status, 200);
    assert.equal(att2.body.data.length, 1);
  });

  it('WORKFLOW C: Approved student learns, submits assignment, receives grade, earns verifiable PDF certificate', async () => {
    // 1. Student accesses upcoming classes with Meet link
    const classesRes = await request(app)
      .get('/api/classes')
      .set('Authorization', 'Bearer token-student');
    assert.equal(classesRes.status, 200);
    assert.equal(classesRes.body.data.length, 1);
    assert.equal(classesRes.body.data[0].meetLink, 'https://meet.google.com/sol-ven-live');

    // 2. Student updates module progress (1 of 2 modules = 50%)
    const progUpdate = await request(app)
      .patch(`/api/enrollments/${enrollmentId}/progress`)
      .set('Authorization', 'Bearer token-student')
      .send({ moduleId: module1._id });
    assert.equal(progUpdate.status, 200);
    assert.equal(progUpdate.body.data.progressPercentage, 50);

    // 3. Student submits assignment link
    const subRes = await request(app)
      .post('/api/submissions')
      .set('Authorization', 'Bearer token-student')
      .send({
        assignmentId,
        externalLink: 'https://github.com/tunde/solven-landing',
        studentNotes: 'Deployed and tested across mobile and desktop.',
      });
    assert.equal(subRes.status, 201);
    submissionId = subRes.body.data._id;

    // 4. Instructor grades submission
    const gradeRes = await request(app)
      .patch(`/api/submissions/${submissionId}/grade`)
      .set('Authorization', 'Bearer token-instructor')
      .send({ grade: 92, feedback: 'Clean semantic structure and great responsiveness.' });
    assert.equal(gradeRes.status, 200);
    assert.equal(gradeRes.body.data.status, 'graded');
    assert.equal(gradeRes.body.data.grade, 92);

    // 5. Student checks attendance history
    const myAtt = await request(app)
      .get('/api/attendance/me')
      .set('Authorization', 'Bearer token-student');
    assert.equal(myAtt.status, 200);
    assert.equal(myAtt.body.data.summary.attendancePercentage, 100);

    // 6. Super Admin issues certificate -> public verification & PDF download work
    const certRes = await request(app)
      .post('/api/certificates/issue')
      .set('Authorization', 'Bearer token-superadmin')
      .send({ enrollmentId });
    assert.equal(certRes.status, 201);
    certificateId = certRes.body.data.certificateId;

    const verifyRes = await request(app).get(`/api/certificates/verify/${certificateId}`);
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.data.valid, true);
    assert.equal(verifyRes.body.data.studentName, 'Tunde Adeyemi');

    const pdfRes = await request(app).get(`/api/certificates/download/${certificateId}`);
    assert.equal(pdfRes.status, 200);
    assert.match(pdfRes.headers['content-type'], /application\/pdf/);

    // 7. Super Admin overview reports return live aggregated metrics
    const reportRes = await request(app)
      .get('/api/reports/overview')
      .set('Authorization', 'Bearer token-superadmin');
    assert.equal(reportRes.status, 200);
    assert.equal(reportRes.body.data.kpis.totalStudents, 1);
    assert.equal(reportRes.body.data.kpis.totalRevenue, 250000);
  });
});
