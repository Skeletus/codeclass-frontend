import api from './api';

export async function login(email: string, password: string) {
  const { data } = await api.post('/auth/login', { email, password });
  return data as { user: any; token: string };
}

export async function register(payload: {email:string; name:string; password:string; role:'TEACHER'|'STUDENT'}) {
  const { data } = await api.post('/auth/register', payload);
  return data as { user: any; token: string };
}

export async function me() {
  const { data } = await api.get('/users/me');
  return data;
}
