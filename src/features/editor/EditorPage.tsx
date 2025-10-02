import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "../../store/auth";
import { createCollabSocket } from "../../lib/socket";
import api from "../../lib/api";
import Editor, { type OnMount } from "@monaco-editor/react";
import RunPanel, { type RunPanelHandle } from "./RunPanel";
import { Button } from "../../components/ui/button";
import QuestionsPanel from "../questions/QuestionsPanel";
import { copyText } from "../../lib/clipboard";
import ParticipantsPanel from "../participants/ParticipantsPanel";
import WhiteboardPanel from "../whiteboard/WhiteboardPanel";

export default function EditorPage() {
  const { sessionId } = useParams();
  const { token } = useAuth();

  const [content, setContent] = useState<string>(
    '#include <bits/stdc++.h>\nusing namespace std;\nint main(){cout<<"Hello CodeClass!\\n";}'
  );
  const [ready, setReady] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("Cargando documento...");
  const [qOpen, setQOpen] = useState<boolean>(true); // panel preguntas abierto por defecto
  const [usersOpen, setUsersOpen] = useState<boolean>(true);
  const [consoleOpen, setConsoleOpen] = useState<boolean>(true);
  const [wbOpen, setWbOpen] = useState<boolean>(true);   // pizarra visible por defecto

  const socketRef = useRef<ReturnType<typeof createCollabSocket> | undefined>(
    undefined
  );
  const ignoreNextLocalChange = useRef(false);
  const sendTimer = useRef<number | undefined>(undefined);
  const lastSent = useRef<string>("");

  const monacoEditorRef = useRef<
    import("monaco-editor").editor.IStandaloneCodeEditor | null
  >(null);
  const runRef = useRef<RunPanelHandle>(null);

  // --- helpers ---------------------------------------------------------------

  const relayoutEditor = () => {
    // Recalcula medidas del editor cuando cambia el layout
    monacoEditorRef.current?.layout();
  };

  const onEditorMount: OnMount = (editor) => {
    monacoEditorRef.current = editor;
    // Asegura primera medida correcta
    requestAnimationFrame(relayoutEditor);
  };

  const handleRun = async () => {
    // abre consola y ejecuta
    if (!consoleOpen) setConsoleOpen(true);
    await runRef.current?.runNow();
  };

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
            await api.post("/sessions/join", { sessionId });
            doc = (await getDoc()).data;
          } else {
            throw e;
          }
        }
        if (doc?.content) setContent(doc.content);
        setStatusMsg("Conectando en tiempo real...");
        setReady(true);
      } catch (e: any) {
        setStatusMsg("No se pudo cargar el documento.");
      }
    })();
  }, [sessionId]);

  // 2) Conecta socket una vez “ready”
  useEffect(() => {
    if (!ready || !token || !sessionId) return;
    const s = createCollabSocket(token, sessionId);
    socketRef.current = s;

    s.on("connect", () => setStatusMsg("Conectado"));
    s.on("ready", () => setStatusMsg("Sala lista"));
    s.on("connect_error", (err) =>
      setStatusMsg(`Error de conexión: ${err?.message || err}`)
    );
    s.on("error", (p: any) =>
      setStatusMsg(`Socket error: ${p?.reason || "desconocido"}`)
    );
    s.on("disconnect", (reason) => setStatusMsg(`Desconectado: ${reason}`));

    // Cuando llega parche remoto, actualiza sin disparar emisión
    s.on("doc:patch", (p: any) => {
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
      socketRef.current.emit("doc:update", { sessionId, content: val });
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

  // 4) relayout editor en cambios de layout
  useEffect(() => { relayoutEditor(); }, [qOpen, usersOpen, consoleOpen]);
  useEffect(() => {
    const onResize = () => relayoutEditor();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // --- render ----------------------------------------------------------------

  return (
    <div className="flex h-[100dvh] flex-col">
      {/* Header */}
      <div className="flex h-14 items-center justify-between border-b bg-white px-4">
        <div className="font-semibold">Editor — {sessionId}</div>
        <div className="text-sm text-zinc-600">{statusMsg}</div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={() => { setUsersOpen((v) => !v); if (qOpen) setQOpen(false); }}
          >
            {usersOpen ? 'Ocultar' : 'Participantes'}
          </Button>
          <Button
            onClick={() => { setQOpen((v) => !v); if (usersOpen) setUsersOpen(false); }}
          >
            {qOpen ? 'Ocultar' : 'Preguntas'}
          </Button>
          <Button onClick={() => { setWbOpen(v => !v); if (usersOpen) setUsersOpen(false); if (qOpen) setQOpen(false); }}>
            {wbOpen ? 'Ocultar pizarra' : 'Pizarra'}
          </Button>
          <Button onClick={() => setConsoleOpen((v) => !v)}>
            {consoleOpen ? 'Ocultar consola' : 'Consola'}
          </Button>
          <Button onClick={handleRun}>Ejecutar C++</Button>
        </div>
      </div>

      {/* Cuerpo: Editor + Panel. OJO: min-h-0 y overflow-hidden para evitar que tape el RunPanel */}
      <div className="min-h-0 flex flex-1 overflow-hidden">
        {/* Editor */}
        <div
          className={`relative min-h-0 flex-1 overflow-hidden ${
            qOpen ? "md:pr-0" : ""
          }`}
        >
          {/* Botón flotante */}
          <button
            onClick={() => {
              const editor = monacoEditorRef.current;
              if (!editor) return;
              const model = editor.getModel();
              if (!model) return;

              const sel = editor.getSelection();
              const text =
                sel && !sel.isEmpty()
                  ? model.getValueInRange(sel) // copia selección si hay
                  : model.getValue(); // si no, todo el archivo

              copyText(text);
              // opcional: pequeño feedback visual
              editor.focus();
            }}
            className="
      absolute right-3 top-3 z-20 rounded-xl border border-zinc-200 bg-white
      px-3 py-1.5 text-xs font-medium shadow-soft hover:bg-zinc-50
      focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand
    "
            title="Copiar (selección o todo)"
          >
            Copiar
          </button>

          <Editor
            onMount={onEditorMount}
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
              scrollBeyondLastLine: false,
            }}
          />
        </div>

        {/* Panel de preguntas (lado derecho) */}
        {(usersOpen || qOpen || wbOpen) && (
          <div className="hidden md:block h-full w-[360px] shrink-0 border-l bg-zinc-50">
            {usersOpen ? (
              <ParticipantsPanel sessionId={sessionId!} onClose={() => setUsersOpen(false)} />
            ) : qOpen ? (
              <QuestionsPanel sessionId={sessionId!} socket={socketRef.current} onClose={() => setQOpen(false)} />
            ) : (
              <WhiteboardPanel sessionId={sessionId!} socket={socketRef.current} onClose={() => setWbOpen(false)} />
            )}
          </div>
        )}
      </div>

      {/* Consola (panel inferior colapsable) */}
      {consoleOpen && (
        <div className="z-10 border-t bg-white">
          <RunPanel
            ref={runRef}
            sessionId={sessionId!}
            getSource={() => content}
          />
        </div>
      )}
    </div>
  );
}
