import api from './api';
import axios from 'axios';

export async function login(email: string, password: string) {
  const { data } = await api.post('/auth/login', { email, password });
  return data as { user: any; token: string };
}

export async function register(payload: {email:string; name:string; password:string; role:'TEACHER'|'STUDENT'}) {
  const { data } = await api.post('/auth/register', payload);
  return data as { user: any; token: string };
}

// Si pasas token, usa un cliente temporal con ese Authorization;
// si no, usa api (que ya intercepta desde el store)
export async function me(token?: string) {
  const client = token
    ? axios.create({
        baseURL: api.defaults.baseURL,
        headers: { Authorization: `Bearer ${token}` },
      })
    : api;
  const { data } = await client.get('/users/me');
  return data;
}
