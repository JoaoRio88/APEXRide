import { useCallback, useEffect, useState } from 'react';
import { refreshCommunity } from './communityRoutes';
import { supabase } from './supabase';

export type RouteQuestion = {
  id: string;
  routeId: string;
  body: string;
  status: 'pendente' | 'publicada' | 'rejeitada';
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  author: string;
  mine: boolean;
  /** Sou o autor da volta (posso moderar). */
  iModerate: boolean;
};

type Row = {
  id: string;
  route_id: string;
  body: string;
  status: RouteQuestion['status'];
  answer: string | null;
  answered_at: string | null;
  created_at: string;
  author: string | null;
  is_mine: boolean | null;
  i_moderate: boolean | null;
};

const fromRow = (r: Row): RouteQuestion => ({
  id: r.id,
  routeId: r.route_id,
  body: r.body,
  status: r.status,
  answer: r.answer,
  answeredAt: r.answered_at,
  createdAt: r.created_at,
  author: r.author ?? 'motard',
  mine: !!r.is_mine,
  iModerate: !!r.i_moderate,
});

/** Perguntas de uma volta que o utilizador pode ver (o RLS decide quais). */
export function useRouteQuestions(routeId: string | undefined) {
  const [questions, setQuestions] = useState<RouteQuestion[]>([]);
  const [available, setAvailable] = useState(!!supabase);

  const reload = useCallback(async () => {
    if (!supabase || !routeId) return;
    const { data, error } = await supabase
      .from('v_route_questions')
      .select('*')
      .eq('route_id', routeId)
      .order('created_at', { ascending: false });
    if (error) {
      setAvailable(false);
      return;
    }
    setAvailable(true);
    setQuestions(((data ?? []) as Row[]).map(fromRow));
  }, [routeId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { questions, available, reload };
}

export async function askQuestion(userId: string, routeId: string, body: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.from('route_questions').insert({ route_id: routeId, author_id: userId, body: body.trim() });
  if (error) throw error;
}

/** Aprovar (com resposta opcional) ou rejeitar. Só o autor da volta. */
export async function moderateQuestion(questionId: string, publish: boolean, answer?: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.rpc('moderate_question', {
    p_question_id: questionId,
    p_publish: publish,
    p_answer: answer?.trim() || null,
  });
  if (error) throw error;
  await refreshCommunity();
}

export async function deleteQuestion(questionId: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.from('route_questions').delete().eq('id', questionId);
  if (error) throw error;
  await refreshCommunity();
}
