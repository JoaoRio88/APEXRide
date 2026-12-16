import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { RouteThumb } from '@/components/map/RouteThumb';
import { AppText, Card, Photo, Tag } from '@/components/ui';
import { communityPhotos } from '@/data/mock/media';
import { countryFlags } from '@/data/mock/countries';
import { themeLabel } from '@/data/themes';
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
  const photo = communityPhotos[route.id] ?? null;
  return (
    <Card
      onPress={demo ? undefined : () => router.push({ pathname: '/volta/[id]', params: { id: route.id } })}
      accessibilityLabel={`Abrir ${route.title}`}
      style={photo ? { paddingTop: 0, overflow: 'hidden' } : undefined}
    >
      {photo ? (
        <View style={styles.photo}>
          <Photo photo={photo} height={150} shade>
            <View style={styles.mapInset}>
              <RouteThumb coords={route.geometry} width={84} height={64} />
            </View>
          </Photo>
        </View>
      ) : null}
      <View style={styles.row}>
        {photo ? null : <RouteThumb coords={route.geometry} width={96} height={96} />}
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
              <Tag filled icon="star" label={`${route.avgStars.toFixed(1).replace('.', ',')} (${route.ratings})`} color={colors.warning} />
            ) : null}
            <Tag label={themeLabel(route.theme)} color={colors.primary} />
            {route.surface ? <Tag label={`asfalto ${route.surface}`} color={surfaceColor[route.surface]} /> : null}
            {route.visibility === 'publica' && route.reviewStatus === 'por_validar' ? <Tag icon="time" label="por validar" color={colors.warning} /> : null}
            {route.mine && route.reviewStatus === 'em_revisao' ? <Tag icon="hourglass" label="em revisão" color={colors.warning} /> : null}
            {route.mine && route.reviewStatus === 'denunciada' ? <Tag icon="flag" label="denunciada" color={colors.danger} /> : null}
            {route.mine && route.reviewStatus === 'rejeitada' ? <Tag label="não aceite" color={colors.danger} /> : null}
            {route.mine && route.visibility === 'privada' && (!route.reviewStatus || route.reviewStatus === 'por_validar' || route.reviewStatus === 'validada') ? <Tag label="privada" /> : null}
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
  photo: { marginHorizontal: -spacing.lg, marginBottom: spacing.xs },
  mapInset: {
    position: 'absolute',
    right: spacing.sm,
    top: spacing.sm,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
});
