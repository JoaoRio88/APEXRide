import { Platform, TextStyle } from 'react-native';

/**
 * Tipografia: fonte do sistema (SF Pro / Roboto) em pesos fortes e tamanhos grandes,
 * legíveis com o capacete posto e a mota parada.
 */
const family = Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' });
const familyCondensed = Platform.select({ ios: 'System', android: 'sans-serif-condensed', default: 'System' });

export const typography = {
  display: { fontFamily: familyCondensed, fontSize: 34, lineHeight: 40, fontWeight: '800', letterSpacing: -0.5 },
  h1: { fontFamily: family, fontSize: 28, lineHeight: 34, fontWeight: '800' },
  h2: { fontFamily: family, fontSize: 22, lineHeight: 28, fontWeight: '700' },
  h3: { fontFamily: family, fontSize: 18, lineHeight: 24, fontWeight: '700' },
  body: { fontFamily: family, fontSize: 17, lineHeight: 24, fontWeight: '500' },
  bodyStrong: { fontFamily: family, fontSize: 17, lineHeight: 24, fontWeight: '700' },
  label: { fontFamily: family, fontSize: 15, lineHeight: 20, fontWeight: '600' },
  caption: { fontFamily: family, fontSize: 13, lineHeight: 18, fontWeight: '500' },
  button: { fontFamily: family, fontSize: 18, lineHeight: 22, fontWeight: '800', letterSpacing: 0.3 },
  /** Números grandes (km, tempo) para leitura rápida. */
  metric: { fontFamily: familyCondensed, fontSize: 30, lineHeight: 34, fontWeight: '800' },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;
