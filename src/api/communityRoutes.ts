import { communityRoutes as mockCommunity } from '@/data/mock/community';
import type { CommunityRoute, CountryCode, LngLat, RoadSurface, RouteReportReason, RouteReviewStatus, RouteTheme } from '@/domain/types';
import type { RideQuality } from '@/services/recording/quality';
import { countryAt } from '@/services/borders';
import { simplify, toEwktLineString, type Recording } from '@/services/recording/recorder';
import { supabase } from './supabase';
import { trimEnds } from '@/services/recording/privacyTrim';
import { reloadRemoteData, useRemoteData } from './useRemoteData';

type Row = {
  id: string;
  title: string;
  description: string | null;
  surface: RoadSurface | null;
  distance_km: number | null;
  duration_min: number | null;
  countries: CountryCode[];
  visibility: 'publica' | 'privada' | 'amigos';
  published_at: string | null;
  is_mine: boolean | null;
  author: string | null;
  avg_stars: number | null;
  ratings: number;
  photos: number;
  coords: LngLat[] | null;
  questions?: number;
  pending_questions?: number;
  theme?: RouteTheme | null;
  review_status?: RouteReviewStatus | null;
  quality_score?: number | null;
  review_note?: string | null;
  reported_by_me?: boolean | null;
};

function fromRow(r: Row): CommunityRoute {
  const geometry = r.coords ?? [];
  return {
    id: r.id,
    title: r.title,
    description: r.description ?? undefined,
    author: r.author ?? 'motard',
    distanceKm: Number(r.distance_km ?? 0),
    durationMin: r.duration_min ?? undefined,
    surface: r.surface,
    avgStars: r.avg_stars != null ? Number(r.avg_stars) : null,
    ratings: Number(r.ratings ?? 0),
    photos: Number(r.photos ?? 0),
    coord: geometry[0] ?? [0, 0],
    country: r.countries[0] ?? (geometry[0] ? countryAt(geometry[0]) : null) ?? 'PT',
    geometry,
    visibility: r.visibility === 'publica' ? 'publica' : 'privada',
    mine: !!r.is_mine,
    publishedAt: r.published_at ?? undefined,
    questions: Number(r.questions ?? 0),
    pendingQuestions: Number(r.pending_questions ?? 0),
    theme: r.theme ?? 'rotas',
    reviewStatus: r.review_status ?? null,
    qualityScore: r.quality_score ?? null,
    reviewNote: r.review_note ?? null,
    reportedByMe: !!r.reported_by_me,
  };
}

export type CommunityData = {
  /** De onde vêm: Supabase (reais) ou exemplos locais. */
  source: 'supabase' | 'exemplos';
  routes: CommunityRoute[];
};

const FALLBACK: CommunityData = { source: 'exemplos', routes: mockCommunity };

export async function fetchCommunityRoutes(): Promise<CommunityData | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('v_community_routes')
    .select('*')
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(100);
  if (error) throw error;
  return { source: 'supabase', routes: ((data ?? []) as Row[]).map(fromRow) };
}

const KEY = 'community-routes';

/** Rotas da comunidade (reais quando há Supabase; senão, exemplos de demonstração). */
export function useCommunityRoutes(): CommunityData {
  return useRemoteData<CommunityData>(KEY, FALLBACK, fetchCommunityRoutes);
}

export function refreshCommunity(): Promise<void> {
  return reloadRemoteData(KEY);
}

export type PublishInput = {
  title: string;
  description?: string;
  surface: RoadSurface | null;
  visibility: 'publica' | 'privada';
  theme: RouteTheme;
};

/** Resultado de guardar: o servidor pode deixar a volta privada ou em revisão. */
export type PublishResult = { id: string; visibility: 'publica' | 'privada'; reviewStatus: RouteReviewStatus | null };

/** Guarda a volta gravada em `routes` (pública ou privada), com a avaliação de qualidade. */
export async function publishRecording(userId: string, rec: Recording, input: PublishInput, quality: RideQuality): Promise<PublishResult> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  // Nunca guarda no servidor os primeiros e últimos 500 m (protege a morada de quem grava).
  const line = simplify(trimEnds(rec.points.map((p) => p.coord)), 10);
  if (line.length < 2) throw new Error('A volta é demasiado curta para guardar.');
  const countries = [...new Set(line.map((c) => countryAt(c)).filter((c): c is CountryCode => !!c))];
  const { data, error } = await supabase
    .from('routes')
    .insert({
      author_id: userId,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      source: 'comunidade',
      visibility: input.visibility,
      surface: input.surface,
      theme: input.theme,
      countries,
      distance_km: Math.round(rec.distanceKm * 10) / 10,
      duration_min: Math.round(rec.movingMin),
      geom: toEwktLineString(line),
      published_at: input.visibility === 'publica' ? new Date().toISOString() : null,
      quality_score: quality.score,
      quality: { minimumsOk: quality.minimumsOk, problems: quality.problems, parts: quality.parts, metrics: quality.metrics, notes: quality.notes },
    })
    .select('id, visibility, review_status')
    .single();
  if (error) throw error;
  await refreshCommunity();
  const row = data as { id: string; visibility: 'publica' | 'privada'; review_status: RouteReviewStatus | null };
  return { id: row.id, visibility: row.visibility, reviewStatus: row.review_status ?? null };
}

export async function rateRoute(userId: string, routeId: string, stars: number, surface: RoadSurface | null): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase
    .from('route_ratings')
    .upsert({ route_id: routeId, user_id: userId, stars, surface }, { onConflict: 'route_id,user_id' });
  if (error) throw error;
  await refreshCommunity();
}

export async function myRating(routeId: string): Promise<number | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('my_route_rating', { p_route_id: routeId });
  if (error) return null;
  return (data as number | null) ?? null;
}

/** Muda quem vê. O servidor pode recusar a passagem a pública (nota baixa, em revisão, rejeitada). */
export async function setRouteVisibility(routeId: string, visibility: 'publica' | 'privada'): Promise<Omit<PublishResult, 'id'>> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { data, error } = await supabase
    .from('routes')
    .update({ visibility, published_at: visibility === 'publica' ? new Date().toISOString() : null })
    .eq('id', routeId)
    .select('visibility, review_status')
    .single();
  if (error) throw error;
  await refreshCommunity();
  const row = data as { visibility: 'publica' | 'privada'; review_status: RouteReviewStatus | null };
  return { visibility: row.visibility, reviewStatus: row.review_status ?? null };
}

/** Denuncia uma volta de outra pessoa (uma vez por pessoa). Com várias denúncias sai do mapa. */
export async function reportRoute(routeId: string, reason: RouteReportReason, note?: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.from('route_reports').insert({ route_id: routeId, reason, note: note?.trim() || null });
  if (error && error.code !== '23505') throw error; // 23505: já tinha denunciado
  await refreshCommunity();
}

/** Texto para o autor sobre o estado da volta. */
export function reviewStatusText(status: RouteReviewStatus | null | undefined, visibility: 'publica' | 'privada'): string | null {
  switch (status) {
    case 'por_validar':
      return visibility === 'publica' ? 'Na comunidade, por validar: fica validada quando tiver boas avaliações.' : null;
    case 'validada':
      return visibility === 'publica' ? 'Validada pela comunidade.' : null;
    case 'em_revisao':
      return 'À espera de revisão antes de aparecer na comunidade. Entretanto só tu a vês.';
    case 'denunciada':
      return 'Saiu da comunidade por ter várias denúncias e está a ser revista. Entretanto só tu a vês.';
    case 'rejeitada':
      return 'Não foi aceite na comunidade. Continua guardada no teu perfil.';
    default:
      return null;
  }
}

export async function deleteRoute(routeId: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.from('routes').delete().eq('id', routeId);
  if (error) throw error;
  await refreshCommunity();
}

/** Voltas públicas de um motard (para o perfil público). Sem servidor, usa os exemplos. */
export async function fetchRoutesByAuthor(username: string): Promise<CommunityRoute[]> {
  const fallback = mockCommunity.filter((r) => r.author.toLowerCase() === username.toLowerCase());
  if (!supabase) return fallback;
  const { data, error } = await supabase
    .from('v_community_routes')
    .select('*')
    .eq('author', username)
    .eq('visibility', 'publica')
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(100);
  if (error) {
    console.warn('[comunidade] voltas do motard: a usar exemplos', error.message);
    return fallback;
  }
  return ((data ?? []) as Row[]).map(fromRow);
}
