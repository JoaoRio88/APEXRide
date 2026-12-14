import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { RouteThumb } from '@/components/map/RouteThumb';
import { PlaceSearch } from '@/components/planner/PlaceSearch';
import { AppText, Banner, Card, ChipGroup, GloveButton, Tag } from '@/components/ui';
import { places } from '@/data/mock/places';
import { pois } from '@/data/mock/pois';
import type { LngLat, Place } from '@/domain/types';
import { nearestCafe, type RealCafe } from '@/services/cafes/overpass';
import { LOOP_HOURS, type LoopOption, type LoopRoad, planLoops, stopMinutes } from '@/services/loopRide';
import { useAppState } from '@/state/AppState';
import { herePlace } from '@/state/usePlanDestination';
import { colors, radius, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';
import { wigglyLine } from '@/utils/geo';

/** Localidades e miradouros reais (os cafés "demo" ficam de fora). */
const CANDIDATES: (Place & { scenic?: boolean })[] = [
  ...places,
  ...pois
    .filter((p) => p.category === 'miradouro')
    .map((p) => ({ id: p.id, name: p.name, region: '', country: p.country, coord: p.coord, scenic: true })),
];

const cafeCache = new Map<string, RealCafe | null>();

/**
 * Modo "Volta de X horas": diz quanto tempo tens e de onde sais, e a app propõe
 * voltas circulares por nacionais, com paragem num café a meio.
 */
export function LoopRidePanel({ here, refreshHere }: { here: LngLat; refreshHere: () => Promise<{ coord: LngLat }> }) {
  const { dispatch } = useAppState();
  const [hours, setHours] = useState<number>(2);
  const [road, setRoad] = useState<LoopRoad>('curvas');
  const [from, setFrom] = useState<Place | null>(null);
  const [choosing, setChoosing] = useState(false);
  const origin = useMemo(() => from ?? herePlace(here), [from, here[0], here[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  const options = useMemo(() => planLoops({ origin, hours, road, candidates: CANDIDATES }), [origin, hours, road]);

  const plan = async (o: LoopOption, cafe: RealCafe | null) => {
    // Partida e chegada na posição GPS do momento (se não escolheu outro sítio).
    const start = from ?? herePlace((await refreshHere()).coord);
    const cafeStop: Place | null = cafe ? { id: cafe.id, name: cafe.name, region: o.cafeAt.name, country: o.cafeAt.country, coord: cafe.coord } : null;
    const stops = o.stops.map((s, i) => (i === 0 || i === o.stops.length - 1 ? start : cafeStop && s.id === o.cafeAt.id ? cafeStop : s));
    // O tempo que tens já inclui a paragem do café; a rota calculada é só a condução.
    dispatch({ type: 'setWaypoints', places: stops, budgetMin: hours * 60 - stopMinutes(hours) });
    dispatch({ type: 'setPref', key: 'avoidMotorways', value: true });
    dispatch({ type: 'setPref', key: 'avoidTolls', value: true });
    dispatch({ type: 'setPref', key: 'preferCurvy', value: road === 'curvas' });
    router.navigate('/planeador');
  };

  return (
    <>
      <Card>
        <AppText variant="label" color="textSecondary">
          Quanto tempo tens?
        </AppText>
        <ChipGroup<string>
          accessibilityLabel="Horas disponíveis"
          value={String(hours)}
          onChange={(v) => setHours(Number(v))}
          options={LOOP_HOURS.map((h) => ({ value: String(h), label: h === 5 ? '5 h+' : `${h} h` }))}
        />
        <AppText variant="label" color="textSecondary">
          Estradas
        </AppText>
        <ChipGroup<LoopRoad>
          accessibilityLabel="Tipo de estrada"
          value={road}
          activeColor={colors.route}
          onChange={setRoad}
          options={[
            { value: 'curvas', label: 'Com curvas' },
            { value: 'nacionais', label: 'Nacionais tranquilas' },
          ]}
        />
        <View style={styles.from}>
          <MaterialCommunityIcons name="map-marker-radius" size={24} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <AppText variant="caption" color="textSecondary">
              Partida e chegada
            </AppText>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {from ? from.name : `A minha localização${origin.region ? ` (${origin.region})` : ''}`}
            </AppText>
          </View>
        </View>
        {choosing ? (
          <PlaceSearch
            placeholder="De onde sais?"
            onPick={(p) => {
              setFrom(p);
              setChoosing(false);
            }}
          />
        ) : (
          <GloveButton
            label={from ? 'Sair da minha localização' : 'Sair de outro sítio'}
            icon="swap-horizontal"
            variant="ghost"
            onPress={() => (from ? setFrom(null) : setChoosing(true))}
          />
        )}
        <AppText variant="caption" color="textMuted">
          Inclui {stopMinutes(hours)} min de paragem para café. Sem autoestradas nem portagens.
        </AppText>
      </Card>

      {options.length ? (
        options.map((o) => <LoopCard key={o.id} option={o} onPlan={plan} />)
      ) : (
        <Banner tone="info" title="Sem voltas para este tempo a partir daqui">
          <AppText color="textSecondary">Experimenta outro número de horas ou outro ponto de partida.</AppText>
        </Banner>
      )}
    </>
  );
}

function LoopCard({ option: o, onPlan }: { option: LoopOption; onPlan: (o: LoopOption, cafe: RealCafe | null) => void }) {
  const [cafe, setCafe] = useState<RealCafe | null | undefined>(cafeCache.get(o.cafeAt.id));
  useEffect(() => {
    if (cafeCache.has(o.cafeAt.id)) {
      setCafe(cafeCache.get(o.cafeAt.id));
      return;
    }
    const ctrl = new AbortController();
    nearestCafe(o.cafeAt.coord, ctrl.signal)
      .then((c) => {
        cafeCache.set(o.cafeAt.id, c);
        setCafe(c);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setCafe(null);
      });
    return () => ctrl.abort();
  }, [o.cafeAt.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const [s0, a, b] = o.stops;
  const thumb = [...wigglyLine(s0.coord, a.coord, 0.03, 2), ...wigglyLine(a.coord, b.coord, 0.03, 2), ...wigglyLine(b.coord, s0.coord, 0.03, 2)];

  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <View style={styles.thumb}>
          <RouteThumb coords={thumb} width={112} height={112} />
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <AppText variant="h3" numberOfLines={2}>
            Volta por {a.name} e {b.name}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {formatKm(o.estKm)} · cerca de {formatDuration(o.estMin)} com o café
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            <Tag label={`Para ${o.heading}`} />
            <Tag label="Circular" />
          </View>
        </View>
      </View>
      <View style={styles.cafe}>
        <MaterialCommunityIcons name="coffee-outline" size={22} color={colors.primary} />
        <AppText style={{ flex: 1 }}>
          {cafe === undefined
            ? `Café em ${o.cafeAt.name}…`
            : cafe
              ? `Café: ${cafe.name} (${o.cafeAt.name})`
              : `Paragem para café em ${o.cafeAt.name}`}
        </AppText>
      </View>
      <GloveButton label="Planear esta volta" icon="navigate" variant="outlineRoute" onPress={() => onPlan(o, cafe ?? null)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  from: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  thumb: { borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  cafe: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
