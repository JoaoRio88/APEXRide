import type { AlertResult, Place } from '@/services/safety/alertQueue';
import { supabase } from './supabase';

/** Tolerância para o relógio do telemóvel estar um pouco adiantado em relação ao servidor. */
const CLOCK_SKEW_MS = 20000;

/**
 * Pede ao servidor para enviar um push urgente ao contacto de confiança com a
 * localização. Só chega automaticamente se o contacto tiver a APEXRide ligada.
 */
export async function sendCrashAlert(place: Place, signal: AbortSignal): Promise<AlertResult> {
  if (!supabase) return 'demo';
  const { data, error } = await supabase.rpc('send_crash_alert', { p_lon: place.lon, p_lat: place.lat }).abortSignal(signal);
  if (error) {
    console.warn('[queda] alerta não enviado', error.message);
    // Limite de 3 alertas em 10 minutos (send_crash_alert): repetir não adianta.
    if (/vários alertas/.test(error.message)) return 'limite';
    return 'sem_rede';
  }
  return (data as AlertResult) ?? 'sem_rede';
}

/** Estado do alerta mais recente desde `since`, para não o enviar duas vezes quando a resposta se perdeu. */
export async function crashAlertSentSince(since: number, signal: AbortSignal): Promise<AlertResult | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('crash_alerts')
    .select('status')
    .gte('created_at', new Date(since - CLOCK_SKEW_MS).toISOString())
    .order('created_at', { ascending: false })
    .limit(1)
    .abortSignal(signal)
    .maybeSingle<{ status: AlertResult }>();
  return error ? null : (data?.status ?? null);
}
