import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { useSession } from '@/api/auth';
import { deleteRoute, myRating, rateRoute, setRouteVisibility, useCommunityRoutes } from '@/api/communityRoutes';
import { QuestionsSection } from '@/components/community/QuestionsSection';
import { StarRating } from '@/components/community/StarRating';
import { surfaceColor } from '@/components/community/CommunityRouteCard';
import { ApexMap } from '@/components/map/ApexMap';
import { AppText, Banner, Card, ChipGroup, GloveButton, Metric, Screen, SectionHeader, Tag } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import { shareGpx } from '@/platform/share';
import { trackToGpx } from '@/services/gpx';
import { trackFromHere } from '@/services/startFromHere';
import { useAppState } from '@/state/AppState';
import { refreshPosition } from '@/state/useCurrentLocation';
import { herePlace } from '@/state/usePlanDestination';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

/** Detalhe de uma volta da comunidade: mapa, classificação e GPX. */
export default function VoltaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { routes, source } = useCommunityRoutes();
  const { session } = useSession();
  const route = routes.find((r) => r.id === id);
  const [mine, setMine] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [going, setGoing] = useState(false);
  const { dispatch } = useAppState();

  useEffect(() => {
    if (route && session && !route.mine && source === 'supabase') myRating(route.id).then(setMine);
  }, [route, session, source]);

  if (!route) {
    return (
      <Screen title="Volta não encontrada">
        <GloveButton label="Voltar" icon="arrow-back" onPress={() => router.back()} />
      </Screen>
    );
  }

  // Fazer esta volta: 1.ª etapa desde onde o motard está até à partida, e daí segue o traçado.
  const ride = async () => {
    setGoing(true);
    const fix = await refreshPosition();
    setGoing(false);
    const track = route.geometry.length ? route.geometry : [route.coord];
    dispatch({ type: 'setWaypoints', places: trackFromHere(herePlace(fix.coord), track, route.title, route.country).stops });
    router.navigate('/planeador');
  };

  const rate = async (stars: number) => {
    if (!session) return;
    setMine(stars);
    try {
      await rateRoute(session.user.id, route.id, stars, null);
    } catch (e) {
      Alert.alert('Não foi possível classificar', e instanceof Error ? e.message : String(e));
    }
  };

  const changeVisibility = async (v: 'publica' | 'privada') => {
    setBusy(true);
    try {
      await setRouteVisibility(route.id, v);
    } catch (e) {
      Alert.alert('Não foi possível alterar', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const remove = () =>
    Alert.alert('Apagar esta volta?', 'Deixa de aparecer na comunidade. Não dá para desfazer.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteRoute(route.id);
            router.back();
          } catch (e) {
            Alert.alert('Não foi possível apagar', e instanceof Error ? e.message : String(e));
          }
        },
      },
    ]);

  return (
    <Screen>
      <Stack.Screen options={{ title: route.title }} />
      <ApexMap
        lines={[{ id: route.id, coords: route.geometry, color: colors.primary, width: 5 }]}
        points={[{ id: 'inicio', coord: route.geometry[0] ?? route.coord, color: colors.success, label: 'Partida', size: 16 }]}
        fitTo={route.geometry}
        height={300}
      />
      <View style={{ gap: spacing.xs }}>
        <AppText variant="h1">
          {countryFlags[route.country]} {route.title}
        </AppText>
        <AppText variant="label" color="textSecondary">
          {route.mine ? 'Gravada por ti' : `Por @${route.author}`}
          {route.publishedAt ? ` · ${new Date(route.publishedAt).toLocaleDateString('pt-PT')}` : ''}
        </AppText>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Metric value={formatKm(route.distanceKm)} label="distância" color={colors.route} />
        {route.durationMin ? <Metric value={formatDuration(route.durationMin)} label="em andamento" /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' }}>
        <StarRating value={route.avgStars} size={22} />
        <AppText variant="label" color="textSecondary">
          {route.avgStars != null ? `${route.avgStars.toFixed(1).replace('.', ',')} · ${route.ratings} classificações` : 'Sem classificações'}
        </AppText>
        {route.surface ? <Tag label={`asfalto ${route.surface}`} color={surfaceColor[route.surface]} /> : null}
      </View>
      {route.description ? (
        <Card>
          <AppText>{route.description}</AppText>
        </Card>
      ) : null}

      {!route.mine && source === 'supabase' ? (
        <>
          <SectionHeader title="A tua classificação" />
          {session ? (
            <StarRating value={mine} onChange={rate} size={36} />
          ) : (
            <AppText color="textSecondary">Entra no Perfil para classificar.</AppText>
          )}
        </>
      ) : null}

      {route.mine ? (
        <>
          <SectionHeader title="Quem vê" />
          <ChipGroup<'publica' | 'privada'>
            accessibilityLabel="Quem vê"
            value={route.visibility}
            onChange={(v) => !busy && changeVisibility(v)}
            options={[
              { value: 'publica', label: 'Comunidade' },
              { value: 'privada', label: 'Só eu' },
            ]}
          />
        </>
      ) : null}

      {source === 'supabase' ? <QuestionsSection route={route} userId={session?.user.id ?? null} /> : null}

      <GloveButton label="Fazer esta volta" icon="navigate" size="hero" loading={going} onPress={ride} />
      <AppText variant="caption" color="textSecondary">
        Se não estiveres na partida, a primeira etapa leva-te de onde estás até lá. Se a volta for circular, entras no ponto mais perto de ti e terminas nele.
      </AppText>
      <GloveButton
        label="Exportar GPX"
        icon="download"
        variant="secondary"
        onPress={() => shareGpx(trackToGpx(route.geometry.map((coord) => ({ coord })), route.title), route.title)}
      />
      {route.mine ? <GloveButton label="Apagar volta" icon="trash" variant="ghost" onPress={remove} /> : null}
      {source === 'exemplos' ? (
        <Banner tone="info" title="Exemplo de demonstração">
          <AppText color="textSecondary">Sem ligação ao servidor, as voltas mostradas são exemplos.</AppText>
        </Banner>
      ) : null}
    </Screen>
  );
}
