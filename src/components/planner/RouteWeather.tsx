import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouteWeather } from '@/api/weather';
import { AppText, Banner, Card, ChipGroup } from '@/components/ui';
import type { PlannedRoute } from '@/domain/types';
import { gearAdvice, type HourForecast } from '@/services/weather/gearAdvice';
import { colors, spacing } from '@/theme';

type Departure = 'agora' | '1h' | '3h' | 'amanha';

function departureTime(d: Departure, now: number): number {
  if (d === 'agora') return now;
  if (d === '1h') return now + 3600_000;
  if (d === '3h') return now + 3 * 3600_000;
  const t = new Date(now);
  t.setDate(t.getDate() + 1);
  t.setHours(9, 0, 0, 0);
  return t.getTime();
}

function icon(h: HourForecast): ComponentProps<typeof Ionicons>['name'] {
  const s = h.symbol ?? '';
  if (s.includes('thunder')) return 'thunderstorm';
  if (s.includes('snow') || s.includes('sleet')) return 'snow';
  if (s.includes('rain') || s.includes('showers')) return 'rainy';
  if (s.includes('fog')) return 'cloudy';
  if (s.includes('cloudy')) return s.includes('partly') ? 'partly-sunny' : 'cloud';
  if (s.includes('night')) return 'moon';
  return 'sunny';
}

const hhmm = (ms: number) => new Date(ms).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

/** Tempo previsto ao longo da rota e equipamento aconselhado. */
export function RouteWeather({ route }: { route: PlannedRoute }) {
  const [dep, setDep] = useState<Departure>('agora');
  // A hora de partida fixa-se quando se escolhe a opção (não muda a cada render).
  const departure = useMemo(() => departureTime(dep, Date.now()), [dep]);
  const weather = useRouteWeather(route, departure);
  const advice = weather.status === 'ok' ? gearAdvice(weather.points) : [];

  return (
    <View style={{ gap: spacing.md }}>
      <ChipGroup<Departure>
        accessibilityLabel="Hora de partida"
        value={dep}
        onChange={setDep}
        options={[
          { value: 'agora', label: 'Agora' },
          { value: '1h', label: '+1 h' },
          { value: '3h', label: '+3 h' },
          { value: 'amanha', label: 'Amanhã 9h' },
        ]}
      />

      {weather.status === 'a-carregar' ? <AppText color="textSecondary">A obter a previsão…</AppText> : null}
      {weather.status === 'indisponivel' ? <AppText color="textSecondary">{weather.reason}</AppText> : null}
      {weather.status === 'fora-de-alcance' ? (
        <AppText color="textSecondary">A previsão só cobre os próximos 9 dias.</AppText>
      ) : null}

      {weather.status === 'ok' ? (
        <>
          {advice.length ? (
            <Banner tone={advice.some((a) => a.level === 'aviso') ? 'warning' : 'info'} title="Equipamento aconselhado">
              {advice.map((a) => (
                <View key={a.id} style={{ marginTop: spacing.xs }}>
                  <AppText variant="bodyStrong">{a.title}</AppText>
                  <AppText variant="caption" color="textSecondary">
                    {a.detail}
                  </AppText>
                </View>
              ))}
            </Banner>
          ) : (
            <Banner tone="success" title="Tempo bom para rodar">
              <AppText color="textSecondary">Sem chuva, vento forte nem temperaturas extremas previstas.</AppText>
            </Banner>
          )}
          <Card>
            {weather.points.map((p, i) => (
              <View key={`${p.name}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 }}>
                <AppText variant="label" color="textSecondary" style={{ width: 48 }}>
                  {hhmm(p.eta)}
                </AppText>
                {p.hour ? <Ionicons name={icon(p.hour)} size={26} color={colors.text} /> : <Ionicons name="help-circle-outline" size={26} color={colors.textMuted} />}
                <AppText variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                  {p.name}
                </AppText>
                {p.hour ? (
                  <View style={{ alignItems: 'flex-end' }}>
                    <AppText variant="bodyStrong">{Math.round(p.hour.temp)} °C</AppText>
                    <AppText variant="caption" color={p.hour.rain >= 0.2 ? 'route' : 'textSecondary'}>
                      {p.hour.rain >= 0.1 ? `${p.hour.rain.toFixed(1).replace('.', ',')} mm · ` : ''}
                      {Math.round(p.hour.wind * 3.6)} km/h
                    </AppText>
                  </View>
                ) : (
                  <AppText variant="caption" color="textMuted">
                    sem previsão
                  </AppText>
                )}
              </View>
            ))}
          </Card>
        </>
      ) : null}
      <AppText variant="caption" color="textMuted">
        Dados meteorológicos: MET Norway (CC BY 4.0). Horas estimadas pela duração das etapas, sem paragens.
      </AppText>
    </View>
  );
}
