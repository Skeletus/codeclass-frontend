import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import { createCollabSocket } from '../../lib/socket';
import api from '../../lib/api';
import Editor from '@monaco-editor/react';
import RunPanel from './RunPanel';
import { Button } from '../../components/ui/button';

export default function EditorPage() {
  const { sessionId } = useParams();
  const { token } = useAuth();

  const [content, setContent] = useState<string>(
    '#include <bits/stdc++.h>\nusing namespace std;\nint main(){cout<<"Hello CodeClass!\\n";}'
  );
  const [ready, setReady] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>('Cargando documento...');

  const socketRef = useRef<ReturnType<typeof createCollabSocket> | undefined>(undefined);
  const ignoreNextLocalChange = useRef(false);
  const sendTimer = useRef<number | undefined>(undefined);
  const lastSent = useRef<string>('');

  // 1) Garantiza pertenencia a la sesión y carga doc
  useEffect(() => {
    (async () => {
      if (!sessionId) return;
      try {
        // Intenta obtener doc; si 403 -> haz join y vuelve a pedirlo
        const getDoc = async () => api.get(`/sessions/${sessionId}/doc`);
        let doc;
        try {
          doc = (await getDoc()).data;
        } catch (e: any) {
          if (e?.response?.status === 403) {
            await api.post('/sessions/join', { sessionId });
            doc = (await getDoc()).data;
          } else {
            throw e;
          }
        }
        if (doc?.content) setContent(doc.content);
        setStatusMsg('Conectando en tiempo real...');
        setReady(true);
      } catch (e: any) {
        setStatusMsg('No se pudo cargar el documento.');
      }
    })();
  }, [sessionId]);

  // 2) Conecta socket una vez “ready”
  useEffect(() => {
    if (!ready || !token || !sessionId) return;
    const s = createCollabSocket(token, sessionId);
    socketRef.current = s;

    s.on('connect', () => setStatusMsg('Conectado'));
    s.on('ready', () => setStatusMsg('Sala lista'));
    s.on('connect_error', (err) => setStatusMsg(`Error de conexión: ${err?.message || err}`));
    s.on('error', (p: any) => setStatusMsg(`Socket error: ${p?.reason || 'desconocido'}`));
    s.on('disconnect', (reason) => setStatusMsg(`Desconectado: ${reason}`));

    // Cuando llega parche remoto, actualiza sin disparar emisión
    s.on('doc:patch', (p: any) => {
      ignoreNextLocalChange.current = true;
      setContent(p.content);
    });

    return () => {
      s.removeAllListeners();
      s.disconnect();
    };
  }, [ready, token, sessionId]);

  // 3) Emite cambios con un pequeño debounce y sin eco
  const scheduleSend = (val: string) => {
    // Evita spam por tecla: 120 ms
    if (sendTimer.current) window.clearTimeout(sendTimer.current);
    sendTimer.current = window.setTimeout(() => {
      if (!socketRef.current) return;
      // Evita enviar si no cambió realmente
      if (lastSent.current === val) return;
      lastSent.current = val;
      socketRef.current.emit('doc:update', { sessionId, content: val });
    }, 120);
  };

  const onChange = (val?: string) => {
    if (val == null) return;
    // Si el cambio viene de un patch remoto, no re-emitas
    if (ignoreNextLocalChange.current) {
      ignoreNextLocalChange.current = false;
      setContent(val);
      return;
    }
    setContent(val);
    scheduleSend(val);
  };

  return (
    <div className="grid grid-rows-[auto_1fr_auto] h-[calc(100dvh-56px)]">
      <div className="border-b px-4 py-2 flex items-center justify-between bg-white">
        <div className="font-semibold">Editor — {sessionId}</div>
        <div className="text-sm text-zinc-600">{statusMsg}</div>
        <div className="flex gap-2">
          <Button onClick={() => socketRef.current?.emit('chat:message', { sessionId, text: 'Hola 👋' })}>
            Ping chat
          </Button>
        </div>
      </div>

      <div className="min-h-0">
        <Editor
          height="100%"
          defaultLanguage="cpp"
          value={content}
          onChange={onChange}
          options={{
            fontSize: 14,
            tabSize: 2,
            minimap: { enabled: false },
            smoothScrolling: true,
            roundedSelection: true,
          }}
        />
      </div>

      <RunPanel sessionId={sessionId!} getSource={() => content} />
    </div>
  );
}
