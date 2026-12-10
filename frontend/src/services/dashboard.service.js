import api from './api';

export async function fetchOwnerDashboardStats(params = {}) {
  const response = await api.get('/dashboard/owner', { params });
  return response.data;
}

export async function fetchAdminDashboardStats(params = {}) {
  const response = await api.get('/dashboard/admin', { params });
  return response.data;
}
