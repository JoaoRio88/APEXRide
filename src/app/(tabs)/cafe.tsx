import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { ApexMap } from '@/components/map/ApexMap';
import { AppText, Banner, Card, ChipGroup, GloveButton, Metric, Screen, SectionHeader, Tag } from '@/components/ui';
import { rideHistory } from '@/data/mock/community';
import { countryFlags } from '@/data/mock/countries';
import { places } from '@/data/mock/places';
import type { LngLat, Place, RoadType, TimeWindow } from '@/domain/types';
import { ANTI_REPEAT_DAYS, roadTypeProfile, suggestCafeRides, timeWindowRange } from '@/services/cafeIdea';
import { nearestPlace } from '@/services/pois';
import { useAppState } from '@/state/AppState';
import { useCurrentLocation } from '@/state/useCurrentLocation';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';
import { wigglyLine } from '@/utils/geo';

const WINDOWS: TimeWindow[] = ['30m', '1h', '1h30', '2h', '3h+'];
const ROADS: RoadType[] = ['curvas', 'nacionais', 'rapido'];

export default function CafeScreen() {
  const { coord, source } = useCurrentLocation();
  const { dispatch } = useAppState();
  const [window, setWindow] = useState<TimeWindow>('1h30');
  const [roadType, setRoadType] = useState<RoadType>('curvas');
  const [seed, setSeed] = useState(() => Date.now());
  const [index, setIndex] = useState(0);

  const suggestions = useMemo(
    () => suggestCafeRides({ origin: coord, window, roadType, history: rideHistory, seed }),
    [coord, window, roadType, seed],
  );
  const current = suggestions.length ? suggestions[index % suggestions.length] : null;
  const excluded = rideHistory
    .filter((h) => Date.now() - new Date(h.rodeOn).getTime() < ANTI_REPEAT_DAYS * 86400000)
    .map((h) => places.find((p) => p.id === h.placeId)?.name)
    .filter(Boolean);

  const reroll = () => {
    if (suggestions.length > 1 && index + 1 < suggestions.length) setIndex(index + 1);
    else {
      setSeed(Date.now());
      setIndex(0);
    }
  };

  const reset = (fn: () => void) => {
    fn();
    setIndex(0);
  };

  const origin: LngLat = coord;
  const line = current ? [...wigglyLine(origin, current.destination.coord, 0.02, 2), ...wigglyLine(current.destination.coord, origin, -0.02, 2)] : [];

  const openInPlanner = () => {
    if (!current) return;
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
    <Screen title="Ideia de Café" subtitle="Quanto tempo tens? Nós escolhemos a volta.">
      <SectionHeader title="Tempo disponível" hint="Ida e volta, a partir de onde estás" />
      <ChipGroup<TimeWindow>
        accessibilityLabel="Tempo disponível"
        value={window}
        onChange={(v) => reset(() => setWindow(v))}
        options={WINDOWS.map((w) => ({ value: w, label: timeWindowRange[w].label }))}
      />
      <SectionHeader title="Tipo de estrada" />
      <ChipGroup<RoadType>
        accessibilityLabel="Tipo de estrada"
        value={roadType}
        onChange={(v) => reset(() => setRoadType(v))}
        options={ROADS.map((r) => ({ value: r, label: roadTypeProfile[r].label }))}
      />

      {current ? (
        <>
          <ApexMap
            lines={[{ id: 'loop', coords: line, color: colors.route, width: 5 }]}
            points={[
              { id: 'me', coord: origin, color: colors.success, label: source === 'gps' ? 'Estás aqui' : 'Porto (demo)' },
              { id: 'dest', coord: current.destination.coord, color: colors.primary, label: current.destination.name, size: 20 },
            ]}
            fitTo={[origin, current.destination.coord]}
            height={240}
          />
          <Card accent={colors.primary}>
            <AppText variant="caption" color="textSecondary">
              Sugestão {(index % suggestions.length) + 1} de {suggestions.length}
            </AppText>
            <AppText variant="h2">
              {countryFlags[current.destination.country]} {current.destination.name}
            </AppText>
            <AppText color="textSecondary">{current.pitch}</AppText>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Metric value={formatKm(current.roundTripKm)} label="ida e volta" color={colors.route} />
              <Metric value={formatDuration(current.roundTripMin)} label="a rodar" />
            </View>
          </Card>
          <GloveButton label="Sortear outra sugestão" icon="shuffle" size="hero" onPress={reroll} />
          <GloveButton label="Levar para o Planeador" icon="map" variant="secondary" onPress={openInPlanner} />
        </>
      ) : (
        <Banner tone="info" title="Sem sugestões para esta janela">
          <AppText color="textSecondary">Experimenta outro tempo ou tipo de estrada.</AppText>
        </Banner>
      )}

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
