import type { LngLat, PlannedRoute } from '@/domain/types';
import { supabase } from './supabase';

const wktLine = (coords: LngLat[]) => `SRID=4326;LINESTRING(${coords.map(([x, y]) => `${x} ${y}`).join(', ')})`;
const wktPoint = ([x, y]: LngLat) => `SRID=4326;POINT(${x} ${y})`;

/** Simplifica o traçado para não enviar milhares de pontos (fica 1 em cada n). */
function thin(coords: LngLat[], max = 1500): LngLat[] {
  if (coords.length <= max) return coords;
  const step = Math.ceil(coords.length / max);
  return coords.filter((_, i) => i % step === 0 || i === coords.length - 1);
}

/**
 * Regista a rota (privada) e a viagem ativa no Supabase. Devolve o id da viagem,
 * ou null sem sessão/backend (a viagem continua só no telemóvel).
 */
export async function createRemoteTrip(route: PlannedRoute, notify: boolean): Promise<string | null> {
  if (!supabase) return null;
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return null;

  const first = route.stages[0];
  const last = route.stages[route.stages.length - 1];
  const { data: r, error: rErr } = await supabase
    .from('routes')
    .insert({
      author_id: user.id,
      title: `${first.from.name} → ${last.to.name}`,
      source: 'privada',
      visibility: 'privada',
      distance_km: Math.round(route.distanceKm * 10) / 10,
      duration_min: Math.round(route.durationMin),
      avoid_motorways: route.preferences.avoidMotorways,
      avoid_tolls: route.preferences.avoidTolls,
      prefer_curvy: route.preferences.preferCurvy,
      geom: wktLine(thin(route.geometry)),
    })
    .select('id')
    .single();
  if (rErr) throw rErr;

  const { error: sErr } = await supabase.from('route_stages').insert(
    route.stages.map((s) => ({
      route_id: r.id,
      idx: s.index,
      start_name: s.from.name,
      end_name: s.to.name,
      start_country: s.from.country,
      end_country: s.to.country,
      start_point: wktPoint(s.from.coord),
      end_point: wktPoint(s.to.coord),
      distance_km: Math.round(s.distanceKm * 10) / 10,
      duration_min: Math.round(s.durationMin),
    })),
  );
  if (sErr) throw sErr;

  let contactId: string | null = null;
  if (notify) {
    const { data: c } = await supabase
      .from('safety_contacts')
      .select('id')
      .eq('user_id', user.id)
      .eq('active', true)
      .not('consent_given_at', 'is', null)
      .maybeSingle<{ id: string }>();
    contactId = c?.id ?? null;
  }

  const { data: t, error: tErr } = await supabase
    .from('trips')
    .insert({
      user_id: user.id,
      route_id: r.id,
      status: 'ativa',
      notify_contact_id: contactId,
      started_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (tErr) throw tErr;
  return t.id as string;
}

/**
 * Regista a chegada ao fim da etapa. Se o contacto tiver a app ligada, a base de dados
 * envia-lhe um push (gatilho push_stage_arrival). Devolve o estado final do aviso.
 */
export async function recordStageArrival(tripId: string, stageIndex: number, message: string): Promise<string> {
  if (!supabase) return 'ignorado';
  const { error } = await supabase.from('trip_stage_events').insert({ trip_id: tripId, stage_idx: stageIndex, message });
  if (error && error.code !== '23505') throw error; // 23505: etapa já registada
  const { data } = await supabase
    .from('trip_stage_events')
    .select('status')
    .eq('trip_id', tripId)
    .eq('stage_idx', stageIndex)
    .maybeSingle<{ status: string }>();
  return data?.status ?? 'pendente';
}

/** Fecha a viagem e guarda os destinos das etapas no histórico (anti-repetição da Ideia de Café). */
export async function closeRemoteTrip(
  tripId: string,
  status: 'concluida' | 'cancelada',
  distanceKm: number,
  reached: { name: string; coord: LngLat }[],
): Promise<void> {
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;
  const { error } = await supabase
    .from('trips')
    .update({ status, finished_at: new Date().toISOString(), distance_km: Math.round(distanceKm * 10) / 10 })
    .eq('id', tripId);
  if (error) throw error;
  if (reached.length) {
    await supabase
      .from('visited_places')
      .insert(reached.map((p) => ({ user_id: auth.user!.id, name: p.name, location: wktPoint(p.coord) })));
  }
}
