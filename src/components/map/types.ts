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
  /**
   * Modo navegação: o mapa ocupa o espaço todo, sem botões próprios, e a câmara
   * segue esta posição (centrada, inclinada e rodada no sentido da marcha).
   * Com `null` a câmara fica parada onde o motard a deixou.
   */
  follow?: { center: LngLat; bearing: number; zoom?: number } | null;
  /** Espaço ocupado por cima e por baixo (cartões da navegação), em pontos. */
  followPadding?: { top: number; bottom: number };
  /**
   * Posição atual do motard: ponto azul desenhado como marcador nativo, sempre
   * por cima do mapa e das linhas (não depende das camadas do estilo).
   */
  me?: LngLat | null;
  /** Em navegação: mostra o resto da rota inteiro (enquadra `fitTo`). */
  overview?: boolean;
  /** O motard arrastou o mapa (deixa de seguir até carregar em "Recentrar"). */
  onUserPan?: () => void;
};

/** Props internas do mapa nativo. */
export type NativeMapProps = ApexMapProps & { fullscreen?: boolean; onExpand?: () => void; onClose?: () => void };

/** Enquadramento por defeito: Península Ibérica + sudoeste de França. */
export const IBERIA: [number, number, number, number] = [-9.8, 36.6, 1.9, 44.0];
