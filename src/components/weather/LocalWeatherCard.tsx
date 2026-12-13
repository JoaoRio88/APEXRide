import { Ionicons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalWeather } from '@/api/weather';
import { AppText, Card } from '@/components/ui';
import type { LngLat } from '@/domain/types';
import { gearAdvice } from '@/services/weather/gearAdvice';
import { colors, radius, spacing } from '@/theme';
import { weatherIcon, weatherLabel } from './weatherIcon';

const hh = (iso: string) => new Date(iso).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
const kmh = (ms: number) => Math.round(ms * 3.6);

/** Tempo agora e nas próximas horas onde o motard está, com conselho de equipamento. */
export function LocalWeatherCard({ coord, placeName }: { coord: LngLat; placeName: string }) {
  const w = useLocalWeather(coord[1], coord[0]);

  if (w.status !== 'ok') {
    return (
      <Card>
        <View style={styles.row}>
          <Ionicons name="partly-sunny-outline" size={28} color={colors.textSecondary} />
          <AppText color="textSecondary" style={{ flex: 1 }}>
            {w.status === 'a-carregar' ? 'A carregar a previsão do tempo…' : w.reason}
          </AppText>
        </View>
      </Card>
    );
  }

  const now = w.hours[0];
  const next12 = w.hours.slice(0, 12);
  const min = Math.min(...next12.map((h) => h.temp));
  const max = Math.max(...next12.map((h) => h.temp));
  const rainSoon = next12.find((h) => h.rain >= 0.2);
  const advice = gearAdvice(next12.map((h) => ({ name: placeName, coord, eta: new Date(h.t).getTime(), hour: h })))[0];
  const strip = w.hours.filter((_, i) => i > 0 && i % 2 === 0).slice(0, 8);

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.bigIcon}>
          <Ionicons name={weatherIcon(now)} size={40} color={colors.warning} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>
            Agora em {placeName}
          </AppText>
          <AppText style={styles.temp}>{Math.round(now.temp)}°</AppText>
          <AppText variant="label" color="textSecondary">
            {weatherLabel(now)} · {Math.round(min)}° / {Math.round(max)}°
          </AppText>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <View style={styles.chip}>
            <Ionicons name="flag-outline" size={14} color={colors.textSecondary} />
            <AppText variant="caption">{kmh(now.wind)} km/h</AppText>
          </View>
          <View style={styles.chip}>
            <Ionicons name="water-outline" size={14} color={colors.route} />
            <AppText variant="caption">{now.rain.toLocaleString('pt-PT', { maximumFractionDigits: 1 })} mm</AppText>
          </View>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
        {strip.map((h) => (
          <View key={h.t} style={styles.hour}>
            <AppText variant="caption" color="textSecondary">
              {hh(h.t)}
            </AppText>
            <Ionicons name={weatherIcon(h)} size={22} color={colors.text} />
            <AppText variant="bodyStrong">{Math.round(h.temp)}°</AppText>
          </View>
        ))}
      </ScrollView>

      <View style={styles.advice}>
        <Ionicons name={rainSoon || advice?.level === 'aviso' ? 'warning' : 'shield-checkmark'} size={18} color={rainSoon || advice?.level === 'aviso' ? colors.warning : colors.success} />
        <AppText variant="caption" color="textSecondary" style={{ flex: 1 }}>
          {advice ? `${advice.title}. ${advice.detail}` : 'Bom tempo para rodar nas próximas horas.'}
          {rainSoon && !advice?.id.includes('chuva') ? ` Chuva a partir das ${hh(rainSoon.t)}.` : ''}
        </AppText>
      </View>
      <AppText variant="caption" color="textMuted">
        Dados: MET Norway
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  bigIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.warningSoft, alignItems: 'center', justifyContent: 'center' },
  temp: { fontSize: 40, lineHeight: 44, fontWeight: '800', color: colors.text },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.surfaceRaised, borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  hour: { width: 60, alignItems: 'center', gap: 4, paddingVertical: spacing.sm, borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
  advice: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
