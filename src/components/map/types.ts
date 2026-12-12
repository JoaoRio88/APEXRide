import type { LngLat } from '@/domain/types';

export type MapLine = { id: string; coords: LngLat[]; color: string; width?: number; dashed?: boolean };
export type MapPoint = { id: string; coord: LngLat; color: string; label?: string; size?: number };

export type ApexMapProps = {
  lines?: MapLine[];
  points?: MapPoint[];
  /** Enquadra o mapa nestes pontos; se vazio usa a Península Ibérica. */
  fitTo?: LngLat[];
  height?: number;
  onPressCoord?: (coord: LngLat) => void;
  /** Texto curto mostrado por cima do mapa (ex.: "Toca numa vila para a adicionar"). */
  hint?: string;
  /** Sem cantos nem margens laterais (mapa de ponta a ponta, como no Planeador). */
  bleed?: boolean;
  /** Mostra o botão para abrir o mapa em ecrã inteiro (por defeito: sim). */
  expandable?: boolean;
  /** Etiqueta no canto inferior direito (ex.: "Offline · Europa"). */
  badge?: string;
};

/** Props internas do mapa nativo. */
export type NativeMapProps = ApexMapProps & { fullscreen?: boolean; onExpand?: () => void; onClose?: () => void };

/** Enquadramento por defeito: Península Ibérica + sudoeste de França. */
export const IBERIA: [number, number, number, number] = [-9.8, 36.6, 1.9, 44.0];
