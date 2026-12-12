/**
 * Paleta APEXRide — dark mode por defeito (OLED + legibilidade ao sol/noite).
 */
export const palette = {
  anthracite: '#121417', // fundo principal
  surface: '#1C1F24', // cartões / superfícies
  surfaceRaised: '#252931', // superfície elevada (inputs, chips inativos)
  border: '#2F343D',
  asphaltOrange: '#FF5E1A', // primária: ações principais
  cobaltBlue: '#2D7FF9', // secundária: traçados de rota
  emerald: '#10B981', // sucesso / segurança
  amber: '#FFB800', // alertas de fronteira / regulamentação
  danger: '#EF4444',
  white: '#FFFFFF',
  textPrimary: '#F5F6F7',
  textSecondary: '#A8AFB9',
  textMuted: '#6B7380',
  black: '#000000',
} as const;

export const colors = {
  background: palette.anthracite,
  surface: palette.surface,
  surfaceRaised: palette.surfaceRaised,
  border: palette.border,
  primary: palette.asphaltOrange,
  onPrimary: palette.white,
  route: palette.cobaltBlue,
  success: palette.emerald,
  warning: palette.amber,
  onWarning: '#1A1300',
  danger: palette.danger,
  text: palette.textPrimary,
  textSecondary: palette.textSecondary,
  textMuted: palette.textMuted,
  /** Fundos translúcidos para banners. */
  warningSoft: 'rgba(255, 184, 0, 0.12)',
  successSoft: 'rgba(16, 185, 129, 0.12)',
  primarySoft: 'rgba(255, 94, 26, 0.14)',
  routeSoft: 'rgba(45, 127, 249, 0.14)',
} as const;

export type ColorToken = keyof typeof colors;
