import axios from 'axios';

const ACCESS_KEY = 'accessToken';
const REFRESH_KEY = 'refreshToken';
const USER_KEY = 'user';

export class ApiError extends Error {
  constructor(code, message, status = 0, requestId = null, details = []) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.requestId = requestId;
    this.details = details;
  }
}

export function getStoredTokens() {
  if (typeof localStorage === 'undefined') return { accessToken: null, refreshToken: null };
  return {
    accessToken: localStorage.getItem(ACCESS_KEY),
    refreshToken: localStorage.getItem(REFRESH_KEY),
  };
}

export function saveSession({ accessToken, refreshToken, user }) {
  if (typeof localStorage === 'undefined') return;
  if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
  if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  if (typeof localStorage === 'undefined') return;
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem('access_token');
}

export function unwrapItem(response) {
  const body = response?.data ?? response;
  if (body && typeof body === 'object' && 'data' in body) return body.data;
  return body;
}

export function unwrapList(response) {
  const item = unwrapItem(response);
  return Array.isArray(item) ? item : [];
}

export function unwrapPage(response) {
  const body = response?.data ?? response;
  return {
    data: unwrapList(response),
    pagination: body?.meta?.pagination ?? null,
    message: body?.message ?? 'OK',
  };
}

const envBase = typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL;
export const API_BASE_URL = envBase || '/api';

export function createApiClient(baseURL = API_BASE_URL) {
  const client = axios.create({
    baseURL,
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
  });

  let refreshing = null;

  client.interceptors.request.use((config) => {
    const { accessToken } = getStoredTokens();
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }
    return config;
  });

  client.interceptors.response.use(
    (response) => response,
    async (error) => {
      const status = error.response?.status ?? 0;
      const body = error.response?.data;
      const original = error.config;
      const isAuthRoute = original?.url?.startsWith('/auth/');

      if (status === 401 && !isAuthRoute && original && !original._retried) {
        const { refreshToken } = getStoredTokens();
        if (refreshToken) {
          original._retried = true;
          try {
            refreshing ??= axios
              .post(`${baseURL}/auth/refresh`, { refreshToken })
              .then((res) => unwrapItem(res)?.accessToken ?? null)
              .finally(() => { refreshing = null; });
            const nextToken = await refreshing;
            if (nextToken) {
              saveSession({ accessToken: nextToken });
              original.headers.Authorization = `Bearer ${nextToken}`;
              return client(original);
            }
          } catch {
            // Fall through to session clear below
          }
        }
        clearSession();
        if (typeof window !== 'undefined' && window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.href = '/login';
        }
      }

      const code = body?.error?.code || (status === 0 ? 'NETWORK_ERROR' : 'INTERNAL_ERROR');
      const message = body?.message || error.message || 'Request failed';
      const details = body?.error?.details || [];
      const requestId = body?.requestId || error.response?.headers?.['x-request-id'] || null;
      return Promise.reject(new ApiError(code, message, status, requestId, details));
    },
  );

  return client;
}

export const api = createApiClient();
export default api;
