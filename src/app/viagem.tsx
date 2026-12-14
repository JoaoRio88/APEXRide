import { Ionicons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { endTrip } from '@/api/tripRunner';
import { ApexMap, MapPoint } from '@/components/map/ApexMap';
import { NavigationView } from '@/components/ride/NavigationView';
import { AppText, Banner, GloveButton, Screen } from '@/components/ui';
import { startTracking, stopTracking, TrackingMode } from '@/platform/locationTracking';
import { useActiveTrip } from '@/state/useActiveTrip';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

/**
 * Viagem: enquanto está ativa é a navegação em ecrã inteiro (curva a curva, a
 * seguir a posição); no fim mostra o resumo.
 */
export default function ViagemScreen() {
  useKeepAwake();
  const { trip, ready } = useActiveTrip();
  const [mode, setMode] = useState<TrackingMode | null>(null);
  const active = trip?.status === 'ativa';

  // O GPS liga assim que a navegação começa (e volta a ligar se a app foi fechada a meio).
  useEffect(() => {
    if (active && !mode) startTracking().then(setMode);
  }, [active, mode]);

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

  if (active) return <NavigationView trip={trip} mode={mode} />;

  const points: MapPoint[] = trip.stages.map((s, i) => ({ id: `end-${i}`, coord: s.to.coord, label: s.to.name, color: colors.success, size: 14 }));
  const close = async () => {
    await endTrip(false);
    router.replace('/planeador');
  };

  return (
    <Screen title="Viagem">
      <Banner tone={trip.status === 'concluida' ? 'success' : 'warning'} title={trip.status === 'concluida' ? 'Viagem concluída' : 'Viagem terminada'}>
        <AppText color="textSecondary">
          {formatKm(trip.travelledKm)} percorridos em {formatDuration(((trip.finishedAt ?? Date.now()) - trip.startedAt) / 60000)}.
        </AppText>
      </Banner>
      {trip.notices
        .filter((n) => n.status === 'enviado')
        .map((n) => (
          <View key={`ok-${n.stageIndex}`} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Ionicons name="checkmark-circle" size={22} color={colors.success} />
            <AppText color="success">Contacto avisado: {trip.stages[n.stageIndex].to.name}</AppText>
          </View>
        ))}
      <ApexMap
        lines={trip.stages.map((s, i) => ({ id: `s${i}`, coords: s.geometry, color: colors.routeLine, width: 5 }))}
        points={points}
        fitTo={trip.stages.flatMap((s) => s.geometry)}
        height={300}
      />
      <GloveButton label="Fechar" icon="checkmark" size="hero" onPress={close} />
    </Screen>
  );
}
