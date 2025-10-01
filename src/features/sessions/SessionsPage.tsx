import { useEffect, useState } from 'react';
import api from '../../lib/api';
import { useAuth } from '../../store/auth';
import { Card } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Link, useNavigate } from 'react-router-dom';

type Session = { id:string; title:string; isOpen:boolean; createdAt:string };

export default function SessionsPage(){
  const nav = useNavigate();
  const { user } = useAuth();
  const [loading,setLoading]=useState(false);
  const [sessions,setSessions]=useState<Session[]>([]);
  const [title,setTitle]=useState('Clase 01 - Introducción C++');
  const [joinId,setJoinId]=useState('');

  useEffect(()=>{ // quick list: las que eres owner o miembro (simple demo)
    (async()=>{
      loading;
      setLoading(true);
      // demos: no hay endpoint de list, así que trae recientes por Prisma Studio (o crea manualmente)
      // como demo, no listamos desde API; solo UI para crear/unir
      setLoading(false);
    })();
  },[]);

  const create = async ()=>{
    const { data } = await api.post('/sessions', { title });
    setSessions(s=>[data, ...s]);
    nav(`/editor/${data.id}`);
  };

  const join = async ()=>{
    await api.post('/sessions/join', { sessionId: joinId });
    nav(`/editor/${joinId}`);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Sesiones</h1>
        {user?.role === 'TEACHER' && (
          <div className="flex gap-2">
            <input className="rounded-xl border px-3 py-2" placeholder="Título" value={title} onChange={e=>setTitle(e.target.value)} />
            <Button onClick={create}>Crear sesión</Button>
          </div>
        )}
      </div>

      <Card>
        <div className="flex items-end gap-2">
          <input className="flex-1 rounded-xl border px-3 py-2" placeholder="Pega SESSION_ID para unirte" value={joinId} onChange={e=>setJoinId(e.target.value)} />
          <Button onClick={join}>Unirme</Button>
        </div>
      </Card>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {sessions.map(s=>(
          <Card key={s.id} className="flex flex-col gap-2">
            <div className="font-semibold">{s.title}</div>
            <div className="text-sm text-zinc-600">{s.id}</div>
            <Link to={`/editor/${s.id}`} className="text-brand hover:underline mt-auto">Abrir</Link>
          </Card>
        ))}
        {!sessions.length && <p className="text-zinc-500">Crea una sesión o únete con un ID.</p>}
      </div>
    </div>
  );
}
