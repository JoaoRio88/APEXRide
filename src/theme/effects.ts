/**
 * Gradientes e sombras (CSS nativo do React Native: `backgroundImage` e `boxShadow`,
 * sem módulos extra). Dão o brilho e a profundidade das maquetes.
 */
export const gradients = {
  primary: 'linear-gradient(135deg, #FF8A3D 0%, #FF5E1A 55%, #E2470B 100%)',
  success: 'linear-gradient(135deg, #22C995 0%, #10B981 60%, #0C9A6C 100%)',
  card: 'linear-gradient(180deg, #21252B 0%, #1B1E23 100%)',
  sheet: 'linear-gradient(180deg, #1E2227 0%, #16191D 100%)',
  amber: 'linear-gradient(135deg, rgba(255,184,0,0.16) 0%, rgba(255,184,0,0.07) 100%)',
  medal: 'radial-gradient(circle at 35% 30%, #FFF6E3 0%, #F0E2C4 55%, #D9C7A2 100%)',
  mapShade: 'linear-gradient(180deg, rgba(18,20,23,0) 70%, rgba(18,20,23,0.9) 100%)',
} as const;

export const shadows = {
  card: '0px 8px 20px rgba(0,0,0,0.35)',
  glowPrimary: '0px 8px 28px rgba(255,94,26,0.45)',
  glowSuccess: '0px 8px 24px rgba(16,185,129,0.35)',
  glowRoute: '0px 0px 16px rgba(45,127,249,0.55)',
} as const;
