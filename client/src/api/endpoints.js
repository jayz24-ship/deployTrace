import { apiRequest } from './client';

export const authApi = {
  login: (credentials) =>
    apiRequest('/api/auth/login', { method: 'POST', body: credentials, skipAuth: true }),
  register: (credentials) =>
    apiRequest('/api/auth/register', { method: 'POST', body: credentials, skipAuth: true }),
  me: () => apiRequest('/api/auth/me'),
};

export const servicesApi = {
  list: () => apiRequest('/api/services'),
  create: (payload) => apiRequest('/api/services', { method: 'POST', body: payload }),
  update: (id, payload) => apiRequest(`/api/services/${id}`, { method: 'PATCH', body: payload }),
  remove: (id) => apiRequest(`/api/services/${id}`, { method: 'DELETE' }),
};

export const demoApi = {
  load: () => apiRequest('/api/demo/load', { method: 'POST' }),
};

export const incidentsApi = {
  list: () => apiRequest('/api/incidents'),
  create: (payload) => apiRequest('/api/incidents', { method: 'POST', body: payload }),
  getById: (id) => apiRequest(`/api/incidents/${id}`),
  updateStatus: (id, status) =>
    apiRequest(`/api/incidents/${id}/status`, { method: 'PATCH', body: { status } }),
  confirmRootCause: (id, rootCause) =>
    apiRequest(`/api/incidents/${id}/root-cause`, {
      method: 'PATCH',
      body: { rootCause },
    }),
};
