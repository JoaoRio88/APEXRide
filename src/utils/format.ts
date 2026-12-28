export function formatKm(km: number): string {
  return km >= 100 ? `${Math.round(km)} km` : `${km.toFixed(1).replace('.', ',')} km`;
}

export function formatDuration(min: number): string {
  const m = Math.round(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h}h` : `${h}h${String(r).padStart(2, '0')}`;
}

export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\[(\w+)\]/g, (_, k: string) => vars[k] ?? `[${k}]`);
}

/** "2026-12-28" → "28/12/2026" */
export function formatIsoDate(iso: string): string {
  return iso.slice(0, 10).split('-').reverse().join('/');
}
