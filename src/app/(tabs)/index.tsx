import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useMythicRoutes } from '@/api/mythicRoutes';
import { useRegulations } from '@/api/regulations';
import { ApexMap, MapLine, MapPoint } from '@/components/map/ApexMap';
import { PlaceSearch } from '@/components/planner/PlaceSearch';
import { HeaderActions } from '@/components/HeaderActions';
import { AppText, Card, ChipGroup, HScroll, Screen, SectionHeader } from '@/components/ui';
import { MythicCard } from '@/components/explore/MythicCard';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { rideHistory } from '@/data/mock/community';
import { countryFlags } from '@/data/mock/countries';
import { poiCategoryLabel, pois } from '@/data/mock/pois';
import type { PoiCategory } from '@/domain/types';
import { suggestCafeRides } from '@/services/cafeIdea';
import { mythicPlanned } from '@/services/mythic';
import { useAppState } from '@/state/AppState';
import { useActiveTrip } from '@/state/useActiveTrip';
import { useCurrentLocation } from '@/state/useCurrentLocation';
import { colors, gradients, radius, shadows, spacing, touch } from '@/theme';


type Filter = 'rotas' | PoiCategory;

const poiColor: Record<PoiCategory, string> = {
  miradouro: colors.success,
  cafe_motard: colors.primary,
  combustivel: colors.warning,
  turistico: '#C084FC',
  oficina: colors.textSecondary,
};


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
    <Screen brand={{ right: <HeaderActions /> }}>
      <View style={styles.searchRow}>
        <View style={{ flex: 1 }}>
          <PlaceSearch
            placeholder="Para onde vamos hoje?"
            onPick={(place) => {
              dispatch({ type: 'addWaypoint', place });
              router.navigate('/planeador');
            }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Preferências de rota"
          onPress={() => router.navigate('/planeador')}
          style={({ pressed }) => [styles.filterBtn, { opacity: pressed ? 0.8 : 1 }]}
        >
          <Ionicons name="options-outline" size={26} color={colors.text} />
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Abrir Ideia de Café"
        onPress={() => router.navigate('/cafe')}
        style={({ pressed }) => [styles.hero, { opacity: pressed ? 0.9 : 1 }]}
      >
        <MaterialCommunityIcons name="motorbike" size={150} color="rgba(255,255,255,0.13)" style={styles.heroBike} />
        <View style={styles.heroCup}>
          <Ionicons name="cafe" size={34} color={colors.onPrimary} />
        </View>
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText style={styles.heroTitle}>Ideia de Café</AppText>
          <AppText variant="label" style={{ color: 'rgba(255,255,255,0.92)' }}>
            Sugestões rápidas perto de ti · Até 1h30
          </AppText>
          <View style={styles.heroTag}>
            <AppText variant="caption" style={{ color: colors.onPrimary, fontWeight: '700' }}>
              {cafeCount} {cafeCount === 1 ? 'rota perto' : 'rotas perto'}
            </AppText>
          </View>
        </View>
        <View style={styles.heroArrow}>
          <Ionicons name="arrow-forward" size={24} color={colors.primary} />
        </View>
      </Pressable>

      <HScroll>
        <Shortcut label="Evitar Portagens" icon="cash-outline" onPress={() => shortcut('avoidTolls')} />
        <Shortcut label="Estradas Cénicas" icon="image-outline" onPress={() => shortcut('preferCurvy')} />
        <Shortcut label="Regras por País" icon="shield-checkmark-outline" onPress={() => router.push('/regras')} />
        <Shortcut label="Oficinas BMW" icon="construct-outline" onPress={() => setFilter('oficina')} />
      </HScroll>

      <SectionHeader
        title="Rotas Míticas"
        action={{ label: `Ver todas (${mythicRoutes.length})`, onPress: () => router.push('/rotas') }}
      />
      <HScroll>
        {mythicRoutes.map((r) => (
          <MythicCard key={r.id} route={r} width={264} />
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
          { value: 'oficina', label: 'Oficinas' },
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
      <Ionicons name={icon} size={20} color={colors.primary} />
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

  const checklist = unique.length ? unique : ['Luvas CE', 'Colete refletor', 'Kit de primeiros socorros'];

  return (
    <Card
      onPress={() => router.navigate(tripActive ? '/viagem' : '/planeador')}
      accent={tripActive ? colors.success : colors.route}
      accessibilityLabel={tripActive ? 'Abrir viagem em curso' : 'Abrir o Planeador'}
    >
      <View style={styles.safetyTop}>
        <View style={styles.safetyIcon}>
          <Ionicons name={tripActive ? 'navigate' : 'map'} size={26} color={colors.route} />
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="caption" color="textSecondary">
            {tripActive ? 'Viagem em curso' : 'Próxima viagem'}
          </AppText>
          <AppText variant="h3" numberOfLines={1}>
            {from && to ? `${from} → ${to}` : 'Portugal → Espanha'}
          </AppText>
        </View>
        <Ionicons name="chevron-forward" size={24} color={colors.textSecondary} />
      </View>
      {checklist.map((t) => (
        <View key={t} style={styles.checkRow}>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          <AppText variant="label">{t}</AppText>
        </View>
      ))}
      <View style={styles.notifyRow}>
        <Ionicons name="shield-checkmark" size={18} color={contactName ? colors.success : colors.textMuted} />
        <AppText variant="caption" color="textSecondary" style={{ flex: 1 }}>
          <AppText variant="caption" style={{ fontWeight: '800', color: colors.text }}>
            Aviso automático:{' '}
          </AppText>
          {contactName ? `WhatsApp e app para ${contactName}, no fim de cada etapa` : 'configura um contacto de confiança no Perfil'}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  filterBtn: {
    width: touch.glove,
    height: touch.glove,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    backgroundColor: colors.primary,
    backgroundImage: gradients.primary,
    boxShadow: shadows.glowPrimary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    overflow: 'hidden',
    minHeight: 140,
  },
  heroTitle: { color: colors.onPrimary, fontSize: 26, lineHeight: 30, fontWeight: '800', letterSpacing: -0.3 },
  heroCup: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTag: { alignSelf: 'flex-start', backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
  heroBike: { position: 'absolute', right: 40, bottom: -28 },
  heroArrow: { width: touch.min, height: touch.min, borderRadius: touch.min / 2, backgroundColor: colors.onPrimary, alignItems: 'center', justifyContent: 'center' },
  shortcut: {
    minHeight: touch.glove,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255,94,26,0.45)',
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  safetyTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  safetyIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.routeSoft, alignItems: 'center', justifyContent: 'center' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  notifyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
