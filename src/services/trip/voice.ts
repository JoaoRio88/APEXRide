import type { Maneuver } from '../../domain/types';
import type { NavInfo } from './navigation';

/**
 * Indicações por voz, como num GPS: aviso ao longe (~2 km), perto (~400 m) e no
 * momento da manobra. Função pura: diz o que falar e a chave para não repetir
 * (`scope` identifica a etapa e o traçado, que muda quando a rota é recalculada).
 */
export type VoiceCue = { key: string; text: string };

/** Distância falada: "400 metros", "1 quilómetro", "2 quilómetros". */
export function speakDistance(km: number): string {
  if (km < 1) return `${Math.max(100, Math.round(km * 10) * 100)} metros`;
  const k = Math.round(km);
  return k === 1 ? '1 quilómetro' : `${k} quilómetros`;
}

const lowerFirst = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const sentence = (s: string) => s.trim().replace(/[.!]*$/, '.');

function now(m: Maneuver): string {
  return sentence(m.verbal || m.instruction);
}

function ahead(m: Maneuver, km: number, destination: string): string {
  if (m.kind === 'chegada') return `Daqui a ${speakDistance(km)}, chega a ${destination}.`;
  return `Daqui a ${speakDistance(km)}, ${lowerFirst(sentence(m.verbalAlert || m.verbal || m.instruction))}`;
}

export function voiceCue(nav: NavInfo, scope: string, destination: string, spoken: ReadonlySet<string>): VoiceCue | null {
  const m = nav.next;
  if (!m || nav.offRoute) return null;
  const id = `${scope}:${m.beginIndex}`;
  const d = nav.distanceToNextKm;
  const say = (tier: string, text: string): VoiceCue | null => {
    const key = `${id}:${tier}`;
    // Um aviso mais próximo já dito cala os mais distantes.
    if (spoken.has(key) || (tier !== 'agora' && spoken.has(`${id}:agora`)) || (tier === 'longe' && spoken.has(`${id}:perto`))) return null;
    return { key, text };
  };
  if (d <= 0.08) return say('agora', m.kind === 'chegada' ? `Chegou a ${destination}.` : now(m));
  if (d <= 0.45 && d > 0.15) return say('perto', ahead(m, d, destination));
  if (d <= 2.2 && d > 1.2) return say('longe', ahead(m, d, destination));
  return null;
}
