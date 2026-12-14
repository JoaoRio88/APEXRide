import { readThemeModeSync, type ThemeMode } from '@/platform/themePreference';

/**
 * Paleta APEXRide. Escuro por defeito (OLED + legibilidade à noite); o claro usa
 * tons de areia e cinza quente, sem branco puro, para não encandear ao sol.
 */
const darkPalette = {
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
};

const lightPalette: typeof darkPalette = {
  anthracite: '#E7E3DC', // fundo: areia suave
  surface: '#F1EEE8', // cartões: marfim (nunca #FFF)
  surfaceRaised: '#DCD7CE',
  border: '#C9C3B8',
  asphaltOrange: '#E8540F',
  cobaltBlue: '#1E63D6',
  emerald: '#0B8A5F',
  amber: '#C98A00',
  danger: '#C62828',
  white: '#FFFFFF',
  textPrimary: '#1D2025',
  textSecondary: '#4B525C',
  textMuted: '#767D87',
  black: '#000000',
};

/** Tema ativo (lido no arranque; mudar o tema recarrega a app). */
export const themeMode: ThemeMode = readThemeModeSync();
export const isLight = themeMode === 'claro';

export const palette = isLight ? lightPalette : darkPalette;

const shared = {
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
};

export const colors = {
  ...shared,
  /** Fundos translúcidos para banners. */
  warningSoft: isLight ? 'rgba(201, 138, 0, 0.14)' : 'rgba(255, 184, 0, 0.12)',
  successSoft: isLight ? 'rgba(11, 138, 95, 0.12)' : 'rgba(16, 185, 129, 0.12)',
  primarySoft: isLight ? 'rgba(232, 84, 15, 0.12)' : 'rgba(255, 94, 26, 0.14)',
  routeSoft: isLight ? 'rgba(30, 99, 214, 0.12)' : 'rgba(45, 127, 249, 0.14)',
  /** Texto e ícones azuis (links, botões de contorno). */
  routeText: isLight ? '#1C57BD' : '#5B9BFF',
  /** Traçado da rota no mapa: mais vivo no escuro e com contorno claro para não se perder. */
  routeLine: isLight ? '#1E63D6' : '#3B9BFF',
  routeCasing: isLight ? '#0B2A5C' : '#F5F6F7',
  /** Traçado já percorrido / etapas passadas. */
  routeDone: isLight ? '#8E96A3' : '#7C8594',
  /** Contorno do texto em cima do mapa. */
  mapHalo: isLight ? '#F1EEE8' : '#000000',
  /** Fundo translúcido de etiquetas e botões por cima do mapa. */
  overlay: isLight ? 'rgba(241,238,232,0.94)' : 'rgba(18,20,23,0.88)',
  /** Fundo de modais (por baixo da folha). */
  backdrop: isLight ? 'rgba(29,32,37,0.45)' : 'rgba(0,0,0,0.6)',
  /** Fundo neutro de fotos e miniaturas enquanto carregam. */
  placeholder: isLight ? '#D6D1C7' : '#171A1F',
  /** Puxador das folhas e badges neutros. */
  handle: isLight ? '#B9B2A6' : '#3A3F48',
  /** Texto sobre verde (botão de sucesso). */
  onSuccess: isLight ? '#FFFFFF' : '#04140E',
};

export type ColorToken = keyof typeof colors;
