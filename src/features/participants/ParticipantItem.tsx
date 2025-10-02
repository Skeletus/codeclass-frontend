import type { ParticipantUser } from "../../lib/participants";

export default function ParticipantItem({
  user,
  online,
  badge,
}: {
  user: ParticipantUser;
  online?: boolean;
  badge?: 'Teacher' | 'Student';
}) {
  const initials = (user.name || user.email)
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white p-2.5 shadow-soft">
      <div className="flex items-center gap-3">
        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full bg-zinc-100 grid place-items-center text-sm font-semibold">
          {initials}
          <span
            className={
              'absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white ' +
              (online ? 'bg-emerald-500' : 'bg-zinc-300')
            }
            title={online ? 'Online' : 'Offline'}
          />
        </div>
        <div>
          <div className="text-sm font-medium text-zinc-900">{user.name || user.email}</div>
          <div className="text-xs text-zinc-500">{user.email}</div>
        </div>
      </div>

      {badge && (
        <span className="rounded-xl bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700">{badge}</span>
      )}
    </div>
  );
}
