import { io, Socket } from 'socket.io-client';

export function createCollabSocket(token: string, sessionId: string) {
  return io(`${import.meta.env.VITE_API_URL}/collab`, {
    transports: ['websocket'],
    auth: { token }, // <- sin "Bearer "
    query: { sessionId },
  });
}
