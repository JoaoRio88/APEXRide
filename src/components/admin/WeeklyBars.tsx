import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';

type Props = { title: string; color: string; points: { week: string; value: number }[]; unit: string };

const shortDate = (iso: string) => iso.split('-').slice(1).reverse().join('/');

/**
 * Barras por semana (uma só série, por isso sem legenda). Tocar numa barra
 * mostra o valor dessa semana; por defeito mostra a semana atual.
 */
export function WeeklyBars({ title, color, points, unit }: Props) {
  const [sel, setSel] = useState(points.length - 1);
  const max = Math.max(1, ...points.map((p) => p.value));
  const cur = points[sel];
  return (
    <View style={{ gap: spacing.sm }}>
      <AppText variant="h3">{title}</AppText>
      {cur ? (
        <AppText variant="caption" color="textSecondary">
          Semana de {shortDate(cur.week)}:{' '}
          <AppText variant="label" style={{ fontWeight: '800' }}>
            {cur.value} {unit}
          </AppText>
        </AppText>
      ) : null}
      <View style={styles.plot} accessibilityLabel={`${title}: ${points.map((p) => `${shortDate(p.week)} ${p.value}`).join(', ')}`}>
        {points.map((p, i) => (
          <Pressable
            key={p.week}
            style={styles.slot}
            onPress={() => setSel(i)}
            accessibilityRole="button"
            accessibilityLabel={`Semana de ${shortDate(p.week)}: ${p.value} ${unit}`}
          >
            <View
              style={[
                styles.bar,
                { height: `${Math.max(p.value ? 4 : 0, (p.value / max) * 100)}%`, backgroundColor: color, opacity: i === sel ? 1 : 0.55 },
              ]}
            />
          </Pressable>
        ))}
      </View>
      <View style={styles.axis}>
        <AppText variant="caption" color="textMuted">
          {points[0] ? shortDate(points[0].week) : ''}
        </AppText>
        <AppText variant="caption" color="textMuted">
          máx. {max} por semana
        </AppText>
        <AppText variant="caption" color="textMuted">
          esta semana
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  plot: {
    height: 120,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  // A coluna inteira é tocável (alvo maior do que a barra).
  slot: { flex: 1, height: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderTopLeftRadius: radius.sm, borderTopRightRadius: radius.sm },
  axis: { flexDirection: 'row', justifyContent: 'space-between' },
});
