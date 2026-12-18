import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('token');
    if (token) config.headers['x-auth-token'] = token;
  }
  return config;
});

export function getApiError(error, fallback = 'Something went wrong. Please try again.') {
  if (error.response?.data?.msg) return error.response.data.msg;
  if (error.code === 'ERR_NETWORK') return 'Could not reach the server. Check that the API is running and the URL is correct.';
  return fallback;
}

export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path)) return path;
  const origin = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');
  return `${origin}${path.startsWith('/') ? path : `/${path}`}`;
}

export default api;
