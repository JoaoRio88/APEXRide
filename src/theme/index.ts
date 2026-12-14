export { colors, palette, themeMode, isLight } from './colors';
export type { ColorToken } from './colors';
export { spacing, radius, touch } from './spacing';
export { typography } from './typography';
export { gradients, shadows } from './effects';
export type { TypographyVariant } from './typography';

import { colors } from './colors';
import { radius, spacing, touch } from './spacing';
import { typography } from './typography';

export const theme = { colors, spacing, radius, touch, typography } as const;
export type Theme = typeof theme;
