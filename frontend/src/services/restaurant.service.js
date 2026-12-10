import api from './api';

export async function fetchRestaurants(params = {}) {
  const response = await api.get('/restaurants', { params });
  return response.data;
}

export async function fetchMyRestaurants(params = {}) {
  const response = await api.get('/restaurants/my', { params });
  return response.data;
}

export async function fetchRestaurantById(id) {
  const response = await api.get(`/restaurants/${id}`);
  return response.data;
}

export async function createRestaurant(payload) {
  const response = await api.post('/restaurants', payload);
  return response.data;
}

export async function updateRestaurant(id, payload) {
  const response = await api.put(`/restaurants/${id}`, payload);
  return response.data;
}

export async function deleteRestaurant(id) {
  const response = await api.delete(`/restaurants/${id}`);
  return response.data;
}
