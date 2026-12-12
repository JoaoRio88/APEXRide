/** Escala de espaçamento (base 4). */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

/**
 * "Modo Luvas": alvos de toque generosos.
 * As diretrizes de acessibilidade pedem 44–48px; com luvas de mota usamos 56px por defeito.
 */
export const touch = {
  min: 48,
  glove: 56,
  hero: 64,
  /** Espaço mínimo entre dois alvos tocáveis adjacentes. */
  gap: 12,
  /** Área extra de toque à volta de ícones pequenos. */
  hitSlop: { top: 12, bottom: 12, left: 12, right: 12 },
} as const;
