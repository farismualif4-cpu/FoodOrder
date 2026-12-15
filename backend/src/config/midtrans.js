const crypto = require('crypto');
const env = require('./env');
const AppError = require('../utils/AppError');

function getMidtransBaseUrl() {
  return env.MIDTRANS_IS_PRODUCTION
    ? 'https://api.midtrans.com'
    : 'https://api.sandbox.midtrans.com';
}

function getServerKey() {
  return (process.env.MIDTRANS_SERVER_KEY ?? env.MIDTRANS_SERVER_KEY ?? '').trim();
}

function isMidtransConfigured() {
  return Boolean(getServerKey());
}

function buildAuthHeader(serverKey) {
  return `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`;
}

async function createQrisCharge({
  orderId,
  grossAmount,
  customerDetails,
  itemDetails,
}) {
  const serverKey = getServerKey();
  if (!serverKey) {
    throw new AppError(
      'Midtrans Sandbox credentials are not configured on the server',
      503,
      'MIDTRANS_NOT_CONFIGURED'
    );
  }

  const payload = {
    payment_type: 'qris',
    transaction_details: {
      order_id: orderId,
      gross_amount: Math.round(Number(grossAmount)),
    },
    qris: {
      acquirer: 'gopay',
    },
    ...(customerDetails ? { customer_details: customerDetails } : {}),
    ...(itemDetails ? { item_details: itemDetails } : {}),
  };

  const response = await fetch(`${getMidtransBaseUrl()}/v2/charge`, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: buildAuthHeader(serverKey),
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  const statusCodeNum = Number(data?.status_code || response.status);

  if (!response.ok || statusCodeNum >= 400) {
    throw new AppError(
      data?.status_message || 'Failed to create Midtrans QRIS transaction',
      502,
      'MIDTRANS_CHARGE_FAILED',
      data?.validation_messages || null
    );
  }

  return data;
}

async function getTransactionStatus(providerOrderId) {
  const serverKey = getServerKey();
  if (!serverKey) {
    throw new AppError(
      'Midtrans Sandbox credentials are not configured on the server',
      503,
      'MIDTRANS_NOT_CONFIGURED'
    );
  }

  const response = await fetch(
    `${getMidtransBaseUrl()}/v2/${encodeURIComponent(providerOrderId)}/status`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        Authorization: buildAuthHeader(serverKey),
      },
    }
  );

  const data = await response.json().catch(() => ({}));
  const statusCodeNum = Number(data?.status_code || response.status);

  if (!response.ok || statusCodeNum >= 400) {
    throw new AppError(
      data?.status_message || 'Failed to query Midtrans transaction status',
      502,
      'MIDTRANS_STATUS_FAILED'
    );
  }

  return data;
}

function verifyNotificationSignature({
  orderId,
  statusCode,
  grossAmount,
  signatureKey,
}) {
  const serverKey = getServerKey();
  if (!serverKey || !signatureKey) {
    return false;
  }

  const raw = `${orderId}${statusCode}${grossAmount}${serverKey}`;
  const expected = crypto.createHash('sha512').update(raw).digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(String(signatureKey).trim().toLowerCase(), 'utf8');

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

module.exports = {
  getMidtransBaseUrl,
  isMidtransConfigured,
  createQrisCharge,
  getTransactionStatus,
  verifyNotificationSignature,
};
