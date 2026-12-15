import api from './api';

export async function simulatePaymentRequest(payload) {
  const response = await api.post('/payments/simulate', payload);
  return response.data;
}

export async function createQrisPaymentRequest(orderId) {
  const response = await api.post('/payments/qris', { orderId });
  return response.data;
}

export async function checkPaymentStatusRequest(paymentId) {
  const response = await api.get(`/payments/${paymentId}/status`);
  return response.data;
}

export async function fetchMyPayments(params = {}) {
  const response = await api.get('/payments/my', { params });
  return response.data;
}

export async function fetchPaymentById(id) {
  const response = await api.get(`/payments/${id}`);
  return response.data;
}

export async function fetchAllPayments(params = {}) {
  const response = await api.get('/payments', { params });
  return response.data;
}
