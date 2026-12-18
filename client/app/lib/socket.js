import { io } from 'socket.io-client';

export function connectSocket() {
  const baseURL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');
  return io(baseURL, { auth: { token: window.localStorage.getItem('token') }, transports: ['websocket', 'polling'] });
}
