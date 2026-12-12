/**
 * Normaliza um número para E.164. Números portugueses de 9 dígitos (9xx, 2xx) ganham +351.
 * Devolve null se o resultado não for um E.164 plausível.
 */
export function toE164(input: string): string | null {
  let s = input.replace(/[\s\-().]/g, '');
  if (s.startsWith('00')) s = `+${s.slice(2)}`;
  if (/^[29]\d{8}$/.test(s)) s = `+351${s}`;
  return /^\+[1-9]\d{7,14}$/.test(s) ? s : null;
}
