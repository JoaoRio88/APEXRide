import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Alert, Pressable, TextInput, View } from 'react-native';
import { useSession } from '@/api/auth';
import { deleteRoute, myRating, rateRoute, reportRoute, reviewStatusText, setRouteVisibility, useCommunityRoutes } from '@/api/communityRoutes';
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
import type { RouteReportReason } from '@/domain/types';
import { colors, radius, spacing, touch, typography } from '@/theme';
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
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState<RouteReportReason>('sem_interesse');
  const [reportNote, setReportNote] = useState('');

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
      const res = await setRouteVisibility(route.id, v);
      if (v === 'publica' && res.visibility !== 'publica') {
        Alert.alert(
          res.reviewStatus === 'em_revisao' ? 'Vai ser revista' : 'Não pode ir para a comunidade',
          reviewStatusText(res.reviewStatus, res.visibility) ?? 'Esta volta não cumpre os mínimos para a comunidade (distância, tempo, qualidade do GPS ou interesse). Continua guardada no teu perfil.',
        );
      }
    } catch (e) {
      Alert.alert('Não foi possível alterar', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const sendReport = async () => {
    setBusy(true);
    try {
      await reportRoute(route.id, reason, reportNote);
      setReporting(false);
      Alert.alert('Obrigado', 'A denúncia foi registada. Com várias denúncias a volta sai do mapa até ser revista.');
    } catch (e) {
      Alert.alert('Não foi possível denunciar', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const statusText = route.mine ? reviewStatusText(route.reviewStatus, route.visibility) : null;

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
        {route.mine ? (
          <AppText variant="label" color="textSecondary">
            Gravada por ti
            {route.publishedAt ? ` · ${new Date(route.publishedAt).toLocaleDateString('pt-PT')}` : ''}
          </AppText>
        ) : (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Ver o perfil de @${route.author}`}
            accessibilityHint="Outras voltas e mensagens privadas"
            onPress={() => router.push({ pathname: '/motard/[username]', params: { username: route.author } })}
            style={({ pressed }) => [{ minHeight: touch.glove, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, opacity: pressed ? 0.7 : 1 }]}
          >
            <Ionicons name="person-circle" size={28} color={colors.primary} />
            <AppText variant="label" color="textSecondary" style={{ flex: 1 }}>
              Por <AppText variant="label" color="primary">@{route.author}</AppText>
              {route.publishedAt ? ` · ${new Date(route.publishedAt).toLocaleDateString('pt-PT')}` : ''}
            </AppText>
            <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
          </Pressable>
        )}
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
        {route.reviewStatus === 'por_validar' && route.visibility === 'publica' ? <Tag icon="time" label="por validar" color={colors.warning} /> : null}
        {route.reviewStatus === 'validada' && route.visibility === 'publica' ? <Tag icon="checkmark-circle" label="validada" color={colors.success} /> : null}
      </View>
      {statusText ? (
        <Banner tone={route.reviewStatus === 'rejeitada' || route.reviewStatus === 'denunciada' ? 'warning' : 'info'} title="Estado na comunidade">
          <AppText color="textSecondary">{statusText}</AppText>
          {route.reviewNote ? (
            <AppText variant="caption" color="textSecondary">
              Motivo: {route.reviewNote}
            </AppText>
          ) : null}
        </Banner>
      ) : null}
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
      {!route.mine && source === 'supabase' && session && route.visibility === 'publica' ? (
        route.reportedByMe ? (
          <AppText variant="caption" color="textMuted">
            Já denunciaste esta volta. Obrigado.
          </AppText>
        ) : reporting ? (
          <Card>
            <AppText variant="h3">Denunciar esta volta</AppText>
            <AppText color="textSecondary">Com várias denúncias a volta sai do mapa até ser revista.</AppText>
            <ChipGroup<RouteReportReason>
              accessibilityLabel="Motivo da denúncia"
              value={reason}
              onChange={setReason}
              options={[
                { value: 'sem_interesse', label: 'Sem interesse' },
                { value: 'mal_gravada', label: 'Mal gravada' },
                { value: 'perigosa', label: 'Perigosa' },
                { value: 'outro', label: 'Outro' },
              ]}
            />
            <TextInput
              value={reportNote}
              onChangeText={setReportNote}
              placeholder="Detalhes (opcional)"
              placeholderTextColor={colors.textMuted}
              maxLength={300}
              style={{
                minHeight: touch.glove,
                borderRadius: radius.md,
                backgroundColor: colors.surfaceRaised,
                borderWidth: 2,
                borderColor: colors.border,
                color: colors.text,
                paddingHorizontal: spacing.lg,
                ...typography.body,
              }}
              accessibilityLabel="Detalhes da denúncia"
            />
            <View style={{ flexDirection: 'row', gap: spacing.md }}>
              <GloveButton label="Cancelar" variant="ghost" onPress={() => setReporting(false)} style={{ flex: 1 }} />
              <GloveButton label="Enviar" icon="flag" variant="warning" loading={busy} onPress={sendReport} style={{ flex: 1 }} />
            </View>
          </Card>
        ) : (
          <GloveButton label="Denunciar volta" icon="flag-outline" variant="ghost" onPress={() => setReporting(true)} accessibilityHint="Sem interesse, mal gravada ou perigosa" />
        )
      ) : null}
      {source === 'exemplos' ? (
        <Banner tone="info" title="Exemplo de demonstração">
          <AppText color="textSecondary">Sem ligação ao servidor, as voltas mostradas são exemplos.</AppText>
        </Banner>
      ) : null}
    </Screen>
  );
}
