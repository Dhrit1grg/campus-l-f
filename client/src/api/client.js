const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiClientError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code || 'REQUEST_FAILED';
    this.details = details || null;
  }
}

let refreshPromise = null;

async function tryRefreshToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include'
    })
      .then(res => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export async function apiRequest(path, options = {}, _retried = false) {
  const headers = new Headers(options.headers || {});
  let body = options.body;

  if (body && !(body instanceof FormData) && typeof body !== 'string') {
    headers.set('Content-Type', 'application/json');
    body = JSON.stringify(body);
  }

  const url = path.startsWith('/api') ? path : `${API_BASE}${path.startsWith('/') ? path : `/${path}`}`;

  const response = await fetch(url, {
    ...options,
    headers,
    body,
    credentials: 'include'
  });

  if (
    response.status === 401 &&
    !_retried &&
    !path.includes('/auth/login') &&
    !path.includes('/auth/register') &&
    !path.includes('/auth/refresh')
  ) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return apiRequest(path, options, true);
    }
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = data?.error?.message || data?.message || 'Request failed. Please try again.';
    throw new ApiClientError(message, {
      status: response.status,
      code: data?.error?.code,
      details: data?.error?.details
    });
  }
  return data;
}

export const api = apiRequest;
