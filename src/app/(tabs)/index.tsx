import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMythicRoutes } from '@/api/mythicRoutes';
import { useRegulations } from '@/api/regulations';
import { ApexMap, MapLine, MapPoint } from '@/components/map/ApexMap';
import { RouteThumb } from '@/components/map/RouteThumb';
import { PlaceSearch } from '@/components/planner/PlaceSearch';
import { AppText, Card, ChipGroup, HScroll, IconButton, Screen, SectionHeader, Tag } from '@/components/ui';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { rideHistory } from '@/data/mock/community';
import { countryFlags } from '@/data/mock/countries';
import { poiCategoryLabel, pois } from '@/data/mock/pois';
import type { MythicRoute, PoiCategory } from '@/domain/types';
import { suggestCafeRides } from '@/services/cafeIdea';
import { mythicPlanned } from '@/services/mythic';
import { useAppState } from '@/state/AppState';
import { useActiveTrip } from '@/state/useActiveTrip';
import { useCurrentLocation } from '@/state/useCurrentLocation';
import { colors, radius, spacing, touch } from '@/theme';
import { formatKm } from '@/utils/format';

type Filter = 'rotas' | PoiCategory;

const poiColor: Record<PoiCategory, string> = {
  miradouro: colors.success,
  cafe_motard: colors.primary,
  combustivel: colors.warning,
  turistico: '#C084FC',
  oficina: colors.textSecondary,
};

const difficultyLabel: Record<MythicRoute['difficulty'], string> = { fácil: 'Fácil', média: 'Média', exigente: 'Exigente' };

export default function ExplorarScreen() {
  const [filter, setFilter] = useState<Filter>('rotas');
  const mythicRoutes = useMythicRoutes();
  const { routes: communityRoutes } = useCommunityRoutes();
  const { state, dispatch } = useAppState();
  const { coord } = useCurrentLocation();
  const { trip } = useActiveTrip();

  const cafeCount = useMemo(
    () => suggestCafeRides({ origin: coord, window: '1h30', roadType: 'curvas', history: rideHistory, seed: 1 }).length,
    [coord],
  );

  const { lines, points } = useMemo(() => {
    const lines: MapLine[] = mythicRoutes.map((r) => ({ id: r.id, coords: mythicPlanned(r).geometry, color: colors.route, width: 4 }));
    const points: MapPoint[] =
      filter === 'rotas'
        ? communityRoutes.map((c) => ({ id: c.id, coord: c.coord, color: colors.primary, size: 14 }))
        : pois.filter((p) => p.category === filter).map((p) => ({ id: p.id, coord: p.coord, color: poiColor[p.category], label: p.name, size: 16 }));
    return { lines, points };
  }, [filter, mythicRoutes, communityRoutes]);

  const shortcut = (key: 'avoidTolls' | 'preferCurvy') => {
    dispatch({ type: 'setPref', key, value: true });
    router.navigate('/planeador');
  };

  return (
    <Screen brand={{ right: <IconButton icon="person-circle-outline" label="Perfil" onPress={() => router.navigate('/perfil')} /> }}>
      <PlaceSearch
        placeholder="Para onde vamos hoje?"
        onPick={(place) => {
          dispatch({ type: 'addWaypoint', place });
          router.navigate('/planeador');
        }}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir Ideia de Café"
        onPress={() => router.navigate('/cafe')}
        style={({ pressed }) => [styles.hero, { opacity: pressed ? 0.9 : 1 }]}
      >
        <Ionicons name="cafe" size={40} color={colors.onPrimary} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="h2" style={{ color: colors.onPrimary }}>
            Ideia de Café
          </AppText>
          <AppText variant="label" style={{ color: 'rgba(255,255,255,0.9)' }}>
            Voltas rápidas perto de ti · até 1h30
          </AppText>
          <View style={styles.heroTag}>
            <AppText variant="caption" style={{ color: colors.onPrimary }}>
              {cafeCount} {cafeCount === 1 ? 'volta perto' : 'voltas perto'}
            </AppText>
          </View>
        </View>
        <MaterialCommunityIcons name="motorbike" size={84} color="rgba(255,255,255,0.18)" style={styles.heroBike} />
        <View style={styles.heroArrow}>
          <Ionicons name="arrow-forward" size={24} color={colors.primary} />
        </View>
      </Pressable>

      <HScroll>
        <Shortcut label="Evitar portagens" icon="cash-outline" onPress={() => shortcut('avoidTolls')} />
        <Shortcut label="Estradas com curvas" icon="git-merge-outline" onPress={() => shortcut('preferCurvy')} />
        <Shortcut label="Regras por país" icon="shield-checkmark-outline" onPress={() => router.push('/regras')} />
      </HScroll>

      <SectionHeader title="Rotas Míticas" hint={`${mythicRoutes.length} rotas divididas por etapas`} />
      <HScroll>
        {mythicRoutes.map((r) => (
          <Pressable
            key={r.id}
            accessibilityRole="button"
            accessibilityLabel={`Abrir ${r.name}`}
            onPress={() => router.push({ pathname: '/rota/[id]', params: { id: r.id } })}
            style={({ pressed }) => [styles.mythic, { opacity: pressed ? 0.85 : 1 }]}
          >
            <RouteThumb coords={mythicPlanned(r).geometry} width={248} height={132} />
            <View style={{ padding: spacing.md, gap: spacing.xs }}>
              <AppText variant="h3" numberOfLines={1}>
                {r.name}
              </AppText>
              <AppText variant="caption" color="textSecondary" numberOfLines={1}>
                {formatKm(r.distanceKm)} · {r.countries.map((c) => countryFlags[c]).join(' ')} · {r.days} {r.days === 1 ? 'dia' : 'dias'}
              </AppText>
              <View style={styles.tags}>
                <Tag label={`${r.stops.length - 1} etapas`} color={colors.route} />
                <Tag label={difficultyLabel[r.difficulty]} color={r.difficulty === 'exigente' ? colors.warning : colors.textSecondary} />
                {r.badgeId ? <Tag label="🏅 selo" color={colors.primary} /> : null}
              </View>
            </View>
          </Pressable>
        ))}
      </HScroll>

      <SectionHeader title="Etapas e Segurança" />
      <SafetyCard
        tripActive={trip?.status === 'ativa'}
        routeCountries={state.route?.countries ?? []}
        from={state.waypoints[0]?.place.name}
        to={state.waypoints[state.waypoints.length - 1]?.place.name}
        contactName={state.contact?.consentGiven ? state.contact.name || 'o teu contacto' : null}
      />

      <SectionHeader title="No mapa" hint="Rotas da comunidade e pontos de interesse" />
      <ApexMap lines={lines} points={points} height={260} />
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
    </Screen>
  );
}

function Shortcut({ label, icon, onPress }: { label: string; icon: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.shortcut, { opacity: pressed ? 0.8 : 1 }]}
    >
      <Ionicons name={icon} size={20} color={colors.textSecondary} />
      <AppText variant="label">{label}</AppText>
    </Pressable>
  );
}

function SafetyCard(props: {
  tripActive: boolean;
  routeCountries: string[];
  from?: string;
  to?: string;
  contactName: string | null;
}) {
  const regulations = useRegulations();
  const { tripActive, routeCountries, from, to, contactName } = props;
  const abroad = routeCountries.filter((c) => c !== 'PT');
  const mandatory = regulations
    .filter((r) => abroad.includes(r.country))
    .flatMap((r) => r.items.filter((i) => i.level === 'obrigatorio' && i.kind === 'equipamento').map((i) => i.title));
  const unique = [...new Set(mandatory)].slice(0, 3);

  return (
    <Card
      onPress={() => router.navigate(tripActive ? '/viagem' : '/planeador')}
      accent={tripActive ? colors.success : undefined}
      accessibilityLabel={tripActive ? 'Abrir viagem em curso' : 'Abrir o Planeador'}
    >
      <AppText variant="caption" color="textSecondary">
        {tripActive ? 'Viagem em curso' : from && to ? 'Próxima viagem' : 'Ainda sem viagem planeada'}
      </AppText>
      <AppText variant="h3">{from && to ? `${from} → ${to}` : 'Planeia a próxima volta'}</AppText>
      {unique.length ? (
        <View style={styles.tags}>
          {unique.map((t) => (
            <Tag key={t} label={t} color={colors.warning} />
          ))}
        </View>
      ) : null}
      <AppText variant="caption" color="textSecondary">
        <AppText variant="caption" style={{ fontWeight: '800', color: colors.text }}>
          Aviso de chegada:{' '}
        </AppText>
        {contactName ? `WhatsApp e app para ${contactName}, no fim de cada etapa` : 'configura um contacto de confiança no Perfil'}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    overflow: 'hidden',
    minHeight: 120,
    shadowColor: colors.primary,
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  heroTag: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  heroBike: { position: 'absolute', right: 64, bottom: -6 },
  heroArrow: { width: touch.min, height: touch.min, borderRadius: touch.min / 2, backgroundColor: colors.onPrimary, alignItems: 'center', justifyContent: 'center' },
  shortcut: {
    minHeight: touch.glove,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  mythic: { width: 248, backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
