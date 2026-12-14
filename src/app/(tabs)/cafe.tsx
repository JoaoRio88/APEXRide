import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { RouteThumb } from '@/components/map/RouteThumb';
import { LoopRidePanel } from '@/components/cafe/LoopRidePanel';
import { AppText, Banner, Card, ChipGroup, GloveButton, Screen, Tag } from '@/components/ui';
import { markCafeRide, useCafeHistory } from '@/api/cafeHistory';
import { countryFlags } from '@/data/mock/countries';
import { places } from '@/data/mock/places';
import type { CafeSuggestion, LngLat, Place, RoadType, TimeWindow } from '@/domain/types';
import { ANTI_REPEAT_DAYS, roadTypeProfile, suggestCafeRides, timeWindowRange } from '@/services/cafeIdea';
import { roundTripFromHere } from '@/services/startFromHere';
import { useAppState } from '@/state/AppState';
import { useCurrentLocation } from '@/state/useCurrentLocation';
import { herePlace } from '@/state/usePlanDestination';
import { colors, gradients, radius, spacing, touch } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';
import { wigglyLine } from '@/utils/geo';

const WINDOWS: TimeWindow[] = ['30m', '1h', '1h30', '2h', '3h+'];
const ROADS: RoadType[] = ['curvas', 'nacionais', 'rapido'];
const roadTypeLabel: Record<RoadType, string> = { curvas: 'Estradas com curvas', nacionais: 'Nacionais / secundárias', rapido: 'Mais rápido' };
/** Sugestões mostradas de cada vez; "Sortear outra" passa às seguintes. */
const PAGE = 3;

/** Destaque de demonstração por destino (estável), até haver avaliações reais. */
const HIGHLIGHTS = ['Café & Vista Panorâmica', 'Miradouro & Esplanada', 'Café motard', 'Barragem & Café', 'Aldeia & Petiscos'];
function demoHighlight(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { score: (8 + (h % 17) / 10).toLocaleString('pt-PT', { minimumFractionDigits: 1 }), label: HIGHLIGHTS[h % HIGHLIGHTS.length] };
}

export default function CafeScreen() {
  const { coord, source, refresh } = useCurrentLocation();
  // Ao voltar a este separador, a posição pode já não ser a mesma (ex.: depois de uma volta).
  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );
  const [going, setGoing] = useState<string | null>(null);
  const { dispatch } = useAppState();
  const rideHistory = useCafeHistory();
  const [window, setWindow] = useState<TimeWindow>('1h30');
  const [roadType, setRoadType] = useState<RoadType>('curvas');
  const [seed, setSeed] = useState(() => Date.now());
  const [page, setPage] = useState(0);
  const [mode, setMode] = useState<'cafe' | 'volta'>('cafe');

  const suggestions = useMemo(
    () => suggestCafeRides({ origin: coord, window, roadType, history: rideHistory, seed }),
    [coord, window, roadType, seed, rideHistory],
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

  const openInPlanner = async (current: CafeSuggestion) => {
    setGoing(current.destination.id);
    // A volta começa e acaba exatamente onde o motard está agora (posição GPS do momento),
    // e não na vila mais próxima, que podia ficar a meia hora.
    const fix = await refresh();
    setGoing(null);
    markCafeRide(current.destination.id);
    const start: Place = herePlace(fix.coord);
    const dest: Place =
      'region' in current.destination
        ? current.destination
        : { id: current.destination.id, name: current.destination.name, region: '', country: current.destination.country, coord: current.destination.coord };
    dispatch({ type: 'setWaypoints', places: roundTripFromHere(start, dest), budgetMin: timeWindowRange[window].max });
    dispatch({ type: 'setPref', key: 'preferCurvy', value: roadType === 'curvas' });
    dispatch({ type: 'setPref', key: 'avoidMotorways', value: roadType !== 'rapido' });
    router.navigate('/planeador');
  };

  return (
    <Screen brand title="Ideia de Café" subtitle="Apetece-me dar um giro!">
      <ChipGroup<'cafe' | 'volta'>
        accessibilityLabel="Tipo de passeio"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'cafe', label: 'Café ida e volta' },
          { value: 'volta', label: 'Volta de X horas' },
        ]}
      />
      {mode === 'volta' ? <LoopRidePanel here={coord} refreshHere={refresh} /> : (
      <>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={styles.timer}>
            <Ionicons name="timer-outline" size={26} color={colors.primary} />
          </View>
          <View>
            <AppText style={styles.big}>{timeWindowRange[window].label}</AppText>
            <AppText variant="caption" color="textSecondary">
              disponíveis para a volta
            </AppText>
          </View>
        </View>
        {/* Régua segmentada (sem slider fino): cada marca é um alvo de 56px. */}
        <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel="Tempo disponível">
          <View
            pointerEvents="none"
            style={[styles.fill, { width: `${((WINDOWS.indexOf(window) + 1) / WINDOWS.length) * 100}%` }]}
          />
          {WINDOWS.map((w) => {
            const active = w === window;
            return (
              <Pressable
                key={w}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={timeWindowRange[w].label}
                onPress={() => reset(() => setWindow(w))}
                style={styles.seg}
              >
                <AppText variant="label" style={{ color: active ? colors.onPrimary : colors.text, fontWeight: active ? '800' : '600' }}>
                  {timeWindowRange[w].label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
        <AppText variant="label" color="textSecondary" style={{ marginTop: spacing.sm }}>
          Tipo de estrada
        </AppText>
        <ChipGroup<RoadType>
          accessibilityLabel="Tipo de estrada"
          value={roadType}
          activeColor={colors.route}
          onChange={(v) => reset(() => setRoadType(v))}
          options={ROADS.map((r) => ({ value: r, label: roadTypeLabel[r] }))}
        />
        <AppText variant="caption" color="textMuted">
          {source === 'gps'
            ? 'Sai de onde estás e volta ao mesmo sítio. O tempo já conta a ida e o regresso.'
            : 'Sem GPS: a usar o Porto como partida (demo). Liga a localização para a volta sair de onde estás.'}
        </AppText>
      </Card>

      {visible.length ? (
        visible.map((s) => {
          // Miniatura ilustrativa: ida por um lado, volta pelo outro.
          const hl = demoHighlight(s.destination.id);
          const loop = [...wigglyLine(origin, s.destination.coord, 0.05, 0.5), ...wigglyLine(s.destination.coord, origin, 0.03, 1.5)];
          return (
            <Card key={s.destination.id}>
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <View style={styles.thumb}>
                  <RouteThumb coords={loop} width={112} height={112} />
                </View>
                <View style={{ flex: 1, gap: 6 }}>
                  <AppText variant="h3" numberOfLines={2}>
                    {countryFlags[s.destination.country]} {s.destination.name}
                  </AppText>
                  <AppText variant="caption" color="textSecondary">
                    ≈ {formatDuration(s.roundTripMin)} ida e volta · {formatKm(s.roundTripKm)}
                  </AppText>
                  <Tag filled icon="star" label={`${hl.score} · ${hl.label}`} color={colors.success} />
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                    <Tag label="Ida e volta" />
                    <Tag label={roadTypeProfile[s.roadType].label} />
                  </View>
                </View>
              </View>
              <AppText color="textSecondary">{s.pitch}</AppText>
              <GloveButton
                label="Ver rota / Ir"
                icon="arrow-forward"
                variant="outlineRoute"
                loading={going === s.destination.id}
                disabled={going !== null}
                onPress={() => openInPlanner(s)}
              />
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
            Fora do sorteio (já escolhido nos últimos {ANTI_REPEAT_DAYS} dias):
          </AppText>
          {excluded.map((n) => (
            <Tag key={n} label={n!} />
          ))}
        </View>
      ) : null}
      </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  timer: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' },
  big: { fontSize: 30, lineHeight: 34, fontWeight: '800', color: colors.text },
  track: {
    flexDirection: 'row',
    minHeight: touch.glove,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    marginTop: spacing.sm,
  },
  fill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRadius: radius.pill,
    backgroundImage: gradients.primary,
    backgroundColor: colors.primary,
  },
  seg: { flex: 1, minHeight: touch.glove, alignItems: 'center', justifyContent: 'center' },
  thumb: { borderRadius: radius.md, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
});
