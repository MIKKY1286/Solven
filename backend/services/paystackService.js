const crypto = require('crypto');
const axios = require('axios');
const env = require('../config/env');
const { AppError } = require('../utils/apiResponse');

const PAYSTACK_BASE_URL = 'https://api.paystack.co';

function isPaystackConfigured() {
  return Boolean(env.paystackSecretKey && !env.paystackSecretKey.includes('your_paystack'));
}

function getHeaders() {
  if (!isPaystackConfigured()) {
    throw new AppError(
      'Paystack is not configured. Please set PAYSTACK_SECRET_KEY in backend environment variables.',
      503,
      'PAYSTACK_NOT_CONFIGURED'
    );
  }
  return {
    Authorization: `Bearer ${env.paystackSecretKey}`,
    'Content-Type': 'application/json',
  };
}

async function initializeTransaction({ email, amountNaira, reference, callbackUrl, metadata = {}, currency = 'NGN' }) {
  const payload = {
    email,
    amount: Math.round(Number(amountNaira) * 100), // subunits (kobo/cents)
    reference,
    currency,
    callback_url: callbackUrl,
    metadata,
  };

  const response = await axios.post(`${PAYSTACK_BASE_URL}/transaction/initialize`, payload, {
    headers: getHeaders(),
    timeout: 15000,
  });

  if (!response.data?.status) {
    throw new AppError(response.data?.message || 'Failed to initialize Paystack transaction', 502);
  }

  return response.data.data;
}

async function verifyTransaction(reference) {
  const response = await axios.get(
    `${PAYSTACK_BASE_URL}/transaction/verify/${encodeURIComponent(reference)}`,
    {
      headers: getHeaders(),
      timeout: 15000,
    }
  );

  if (!response.data?.status) {
    throw new AppError(response.data?.message || 'Failed to verify Paystack transaction', 502);
  }

  return response.data.data;
}

function verifyWebhookSignature(rawBodyBuffer, signatureHeader) {
  if (!env.paystackWebhookSecret || !signatureHeader || !rawBodyBuffer) {
    return false;
  }
  const hash = crypto
    .createHmac('sha512', env.paystackWebhookSecret)
    .update(rawBodyBuffer)
    .digest('hex');

  const sigBuf = Buffer.from(signatureHeader, 'utf8');
  const hashBuf = Buffer.from(hash, 'utf8');
  if (sigBuf.length !== hashBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, hashBuf);
}

module.exports = {
  isPaystackConfigured,
  initializeTransaction,
  verifyTransaction,
  verifyWebhookSignature,
};
