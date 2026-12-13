import { useCallback, useEffect, useState } from 'react';
import { RiderStats } from '@/data/badges';
import { supabase } from './supabase';

type Raw = Record<string, number | null | undefined>;
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : Number(v) || 0);

function toStats(r: Raw): RiderStats {
  return {
    rides: num(r.rides),
    publicRides: num(r.public_rides),
    km: num(r.km),
    longestRide: num(r.longest_ride),
    countries: num(r.countries),
    questionsAsked: num(r.questions_asked),
    answersGiven: num(r.answers_given),
    ratingsGiven: num(r.ratings_given),
    tripsDone: num(r.trips_done),
  };
}

/**
 * Métricas do motard para os selos e o nível (my_stats no servidor).
 * Devolve null sem sessão ou se o servidor ainda não tiver a função:
 * aí o perfil usa as contas feitas com as voltas que já tem.
 */
export function useMyStats(userId: string | undefined, refreshKey = 0): RiderStats | null {
  const [stats, setStats] = useState<RiderStats | null>(null);
  useEffect(() => {
    let alive = true;
    if (!supabase || !userId) {
      setStats(null);
      return;
    }
    supabase.rpc('my_stats').then(({ data, error }) => {
      if (!alive) return;
      if (error || !data) {
        if (error) console.warn('[selos] my_stats indisponível', error.message);
        setStats(null);
        return;
      }
      setStats(toStats(data as Raw));
    });
    return () => {
      alive = false;
    };
  }, [userId, refreshKey]);
  return stats;
}

/** Se a conta tem acesso ao painel (tabela app_admins, gerida só no Supabase). */
export function useIsAdmin(userId: string | undefined): boolean {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let alive = true;
    if (!supabase || !userId) {
      setAdmin(false);
      return;
    }
    supabase.rpc('am_i_admin').then(({ data, error }) => {
      if (alive) setAdmin(!error && data === true);
    });
    return () => {
      alive = false;
    };
  }, [userId]);
  return admin;
}

export type WeekPoint = { week: string; users: number; rides: number };
export type TopRoute = { title: string; km: number | null; ratings: number; stars: number | null };
export type AdminStats = {
  generatedAt: string;
  users: number;
  users7d: number;
  users30d: number;
  active30d: number;
  rides: number;
  ridesPublic: number;
  km: number;
  questions: number;
  answers: number;
  ratings: number;
  trips: number;
  tripsDone: number;
  bikes: number;
  weekly: WeekPoint[];
  topRoutes: TopRoute[];
};

type AdminState = { data: AdminStats | null; error: string | null; loading: boolean; reload: () => void };

/** Números agregados para o painel (admin_stats). Sem fallback de propósito: são dados reais ou nada. */
export function useAdminStats(): AdminState {
  const [state, setState] = useState<Omit<AdminState, 'reload'>>({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    let alive = true;
    if (!supabase) {
      setState({ data: null, error: 'A app não está ligada ao servidor.', loading: false });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    supabase.rpc('admin_stats').then(({ data, error }) => {
      if (!alive) return;
      if (error || !data) {
        setState({ data: null, error: error?.message ?? 'Sem dados.', loading: false });
        return;
      }
      const r = data as Record<string, unknown>;
      setState({
        loading: false,
        error: null,
        data: {
          generatedAt: String(r.generated_at ?? ''),
          users: num(r.users),
          users7d: num(r.users_7d),
          users30d: num(r.users_30d),
          active30d: num(r.active_30d),
          rides: num(r.rides),
          ridesPublic: num(r.rides_public),
          km: num(r.km),
          questions: num(r.questions),
          answers: num(r.answers),
          ratings: num(r.ratings),
          trips: num(r.trips),
          tripsDone: num(r.trips_done),
          bikes: num(r.bikes),
          weekly: ((r.weekly as Raw[] | null) ?? []).map((w) => ({ week: String(w.week), users: num(w.users), rides: num(w.rides) })),
          topRoutes: ((r.top_routes as Raw[] | null) ?? []).map((t) => ({
            title: String(t.title),
            km: t.km == null ? null : num(t.km),
            ratings: num(t.ratings),
            stars: t.stars == null ? null : num(t.stars),
          })),
        },
      });
    });
    return () => {
      alive = false;
    };
  }, [tick]);
  return { ...state, reload };
}
