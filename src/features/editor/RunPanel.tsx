import { useState } from 'react';
import api from '../../lib/api';
import { Button } from '../../components/ui/button';

type Props = { sessionId: string; getSource: ()=>string; };

export default function RunPanel({ sessionId, getSource }: Props){
  const [execId,setExecId] = useState<string>();
  const [status,setStatus] = useState<string>('idle');
  const [stdout,setStdout] = useState<string>('');
  const [stderr,setStderr] = useState<string>('');

  const run = async ()=>{
    setStatus('queued'); setStdout(''); setStderr('');
    const { data } = await api.post(`/exec/${sessionId}`, { source: getSource() });
    setExecId(data.id);
    poll(data.id);
  };

  const poll = async (id: string)=>{
    const tick = async ()=>{
      const { data } = await api.get(`/exec/${id}`);
      setStatus(data.status);
      if (['ok','error','timeout'].includes(data.status)){
        setStdout(data.stdout || '');
        setStderr(data.stderr || '');
      } else {
        setTimeout(tick, 800);
      }
    };
    tick();
  };

  return (
    <div className="border-t bg-white">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-3">
        <Button onClick={run}>Ejecutar C++</Button>
        <span className="text-sm text-zinc-600">Estado: <b>{status}</b>{execId ? ` • ${execId}`:''}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-0 border-t">
        <pre className="p-3 md:border-r bg-zinc-50 overflow-auto text-sm"><b>stdout</b>{'\n'}{stdout}</pre>
        <pre className="p-3 bg-zinc-50 overflow-auto text-sm text-red-700"><b>stderr</b>{'\n'}{stderr}</pre>
      </div>
    </div>
  );
}
