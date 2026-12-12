import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApexMap, MapLine, MapPoint } from '@/components/map/ApexMap';
import { AppText, Card, ChipGroup, Screen, SectionHeader, Tag } from '@/components/ui';
import { useMythicRoutes } from '@/api/mythicRoutes';
import { communityRoutes } from '@/data/mock/community';
import { countryFlags } from '@/data/mock/countries';
import { poiCategoryLabel, pois } from '@/data/mock/pois';
import type { PoiCategory } from '@/domain/types';
import { mythicPlanned } from '@/services/mythic';
import { colors, spacing } from '@/theme';
import { formatKm } from '@/utils/format';

type Filter = 'rotas' | PoiCategory;

const poiColor: Record<PoiCategory, string> = {
  miradouro: colors.success,
  cafe_motard: colors.primary,
  combustivel: colors.warning,
  turistico: '#C084FC',
  oficina: colors.textSecondary,
};

const surfaceColor = { excelente: colors.success, bom: colors.route, irregular: colors.warning, mau: colors.danger };

export default function ExplorarScreen() {
  const [filter, setFilter] = useState<Filter>('rotas');
  const mythicRoutes = useMythicRoutes();

  const { lines, points } = useMemo(() => {
    const lines: MapLine[] = mythicRoutes.map((r) => ({ id: r.id, coords: mythicPlanned(r).geometry, color: colors.route, width: 4 }));
    const points: MapPoint[] =
      filter === 'rotas'
        ? communityRoutes.map((c) => ({ id: c.id, coord: c.coord, color: colors.primary, size: 14 }))
        : pois.filter((p) => p.category === filter).map((p) => ({ id: p.id, coord: p.coord, color: poiColor[p.category], label: p.name, size: 16 }));
    return { lines, points };
  }, [filter, mythicRoutes]);

  return (
    <Screen>
      <View style={styles.brand}>
        <Image source={require('../../../assets/logo-symbol.png')} style={styles.logo} contentFit="contain" accessibilityLabel="APEXRide" />
        <View style={{ flex: 1 }}>
          <AppText variant="display">
            <AppText variant="display" color="primary">APEX</AppText>Ride
          </AppText>
          <AppText variant="label" color="textSecondary">
            Explora rotas míticas e o que a comunidade anda a rodar
          </AppText>
        </View>
      </View>

      <ApexMap lines={lines} points={points} height={300} />

      <ChipGroup<Filter>
        accessibilityLabel="Filtrar o mapa"
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'rotas', label: 'Rotas' },
          { value: 'miradouro', label: poiCategoryLabel.miradouro },
          { value: 'cafe_motard', label: 'Cafés' },
          { value: 'combustivel', label: 'Combustível' },
          { value: 'turistico', label: poiCategoryLabel.turistico },
        ]}
      />

      <SectionHeader title="Rotas Míticas" hint="Catálogo curado, dividido por etapas" />
      {mythicRoutes.map((r) => (
        <Card key={r.id} onPress={() => router.push({ pathname: '/rota/[id]', params: { id: r.id } })} accent={colors.primary} accessibilityLabel={`Abrir ${r.name}`}>
          <View style={styles.cardHead}>
            <AppText variant="h3" style={{ flex: 1 }}>
              {r.name}
            </AppText>
            <AppText variant="h3">{r.countries.map((c) => countryFlags[c]).join(' ')}</AppText>
          </View>
          <AppText color="textSecondary">{r.tagline}</AppText>
          <View style={styles.tags}>
            <Tag label={formatKm(r.distanceKm)} color={colors.text} />
            <Tag label={`${r.days} ${r.days === 1 ? 'dia' : 'dias'}`} color={colors.text} />
            <Tag label={`${r.stops.length - 1} ${r.stops.length - 1 === 1 ? 'etapa' : 'etapas'}`} color={colors.route} />
            <Tag label={r.difficulty} color={r.difficulty === 'exigente' ? colors.warning : colors.textSecondary} />
            {r.badgeId ? <Tag label="🏅 crachá" color={colors.primary} /> : null}
          </View>
        </Card>
      ))}

      <SectionHeader title="Da comunidade" hint="Rotas gravadas e partilhadas por outros motards" />
      {communityRoutes.map((c) => (
        <Card key={c.id}>
          <View style={styles.cardHead}>
            <AppText variant="bodyStrong" style={{ flex: 1 }}>
              {countryFlags[c.country]} {c.title}
            </AppText>
            <Ionicons name="heart" size={18} color={colors.primary} />
            <AppText variant="label">{c.likes}</AppText>
          </View>
          <View style={styles.tags}>
            <Tag label={`@${c.author}`} />
            <Tag label={formatKm(c.distanceKm)} color={colors.text} />
            <Tag label={`asfalto ${c.surface}`} color={surfaceColor[c.surface]} />
            <Tag label={`📷 ${c.photos}`} />
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  logo: { width: 56, height: 64 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
