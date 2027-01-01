import { handleDemoFallback } from './demoFallback';

const CONFIGURED_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
const API_BASE = CONFIGURED_BASE || '/api';

const TOKEN_KEY = 'swiftline_auth_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest(path, { method = 'GET', body, token } = {}) {
  const authToken = token ?? getStoredToken();
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    if (!CONFIGURED_BASE) {
      return handleDemoFallback(path, { method, body, token: authToken });
    }
    throw networkErr;
  }

  const contentType = response.headers.get('content-type') || '';
  if (!CONFIGURED_BASE && !contentType.includes('application/json')) {
    // Static host (e.g. Vercel without Render backend URL) returned HTML/404 for /api/*
    return handleDemoFallback(path, { method, body, token: authToken });
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = response.status;
    err.details = data.details;
    throw err;
  }

  return data;
}
