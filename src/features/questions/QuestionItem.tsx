import type { Question } from '../../lib/questions';
import { cn } from '../../utils';

export default function QuestionItem({
  q,
  onAnswerClick,
  onReopenClick,
}: {
  q: Question;
  onAnswerClick?: (q: Question) => void;
  onReopenClick?: (q: Question) => void;
}) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-sm text-zinc-500">{new Date(q.createdAt).toLocaleString()}</div>
          <div className="font-semibold mt-0.5">{q.title || 'Pregunta'}</div>
        </div>
        <span
          className={cn(
            'inline-flex items-center rounded-xl px-2 py-1 text-xs',
            q.status === 'OPEN' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
          )}
        >
          {q.status === 'OPEN' ? 'Abierta' : 'Resuelta'}
        </span>
      </div>

      <p className="text-sm text-zinc-800 mt-2 whitespace-pre-wrap">{q.body}</p>

      {q.status === 'ANSWERED' && q.answerText && (
        <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm">
          <div className="font-medium text-emerald-900">Respuesta</div>
          <div className="text-emerald-900/90 whitespace-pre-wrap">{q.answerText}</div>
        </div>
      )}

      <div className="mt-3 text-xs text-zinc-500">
        Por: <b>{q.author?.name ?? 'Anónimo'}</b>
        {q.answeredBy && (
          <>
            {' • '}Resuelto por <b>{q.answeredBy.name}</b>
          </>
        )}
      </div>

      <div className="mt-3 flex gap-2">
        {q.status === 'OPEN' && onAnswerClick && (
          <button className="text-brand hover:underline text-sm" onClick={() => onAnswerClick(q)}>
            Responder
          </button>
        )}
        {q.status === 'ANSWERED' && onReopenClick && (
          <button className="text-zinc-600 hover:underline text-sm" onClick={() => onReopenClick(q)}>
            Reabrir
          </button>
        )}
      </div>
    </div>
  );
}
