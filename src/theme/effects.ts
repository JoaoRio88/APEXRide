import { isLight } from './colors';

/**
 * Gradientes e sombras (CSS nativo do React Native: `backgroundImage` e `boxShadow`,
 * sem módulos extra). Dão o brilho e a profundidade das maquetes.
 */
export const gradients = {
  primary: 'linear-gradient(135deg, #FF8A3D 0%, #FF5E1A 55%, #E2470B 100%)',
  success: 'linear-gradient(135deg, #22C995 0%, #10B981 60%, #0C9A6C 100%)',
  card: isLight ? 'linear-gradient(180deg, #F3F0EA 0%, #ECE8E1 100%)' : 'linear-gradient(180deg, #21252B 0%, #1B1E23 100%)',
  sheet: isLight ? 'linear-gradient(180deg, #F1EEE8 0%, #E9E5DE 100%)' : 'linear-gradient(180deg, #1E2227 0%, #16191D 100%)',
  amber: isLight
    ? 'linear-gradient(135deg, rgba(201,138,0,0.18) 0%, rgba(201,138,0,0.08) 100%)'
    : 'linear-gradient(135deg, rgba(255,184,0,0.16) 0%, rgba(255,184,0,0.07) 100%)',
  medal: 'radial-gradient(circle at 35% 30%, #FFF6E3 0%, #F0E2C4 55%, #D9C7A2 100%)',
  mapShade: isLight
    ? 'linear-gradient(180deg, rgba(231,227,220,0) 70%, rgba(231,227,220,0.9) 100%)'
    : 'linear-gradient(180deg, rgba(18,20,23,0) 70%, rgba(18,20,23,0.9) 100%)',
} as const;

export const shadows = {
  card: isLight ? '0px 6px 16px rgba(60,50,35,0.12)' : '0px 8px 20px rgba(0,0,0,0.35)',
  glowPrimary: isLight ? '0px 6px 18px rgba(232,84,15,0.3)' : '0px 8px 28px rgba(255,94,26,0.45)',
  glowSuccess: isLight ? '0px 6px 16px rgba(11,138,95,0.25)' : '0px 8px 24px rgba(16,185,129,0.35)',
  glowRoute: '0px 0px 16px rgba(45,127,249,0.55)',
} as const;
