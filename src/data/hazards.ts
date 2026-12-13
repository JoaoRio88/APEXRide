import type { LngLat } from '../domain/types';

export type HazardKind = 'gravilha' | 'oleo' | 'obras' | 'buraco' | 'animais' | 'acidente';

/** Tipos de perigo, com o tempo até o aviso caducar sozinho (igual ao do servidor). */
export const HAZARD_KINDS: { id: HazardKind; label: string; icon: string; hours: number }[] = [
  { id: 'gravilha', label: 'Gravilha', icon: 'dots-hexagon', hours: 6 },
  { id: 'oleo', label: 'Óleo na estrada', icon: 'water', hours: 4 },
  { id: 'buraco', label: 'Buraco', icon: 'alert-circle-outline', hours: 48 },
  { id: 'obras', label: 'Obras', icon: 'traffic-cone', hours: 72 },
  { id: 'animais', label: 'Animais na via', icon: 'cow', hours: 1 },
  { id: 'acidente', label: 'Acidente', icon: 'car-emergency', hours: 2 },
];

export const hazardInfo = (k: HazardKind) => HAZARD_KINDS.find((h) => h.id === k) ?? HAZARD_KINDS[0];

export type Hazard = {
  id: string;
  kind: HazardKind;
  coord: LngLat;
  note: string | null;
  createdAt: string;
  expiresAt: string;
  /** Quantas pessoas confirmaram que ainda lá está. */
  confirmations: number;
  mine: boolean;
};
