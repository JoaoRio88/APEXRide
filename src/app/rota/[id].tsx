import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { ApexMap } from '@/components/map/ApexMap';
import { BorderAlert } from '@/components/planner/BorderAlert';
import { StageList } from '@/components/planner/StageList';
import { AppText, GloveButton, Metric, Screen, SectionHeader } from '@/components/ui';
import { useMythicRoutes } from '@/api/mythicRoutes';
import { mythicPlanned } from '@/services/mythic';
import { planRoute } from '@/services/routing';
import type { PlannedRoute } from '@/domain/types';
import { useAppState } from '@/state/AppState';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

export default function MythicRouteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, dispatch } = useAppState();
  const route = useMythicRoutes().find((r) => r.id === id);
  const [real, setReal] = useState<PlannedRoute | null>(null);

  // Traçado real (Valhalla); até chegar, mostra a estimativa local.
  useEffect(() => {
    if (!route) return;
    let alive = true;
    planRoute(route.stops, { avoidMotorways: true, avoidTolls: true, preferCurvy: true })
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

  return (
    <Screen>
      <Stack.Screen options={{ title: route.name }} />
      <AppText variant="h1">{route.name}</AppText>
      <AppText color="textSecondary">{route.tagline}</AppText>
      <ApexMap
        lines={[{ id: route.id, coords: planned.geometry, color: colors.route }]}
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
      <GloveButton
        label="Abrir no Planeador"
        icon="navigate"
        size="hero"
        onPress={() => {
          dispatch({ type: 'setWaypoints', places: route.stops });
          router.navigate('/planeador');
        }}
      />
    </Screen>
  );
}
