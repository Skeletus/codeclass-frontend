import api from './api';

export type ParticipantUser = { id: string; name: string; email: string };
export type ParticipantsResponse = {
  teacher: ParticipantUser;
  students: ParticipantUser[];
  counts: { total: number; students: number };
  presence?: { onlineIds: string[] };
};

export async function getParticipants(sessionId: string, withPresence = true) {
  const { data } = await api.get<ParticipantsResponse>(
    `/sessions/${sessionId}/participants`,
    { params: withPresence ? { presence: 1 } : undefined }
  );
  return data;
}
