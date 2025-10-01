import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { register as registerApi, me } from '../../lib/auth';
import { useAuth } from '../../store/auth';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../lib/api';

export default function Register() {
  const nav = useNavigate();
  const setAuth = useAuth((s) => s.setAuth);

  const [name, setName] = useState('Profe');
  const [email, setEmail] = useState('profe@example.com');
  const [password, setPassword] = useState('secret123');
  const [role, setRole] = useState<'TEACHER' | 'STUDENT'>('TEACHER');

  const [error, setError] = useState<string | null>(null);

  const mut = useMutation({
    mutationFn: async () => {
      setError(null);
      const { token } = await registerApi({ email, name, password, role });
      // Configura el header global y sincroniza perfil
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
      const profile = await me();
      setAuth(profile, token);
    },
    onSuccess: () => nav('/sessions'),
    onError: (e: any) => {
      const msg =
        e?.response?.data?.message ||
        e?.message ||
        'No se pudo registrar. Intenta nuevamente.';
      setError(Array.isArray(msg) ? msg.join(', ') : String(msg));
    },
  });

  return (
    <div className="mx-auto max-w-md py-16 px-4">
      <h1 className="text-2xl font-bold mb-6">Crear cuenta</h1>

      <div className="space-y-3">
        <Input placeholder="Nombre" value={name} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input
          placeholder="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <div className="flex items-center gap-3">
          <label className="text-sm text-zinc-700">Rol:</label>
          <select
            className="rounded-2xl border border-zinc-300 bg-white px-3 py-2 outline-none focus:ring-2 focus:ring-brand"
            value={role}
            onChange={(e) => setRole(e.target.value as 'TEACHER' | 'STUDENT')}
          >
            <option value="TEACHER">Profesor</option>
            <option value="STUDENT">Alumno</option>
          </select>
        </div>

        {error && (
          <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        <Button onClick={() => mut.mutate()} disabled={mut.isPending}>
          {mut.isPending ? 'Creando…' : 'Crear cuenta'}
        </Button>

        <p className="text-sm text-zinc-600">
          ¿Ya tienes cuenta?{' '}
          <Link className="underline" to="/login">
            Inicia sesión
          </Link>
        </p>
      </div>
    </div>
  );
}
