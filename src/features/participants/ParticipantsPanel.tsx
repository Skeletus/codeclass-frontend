import { useEffect, useRef, useState } from 'react';
import { getParticipants, type ParticipantsResponse } from '../../lib/participants';
import ParticipantItem from './ParticipantItem';

export default function ParticipantsPanel({
  sessionId,
  onClose,
}: {
  sessionId: string;
  onClose?: () => void;
}) {
  const [data, setData] = useState<ParticipantsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const timer = useRef<number | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const d = await getParticipants(sessionId, true);
      setData(d);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // poll presencia cada 8s (suave)
    const tick = async () => {
      try {
        const d = await getParticipants(sessionId, true);
        setData((prev) => ({ ...(prev || d), ...d }));
      } finally {
        timer.current = window.setTimeout(tick, 8000);
      }
    };
    timer.current = window.setTimeout(tick, 8000);
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  const onlineIds = new Set(data?.presence?.onlineIds || []);

  return (
    <aside className="flex h-full min-h-0 w-full flex-col bg-zinc-50">
      <div className="flex h-12 items-center justify-between border-b bg-white px-4">
        <div className="font-semibold">Participantes</div>
        {onClose && (
          <button className="text-sm text-zinc-600 hover:underline" onClick={onClose}>
            Cerrar
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-3">
        {loading && <div className="text-sm text-zinc-500">Cargando…</div>}

        {!loading && data && (
          <>
            <section>
              <div className="mb-2 text-xs uppercase tracking-wide text-zinc-500">Profesor</div>
              <ParticipantItem
                user={data.teacher}
                online={onlineIds.has(data.teacher.id)}
                badge="Teacher"
              />
            </section>

            <section className="pt-2">
              <div className="mb-2 text-xs uppercase tracking-wide text-zinc-500">
                Estudiantes ({data.counts.students})
              </div>
              <div className="space-y-2">
                {data.students.length ? (
                  data.students.map((u) => (
                    <ParticipantItem
                      key={u.id}
                      user={u}
                      online={onlineIds.has(u.id)}
                      badge="Student"
                    />
                  ))
                ) : (
                  <div className="text-sm text-zinc-500">Aún no hay estudiantes en esta sesión.</div>
                )}
              </div>
            </section>
          </>
        )}
      </div>
    </aside>
  );
}
