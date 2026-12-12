import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/theme';

type Props = { value: number; color?: string; height?: number };

/** Barra de progresso (0–1). Só leitura: não é um slider. */
export function ProgressBar({ value, color = colors.success, height = 8 }: Props) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <View style={[styles.track, { height }]} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }}>
      <View style={{ width: `${pct}%`, height: '100%', backgroundColor: color, borderRadius: radius.pill }} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.surfaceRaised, borderRadius: radius.pill, overflow: 'hidden' },
});
