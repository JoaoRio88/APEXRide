import type { LngLat, Place } from '../../domain/types';
import { haversineKm } from '../../utils/geo';
import { fillTemplate } from '../../utils/format';

export const DEFAULT_ARRIVAL_TEMPLATE = 'Chegou a [Localidade], está tudo bem, daqui a pouco liga.';

export type TrustedContact = {
  name: string;
  phone: string; // E.164, ex: +351912345678
  channel: 'whatsapp' | 'sms' | 'push';
  template: string;
  /** Consentimento explícito do utilizador (e confirmação do contacto, em produção). */
  consentGiven: boolean;
};

export type ArrivalState = {
  /** Momento em que o motard entrou no raio de chegada (null se fora). */
  enteredAt: number | null;
  notified: boolean;
};

export const ARRIVAL_RADIUS_KM = 0.4;
/** Tempo parado dentro do raio para considerar "etapa terminada" (evita falsos positivos de passagem). */
export const ARRIVAL_DWELL_MS = 3 * 60 * 1000;

/**
 * Máquina de estados simples de geofence: alimentada a cada leitura de GPS.
 * Devolve o novo estado e se deve disparar a notificação agora.
 */
export function updateArrival(
  state: ArrivalState,
  position: LngLat,
  destination: Place,
  now: number,
): { state: ArrivalState; fire: boolean } {
  if (state.notified) return { state, fire: false };
  const inside = haversineKm(position, destination.coord) <= ARRIVAL_RADIUS_KM;
  if (!inside) return { state: { enteredAt: null, notified: false }, fire: false };
  const enteredAt = state.enteredAt ?? now;
  if (now - enteredAt >= ARRIVAL_DWELL_MS) {
    return { state: { enteredAt, notified: true }, fire: true };
  }
  return { state: { enteredAt, notified: false }, fire: false };
}

export function arrivalMessage(contact: TrustedContact, destination: Place): string {
  return fillTemplate(contact.template || DEFAULT_ARRIVAL_TEMPLATE, { Localidade: destination.name });
}

/**
 * Envia o aviso através da Edge Function `notify-stage-arrival` (Supabase), que fala
 * com o fornecedor (WhatsApp Business / SMS). A app nunca guarda credenciais do fornecedor.
 */
export async function sendArrivalNotice(args: {
  functionsUrl: string;
  accessToken: string;
  tripId: string;
  stageIndex: number;
  message: string;
}): Promise<void> {
  const res = await fetch(`${args.functionsUrl}/notify-stage-arrival`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${args.accessToken}` },
    body: JSON.stringify({ trip_id: args.tripId, stage_index: args.stageIndex, message: args.message }),
  });
  if (!res.ok) throw new Error(`Falha ao avisar contacto (${res.status})`);
}
