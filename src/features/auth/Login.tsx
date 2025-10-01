import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { login, me } from '../../lib/auth';
import { useAuth } from '../../store/auth';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../lib/api';

export default function Login(){
  const nav = useNavigate();
  const setAuth = useAuth(s=>s.setAuth);
  const [email,setEmail] = useState('profe@example.com');
  const [password,setPassword] = useState('secret123');

  const mut = useMutation({
    mutationFn: async ()=> {
      const { token, user } = await login(email, password);
      // set token, then fetch /me (opcional)
      user;
      const profile = (await me());
      setAuth(profile, token);
      // set auth header global
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
    },
    onSuccess: ()=> nav('/sessions'),
  });

  return (
    <div className="mx-auto max-w-md py-16 px-4">

      <h1 className="text-2xl font-bold mb-6">Iniciar sesión</h1>
      <div className="space-y-3">
        <Input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <Input placeholder="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} />
        <Button onClick={()=>mut.mutate()} disabled={mut.isPending}>{mut.isPending?'Entrando...':'Entrar'}</Button>
        <p className="text-sm text-zinc-600">¿No tienes cuenta? <Link className="underline" to="/register">Regístrate</Link></p>
      </div>
    </div>
  );
}
