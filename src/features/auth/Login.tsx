import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { login, me } from '../../lib/auth';
import { useAuth } from '../../store/auth';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const nav = useNavigate();
  const setAuth = useAuth((s) => s.setAuth);

  // No arranques con credenciales de profe para evitar autocompletar confuso
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const mut = useMutation({
    mutationFn: async () => {
      setError(null);
      const { token, user } = await login(email, password);

      console.log('Logged in user:', user);
      // Opción A (más rápida y suficiente): usa el user que vino del login
      // setAuth(user, token);

      // Opción B (más segura): verifica /users/me con ESE token (sin depender de headers globales)
      const profile = await me(token);
      setAuth(profile, token);
    },
    onSuccess: () => nav('/sessions'),
    onError: (e: any) => {
      const msg = e?.response?.data?.message || e?.message || 'No se pudo iniciar sesión.';
      setError(Array.isArray(msg) ? msg.join(', ') : String(msg));
    },
  });

  return (
    <div className="mx-auto max-w-md py-16 px-4">
      <h1 className="mb-6 text-2xl font-bold">Iniciar sesión</h1>

      <div className="space-y-3">
        <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && (
          <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <Button onClick={() => mut.mutate()} disabled={mut.isPending}>
          {mut.isPending ? 'Entrando…' : 'Entrar'}
        </Button>

        <p className="text-sm text-zinc-600">
          ¿No tienes cuenta?{' '}
          <Link className="underline" to="/register">
            Regístrate
          </Link>
        </p>
      </div>
    </div>
  );
}
