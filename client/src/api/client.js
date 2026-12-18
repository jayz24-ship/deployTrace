const TOKEN_STORAGE_KEY = 'deploytrace_token';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export function getStoredToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token) {
  localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_STORAGE_KEY);
}

export class ApiError extends Error {
  constructor({ status, code, message, details = null }) {
    super(message || 'Request failed');
    this.name = 'ApiError';
    this.status = status;
    this.code = code || 'UNKNOWN_ERROR';
    this.details = details;
  }
}

function isAuthCredentialsPath(path) {
  return path.startsWith('/api/auth/login') || path.startsWith('/api/auth/register');
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, skipAuth = false } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const requestHeaders = { ...headers };
  const token = getStoredToken();
  if (!skipAuth && token && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  let payload = body;
  if (body !== undefined && typeof body !== 'string') {
    requestHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const response = await fetch(url, {
    method,
    headers: requestHeaders,
    body: payload,
  });

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const errBody = data && typeof data === 'object' ? data.error : null;
    const apiError = new ApiError({
      status: response.status,
      code: errBody?.code || `HTTP_${response.status}`,
      message: errBody?.message || response.statusText || 'Request failed',
      details: errBody?.details ?? null,
    });

    if (response.status === 401 && !isAuthCredentialsPath(normalizedPath)) {
      clearStoredToken();
      if (unauthorizedHandler) {
        unauthorizedHandler();
      } else if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }

    throw apiError;
  }

  return data;
}
