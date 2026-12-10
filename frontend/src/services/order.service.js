import api from './api';

export async function checkoutOrder(payload) {
  const response = await api.post('/orders', payload);
  return response.data;
}

export async function fetchMyOrders(params = {}) {
  const response = await api.get('/orders/my', { params });
  return response.data;
}

export async function fetchRestaurantOrders(params = {}) {
  const response = await api.get('/orders/restaurant', { params });
  return response.data;
}

export async function fetchOrderById(id) {
  const response = await api.get(`/orders/${id}`);
  return response.data;
}

export async function updateOrderStatus(id, status) {
  const response = await api.patch(`/orders/${id}/status`, { status });
  return response.data;
}

export async function cancelOrderRequest(id) {
  const response = await api.post(`/orders/${id}/cancel`);
  return response.data;
}
