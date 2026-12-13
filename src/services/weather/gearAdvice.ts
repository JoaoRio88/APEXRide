import type { LngLat, PlannedRoute } from '../../domain/types';

/** Uma hora de previsão (já convertida pelo Supabase a partir da MET Norway). */
export type HourForecast = {
  /** ISO 8601 (UTC) */
  t: string;
  /** °C */
  temp: number;
  /** m/s */
  wind: number;
  /** mm na hora */
  rain: number;
  /** Código de símbolo da MET, ex.: "lightrain", "partlycloudy_day". */
  symbol: string | null;
};

/** Ponto da rota onde vamos ver o tempo, com a hora prevista de passagem. */
export type WeatherPoint = {
  name: string;
  coord: LngLat;
  /** ms desde a época */
  eta: number;
};

export type PointWeather = WeatherPoint & { hour: HourForecast | null };

export type GearAdvice = {
  id: string;
  level: 'aviso' | 'conselho';
  title: string;
  detail: string;
};

/** A MET prevê cerca de 9 dias. */
export const FORECAST_HORIZON_MS = 9 * 24 * 3600 * 1000;

/**
 * Pontos onde consultar o tempo: partida e fim de cada etapa, mais o meio das
 * etapas longas (> 120 km), com a hora prevista de passagem.
 */
export function weatherPoints(route: PlannedRoute, departure: number): WeatherPoint[] {
  const pts: WeatherPoint[] = [];
  const first = route.stages[0];
  if (!first) return pts;
  pts.push({ name: first.from.name, coord: first.from.coord, eta: departure });
  let t = departure;
  for (const s of route.stages) {
    if (s.distanceKm > 120 && s.geometry.length > 2) {
      const mid = s.geometry[Math.floor(s.geometry.length / 2)];
      pts.push({ name: `A meio: ${s.from.name} → ${s.to.name}`, coord: mid, eta: t + (s.durationMin / 2) * 60_000 });
    }
    t += s.durationMin * 60_000;
    pts.push({ name: s.to.name, coord: s.to.coord, eta: t });
  }
  return pts;
}

/** A hora de previsão mais próxima de `at` (até 3 h de diferença; as previsões longas são de 6 em 6 h). */
export function hourAt(hours: HourForecast[], at: number): HourForecast | null {
  let best: HourForecast | null = null;
  let bestDiff = Infinity;
  for (const h of hours) {
    const d = Math.abs(Date.parse(h.t) - at);
    if (d < bestDiff) {
      best = h;
      bestDiff = d;
    }
  }
  return bestDiff <= 3 * 3600 * 1000 ? best : null;
}

const has = (s: string | null, ...words: string[]) => !!s && words.some((w) => s.includes(w));
const kmh = (ms: number) => Math.round(ms * 3.6);

/** Conselhos de equipamento a partir do tempo previsto ao longo da rota. */
export function gearAdvice(points: PointWeather[]): GearAdvice[] {
  const hours = points.map((p) => p.hour).filter((h): h is HourForecast => !!h);
  if (!hours.length) return [];
  const minT = Math.min(...hours.map((h) => h.temp));
  const maxT = Math.max(...hours.map((h) => h.temp));
  const maxWind = Math.max(...hours.map((h) => h.wind));
  const wet = points.filter((p) => p.hour && (p.hour.rain >= 0.2 || has(p.hour.symbol, 'rain', 'sleet', 'snow', 'showers')));
  const snow = points.filter((p) => p.hour && has(p.hour.symbol, 'snow', 'sleet'));
  const fog = points.filter((p) => p.hour && has(p.hour.symbol, 'fog'));
  const thunder = points.filter((p) => p.hour && has(p.hour.symbol, 'thunder'));
  const where = (ps: PointWeather[]) => [...new Set(ps.map((p) => p.name))].slice(0, 3).join(', ');
  const out: GearAdvice[] = [];

  if (snow.length) {
    out.push({ id: 'neve', level: 'aviso', title: 'Neve ou água-neve prevista', detail: `Em ${where(snow)}. Considera adiar ou mudar o percurso.` });
  }
  if (thunder.length) {
    out.push({ id: 'trovoada', level: 'aviso', title: 'Trovoada prevista', detail: `Em ${where(thunder)}. Planeia paragens abrigadas.` });
  }
  if (minT <= 3) {
    out.push({ id: 'gelo', level: 'aviso', title: `Risco de gelo (mín. ${Math.round(minT)} °C)`, detail: 'Cuidado em sombras, pontes e serras ao início da manhã.' });
  }
  if (wet.length) {
    out.push({ id: 'chuva', level: 'conselho', title: 'Fato de chuva e luvas impermeáveis', detail: `Chuva prevista em ${where(wet)}. Leva também viseira antiembaciante.` });
  }
  if (minT < 8) {
    out.push({ id: 'frio', level: 'conselho', title: 'Camada térmica e luvas de inverno', detail: `Mínima de ${Math.round(minT)} °C na rota. Punhos aquecidos ajudam.` });
  } else if (minT < 15) {
    out.push({ id: 'fresco', level: 'conselho', title: 'Forro térmico e luvas de meia-estação', detail: `Entre ${Math.round(minT)} e ${Math.round(maxT)} °C.` });
  }
  if (maxT >= 28) {
    out.push({ id: 'calor', level: 'conselho', title: 'Casaco ventilado e água', detail: `Até ${Math.round(maxT)} °C. Para mais vezes para beber.` });
  }
  if (maxWind >= 15) {
    out.push({ id: 'vento', level: 'aviso', title: `Vento muito forte (${kmh(maxWind)} km/h)`, detail: 'Rajadas laterais perigosas em pontes, viadutos e serras.' });
  } else if (maxWind >= 10) {
    out.push({ id: 'vento', level: 'conselho', title: `Vento forte (${kmh(maxWind)} km/h)`, detail: 'Atenção às rajadas laterais em zonas expostas.' });
  }
  if (fog.length) {
    out.push({ id: 'nevoeiro', level: 'conselho', title: 'Nevoeiro', detail: `Em ${where(fog)}. Colete refletor e luzes ligadas.` });
  }
  return out;
}
