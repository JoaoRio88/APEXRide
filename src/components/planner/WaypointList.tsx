import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import type { Waypoint } from '@/domain/types';
import { colors, radius, spacing, touch } from '@/theme';

type Props = {
  waypoints: Waypoint[];
  onRemove: (key: string) => void;
  onMove: (key: string, dir: -1 | 1) => void;
};

const roleOf = (i: number, n: number) => (i === 0 ? 'Origem' : i === n - 1 ? 'Destino' : `Paragem ${i}`);

export function WaypointList({ waypoints, onRemove, onMove }: Props) {
  if (!waypoints.length) {
    return (
      <AppText color="textSecondary">
        Pesquisa uma localidade ou toca no mapa perto de uma vila para começar.
      </AppText>
    );
  }
  return (
    <View style={{ gap: spacing.sm }}>
      {waypoints.map((w, i) => {
        const role = roleOf(i, waypoints.length);
        const color = i === 0 ? colors.success : i === waypoints.length - 1 ? colors.primary : colors.route;
        return (
          <View key={w.key} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: color }]} />
            <View style={{ flex: 1 }}>
              <AppText variant="caption" color="textSecondary">
                {role}
              </AppText>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {countryFlags[w.place.country]} {w.place.name}
              </AppText>
            </View>
            <IconBtn icon="arrow-up" label={`Subir ${w.place.name}`} onPress={() => onMove(w.key, -1)} disabled={i === 0} />
            <IconBtn icon="arrow-down" label={`Descer ${w.place.name}`} onPress={() => onMove(w.key, 1)} disabled={i === waypoints.length - 1} />
            <IconBtn icon="trash" label={`Remover ${w.place.name}`} onPress={() => onRemove(w.key)} danger />
          </View>
        );
      })}
    </View>
  );
}

function IconBtn({ icon, label, onPress, disabled, danger }: { icon: 'arrow-up' | 'arrow-down' | 'trash'; label: string; onPress: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.iconBtn, { opacity: disabled ? 0.3 : pressed ? 0.7 : 1 }]}
    >
      <Ionicons name={icon} size={24} color={danger ? colors.danger : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.glove + 8,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  dot: { width: 14, height: 14, borderRadius: 7 },
  iconBtn: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md, backgroundColor: colors.surfaceRaised },
});
