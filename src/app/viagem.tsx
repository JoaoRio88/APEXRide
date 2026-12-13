import { Ionicons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';
import { endTrip, markNoticeSentManually, nextStage, storedContact } from '@/api/tripRunner';
import { ApexMap, MapPoint } from '@/components/map/ApexMap';
import { useHazards } from '@/api/hazards';
import { hazardPoints, RideSafetyPanel } from '@/components/ride/RideSafetyPanel';
import { AppText, Banner, Card, GloveButton, Metric, Screen } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import { openManualNotice } from '@/platform/messaging';
import { startTracking, stopTracking, TrackingMode } from '@/platform/locationTracking';
import { tripProgress } from '@/services/trip/tripEngine';
import { useActiveTrip } from '@/state/useActiveTrip';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

const trackingLabel: Record<TrackingMode, string> = {
  'segundo-plano': 'GPS ativo, também com o ecrã bloqueado',
  'so-app-aberta': 'GPS só com a app aberta — mantém este ecrã ligado',
  'sem-permissao': 'Sem acesso à localização: a chegada não é detetada',
};

/** Ecrã de viagem: informação mínima, letras grandes, três botões. */
export default function ViagemScreen() {
  useKeepAwake();
  const { trip, ready } = useActiveTrip();
  const hazards = useHazards(trip?.lastPosition ?? null);
  const [mode, setMode] = useState<TrackingMode | null>(null);

  useEffect(() => {
    if (trip?.status === 'ativa' && !mode) startTracking().then(setMode);
  }, [trip?.status, mode]);

  useEffect(() => {
    if (trip && trip.status !== 'ativa') stopTracking();
  }, [trip]);

  if (!ready) return <Screen title="Viagem">{null}</Screen>;
  if (!trip) {
    return (
      <Screen title="Sem viagem ativa">
        <GloveButton label="Ir para o Planeador" icon="map" onPress={() => router.replace('/planeador')} />
      </Screen>
    );
  }

  const p = tripProgress(trip);
  const pending = trip.notices.filter((n) => n.status === 'pendente');
  const done = trip.status !== 'ativa';

  const points: MapPoint[] = [
    ...trip.stages.map((s, i) => ({
      id: `end-${i}`,
      coord: s.to.coord,
      label: s.to.name,
      color: i < trip.current || done ? colors.success : i === trip.current ? colors.primary : colors.route,
      size: i === trip.current ? 20 : 14,
    })),
    ...hazardPoints(hazards),
    ...(trip.lastPosition ? [{ id: 'me', coord: trip.lastPosition, color: colors.text, size: 18, label: 'Tu' }] : []),
  ];

  const sendManual = async (stageIndex: number, message: string) => {
    const contact = await storedContact();
    if (!contact) return;
    await openManualNotice(contact, message);
    Alert.alert('Mensagem enviada?', `Confirmas que enviaste o aviso a ${contact.name || 'o teu contacto'}?`, [
      { text: 'Ainda não', style: 'cancel' },
      { text: 'Sim, enviei', onPress: () => markNoticeSentManually(stageIndex) },
    ]);
  };

  const confirmEnd = () =>
    Alert.alert('Terminar viagem?', 'O GPS deixa de seguir a rota e não há mais avisos.', [
      { text: 'Continuar a viagem', style: 'cancel' },
      {
        text: 'Terminar',
        style: 'destructive',
        onPress: async () => {
          await stopTracking();
          await endTrip(!done);
          router.replace('/planeador');
        },
      },
    ]);

  return (
    <Screen>
      {done ? (
        <Banner tone="success" title="Viagem concluída">
          <AppText color="textSecondary">
            {formatKm(trip.travelledKm)} percorridos em {formatDuration(((trip.finishedAt ?? Date.now()) - trip.startedAt) / 60000)}.
          </AppText>
        </Banner>
      ) : (
        <Card accent={colors.primary}>
          <AppText variant="label" color="textSecondary">
            Etapa {trip.current + 1} de {trip.stages.length}
          </AppText>
          <AppText variant="h1" numberOfLines={2}>
            {countryFlags[p.stage.to.country]} {p.stage.to.name}
          </AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Metric value={formatKm(p.remainingKm)} label="até ao fim da etapa" color={colors.route} />
            <Metric value={formatDuration(p.remainingMin)} label="estimado" />
          </View>
          {p.inArrivalZone ? (
            <AppText variant="bodyStrong" style={{ color: colors.success }}>
              Chegaste. Ao fim de 3 minutos parado, a mensagem fica pronta a enviar.
            </AppText>
          ) : null}
          {p.offRoute ? (
            <AppText variant="bodyStrong" style={{ color: colors.warning }}>
              Estás fora do traçado planeado.
            </AppText>
          ) : null}
        </Card>
      )}

      {pending.map((n) => (
        <Banner key={n.stageIndex} tone="warning" title={`Aviso por enviar: ${trip.stages[n.stageIndex].to.name}`}>
          <AppText color="textSecondary">A mensagem já está escrita. Toca, envia no WhatsApp e segue viagem.</AppText>
          <GloveButton label="Enviar aviso agora" icon="chatbubble-ellipses" variant="warning" onPress={() => sendManual(n.stageIndex, n.message)} />
        </Banner>
      ))}
      {trip.notices
        .filter((n) => n.status === 'enviado')
        .map((n) => (
          <View key={`ok-${n.stageIndex}`} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
            <AppText color="success">Contacto avisado: {trip.stages[n.stageIndex].to.name}</AppText>
          </View>
        ))}

      {done ? null : <RideSafetyPanel active={trip.status === 'ativa'} />}

      <ApexMap
        lines={trip.stages.map((s, i) => ({ id: `s${i}`, coords: s.geometry, color: i < trip.current || done ? colors.textMuted : colors.route, width: i === trip.current ? 6 : 4 }))}
        points={points}
        fitTo={trip.lastPosition && !done ? [trip.lastPosition, p.stage.to.coord] : trip.stages.flatMap((s) => s.geometry)}
        height={260}
      />

      {mode && !done ? (
        <AppText variant="caption" color={mode === 'segundo-plano' ? 'success' : 'warning'}>
          {trackingLabel[mode]}
          {trip.notify ? '' : ' · avisos ao contacto desligados'}
        </AppText>
      ) : null}

      {!done ? (
        <GloveButton label="Saltar para a etapa seguinte" icon="play-skip-forward" variant="secondary" onPress={() => nextStage()} />
      ) : null}
      <GloveButton label={done ? 'Fechar' : 'Terminar viagem'} icon={done ? 'checkmark' : 'stop-circle'} variant={done ? 'primary' : 'ghost'} size="hero" onPress={done ? async () => { await endTrip(false); router.replace('/planeador'); } : confirmEnd} />
    </Screen>
  );
}
