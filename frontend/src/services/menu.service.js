import api from './api';

export async function fetchMenus(params = {}) {
  const response = await api.get('/menus', { params });
  return response.data;
}

export async function fetchMyMenus(params = {}) {
  const response = await api.get('/menus/my', { params });
  return response.data;
}

export async function fetchMenuById(id) {
  const response = await api.get(`/menus/${id}`);
  return response.data;
}

export async function uploadMenuImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await api.post('/menus/upload-image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function createMenu(payload) {
  const response = await api.post('/menus', payload);
  return response.data;
}

export async function updateMenu(id, payload) {
  const response = await api.put(`/menus/${id}`, payload);
  return response.data;
}

export async function updateMenuAvailability(id, isAvailable) {
  const response = await api.patch(`/menus/${id}/availability`, { isAvailable });
  return response.data;
}

export async function deleteMenu(id) {
  const response = await api.delete(`/menus/${id}`);
  return response.data;
}
