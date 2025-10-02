import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../store/auth';
import { throttle } from '../../lib/throttle';

type Pt = { x: number; y: number };
type StrokePayload = { points: Pt[]; color?: string; width?: number };

export default function WhiteboardPanel({
  sessionId,
  socket,
  onClose,
}: {
  sessionId: string;
  socket?: any;
  onClose?: () => void;
}) {
  const { user } = useAuth();
  const isTeacher = user?.role === 'TEACHER';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const [size, setSize] = useState({ w: 360, h: 400 });
  const drawing = useRef(false);
  const lastPt = useRef<Pt | null>(null);
  const color = '#111827'; // zinc-900
  const width = 2;

  // Resize DPR-aware
  const fitCanvas = () => {
    const c = canvasRef.current;
    if (!c) return;
    const parent = c.parentElement!;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.floor(w * dpr);
    c.height = Math.floor(h * dpr);
    c.style.width = `${w}px`;
    c.style.height = `${h}px`;
    const ctx = c.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctxRef.current = ctx;
    setSize({ w, h });
  };

  useEffect(() => {
    fitCanvas();
    const onResize = () => fitCanvas();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Render local stroke
  const renderStroke = (s: StrokePayload) => {
    const ctx = ctxRef.current;
    if (!ctx || !s.points?.length) return;
    ctx.save();
    ctx.strokeStyle = s.color ?? color;
    ctx.lineWidth = s.width ?? width;
    ctx.beginPath();
    ctx.moveTo(s.points[0].x, s.points[0].y);
    for (let i = 1; i < s.points.length; i++) ctx.lineTo(s.points[i].x, s.points[i].y);
    ctx.stroke();
    ctx.restore();
  };

  // Handlers remotos
  useEffect(() => {
    if (!socket) return;
    const onStroke = (p: StrokePayload) => renderStroke(p);
    const onClear = () => {
      const ctx = ctxRef.current;
      if (!ctx) return;
      ctx.clearRect(0, 0, size.w, size.h);
    };
    socket.on('wb:stroke', onStroke);
    socket.on('wb:clear', onClear);
    return () => {
      socket.off('wb:stroke', onStroke);
      socket.off('wb:clear', onClear);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [socket, size.w, size.h]);

  // Emisión (profesor) con throttle
  const emitStroke = throttle((points: Pt[]) => {
    socket?.emit('wb:stroke', { sessionId, points, color, width });
  }, 24); // ~40fps máx

  // Pointer events (solo profesor)
  const toLocal = (e: React.PointerEvent): Pt => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onDown = (e: React.PointerEvent) => {
    if (!isTeacher) return;
    (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    drawing.current = true;
    lastPt.current = toLocal(e);
  };

  const onMove = (e: React.PointerEvent) => {
    if (!isTeacher || !drawing.current) return;
    const cur = toLocal(e);
    const prev = lastPt.current;
    if (!prev) {
      lastPt.current = cur;
      return;
    }
    const seg = [prev, cur];
    renderStroke({ points: seg, color, width }); // feedback local
    emitStroke(seg);
    lastPt.current = cur;
  };

  const onUp = (e: React.PointerEvent) => {
    if (!isTeacher) return;
    drawing.current = false;
    lastPt.current = null;
    (e.target as HTMLCanvasElement).releasePointerCapture(e.pointerId);
  };

  const clear = () => {
    if (!isTeacher) return;
    const ctx = ctxRef.current;
    if (!ctx) return;
    ctx.clearRect(0, 0, size.w, size.h);
    socket?.emit('wb:clear', { sessionId });
  };

  return (
    <aside className="flex h-full min-h-0 w-full flex-col bg-zinc-50">
      <div className="flex h-12 items-center justify-between border-b bg-white px-4">
        <div className="font-semibold">Pizarra</div>
        <div className="flex items-center gap-2">
          {isTeacher && (
            <button
              className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-sm hover:bg-zinc-50"
              onClick={clear}
            >
              Limpiar
            </button>
          )}
          {onClose && (
            <button className="text-sm text-zinc-600 hover:underline" onClick={onClose}>
              Cerrar
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <canvas
          ref={canvasRef}
          className="h-full w-full touch-none"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
      </div>

      {!isTeacher && (
        <div className="border-t bg-white px-4 py-2 text-xs text-zinc-600">
          Solo el profesor puede dibujar. Visualización en tiempo real.
        </div>
      )}
    </aside>
  );
}
