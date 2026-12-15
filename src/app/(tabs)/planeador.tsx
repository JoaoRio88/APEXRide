import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { ApexMap, MapPoint } from '@/components/map/ApexMap';
import { listSavedPacks, routeOfflineKey } from '@/components/map/offline';
import { BorderAlert } from '@/components/planner/BorderAlert';
import { OfflineRouteCard } from '@/components/planner/OfflineRouteCard';
import { RouteWeather } from '@/components/planner/RouteWeather';
import { PlaceSearch } from '@/components/planner/PlaceSearch';
import { StageList } from '@/components/planner/StageList';
import { DepartureAlert } from '@/components/planner/DepartureAlert';
import { WaypointList } from '@/components/planner/WaypointList';
import { AppText, Banner, Card, ChipGroup, GloveButton, PillToggle, Screen, SectionHeader, Tag, ToggleRow } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import { places } from '@/data/mock/places';
import { poiCategoryLabel } from '@/data/mock/pois';
import { routeToGpx } from '@/services/gpx';
import { countryAt } from '@/services/borders';
import { reversePhoton } from '@/services/geocoding/photon';
import { poisAlongRoute } from '@/services/pois';
import { planRoute } from '@/services/routing';
import { isLongTrip } from '@/services/trip/longTrip';
import { findWish, saveTripWish, useTripWishes } from '@/api/tripWishes';
import { shareGpx } from '@/platform/share';
import { endTrip, startTrip } from '@/api/tripRunner';
import { useActiveTrip } from '@/state/useActiveTrip';
import { useAppState } from '@/state/AppState';
import { HERE_ID, usePlanDestination } from '@/state/usePlanDestination';
import { useCurrentLocation } from '@/state/useCurrentLocation';
import type { LngLat } from '@/domain/types';
import { colors, gradients, isLight, radius, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

export default function PlaneadorScreen() {
  const { state, dispatch } = useAppState();
  const { waypoints, prefs, route } = state;
  const [loading, setLoading] = useState(false);
  const [tapNote, setTapNote] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const { trip: activeTrip } = useActiveTrip();
  const planTo = usePlanDestination();
  const [offlineSaved, setOfflineSaved] = useState(false);
  // Viagens grandes (250 km ou mais): alerta curto com o essencial antes de partir.
  const longTrip = !!route && isLongTrip(route);
  const [alertOpen, setAlertOpen] = useState(false);
  const wishes = useTripWishes();
  const wish = route ? findWish(wishes, waypoints.map((w) => w.place)) : undefined;

  // Etiqueta "Offline OK" no mapa quando o percurso já está guardado no telemóvel.
  useEffect(() => {
    if (!route) return setOfflineSaved(false);
    const key = routeOfflineKey(route);
    let alive = true;
    listSavedPacks()
      .then((packs) => alive && setOfflineSaved(packs.some((p) => p.routeKey === key && p.complete)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [route]);

  const townDots: MapPoint[] = places
    .filter((p) => !waypoints.some((w) => w.place.id === p.id))
    .map((p) => ({ id: `town-${p.id}`, coord: p.coord, color: colors.textMuted, size: 8 }));

  const waypointPoints: MapPoint[] = waypoints.map((w, i) => ({
    id: w.key,
    coord: w.place.coord,
    label: w.place.name,
    color: i === 0 ? colors.success : i === waypoints.length - 1 ? colors.primary : colors.route,
    size: 18,
  }));
  // A posição atual (ponto azul), só quando vem mesmo do GPS.
  const here = useCurrentLocation();
  const points = [...townDots, ...waypointPoints];
  // Sem destino escolhido, o mapa abre à volta da posição (cerca de 20 km).
  const aroundHere: LngLat[] | undefined =
    here.source === 'gps'
      ? [
          [here.coord[0] - 0.12, here.coord[1] - 0.09],
          [here.coord[0] + 0.12, here.coord[1] + 0.09],
        ]
      : undefined;

  const notifying = state.notifyPerStage && !!state.contact?.consentGiven;
  const along = useMemo(() => (route ? poisAlongRoute(route.geometry, 12) : []), [route]);

  // Tocar no mapa: o ponto exato passa a ser destino (ou paragem, se já houver destino).
  const onMapPress = async (coord: [number, number]) => {
    const country = countryAt(coord);
    if (!country) {
      setTapNote('Esse ponto fica fora de Portugal, Espanha, França e Andorra');
      return;
    }
    setTapNote('A procurar o nome deste sítio…');
    const p = await reversePhoton(coord, country);
    planTo(p);
    setTapNote(waypoints.length ? `${p.name}: novo destino. O anterior fica como paragem (podes mudar a ordem).` : `${p.name} é o destino`);
  };

  // Rota calculada sozinha sempre que os pontos ou as preferências mudam.
  const waypointKey = waypoints.map((w) => w.key).join('|');
  useEffect(() => {
    if (route || waypoints.length < 2) return;
    const t = setTimeout(() => calculate(), 600);
    return () => clearTimeout(t);
  }, [waypointKey, prefs.avoidMotorways, prefs.avoidTolls, prefs.preferCurvy, route]); // eslint-disable-line react-hooks/exhaustive-deps

  const calculate = async () => {
    setLoading(true);
    try {
      const r = await planRoute(waypoints.map((w) => w.place), prefs);
      dispatch({ type: 'setRoute', route: r });
    } catch (e) {
      Alert.alert('Não foi possível calcular a rota', e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  const begin = async () => {
    if (!route) return;
    if (activeTrip?.status === 'ativa') {
      Alert.alert('Já tens uma viagem em curso', 'Queres voltar a ela ou terminá-la e navegar por esta rota?', [
        { text: 'Voltar à viagem', onPress: () => router.push('/viagem') },
        {
          text: 'Começar esta',
          style: 'destructive',
          onPress: async () => {
            await endTrip(true);
            await launch();
          },
        },
      ]);
      return;
    }
    if (longTrip) {
      setAlertOpen(true);
      return;
    }
    await launch();
  };

  const launch = async () => {
    if (!route) return;
    setStarting(true);
    try {
      await startTrip(route, state.contact, state.notifyPerStage);
      router.push('/viagem');
    } catch (e) {
      Alert.alert('Não foi possível iniciar a viagem', e instanceof Error ? e.message : String(e));
    } finally {
      setStarting(false);
    }
  };

  const routeTitle = `${waypoints[0]?.place.name ?? 'Origem'} → ${waypoints[waypoints.length - 1]?.place.name ?? 'Destino'}`;

  const exportGpx = async () => {
    if (!route) return;
    const name = `APEXRide ${waypoints[0]?.place.name} - ${waypoints[waypoints.length - 1]?.place.name}`;
    await shareGpx(routeToGpx(route, name), name);
  };

  return (
    <Screen brand={{ subtitle: 'Planeador de rota · Mapas offline' }}>
      {activeTrip?.status === 'ativa' ? (
        <GloveButton label="Voltar à viagem em curso" icon="navigate-circle" variant="success" onPress={() => router.push('/viagem')} />
      ) : null}
      <PlaceSearch
        placeholder={waypoints.length ? 'Adicionar paragem ou destino…' : 'Para onde vamos?'}
        onPick={planTo}
      />

      <ApexMap
        points={points}
        lines={route ? [{ id: 'route', coords: route.geometry, color: colors.routeLine, width: 7 }] : []}
        fitTo={route ? route.geometry : waypoints.length > 1 ? waypoints.map((w) => w.place.coord) : aroundHere}
        me={here.source === 'gps' ? here.coord : null}
        onPressCoord={onMapPress}
        height={440}
        bleed
        badge={offlineSaved ? 'Offline OK' : route ? 'Online' : undefined}
        hint={tapNote ?? (waypoints.length ? 'Toca no mapa para ir mais longe (o destino atual fica como paragem)' : 'Toca no mapa onde queres ir')}
      />

      <View style={styles.sheet}>
        <View style={styles.handle} />
        {route && waypoints.length > 1 ? (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="h1" numberOfLines={2}>
              {waypoints[0].place.name} → {waypoints[waypoints.length - 1].place.name}
            </AppText>
            <AppText variant="label" color="textSecondary">
              {[
                waypoints.length > 2 ? `Via ${waypoints.slice(1, -1).map((w) => w.place.name).join(', ')}` : null,
                formatKm(route.distanceKm),
                formatDuration(route.durationMin),
                `${route.stages.length} ${route.stages.length === 1 ? 'etapa' : 'etapas'}`,
                route.countries.map((c) => countryFlags[c]).join(' '),
              ]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
          </View>
        ) : (
          <View style={{ gap: spacing.xs }}>
            <AppText variant="h2">Planeia a tua rota</AppText>
            <AppText variant="label" color="textSecondary">
              Diz para onde vamos: a partida é a tua localização atual. Depois podes juntar paragens.
            </AppText>
          </View>
        )}

        {route && waypoints.length > 1 ? (
          <View style={{ gap: spacing.xs }}>
            <GloveButton
              label="Iniciar navegação"
              icon="navigate"
              size="hero"
              variant="success"
              loading={starting}
              onPress={begin}
              accessibilityHint="Abre a navegação em ecrã inteiro, curva a curva, a seguir a tua posição"
            />
            <AppText variant="caption" color="textSecondary" style={{ textAlign: 'center' }}>
              {notifying
                ? `Aviso de chegada automático para: ${state.contact?.name || 'o teu contacto'} (WhatsApp e app)`
                : 'Sem aviso de chegada: ativa-o em "Etapas" mais abaixo'}
            </AppText>
          </View>
        ) : null}

        <View style={{ gap: spacing.sm }}>
          <AppText variant="label" color="textSecondary">
            Por onde queres ir?
          </AppText>
          <ChipGroup<'nacionais' | 'autoestradas'>
            accessibilityLabel="Tipo de estrada"
            value={prefs.avoidMotorways ? 'nacionais' : 'autoestradas'}
            onChange={(v) => {
              dispatch({ type: 'setPref', key: 'avoidMotorways', value: v === 'nacionais' });
              dispatch({ type: 'setPref', key: 'preferCurvy', value: v === 'nacionais' });
              // Nas nacionais não há portagens a escolher: volta ao "sem portagens".
              if (v === 'nacionais') dispatch({ type: 'setPref', key: 'avoidTolls', value: true });
            }}
            options={[
              { value: 'nacionais', label: 'Estradas nacionais' },
              { value: 'autoestradas', label: 'Autoestradas' },
            ]}
          />
          {/* Portagens só fazem sentido em autoestrada; sem portagens por defeito. */}
          {prefs.avoidMotorways ? null : (
            <PillToggle
              icon="cash-outline"
              label="Com portagens"
              value={!prefs.avoidTolls}
              onChange={(v) => dispatch({ type: 'setPref', key: 'avoidTolls', value: !v })}
            />
          )}
        </View>

        <WaypointList
          waypoints={waypoints}
          onRemove={(key) => dispatch({ type: 'removeWaypoint', key })}
          onMove={(key, dir) => dispatch({ type: 'moveWaypoint', key, dir })}
        />

        <GloveButton
          label={route ? 'Recalcular rota' : 'Calcular rota'}
          icon="navigate"
          size={route ? 'glove' : 'hero'}
          variant={route ? 'outlineRoute' : 'primary'}
          onPress={calculate}
          loading={loading}
          disabled={waypoints.length < 2}
          accessibilityHint="Precisa de pelo menos origem e destino"
        />

        {route ? (
          <>
            <BorderAlert route={route} />
            {state.timeBudgetMin ? (
              route.durationMin > state.timeBudgetMin * 1.1 ? (
                <Banner tone="warning" title={`Passa do tempo que tens (${formatDuration(state.timeBudgetMin)})`}>
                  <AppText color="textSecondary">
                    Esta volta, ida e regresso incluídos, demora cerca de {formatDuration(route.durationMin)}. Escolhe outra sugestão mais perto.
                  </AppText>
                </Banner>
              ) : (
                <AppText variant="caption" color="textSecondary">
                  Cabe no tempo que tens: {formatDuration(route.durationMin)} de {formatDuration(state.timeBudgetMin)}, ida e regresso incluídos.
                </AppText>
              )
            ) : null}
          </>
        ) : null}
      </View>

      {route ? (
        <>
          {route.engine === 'mock' ? (
            <AppText variant="caption" color="textMuted">
              Sem ligação ao motor de rotas: distância e tempo estimados.
            </AppText>
          ) : (
            <AppText variant="caption" color="textMuted">
              Rota: Valhalla · Dados © OpenStreetMap contributors
            </AppText>
          )}
          {route.engine === 'valhalla' && prefs.avoidTolls && route.hasTolls ? (
            <AppText variant="caption" color="warning">
              Não foi possível evitar todas as portagens neste percurso.
            </AppText>
          ) : null}
          {route.engine === 'valhalla' && prefs.avoidMotorways && route.hasHighways ? (
            <AppText variant="caption" color="warning">
              Há troços de autoestrada sem alternativa razoável.
            </AppText>
          ) : null}


          <SectionHeader title="Tempo na rota" hint="Previsão à hora prevista de passagem em cada etapa" />
          <RouteWeather route={route} />

          <SectionHeader title="Etapas" hint="Cada paragem fecha uma etapa" />
          <ToggleRow
            icon="shield-checkmark"
            label="Avisar contacto em cada etapa"
            description={
              state.contact?.consentGiven
                ? `${state.contact.name || 'O teu contacto'} recebe uma mensagem quando terminas cada etapa`
                : 'Configura e autoriza o contacto no Perfil'
            }
            value={state.notifyPerStage}
            onChange={(v) => dispatch({ type: 'setNotifyPerStage', value: v })}
          />
          <StageList route={route} notify={state.notifyPerStage && !!state.contact?.consentGiven} />

          <SectionHeader title="Ao longo da rota" hint="Miradouros, cafés, combustível e pontos turísticos a menos de 12 km" />
          {along.length ? (
            along.map((p) => (
              <Card key={p.id}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Ionicons
                    name={p.category === 'combustivel' ? 'flame' : p.category === 'cafe_motard' ? 'cafe' : p.category === 'oficina' ? 'construct' : 'eye'}
                    size={22}
                    color={colors.primary}
                  />
                  <AppText variant="bodyStrong" style={{ flex: 1 }}>
                    {p.name}
                  </AppText>
                </View>
                <Tag label={poiCategoryLabel[p.category]} />
              </Card>
            ))
          ) : (
            <AppText color="textSecondary">Sem POIs de demonstração perto deste traçado.</AppText>
          )}

          <SectionHeader title="Sem rede" hint="Guarda o mapa do percurso no telemóvel" />
          <OfflineRouteCard
            route={route}
            routeName={routeTitle}
          />

          <GloveButton
            label={wish ? 'Nos desejos: preparar a viagem' : 'Guardar nos desejos'}
            icon={wish ? 'heart' : 'heart-outline'}
            variant="secondary"
            onPress={() => {
              const fromHere = waypoints[0]?.place.id === HERE_ID;
              const title = fromHere ? `Viagem a ${waypoints[waypoints.length - 1].place.name}` : routeTitle;
              const w = wish ?? saveTripWish(title, waypoints.map((x) => x.place), route);
              router.push(`/desejo/${w.id}`);
            }}
            accessibilityHint="Guarda a viagem para a preparar com tempo: manutenção, equipamento pelo tempo e regras"
          />
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <GloveButton label="Exportar GPX" icon="download" variant="secondary" onPress={exportGpx} style={{ flex: 1 }} />
            <GloveButton label="Limpar" icon="close" variant="ghost" onPress={() => dispatch({ type: 'clear' })} style={{ flex: 1 }} />
          </View>
          <DepartureAlert
            route={route}
            visible={alertOpen}
            onCancel={() => setAlertOpen(false)}
            onGo={() => {
              setAlertOpen(false);
              launch();
            }}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  sheet: {
    marginHorizontal: -spacing.lg,
    marginTop: -spacing.xxxl,
    padding: spacing.lg,
    paddingTop: spacing.sm,
    gap: spacing.lg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colors.surface,
    backgroundImage: gradients.sheet,
    boxShadow: isLight ? '0px -8px 24px rgba(60,50,35,0.18)' : '0px -10px 30px rgba(0,0,0,0.45)',
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handle: { alignSelf: 'center', width: 48, height: 5, borderRadius: radius.pill, backgroundColor: colors.handle, marginBottom: spacing.xs },
});
