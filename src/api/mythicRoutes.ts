import { mythicRoutes as mockMythic } from '@/data/mock/mythicRoutes';
import type { CountryCode, LngLat, MythicRoute, Place, RoadSurface } from '@/domain/types';
import { supabase } from './supabase';
import { useRemoteData } from './useRemoteData';

type StageJson = {
  idx: number;
  start_name: string;
  end_name: string;
  start_country: CountryCode | null;
  end_country: CountryCode | null;
  start: LngLat;
  end: LngLat;
};

type Row = {
  id: string;
  title: string;
  tagline: string | null;
  description: string | null;
  countries: CountryCode[];
  distance_km: number | null;
  suggested_days: number | null;
  difficulty: 'facil' | 'media' | 'exigente' | null;
  surface: RoadSurface | null;
  badge_id: string | null;
  highlights: string[];
  stages: StageJson[];
};

const difficulty = { facil: 'fácil', media: 'média', exigente: 'exigente' } as const;
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-');

function stopsOf(stages: StageJson[]): Place[] {
  if (!stages.length) return [];
  const mk = (name: string, country: CountryCode | null, coord: LngLat): Place => ({
    id: slug(name),
    name,
    region: '',
    country: country ?? 'PT',
    coord,
  });
  return [mk(stages[0].start_name, stages[0].start_country, stages[0].start), ...stages.map((s) => mk(s.end_name, s.end_country, s.end))];
}

const localOf = (r: Row) => mockMythic.find((m) => m.id === r.id || slug(m.name) === slug(r.title));

export async function fetchMythicRoutes(): Promise<MythicRoute[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('v_mythic_routes').select('*').order('title');
  if (error) throw error;
  const rows = (data ?? []) as Row[];
  if (!rows.length) return null;
  return rows
    .map((r) => ({
      id: r.id,
      name: r.title,
      tagline: r.tagline ?? r.description ?? '',
      countries: r.countries.length ? r.countries : [...new Set(r.stages.flatMap((s) => [s.start_country, s.end_country]).filter(Boolean))] as CountryCode[],
      distanceKm: Number(r.distance_km ?? 0),
      days: r.suggested_days ?? 1,
      difficulty: difficulty[r.difficulty ?? 'media'],
      surface: r.surface ?? 'bom',
      stops: stopsOf(r.stages),
      badgeId: r.badge_id ?? undefined,
      highlights: r.highlights ?? [],
      // Ainda sem colunas na base de dados: herda dos dados locais (mesmo id ou mesmo nome).
      circular: !!localOf(r)?.circular,
      theme: localOf(r)?.theme,
    }))
    .filter((r) => r.stops.length >= 2);
}

export function useMythicRoutes(): MythicRoute[] {
  return useRemoteData('mythic-routes', mockMythic, fetchMythicRoutes);
}
