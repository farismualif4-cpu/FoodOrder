import api from './api';

export async function fetchCart() {
  const response = await api.get('/cart');
  return response.data;
}

export async function addCartItem(payload) {
  const response = await api.post('/cart/items', payload);
  return response.data;
}

export async function updateCartItem(itemId, quantity) {
  const response = await api.patch(`/cart/items/${itemId}`, { quantity });
  return response.data;
}

export async function removeCartItem(itemId) {
  const response = await api.delete(`/cart/items/${itemId}`);
  return response.data;
}

export async function clearCartRequest() {
  const response = await api.delete('/cart');
  return response.data;
}
