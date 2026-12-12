import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { RouteThumb } from '@/components/map/RouteThumb';
import { AppText, Photo, Tag } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import { mythicPhoto, mythicStats } from '@/data/mock/media';
import type { MythicRoute } from '@/domain/types';
import { mythicPlanned } from '@/services/mythic';
import { colors, gradients, radius, shadows, spacing } from '@/theme';
import { formatKm } from '@/utils/format';

const difficultyLabel: Record<MythicRoute['difficulty'], string> = { fácil: 'Fácil', média: 'Média', exigente: 'Exigente' };
const compact = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}k` : String(n));

/** Cartão de rota mítica com fotografia, classificação e etiquetas (como na maquete). */
export function MythicCard({ route: r, width, photoHeight = 150 }: { route: MythicRoute; width?: number; photoHeight?: number }) {
  const stats = mythicStats(r.name);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${r.name}`}
      onPress={() => router.push({ pathname: '/rota/[id]', params: { id: r.id } })}
      style={({ pressed }) => [styles.card, width ? { width } : null, { opacity: pressed ? 0.88 : 1 }]}
    >
      <Photo
        photo={mythicPhoto(r.name)}
        height={photoHeight}
        shade
        fallback={<RouteThumb coords={mythicPlanned(r).geometry} width={width ?? 360} height={photoHeight} />}
      >
        <View style={styles.photoPill}>
          <AppText variant="caption" style={{ color: colors.text, fontWeight: '700' }}>
            {r.countries.map((c) => countryFlags[c]).join(' ')} {r.days} {r.days === 1 ? 'dia' : 'dias'}
          </AppText>
        </View>
      </Photo>
      <View style={{ padding: spacing.md, gap: 6 }}>
        <AppText variant="h3" numberOfLines={1}>
          {r.name}
        </AppText>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {formatKm(r.distanceKm)} · {difficultyLabel[r.difficulty]}
        </AppText>
        <View style={styles.tags}>
          <Tag filled label={`${r.badgeId ? 'Mítica · ' : ''}${r.stops.length - 1} ${r.stops.length - 1 === 1 ? 'etapa' : 'etapas'}`} color={colors.primary} />
          <Tag filled icon="star" label={`${stats.stars.toLocaleString('pt-PT')} (${compact(stats.count)})`} color={colors.warning} />
        </View>
        <Tag label={stats.tags.join(' · ')} color={colors.textSecondary} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    backgroundImage: gradients.card,
    boxShadow: shadows.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  photoPill: {
    position: 'absolute',
    left: spacing.sm,
    top: spacing.sm,
    backgroundColor: 'rgba(18,20,23,0.75)',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
