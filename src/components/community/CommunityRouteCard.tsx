import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { RouteThumb } from '@/components/map/RouteThumb';
import { AppText, Card, Tag } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import type { CommunityRoute, RoadSurface } from '@/domain/types';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

export const surfaceColor: Record<RoadSurface, string> = {
  excelente: colors.success,
  bom: colors.route,
  irregular: colors.warning,
  mau: colors.danger,
};

/** Cartão de uma volta da comunidade (ou do próprio utilizador). */
export function CommunityRouteCard({ route, demo }: { route: CommunityRoute; demo?: boolean }) {
  return (
    <Card
      onPress={demo ? undefined : () => router.push({ pathname: '/volta/[id]', params: { id: route.id } })}
      accessibilityLabel={`Abrir ${route.title}`}
    >
      <View style={styles.row}>
        <RouteThumb coords={route.geometry} width={96} height={96} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="h3" numberOfLines={2}>
            {countryFlags[route.country]} {route.title}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {route.mine ? 'Tu' : `@${route.author}`} · {formatKm(route.distanceKm)}
            {route.durationMin ? ` · ${formatDuration(route.durationMin)}` : ''}
          </AppText>
          <View style={styles.tags}>
            {route.avgStars != null ? (
              <View style={styles.stars}>
                <Ionicons name="star" size={16} color={colors.warning} />
                <AppText variant="caption">
                  {route.avgStars.toFixed(1).replace('.', ',')} ({route.ratings})
                </AppText>
              </View>
            ) : null}
            {route.surface ? <Tag label={`asfalto ${route.surface}`} color={surfaceColor[route.surface]} /> : null}
            {route.mine && route.visibility === 'privada' ? <Tag label="privada" /> : null}
            {route.pendingQuestions ? (
              <Tag label={`${route.pendingQuestions} ${route.pendingQuestions === 1 ? 'pergunta nova' : 'perguntas novas'}`} color={colors.warning} />
            ) : route.questions ? (
              <Tag label={`${route.questions} ${route.questions === 1 ? 'pergunta' : 'perguntas'}`} />
            ) : null}
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.md },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  stars: { flexDirection: 'row', alignItems: 'center', gap: 2 },
});
