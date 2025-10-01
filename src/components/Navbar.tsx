import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';

export default function Navbar(){
  const { user, clear } = useAuth();
  const nav = useNavigate();
  return (
    <header className="sticky top-0 z-10 bg-white/70 backdrop-blur border-b border-zinc-200">
      <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between">
        <Link to="/" className="font-bold tracking-tight">CodeClass <span className="text-brand">•</span></Link>
        <nav className="flex items-center gap-4">
          {user ? (
            <>
              <Link to="/sessions" className="hover:underline">Sesiones</Link>
              <span className="text-sm text-zinc-600">{user.name} • {user.role}</span>
              <button onClick={()=>{clear(); nav('/login');}} className="text-sm text-zinc-600 hover:underline">Salir</button>
            </>
          ) : (
            <>
              <Link to="/login" className="hover:underline">Entrar</Link>
              <Link to="/register" className="hover:underline">Registro</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
