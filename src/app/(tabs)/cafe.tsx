import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { RouteThumb } from '@/components/map/RouteThumb';
import { AppText, Banner, Card, ChipGroup, GloveButton, Screen, Tag } from '@/components/ui';
import { rideHistory } from '@/data/mock/community';
import { countryFlags } from '@/data/mock/countries';
import { places } from '@/data/mock/places';
import type { CafeSuggestion, LngLat, Place, RoadType, TimeWindow } from '@/domain/types';
import { ANTI_REPEAT_DAYS, roadTypeProfile, suggestCafeRides, timeWindowRange } from '@/services/cafeIdea';
import { nearestPlace } from '@/services/pois';
import { useAppState } from '@/state/AppState';
import { useCurrentLocation } from '@/state/useCurrentLocation';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';
import { wigglyLine } from '@/utils/geo';

const WINDOWS: TimeWindow[] = ['30m', '1h', '1h30', '2h', '3h+'];
const ROADS: RoadType[] = ['curvas', 'nacionais', 'rapido'];
/** Sugestões mostradas de cada vez; "Sortear outra" passa às seguintes. */
const PAGE = 3;

export default function CafeScreen() {
  const { coord, source } = useCurrentLocation();
  const { dispatch } = useAppState();
  const [window, setWindow] = useState<TimeWindow>('1h30');
  const [roadType, setRoadType] = useState<RoadType>('curvas');
  const [seed, setSeed] = useState(() => Date.now());
  const [page, setPage] = useState(0);

  const suggestions = useMemo(
    () => suggestCafeRides({ origin: coord, window, roadType, history: rideHistory, seed }),
    [coord, window, roadType, seed],
  );
  const pages = Math.max(1, Math.ceil(suggestions.length / PAGE));
  const visible = suggestions.slice((page % pages) * PAGE, (page % pages) * PAGE + PAGE);
  const excluded = rideHistory
    .filter((h) => Date.now() - new Date(h.rodeOn).getTime() < ANTI_REPEAT_DAYS * 86400000)
    .map((h) => places.find((p) => p.id === h.placeId)?.name)
    .filter(Boolean);

  const reroll = () => {
    if (page + 1 < pages) setPage(page + 1);
    else {
      setSeed(Date.now());
      setPage(0);
    }
  };

  const reset = (fn: () => void) => {
    fn();
    setPage(0);
  };

  const origin: LngLat = coord;

  const openInPlanner = (current: CafeSuggestion) => {
    const start: Place = nearestPlace(origin, 30) ?? { id: 'aqui', name: 'Posição atual', region: '', country: 'PT', coord: origin };
    const dest: Place =
      'region' in current.destination
        ? current.destination
        : { id: current.destination.id, name: current.destination.name, region: '', country: current.destination.country, coord: current.destination.coord };
    dispatch({ type: 'setWaypoints', places: [start, dest, start] });
    dispatch({ type: 'setPref', key: 'preferCurvy', value: roadType === 'curvas' });
    dispatch({ type: 'setPref', key: 'avoidMotorways', value: roadType !== 'rapido' });
    router.navigate('/planeador');
  };

  return (
    <Screen brand title="Ideia de Café" subtitle="Apetece-me dar um giro! Quanto tempo tens?">
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <Ionicons name="timer-outline" size={24} color={colors.text} />
          <AppText variant="h3">{timeWindowRange[window].label} disponíveis</AppText>
        </View>
        <ChipGroup<TimeWindow>
          accessibilityLabel="Tempo disponível"
          value={window}
          onChange={(v) => reset(() => setWindow(v))}
          options={WINDOWS.map((w) => ({ value: w, label: timeWindowRange[w].label }))}
        />
        <AppText variant="label" color="textSecondary" style={{ marginTop: spacing.sm }}>
          Tipo de estrada
        </AppText>
        <ChipGroup<RoadType>
          accessibilityLabel="Tipo de estrada"
          value={roadType}
          onChange={(v) => reset(() => setRoadType(v))}
          options={ROADS.map((r) => ({ value: r, label: roadTypeProfile[r].label }))}
        />
        <AppText variant="caption" color="textMuted">
          Ida e volta a partir de {source === 'gps' ? 'onde estás' : 'Porto (demo, sem GPS)'}.
        </AppText>
      </Card>

      {visible.length ? (
        visible.map((s) => {
          // Miniatura ilustrativa: ida por um lado, volta pelo outro.
          const loop = [...wigglyLine(origin, s.destination.coord, 0.05, 0.5), ...wigglyLine(s.destination.coord, origin, 0.03, 1.5)];
          return (
            <Card key={s.destination.id}>
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <RouteThumb coords={loop} width={104} height={104} />
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <AppText variant="h3" numberOfLines={2}>
                    {countryFlags[s.destination.country]} {s.destination.name}
                  </AppText>
                  <AppText variant="caption" color="textSecondary">
                    {formatDuration(s.roundTripMin / 2)} ida · {formatKm(s.roundTripKm)} ida e volta
                  </AppText>
                  <Tag label={roadTypeProfile[s.roadType].label} color={colors.success} />
                </View>
              </View>
              <AppText color="textSecondary">{s.pitch}</AppText>
              <GloveButton label="Ver rota / Ir" icon="arrow-forward" variant="ghost" onPress={() => openInPlanner(s)} />
            </Card>
          );
        })
      ) : (
        <Banner tone="info" title="Sem sugestões para esta janela">
          <AppText color="textSecondary">Experimenta outro tempo ou tipo de estrada.</AppText>
        </Banner>
      )}

      <GloveButton label="Sortear outra sugestão" icon="shuffle" size="hero" onPress={reroll} disabled={!suggestions.length} />

      {excluded.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' }}>
          <Ionicons name="repeat" size={18} color={colors.textSecondary} />
          <AppText variant="caption" color="textSecondary">
            Fora do sorteio (visitado nos últimos {ANTI_REPEAT_DAYS} dias):
          </AppText>
          {excluded.map((n) => (
            <Tag key={n} label={n!} />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
