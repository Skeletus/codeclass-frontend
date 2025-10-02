import { useEffect, useState } from 'react';
import { useAuth } from '../../store/auth';
import {
  listQuestions,
  askQuestion,
  answerQuestion,
  updateQuestionStatus,
  type Question,
} from '../../lib/questions';
import QuestionItem from './QuestionItem';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';

export default function QuestionsPanel({
  sessionId,
  socket,
  onClose,
}: {
  sessionId: string;
  socket?: ReturnType<any>; // Socket | undefined
  onClose?: () => void;
}) {
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER';

  const [loading, setLoading] = useState(true);
  const [openQs, setOpenQs] = useState<Question[]>([]);
  const [answeredQs, setAnsweredQs] = useState<Question[]>([]);

  // Nuevo: formulario para preguntar
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  // Modal ligero para responder
  const [answering, setAnswering] = useState<Question | null>(null);
  const [answerText, setAnswerText] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [opens, closed] = await Promise.all([
        listQuestions(sessionId, 'OPEN'),
        listQuestions(sessionId, 'ANSWERED'),
      ]);
      setOpenQs(opens);
      setAnsweredQs(closed);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // WS handlers
    const s: any = socket;
    if (!s) return;

    const onNew = (q: Question) => {
      setOpenQs((prev) => (prev.some((x) => x.id === q.id) ? prev : [q, ...prev]));
    };
    const onAnswered = (p: any) => {
      setOpenQs((prev) => prev.filter((x) => x.id !== p.id));
      // mover a resueltas (podemos recargar una sola)
      setAnsweredQs((prev) => [
        {
          ...(prev.find((x) => x.id === p.id) || ({} as Question)),
          id: p.id,
          status: 'ANSWERED',
          answerText: p.answerText,
          answeredAt: p.answeredAt,
        } as Question,
        ...prev.filter((x) => x.id !== p.id),
      ]);
      // para info fresca, volvemos a pedir esa pregunta; simple: reload total
      load();
    };
    const onStatus = (p: any) => {
      if (p.status === 'OPEN') {
        // vuelve a open
        setAnsweredQs((prev) => prev.filter((x) => x.id !== p.id));
        load();
      } else {
        // answered (ya lo maneja onAnswered normalmente)
        load();
      }
    };

    s.on('q:new', onNew);
    s.on('q:answered', onAnswered);
    s.on('q:status', onStatus);
    return () => {
      s.off('q:new', onNew);
      s.off('q:answered', onAnswered);
      s.off('q:status', onStatus);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, socket]);

  const submitQuestion = async () => {
    if (!body.trim()) return;
    await askQuestion(sessionId, { title: title.trim() || undefined, body: body.trim() });
    setTitle('');
    setBody('');
    // el q:new llegará por WS; si se pierde, recarga:
    // await load();
  };

  const submitAnswer = async () => {
    if (!answering || !answerText.trim()) return;
    await answerQuestion(answering.id, { answer: answerText.trim() });
    setAnswering(null);
    setAnswerText('');
    // q:answered llegará por WS
  };

  const onReopenClick = async (q: Question) => {
    await updateQuestionStatus(q.id, 'OPEN');
    // q:status llegará por WS
  };

  const canAsk = Boolean(user);
  const canAnswer = isTeacher;

  return (
    <aside className="flex h-full min-h-0 w-full flex-col bg-zinc-50">
      {/* Header */}
      <div className="flex h-12 items-center justify-between border-b bg-white px-4">
        <div className="font-semibold">Preguntas</div>
        {onClose && (
          <button className="text-sm text-zinc-600 hover:underline" onClick={onClose}>
            Cerrar
          </button>
        )}
      </div>

      {/* Contenido scrollable */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-3">
        {canAsk && (
          <div className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-soft">
            <div className="mb-2 text-sm font-medium">Nueva pregunta</div>
            <Input placeholder="Título (opcional)" value={title} onChange={(e) => setTitle(e.target.value)} />
            <textarea
              className="mt-2 w-full rounded-2xl border border-zinc-300 px-3 py-2 outline-none"
              rows={3}
              placeholder="Escribe tu duda…"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <div className="mt-2 flex justify-end">
              <Button onClick={submitQuestion}>Enviar</Button>
            </div>
          </div>
        )}

        {loading ? (
          <div className="text-sm text-zinc-500">Cargando…</div>
        ) : (
          <>
            <div className="text-xs uppercase tracking-wide text-zinc-500">Abiertas</div>
            <div className="space-y-3">
              {openQs.length ? (
                openQs.map((q) => (
                  <div key={q.id}>
                    {/* Reutiliza tu componente */}
                    {/* @ts-ignore */}
                    <QuestionItem q={q} onAnswerClick={canAnswer ? (qq) => setAnswering(qq) : undefined} />
                  </div>
                ))
              ) : (
                <div className="text-sm text-zinc-500">Sin preguntas abiertas.</div>
              )}
            </div>

            <div className="pt-4 text-xs uppercase tracking-wide text-zinc-500">Resueltas</div>
            <div className="space-y-3">
              {answeredQs.length ? (
                answeredQs.map((q) => (
                  // @ts-ignore
                  <QuestionItem key={q.id} q={q} onReopenClick={canAnswer ? onReopenClick : undefined} />
                ))
              ) : (
                <div className="text-sm text-zinc-500">Aún no hay preguntas resueltas.</div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Modal respuesta */}
      {answering && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-4 shadow-soft">
            <div className="font-semibold">Responder: {answering.title || 'Pregunta'}</div>
            <div className="mt-1 text-sm text-zinc-600 whitespace-pre-wrap">{answering.body}</div>
            <textarea
              className="mt-3 w-full rounded-2xl border border-zinc-300 px-3 py-2 outline-none"
              rows={5}
              placeholder="Escribe tu respuesta…"
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
            />
            <div className="mt-3 flex justify-end gap-2">
              <button className="text-sm text-zinc-600 hover:underline" onClick={() => setAnswering(null)}>
                Cancelar
              </button>
              <Button onClick={submitAnswer}>Publicar respuesta</Button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
