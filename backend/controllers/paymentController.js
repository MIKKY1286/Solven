const crypto = require('crypto');
const { Payment, Application, Programme, Cohort } = require('../models');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess, AppError } = require('../utils/apiResponse');
const { APPLICATION_STATUSES, PAYMENT_STATUSES, PAYMENT_TYPES, ROLES } = require('../utils/constants');
const paystackService = require('../services/paystackService');
const { emailTemplates } = require('../services/emailService');
const { createNotification, notifyAdmins } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');
const { toCsv } = require('../utils/csv');

function generatePaymentReference() {
  return `SOLPAY-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function generateReceiptNumber() {
  const year = new Date().getFullYear();
  return `RCPT-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

/**
 * Computes authoritative payable amount strictly on the backend from Programme/Cohort settings.
 * Never trusts amounts sent from the frontend.
 */
function calculatePayableAmount({ application, programme, cohort, paymentType }) {
  const fullFee = cohort.feeOverride != null ? cohort.feeOverride : programme.fee;
  const remaining = Math.max(0, fullFee - (application.amountPaid || 0));

  if (remaining <= 0) {
    throw new AppError('Tuition for this application has already been paid in full.', 409);
  }

  if (paymentType === PAYMENT_TYPES.DEPOSIT) {
    if (!programme.paymentOptions?.allowDeposit) {
      throw new AppError('Deposit payment is not enabled for this programme.', 400);
    }
    const deposit =
      cohort.depositOverride != null
        ? cohort.depositOverride
        : programme.paymentOptions.depositAmount || Math.round(fullFee * 0.5);
    return Math.min(remaining, Math.max(100, deposit));
  }

  if (paymentType === PAYMENT_TYPES.INSTALMENT) {
    if (!programme.paymentOptions?.allowInstalments) {
      throw new AppError('Instalment payments are not enabled for this programme.', 400);
    }
    const count = Math.max(2, programme.paymentOptions.instalmentCount || 2);
    const instalmentAmount = Math.ceil(fullFee / count);
    return Math.min(remaining, instalmentAmount);
  }

  return remaining;
}

/**
 * Shared idempotent payment finalization logic used by both /verify and /webhook.
 * Prevents duplicate payment processing and keeps payment confirmation SEPARATE from admission approval.
 */
async function finalizeConfirmedPayment(payment, paystackData = {}) {
  // Idempotency guard: do not re-process an already succeeded payment
  if (payment.status === PAYMENT_STATUSES.SUCCESS) {
    return { payment, alreadyProcessed: true };
  }

  const paidAmountNaira =
    typeof paystackData.amount === 'number' ? paystackData.amount / 100 : payment.amount;

  // Guard against underpayment tampering
  if (paidAmountNaira < payment.amount) {
    throw new AppError('Verified Paystack amount is less than expected payment amount.', 400);
  }

  payment.status = PAYMENT_STATUSES.SUCCESS;
  payment.verifiedServerSide = true;
  payment.channel = paystackData.channel || payment.channel || 'card';
  payment.paystackTransactionId = String(paystackData.id || '');
  payment.paystackMetadata = paystackData;
  payment.paidAt = paystackData.paid_at ? new Date(paystackData.paid_at) : new Date();
  if (!payment.receiptNumber) {
    payment.receiptNumber = generateReceiptNumber();
  }
  await payment.save();

  const application = await Application.findById(payment.application).populate('programme', 'title');
  if (application) {
    application.amountPaid = (application.amountPaid || 0) + payment.amount;
    application.latestPayment = payment._id;
    application.paymentStatus =
      application.amountPaid >= application.expectedFee ? 'paid' : 'partial';

    // CRITICAL BUSINESS RULE: Payment confirmation does NOT auto-approve admission.
    if (application.status === APPLICATION_STATUSES.PENDING_PAYMENT) {
      application.status = APPLICATION_STATUSES.PAYMENT_CONFIRMED;
    }
    await application.save();

    await createNotification({
      recipient: application.applicantUser,
      title: 'Payment Confirmed',
      message: `Your payment of ${payment.currency} ${payment.amount.toLocaleString()} (Receipt ${payment.receiptNumber}) is verified. Your application is now awaiting admissions review.`,
      type: 'payment',
      link: '/student',
    });

    await notifyAdmins({
      title: 'Tuition Payment Verified',
      message: `${application.fullName} paid ${payment.currency} ${payment.amount.toLocaleString()} for ${application.programme?.title || 'SOLVENN Programme'} (Receipt ${payment.receiptNumber}). Ready for admissions review.`,
      type: 'payment',
      pathSuffix: '/payments',
      permission: 'manage_payments',
    });

    await emailTemplates.paymentConfirmation({
      to: application.email,
      fullName: application.fullName,
      reference: payment.reference,
      receiptNumber: payment.receiptNumber,
      amount: payment.amount,
      currency: payment.currency,
      programmeTitle: application.programme?.title || 'SOLVENN Programme',
    });
  }

  return { payment, alreadyProcessed: false };
}

exports.initializePayment = asyncHandler(async (req, res) => {
  const { applicationId, paymentType = PAYMENT_TYPES.FULL, callbackUrl } = req.body;
  if (!applicationId) {
    throw new AppError('Application ID is required.', 400);
  }

  const application = await Application.findOne({
    _id: applicationId,
    applicantUser: req.user._id,
  });
  if (!application) {
    throw new AppError('Application not found.', 404);
  }

  const [programme, cohort] = await Promise.all([
    Programme.findById(application.programme),
    Cohort.findById(application.cohort),
  ]);
  if (!programme || !cohort) {
    throw new AppError('Programme or cohort no longer exists.', 404);
  }

  const amount = calculatePayableAmount({ application, programme, cohort, paymentType });
  const reference = generatePaymentReference();
  const currency = programme.currency || 'NGN';
  const resolvedCallback = callbackUrl || `${env.frontendUrl}/register?payment_ref=${reference}`;

  const priorCount = await Payment.countDocuments({
    application: application._id,
    status: PAYMENT_STATUSES.SUCCESS,
  });

  const paystackInit = await paystackService.initializeTransaction({
    email: req.user.email,
    amountNaira: amount,
    reference,
    currency,
    callbackUrl: resolvedCallback,
    metadata: {
      applicationId: String(application._id),
      applicationRef: application.referenceCode,
      userId: String(req.user._id),
      programmeId: String(programme._id),
      cohortId: String(cohort._id),
      paymentType,
    },
  });

  const payment = await Payment.create({
    reference,
    user: req.user._id,
    application: application._id,
    programme: programme._id,
    cohort: cohort._id,
    amount,
    currency,
    paymentType,
    instalmentNumber: priorCount + 1,
    status: PAYMENT_STATUSES.PENDING,
    paystackAccessCode: paystackInit.access_code || '',
    paystackAuthorizationUrl: paystackInit.authorization_url || '',
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Payment initialized successfully.',
    data: {
      paymentId: payment._id,
      reference: payment.reference,
      amount: payment.amount,
      currency: payment.currency,
      authorizationUrl: paystackInit.authorization_url,
      accessCode: paystackInit.access_code,
    },
  });
});

exports.verifyPayment = asyncHandler(async (req, res) => {
  const { reference } = req.params;
  const payment = await Payment.findOne({ reference });
  if (!payment) {
    throw new AppError('Payment transaction not found.', 404);
  }

  // Only owner or admin/super_admin can trigger verification
  const isOwner = String(payment.user) === String(req.user._id);
  const isAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(req.user.role);
  if (!isOwner && !isAdmin) {
    throw new AppError('Unauthorized to verify this transaction.', 403);
  }

  if (payment.status === PAYMENT_STATUSES.SUCCESS) {
    return sendSuccess(res, {
      message: 'Payment already verified.',
      data: payment,
    });
  }

  const paystackData = await paystackService.verifyTransaction(reference);
  if (paystackData.status !== 'success') {
    payment.status = PAYMENT_STATUSES.FAILED;
    payment.paystackMetadata = paystackData;
    await payment.save();
    throw new AppError(`Paystack transaction status is "${paystackData.status}".`, 400);
  }

  const { payment: updated } = await finalizeConfirmedPayment(payment, paystackData);

  return sendSuccess(res, {
    message: 'Payment verified successfully. Your application is now pending admissions approval.',
    data: updated,
  });
});

/**
 * Paystack Webhook endpoint (requires raw request body buffer for HMAC SHA-512 check).
 */
exports.handleWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-paystack-signature'];
  const rawBody = req.rawBody;

  if (!paystackService.verifyWebhookSignature(rawBody, signature)) {
    throw new AppError('Invalid Paystack webhook signature.', 401, 'INVALID_WEBHOOK_SIGNATURE');
  }

  const event = req.body;
  if (event?.event === 'charge.success' && event.data?.reference) {
    const payment = await Payment.findOne({ reference: event.data.reference });
    if (payment) {
      await finalizeConfirmedPayment(payment, event.data);
      await logAudit({
        action: 'payment.webhook_confirmed',
        resourceType: 'Payment',
        resourceId: payment._id,
        summary: `Paystack webhook confirmed payment ${payment.reference}`,
        details: { amount: payment.amount, currency: payment.currency },
      });
    }
  } else if (event?.event === 'charge.failed' && event.data?.reference) {
    const payment = await Payment.findOne({ reference: event.data.reference });
    if (payment && payment.status === PAYMENT_STATUSES.PENDING) {
      payment.status = PAYMENT_STATUSES.FAILED;
      payment.paystackMetadata = event.data;
      await payment.save();
    }
  }

  return res.status(200).json({ received: true });
});

exports.getMyPayments = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id })
    .populate('programme', 'title')
    .populate('cohort', 'name code')
    .populate('application', 'referenceCode status')
    .sort({ createdAt: -1 })
    .lean();

  return sendSuccess(res, { data: payments });
});

exports.listPayments = asyncHandler(async (req, res) => {
  const { status, programmeId, cohortId, search = '', page = 1, limit = 25 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

  const query = {};
  if (status) query.status = status;
  if (programmeId) query.programme = programmeId;
  if (cohortId) query.cohort = cohortId;
  if (search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    query.$or = [{ reference: regex }, { receiptNumber: regex }];
  }

  const [payments, total, summaryAgg] = await Promise.all([
    Payment.find(query)
      .populate('user', 'fullName email phone')
      .populate('programme', 'title')
      .populate('cohort', 'name code')
      .populate('application', 'referenceCode status')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Payment.countDocuments(query),
    Payment.aggregate([
      {
        $group: {
          _id: '$status',
          totalAmount: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const summary = {
    totalRevenue: 0,
    successfulCount: 0,
    pendingAmount: 0,
    pendingCount: 0,
    failedCount: 0,
  };
  for (const row of summaryAgg) {
    if (row._id === PAYMENT_STATUSES.SUCCESS) {
      summary.totalRevenue = row.totalAmount;
      summary.successfulCount = row.count;
    } else if (row._id === PAYMENT_STATUSES.PENDING) {
      summary.pendingAmount = row.totalAmount;
      summary.pendingCount = row.count;
    } else if (row._id === PAYMENT_STATUSES.FAILED) {
      summary.failedCount = row.count;
    }
  }

  return sendSuccess(res, {
    data: payments,
    meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum), summary },
  });
});

exports.getPaymentReceipt = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id)
    .populate('user', 'fullName email phone')
    .populate('programme', 'title durationLabel')
    .populate('cohort', 'name code startDate')
    .populate('application', 'referenceCode status expectedFee amountPaid')
    .lean();

  if (!payment) throw new AppError('Payment record not found.', 404);

  const isOwner = String(payment.user?._id) === String(req.user._id);
  const isAdmin = [ROLES.SUPER_ADMIN, ROLES.ADMIN].includes(req.user.role);
  if (!isOwner && !isAdmin) throw new AppError('Forbidden.', 403);

  return sendSuccess(res, { data: payment });
});

exports.exportPaymentsCsv = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.programmeId) filter.programme = req.query.programmeId;

  const payments = await Payment.find(filter)
    .populate('user', 'fullName email')
    .populate('programme', 'title')
    .populate('cohort', 'name code')
    .sort({ createdAt: -1 })
    .lean();

  const csv = toCsv(payments, [
    { label: 'Reference', key: 'reference' },
    { label: 'Receipt Number', key: 'receiptNumber' },
    { label: 'Student Name', value: (r) => r.user?.fullName || '' },
    { label: 'Student Email', value: (r) => r.user?.email || '' },
    { label: 'Programme', value: (r) => r.programme?.title || '' },
    { label: 'Cohort', value: (r) => r.cohort?.name || '' },
    { label: 'Payment Type', key: 'paymentType' },
    { label: 'Amount', key: 'amount' },
    { label: 'Currency', key: 'currency' },
    { label: 'Status', key: 'status' },
    { label: 'Channel', key: 'channel' },
    { label: 'Paid At', value: (r) => (r.paidAt ? new Date(r.paidAt).toISOString() : '') },
  ]);

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="solvenn-payments.csv"');
  return res.status(200).send(csv);
});

// Export internal finalization helper for integration testing
exports._finalizeConfirmedPayment = finalizeConfirmedPayment;
