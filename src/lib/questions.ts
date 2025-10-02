import api from './api';

export type Question = {
  id: string;
  title?: string;
  body: string;
  status: 'OPEN' | 'ANSWERED';
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string };
  answerText?: string | null;
  answeredAt?: string | null;
  answeredBy?: { id: string; name: string } | null;
};

export async function listQuestions(sessionId: string, status?: 'OPEN' | 'ANSWERED') {
  const { data } = await api.get<Question[]>(
    `/sessions/${sessionId}/questions`,
    { params: { status } }
  );
  return data;
}

export async function askQuestion(sessionId: string, payload: { title?: string; body: string }) {
  const { data } = await api.post(`/sessions/${sessionId}/questions`, payload);
  return data as Question;
}

export async function answerQuestion(id: string, payload: { answer: string }) {
  const { data } = await api.patch(`/questions/${id}/answer`, payload);
  return data as Question;
}

export async function updateQuestionStatus(id: string, status: 'OPEN' | 'ANSWERED') {
  const { data } = await api.patch(`/questions/${id}/status`, { status });
  return data as Question;
}
