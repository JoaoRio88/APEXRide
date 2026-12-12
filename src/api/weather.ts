import { useEffect, useState } from 'react';
import type { PlannedRoute } from '@/domain/types';
import {
  FORECAST_HORIZON_MS,
  hourAt,
  type HourForecast,
  type PointWeather,
  weatherPoints,
} from '@/services/weather/gearAdvice';
import { supabase } from './supabase';

type Forecast = { hours: HourForecast[]; cached?: boolean; stale?: boolean };

/** Cache local por célula de 0,1° (a mesma do servidor), válida 30 min. */
const memo = new Map<string, { at: number; value: Promise<Forecast | null> }>();
const TTL_MS = 30 * 60 * 1000;

function fetchForecast(lat: number, lon: number): Promise<Forecast | null> {
  const key = `${lat.toFixed(1)},${lon.toFixed(1)}`;
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  const value = (async () => {
    if (!supabase) return null;
    const { data, error } = await supabase.rpc('weather_forecast', { p_lat: lat, p_lon: lon });
    if (error) throw error;
    return (data as Forecast | null) ?? null;
  })();
  memo.set(key, { at: Date.now(), value });
  value.catch(() => memo.delete(key));
  return value;
}

export type RouteWeather =
  | { status: 'a-carregar' }
  | { status: 'indisponivel'; reason: string }
  | { status: 'fora-de-alcance' }
  | { status: 'ok'; points: PointWeather[] };

/** Tempo previsto nos pontos da rota, à hora prevista de passagem. */
export function useRouteWeather(route: PlannedRoute | null, departure: number): RouteWeather {
  const [state, setState] = useState<RouteWeather>({ status: 'a-carregar' });

  useEffect(() => {
    if (!route) return;
    if (!supabase) {
      setState({ status: 'indisponivel', reason: 'Sem ligação ao servidor.' });
      return;
    }
    const pts = weatherPoints(route, departure);
    if (pts.length && pts[0].eta - Date.now() > FORECAST_HORIZON_MS) {
      setState({ status: 'fora-de-alcance' });
      return;
    }
    let alive = true;
    setState({ status: 'a-carregar' });
    Promise.all(
      pts.map(async (p) => {
        const f = await fetchForecast(p.coord[1], p.coord[0]);
        return { ...p, hour: f ? hourAt(f.hours, p.eta) : null };
      }),
    )
      .then((points) => alive && setState({ status: 'ok', points }))
      .catch((e) =>
        alive &&
        setState({
          status: 'indisponivel',
          reason: /weather_forecast|function|schema cache/i.test(String(e?.message ?? e))
            ? 'A meteorologia ainda não está ativada no servidor.'
            : 'Não foi possível obter a previsão.',
        }),
      );
    return () => {
      alive = false;
    };
  }, [route, departure]);

  return route ? state : { status: 'a-carregar' };
}
