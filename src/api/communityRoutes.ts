import { communityRoutes as mockCommunity } from '@/data/mock/community';
import type { CommunityRoute, CountryCode, LngLat, RoadSurface, RouteTheme } from '@/domain/types';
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

/** Guarda a volta gravada em `routes` (pública ou privada). Devolve o id. */
export async function publishRecording(userId: string, rec: Recording, input: PublishInput): Promise<string> {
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
    })
    .select('id')
    .single();
  if (error) throw error;
  await refreshCommunity();
  return (data as { id: string }).id;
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

export async function setRouteVisibility(routeId: string, visibility: 'publica' | 'privada'): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase
    .from('routes')
    .update({ visibility, published_at: visibility === 'publica' ? new Date().toISOString() : null })
    .eq('id', routeId);
  if (error) throw error;
  await refreshCommunity();
}

export async function deleteRoute(routeId: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.from('routes').delete().eq('id', routeId);
  if (error) throw error;
  await refreshCommunity();
}
