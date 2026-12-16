import { useCallback, useEffect, useState } from 'react';
import { communityRoutes as mockCommunity } from '@/data/mock/community';
import type { CountryCode } from '@/domain/types';
import { normalizeUsername } from '@/utils/messages';
import { refreshConversations } from './messages';
import { supabase } from './supabase';

/** Perfil público de um motard (o que os outros veem). */
export type RiderProfile = {
  id: string | null;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  homeCountry: CountryCode | null;
  memberSince: string | null;
  bike: { brand: string; model: string; year: number | null; photoUrl: string | null } | null;
  publicRides: number;
  publicKm: number;
  isMe: boolean;
  allowMessages: boolean;
  canMessage: boolean;
  blockedByMe: boolean;
  reportedByMe: boolean;
};

export type RiderSummary = { id: string; username: string; displayName: string | null; avatarUrl: string | null; publicRides: number };

export type RiderReportReason = 'spam' | 'ofensivo' | 'assedio' | 'outro';

type Raw = Record<string, unknown>;

function fromRaw(r: Raw): RiderProfile {
  const bike = r.bike as Raw | null;
  return {
    id: String(r.id),
    username: String(r.username),
    displayName: (r.display_name as string | null) ?? null,
    avatarUrl: (r.avatar_url as string | null) ?? null,
    homeCountry: (r.home_country as CountryCode | null) ?? null,
    memberSince: (r.member_since as string | null) ?? null,
    bike: bike
      ? { brand: String(bike.brand), model: String(bike.model), year: (bike.year as number | null) ?? null, photoUrl: (bike.photo_url as string | null) ?? null }
      : null,
    publicRides: Number(r.public_rides ?? 0),
    publicKm: Number(r.public_km ?? 0),
    isMe: !!r.is_me,
    allowMessages: !!r.allow_messages,
    canMessage: !!r.can_message,
    blockedByMe: !!r.blocked_by_me,
    reportedByMe: !!r.reported_by_me,
  };
}

/** Sem servidor: monta um perfil a partir das voltas de exemplo desse autor. */
function mockProfile(username: string): RiderProfile | null {
  const rides = mockCommunity.filter((r) => r.author.toLowerCase() === username);
  if (!rides.length) return null;
  return {
    id: null,
    username,
    displayName: null,
    avatarUrl: null,
    homeCountry: rides[0].country,
    memberSince: null,
    bike: null,
    publicRides: rides.length,
    publicKm: Math.round(rides.reduce((a, r) => a + r.distanceKm, 0)),
    isMe: false,
    allowMessages: false,
    canMessage: false,
    blockedByMe: false,
    reportedByMe: false,
  };
}

type ProfileState = { profile: RiderProfile | null; loading: boolean; error: string | null; reload: () => void };

/** Perfil público por @utilizador (com fallback para os exemplos locais). */
export function useRiderProfile(rawUsername: string | undefined): ProfileState {
  const username = normalizeUsername(rawUsername ?? '');
  const [state, setState] = useState<Omit<ProfileState, 'reload'>>({ profile: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    let alive = true;
    if (!username) {
      setState({ profile: null, loading: false, error: null });
      return;
    }
    if (!supabase) {
      setState({ profile: mockProfile(username), loading: false, error: null });
      return;
    }
    setState((s) => ({ ...s, loading: true }));
    supabase.rpc('rider_profile', { p_username: username }).then(({ data, error }) => {
      if (!alive) return;
      if (error) setState({ profile: mockProfile(username), loading: false, error: error.message });
      else setState({ profile: data ? fromRaw(data as Raw) : mockProfile(username), loading: false, error: null });
    });
    return () => {
      alive = false;
    };
  }, [username, tick]);
  return { ...state, reload };
}

/** Pesquisa de motards por nome ou @utilizador (mínimo 2 letras). */
export async function searchRiders(query: string): Promise<RiderSummary[]> {
  const q = normalizeUsername(query);
  if (q.length < 2) return [];
  if (!supabase) {
    const counts = new Map<string, number>();
    mockCommunity.forEach((r) => counts.set(r.author, (counts.get(r.author) ?? 0) + 1));
    return [...counts]
      .filter(([u]) => u.toLowerCase().includes(q))
      .map(([u, n]) => ({ id: u, username: u, displayName: null, avatarUrl: null, publicRides: n }));
  }
  const { data, error } = await supabase.rpc('search_riders', { p_query: q });
  if (error) throw error;
  return ((data as Raw[] | null) ?? []).map((r) => ({
    id: String(r.id),
    username: String(r.username),
    displayName: (r.display_name as string | null) ?? null,
    avatarUrl: (r.avatar_url as string | null) ?? null,
    publicRides: Number(r.public_rides ?? 0),
  }));
}

export async function blockRider(riderId: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) throw new Error('Entra na tua conta primeiro.');
  const { error } = await supabase.from('user_blocks').insert({ blocker_id: uid, blocked_id: riderId });
  if (error && error.code !== '23505') throw error; // já estava bloqueado
  await refreshConversations();
}

export async function unblockRider(riderId: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.from('user_blocks').delete().eq('blocked_id', riderId);
  if (error) throw error;
  await refreshConversations();
}

/** Denuncia um motard (uma vez por pessoa). O admin vê as denúncias no painel. */
export async function reportRider(riderId: string, reason: RiderReportReason, note?: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) throw new Error('Entra na tua conta primeiro.');
  const { error } = await supabase
    .from('user_reports')
    .insert({ reporter_id: uid, reported_id: riderId, reason, note: note?.trim() || null });
  if (error && error.code !== '23505') throw error; // já tinha denunciado
}

/** Quem bloqueei, para poder desbloquear. */
export function useBlockedRiders(enabled: boolean): { riders: RiderSummary[]; reload: () => void } {
  const [riders, setRiders] = useState<RiderSummary[]>([]);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    if (!enabled || !supabase) return;
    let alive = true;
    supabase.rpc('my_blocked_riders').then(({ data, error }) => {
      if (!alive || error) return;
      setRiders(
        ((data as Raw[] | null) ?? []).map((r) => ({
          id: String(r.id),
          username: String(r.username),
          displayName: (r.display_name as string | null) ?? null,
          avatarUrl: (r.avatar_url as string | null) ?? null,
          publicRides: 0,
        })),
      );
    });
    return () => {
      alive = false;
    };
  }, [enabled, tick]);
  return { riders, reload };
}

export const riderReportLabel: Record<RiderReportReason, string> = {
  spam: 'Spam',
  ofensivo: 'Ofensivo',
  assedio: 'Assédio',
  outro: 'Outro',
};

export type RiderReportItem = { username: string; reason: RiderReportReason; note: string | null; createdAt: string; total: number };

/** Denúncias de motards para o painel de admin (sem fallback: dados reais ou nada). */
export function useRiderReports(): { items: RiderReportItem[] | null; error: string | null } {
  const [state, setState] = useState<{ items: RiderReportItem[] | null; error: string | null }>({ items: null, error: null });
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.rpc('admin_user_reports').then(({ data, error }) => {
      if (!alive) return;
      if (error) setState({ items: null, error: error.message });
      else
        setState({
          error: null,
          items: ((data as Raw[] | null) ?? []).map((r) => ({
            username: String(r.reported_username),
            reason: r.reason as RiderReportReason,
            note: (r.note as string | null) ?? null,
            createdAt: String(r.created_at),
            total: Number(r.total ?? 1),
          })),
        });
    });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
