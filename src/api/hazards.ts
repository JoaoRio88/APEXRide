import { useEffect, useState } from 'react';
import { HazardKind, hazardInfo, type Hazard } from '@/data/hazards';
import type { LngLat } from '@/domain/types';
import { notifyHazard } from '@/platform/notifications';
import { ALERT_RADIUS_M, hazardsToAlert } from '@/services/hazards/proximity';
import { haversineKm } from '@/utils/geo';
import { supabase } from './supabase';

type Row = {
  id: string;
  kind: HazardKind;
  lon: number;
  lat: number;
  note: string | null;
  confirmations: number;
  created_at: string;
  expires_at: string;
  mine: boolean;
};

const fromRow = (r: Row): Hazard => ({
  id: r.id,
  kind: r.kind,
  coord: [r.lon, r.lat],
  note: r.note,
  confirmations: r.confirmations,
  createdAt: r.created_at,
  expiresAt: r.expires_at,
  mine: r.mine,
});

/** Perigos ativos num raio à volta de um ponto (vazio sem servidor ou sem rede). */
export async function fetchHazardsNear(at: LngLat, km = 50): Promise<Hazard[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.rpc('hazards_near', { p_lon: at[0], p_lat: at[1], p_km: km });
  if (error) throw error;
  return ((data ?? []) as Row[]).map(fromRow);
}

export async function reportHazard(kind: HazardKind, at: LngLat, note?: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.rpc('report_hazard', { p_kind: kind, p_lon: at[0], p_lat: at[1], p_note: note ?? null });
  if (error) throw new Error(error.message);
  await refreshHazards(at, true);
}

export async function voteHazard(id: string, stillThere: boolean): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { error } = await supabase.rpc('vote_hazard', { p_id: id, p_still: stillThere });
  if (error) throw new Error(error.message);
  if (cache.center) await refreshHazards(cache.center, true);
}

// ---------------------------------------------------------------------------
// Vigia de perigos: uma cache partilhada que se renova ao andar 10 km ou a cada
// 10 minutos. Corre com cada leitura de GPS, também em segundo plano (viagem ou
// gravação), e avisa com notificação e vibração a ~500 m de cada perigo.
// ---------------------------------------------------------------------------
const cache: { center: LngLat | null; at: number; items: Hazard[]; alerted: Set<string>; loading: Promise<void> | null } = {
  center: null,
  at: 0,
  items: [],
  alerted: new Set(),
  loading: null,
};
const listeners = new Set<(h: Hazard[]) => void>();
const alertListeners = new Set<(h: Hazard, distanceM: number) => void>();

export async function refreshHazards(at: LngLat, force = false): Promise<void> {
  const fresh = cache.center && haversineKm(cache.center, at) < 10 && Date.now() - cache.at < 10 * 60_000;
  if (!force && fresh) return;
  if (cache.loading) return cache.loading;
  cache.loading = fetchHazardsNear(at, 50)
    .then((items) => {
      cache.items = items;
      cache.center = at;
      cache.at = Date.now();
      listeners.forEach((l) => l(items));
    })
    .catch((e) => console.warn('[perigos] não foi possível atualizar', e))
    .finally(() => {
      cache.loading = null;
    });
  return cache.loading;
}

/** Chamar com cada posição nova durante a viagem ou a gravação. */
export async function checkHazardsAt(at: LngLat): Promise<void> {
  await refreshHazards(at);
  for (const { hazard, distanceM } of hazardsToAlert(at, cache.items, cache.alerted, Date.now(), ALERT_RADIUS_M)) {
    cache.alerted.add(hazard.id);
    const info = hazardInfo(hazard.kind);
    alertListeners.forEach((l) => l(hazard, distanceM));
    await notifyHazard(`⚠️ ${info.label} a ${distanceM} m`, hazard.note ?? 'Avisado por outro motard. Abranda e vai com cuidado.');
  }
}

/** Perigos à volta (para o mapa). Pede-os ao abrir. */
export function useHazards(center: LngLat | null): Hazard[] {
  const [items, setItems] = useState(cache.items);
  useEffect(() => {
    listeners.add(setItems);
    if (center) refreshHazards(center);
    return () => {
      listeners.delete(setItems);
    };
  }, [center?.[0], center?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  return items;
}

/** Último perigo avisado (para mostrar um cartão grande no ecrã de viagem). */
export function useHazardAlert(): { hazard: Hazard; distanceM: number } | null {
  const [last, setLast] = useState<{ hazard: Hazard; distanceM: number } | null>(null);
  useEffect(() => {
    const l = (hazard: Hazard, distanceM: number) => setLast({ hazard, distanceM });
    alertListeners.add(l);
    return () => {
      alertListeners.delete(l);
    };
  }, []);
  return last;
}
