import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { AppText, Card } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import type { PlannedRoute } from '@/domain/types';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

export function StageList({ route, notify }: { route: PlannedRoute; notify: boolean }) {
  return (
    <View style={{ gap: spacing.sm }}>
      {route.stages.map((s) => {
        const crossing = route.crossings.find((c) => c.stageIndex === s.index);
        return (
          <Card key={s.index} accent={crossing ? colors.warning : colors.route}>
            <AppText variant="caption" color="textSecondary">
              Etapa {s.index + 1}
            </AppText>
            <AppText variant="h3">
              {countryFlags[s.from.country]} {s.from.name} → {countryFlags[s.to.country]} {s.to.name}
            </AppText>
            <View style={styles.row}>
              <AppText variant="bodyStrong">{formatKm(s.distanceKm)}</AppText>
              <AppText color="textSecondary">·</AppText>
              <AppText variant="bodyStrong">{formatDuration(s.durationMin)}</AppText>
            </View>
            {crossing ? (
              <View style={styles.row}>
                <Ionicons name="flag" size={18} color={colors.warning} />
                <AppText variant="caption" style={{ color: colors.warning }}>
                  Passagem de fronteira nesta etapa
                </AppText>
              </View>
            ) : null}
            {notify ? (
              <View style={styles.row}>
                <Ionicons name="chatbubble-ellipses" size={18} color={colors.success} />
                <AppText variant="caption" style={{ color: colors.success }}>
                  Aviso automático ao chegar a {s.to.name}
                </AppText>
              </View>
            ) : null}
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm } });
