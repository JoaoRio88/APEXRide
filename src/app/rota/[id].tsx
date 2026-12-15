import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ApexMap } from '@/components/map/ApexMap';
import { BorderAlert } from '@/components/planner/BorderAlert';
import { StageList } from '@/components/planner/StageList';
import { AppText, GloveButton, Metric, Screen, SectionHeader } from '@/components/ui';
import { useMythicRoutes } from '@/api/mythicRoutes';
import { findWish, saveTripWish, useTripWishes } from '@/api/tripWishes';
import { mythicPlanned, mythicStops } from '@/services/mythic';
import { planRoute } from '@/services/routing';
import type { PlannedRoute } from '@/domain/types';
import { routeFromHere } from '@/services/startFromHere';
import { useAppState } from '@/state/AppState';
import { useCurrentLocation } from '@/state/useCurrentLocation';
import { herePlace } from '@/state/usePlanDestination';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

export default function MythicRouteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useAppState();
  const route = useMythicRoutes().find((r) => r.id === id);
  const [real, setReal] = useState<PlannedRoute | null>(null);
  const { coord, source, refresh } = useCurrentLocation();
  const [going, setGoing] = useState(false);
  const wishes = useTripWishes();

  // Traçado real (Valhalla); até chegar, mostra a estimativa local.
  useEffect(() => {
    if (!route) return;
    let alive = true;
    planRoute(mythicStops(route), { avoidMotorways: true, avoidTolls: true, preferCurvy: true })
      .then((r) => alive && r.engine === 'valhalla' && setReal(r))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [route]);
  if (!route) {
    return (
      <Screen title="Rota não encontrada">
        <GloveButton label="Voltar" onPress={() => router.back()} variant="secondary" />
      </Screen>
    );
  }
  const planned = real ?? mythicPlanned(route);
  const wish = findWish(wishes, mythicStops(route));
  const approach = routeFromHere(herePlace(coord), route.stops, route.circular);
  const entry = approach.stops[approach.added ? 1 : 0];

  // Junta a ligação desde onde o motard está até ao início do trajeto, e daí segue o trajeto.
  const go = async () => {
    setGoing(true);
    const fix = await refresh();
    setGoing(false);
    dispatch({ type: 'setWaypoints', places: routeFromHere(herePlace(fix.coord), route.stops, route.circular).stops });
    router.navigate('/planeador');
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: route.name }} />
      <AppText variant="h1">{route.name}</AppText>
      <AppText color="textSecondary">{route.tagline}</AppText>
      <ApexMap
        lines={[{ id: route.id, coords: planned.geometry, color: colors.routeLine, width: 6 }]}
        points={route.stops.map((s, i) => ({ id: s.id, coord: s.coord, label: s.name, color: i === 0 ? colors.success : i === route.stops.length - 1 ? colors.primary : colors.route }))}
        fitTo={planned.geometry}
        height={280}
      />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Metric value={formatKm(route.distanceKm)} label="distância oficial" />
        <Metric value={`${route.days} d`} label="sugerido" />
        <Metric value={formatDuration(planned.durationMin)} label={real ? 'a rodar' : 'a rodar (estim.)'} />
      </View>
      <BorderAlert route={planned} />
      <SectionHeader title="Destaques" />
      {route.highlights.map((h) => (
        <AppText key={h}>• {h}</AppText>
      ))}
      <SectionHeader title="Etapas" />
      <StageList route={planned} notify={state.notifyPerStage} />
      <AppText variant="caption" color="textSecondary">
        {approach.added
          ? `Primeiro levamos-te de ${source === 'gps' ? 'onde estás' : 'Porto (demo, sem GPS)'} até ${entry.name} (≈ ${formatKm(approach.approachKm)}, ${formatDuration(approach.approachMin)}) e aí entras no trajeto.${route.circular ? ` Como é uma volta circular, entras no ponto mais perto de ti e terminas outra vez em ${entry.name}.` : ''}`
          : route.circular
            ? 'Já estás em cima da volta: começas aqui, dás a volta completa e terminas no mesmo sítio.'
            : `Já estás no início do trajeto, em ${route.stops[0].name}.`}
      </AppText>
      <GloveButton
        label={approach.added ? `Ir até ${entry.name} e fazer a rota` : 'Fazer a rota'}
        icon="navigate"
        size="hero"
        loading={going}
        onPress={go}
      />
      <GloveButton
        label={wish ? 'Nos desejos: preparar a viagem' : 'Guardar nos desejos'}
        icon={wish ? 'heart' : 'heart-outline'}
        variant="secondary"
        onPress={() => {
          const w = wish ?? saveTripWish(route.name, mythicStops(route), planned);
          router.push(`/desejo/${w.id}`);
        }}
        accessibilityHint="Guarda a rota para a preparar com tempo: manutenção, equipamento pelo tempo e regras"
      />
    </Screen>
  );
}
