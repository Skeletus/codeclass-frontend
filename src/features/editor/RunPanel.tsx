import React, { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import api from '../../lib/api';
import { Button } from '../../components/ui/button';

export type RunPanelHandle = { runNow: () => Promise<void> };

type ExecState = 'idle' | 'queued' | 'running' | 'ok' | 'error' | 'timeout';

export default forwardRef(function RunPanel(
  { sessionId, getSource }: { sessionId: string; getSource: () => string },
  ref: React.Ref<RunPanelHandle>
) {
  const [activeTab, setActiveTab] = useState<'stdout' | 'stderr'>('stdout');
  const [status, setStatus] = useState<ExecState>('idle');
  const [stdout, setStdout] = useState<string>('');
  const [stderr, setStderr] = useState<string>('');
  const pollingTimer = useRef<number | null>(null);

  const clearTimer = () => {
    if (pollingTimer.current) {
      window.clearTimeout(pollingTimer.current);
      pollingTimer.current = null;
    }
  };

  const poll = async (id: string) => {
    const tick = async () => {
      try {
        const { data } = await api.get(`/exec/${id}`);
        const st: ExecState = data.status;
        setStatus(st);

        if (st === 'ok' || st === 'error' || st === 'timeout') {
          setStdout(data.stdout || '');
          setStderr(data.stderr || '');
          // si hubo error, abre stderr por UX
          setActiveTab(st === 'error' || (data.stderr && data.stderr.length) ? 'stderr' : 'stdout');
          clearTimer();
        } else {
          pollingTimer.current = window.setTimeout(tick, 800);
        }
      } catch (e) {
        // si falla el polling mostramos error en stderr sin romper el loop
        setStatus('error');
        setStderr('Error al consultar el estado de la ejecución.');
        setActiveTab('stderr');
        clearTimer();
      }
    };
    tick();
  };

  const run = async () => {
    clearTimer();
    setStatus('queued');
    setStdout('');
    setStderr('');
    setActiveTab('stdout');
    // 👇 Usa tu endpoint original: POST /exec/:sessionId
    const { data } = await api.post(`/exec/${sessionId}`, { source: getSource() });
    const id: string = data.id;
    await poll(id);
  };

  // Exponemos runNow para el botón del header
  useImperativeHandle(ref, () => ({ runNow: run }));

  return (
    <div className="w-full">
      {/* Header consola */}
      <div className="flex items-center justify-between border-b px-4 py-2">
        <div className="flex items-center gap-3">
          <div className="font-medium">Consola</div>
          <span
            className={
              'rounded-full px-2 py-0.5 text-xs ' +
              (status === 'ok'
                ? 'bg-emerald-100 text-emerald-800'
                : status === 'error'
                ? 'bg-red-100 text-red-700'
                : status === 'timeout'
                ? 'bg-amber-100 text-amber-800'
                : status === 'running'
                ? 'bg-blue-100 text-blue-800'
                : status === 'queued'
                ? 'bg-zinc-100 text-zinc-700'
                : 'bg-zinc-100 text-zinc-700')
            }
          >
            {status}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-2xl border p-0.5">
            <button
              className={`rounded-2xl px-3 py-1 text-sm ${activeTab === 'stdout' ? 'bg-zinc-900 text-white' : ''}`}
              onClick={() => setActiveTab('stdout')}
            >
              stdout
            </button>
            <button
              className={`rounded-2xl px-3 py-1 text-sm ${activeTab === 'stderr' ? 'bg-zinc-900 text-white' : ''}`}
              onClick={() => setActiveTab('stderr')}
            >
              stderr
            </button>
          </div>
          <Button onClick={run} disabled={status === 'queued' || status === 'running'}>
            {status === 'running' || status === 'queued' ? 'Ejecutando…' : 'Ejecutar C++'}
          </Button>
        </div>
      </div>

      {/* Cuerpo consola */}
      <div className="grid h-56 grid-cols-1 md:h-64">
        <div className="min-h-0 overflow-auto">
          {activeTab === 'stdout' ? (
            <pre className="whitespace-pre-wrap px-4 py-2 text-sm text-zinc-900">{stdout || ' '}</pre>
          ) : (
            <pre className="whitespace-pre-wrap px-4 py-2 text-sm text-red-600">{stderr || ' '}</pre>
          )}
        </div>
      </div>
    </div>
  );
});
