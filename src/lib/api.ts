import axios from 'axios';
import { useAuth } from '../store/auth';

const base = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

const api = axios.create({
  baseURL: base || 'http://localhost:3000',
  withCredentials: false,
});

// Siempre inyecta el token del store actual
api.interceptors.request.use((cfg) => {
  const token = useAuth.getState().token;
  if (token) {
    cfg.headers = cfg.headers || {};
    cfg.headers.Authorization = `Bearer ${token}`;
  }
  return cfg;
});

export default api;
