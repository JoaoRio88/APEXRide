import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { removeTripWish, toggleWishCheck, useTripWishes } from '@/api/tripWishes';
import { ApexMap } from '@/components/map/ApexMap';
import { TripBriefing } from '@/components/planner/TripBriefing';
import { AppText, GloveButton, Screen } from '@/components/ui';
import type { PlannedRoute } from '@/domain/types';
import { buildMockRoute, planRoute } from '@/services/routing';
import { routeFromHere } from '@/services/startFromHere';
import { useAppState } from '@/state/AppState';
import { useCurrentLocation } from '@/state/useCurrentLocation';
import { HERE_ID, herePlace } from '@/state/usePlanDestination';
import { colors, spacing } from '@/theme';

/** Viagem desejada: preparar com tempo (manutenção, equipamento pelo tempo e regras) e partir daqui. */
export default function TripWishScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const wish = useTripWishes().find((w) => w.id === id);
  const { dispatch } = useAppState();
  const estimate = useMemo(() => (wish ? buildMockRoute(wish.places, wish.prefs) : null), [wish?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [real, setReal] = useState<PlannedRoute | null>(null);
  const { refresh } = useCurrentLocation();
  const [going, setGoing] = useState(false);

  // Traçado real (Valhalla); até chegar, usa a estimativa local.
  useEffect(() => {
    if (!wish) return;
    let alive = true;
    planRoute(wish.places, wish.prefs)
      .then((r) => alive && r.engine === 'valhalla' && setReal(r))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [wish?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const route = real ?? estimate;
  if (!wish || !route) {
    return (
      <Screen title="Viagem não encontrada">
        <GloveButton label="Voltar" onPress={() => router.back()} variant="secondary" />
      </Screen>
    );
  }

  // Parte de onde o motard está agora (e não de onde estava quando guardou a viagem).
  const go = async () => {
    setGoing(true);
    const fix = await refresh();
    setGoing(false);
    const here = herePlace(fix.coord);
    const [first, ...rest] = wish.places;
    const places = first.id === HERE_ID ? [here, ...rest] : routeFromHere(here, wish.places).stops;
    dispatch({ type: 'setWaypoints', places });
    router.navigate('/planeador');
  };

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Viagem que quero fazer' }} />
      <AppText variant="h1">{wish.title}</AppText>
      <ApexMap
        lines={[{ id: wish.id, coords: route.geometry, color: colors.routeLine, width: 6 }]}
        points={wish.places.map((p, i) => ({
          id: `${p.id}-${i}`,
          coord: p.coord,
          label: p.name,
          color: i === 0 ? colors.success : i === wish.places.length - 1 ? colors.primary : colors.route,
        }))}
        fitTo={route.geometry}
        height={240}
      />
      <TripBriefing route={route} checked={wish.checked} onToggle={(item) => toggleWishCheck(wish.id, item)} />
      <View style={{ gap: spacing.sm }}>
        <GloveButton label="Planear esta viagem" icon="navigate" size="hero" loading={going} onPress={go} />
        <GloveButton
          label="Tirar dos desejos"
          icon="heart-dislike"
          variant="ghost"
          onPress={() => {
            removeTripWish(wish.id);
            router.back();
          }}
        />
      </View>
    </Screen>
  );
}
