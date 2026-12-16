import { useCallback, useEffect, useState } from 'react';
import type { LngLat, RouteReportReason, RouteReviewStatus, RouteTheme } from '@/domain/types';
import { refreshCommunity } from './communityRoutes';
import { supabase } from './supabase';

/** Uma volta na fila de revisão do admin (nota intermédia ou denunciada). */
export type ReviewItem = {
  id: string;
  title: string;
  description: string | null;
  author: string | null;
  distanceKm: number;
  durationMin: number | null;
  theme: RouteTheme;
  createdAt: string;
  status: Extract<RouteReviewStatus, 'em_revisao' | 'denunciada'>;
  note: string | null;
  score: number | null;
  /** Resumo da avaliação automática (o que pesou na nota). */
  qualityNotes: string[];
  reports: number;
  reportReasons: Partial<Record<RouteReportReason, number>>;
  avgStars: number | null;
  ratings: number;
  coords: LngLat[];
};

type Raw = Record<string, unknown>;
const num = (v: unknown) => (v == null ? 0 : Number(v) || 0);

function fromRaw(r: Raw): ReviewItem {
  const quality = (r.quality ?? null) as { notes?: string[]; problems?: string[] } | null;
  return {
    id: String(r.id),
    title: String(r.title ?? ''),
    description: (r.description as string | null) ?? null,
    author: (r.author as string | null) ?? null,
    distanceKm: num(r.distance_km),
    durationMin: r.duration_min == null ? null : num(r.duration_min),
    theme: (r.theme as RouteTheme) ?? 'rotas',
    createdAt: String(r.created_at ?? ''),
    status: r.review_status === 'denunciada' ? 'denunciada' : 'em_revisao',
    note: (r.review_note as string | null) ?? null,
    score: r.quality_score == null ? null : num(r.quality_score),
    qualityNotes: [...(quality?.problems ?? []), ...(quality?.notes ?? [])],
    reports: num(r.reports),
    reportReasons: (r.report_reasons as ReviewItem['reportReasons'] | null) ?? {},
    avgStars: r.avg_stars == null ? null : num(r.avg_stars),
    ratings: num(r.ratings),
    coords: (r.coords as LngLat[] | null) ?? [],
  };
}

type QueueState = { items: ReviewItem[] | null; error: string | null; loading: boolean; reload: () => void };

/** Fila de revisão (admin_review_queue). Sem fallback: são dados reais ou nada. */
export function useReviewQueue(): QueueState {
  const [state, setState] = useState<Omit<QueueState, 'reload'>>({ items: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    let alive = true;
    if (!supabase) {
      setState({ items: null, error: 'A app não está ligada ao servidor.', loading: false });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    supabase.rpc('admin_review_queue').then(({ data, error }) => {
      if (!alive) return;
      if (error) setState({ items: null, error: error.message, loading: false });
      else setState({ items: ((data as Raw[] | null) ?? []).map(fromRaw), error: null, loading: false });
    });
    return () => {
      alive = false;
    };
  }, [tick]);
  return { ...state, reload };
}

/** Aprovar (fica pública e validada) ou rejeitar (fica só no perfil do autor). */
export async function decideReview(routeId: string, approve: boolean, note?: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.rpc('admin_review_route', { p_route_id: routeId, p_approve: approve, p_note: note?.trim() || null });
  if (error) throw error;
  await refreshCommunity();
}

export const reportReasonLabel: Record<RouteReportReason, string> = {
  sem_interesse: 'sem interesse',
  mal_gravada: 'mal gravada',
  perigosa: 'perigosa',
  outro: 'outro',
};
