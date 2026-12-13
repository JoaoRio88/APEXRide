import { supabase } from './supabase';

export type CrashAlertStatus = 'enviado' | 'sem_app' | 'sem_contacto' | 'sem_rede';

/**
 * Pede ao servidor para enviar um push urgente ao contacto de confiança com a
 * localização. Só chega automaticamente se o contacto tiver a APEXRide ligada.
 */
export async function sendCrashAlert(lon: number, lat: number): Promise<CrashAlertStatus> {
  if (!supabase) return 'sem_rede';
  const { data, error } = await supabase.rpc('send_crash_alert', { p_lon: lon, p_lat: lat });
  if (error) {
    console.warn('[queda] alerta não enviado', error.message);
    return 'sem_rede';
  }
  return (data as CrashAlertStatus) ?? 'sem_rede';
}
