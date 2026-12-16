import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { ingestRecordingFixes, isRecording } from '@/api/recordingRunner';
import { ingestPositions, loadTrip } from '@/api/tripRunner';
import { checkHazardsAt } from '@/api/hazards';
import { prepareNotifications } from './notifications';
import { colors } from '@/theme';

/**
 * Seguimento de localização durante a viagem e durante a gravação de uma volta
 * (os dois podem estar ativos ao mesmo tempo: cada leitura vai para ambos).
 * - Com permissão "sempre": tarefa em segundo plano (ecrã bloqueado / outra app à frente).
 * - Sem ela: só com a app aberta (watchPositionAsync).
 * Este módulo tem de ser importado no arranque (app/_layout.tsx) para registar a tarefa.
 */
export const TRIP_LOCATION_TASK = 'apexride-trip-location';

type TaskData = { locations?: Location.LocationObject[] };

type Reading = { coords: { longitude: number; latitude: number; accuracy: number | null; altitude?: number | null }; timestamp: number };

async function dispatch(locations: Reading[]) {
  const fixes = locations.map((l) => ({
    coord: [l.coords.longitude, l.coords.latitude] as [number, number],
    at: l.timestamp,
    accuracyM: l.coords.accuracy ?? undefined,
    altitudeM: l.coords.altitude ?? undefined,
  }));
  await Promise.all([ingestPositions(fixes), ingestRecordingFixes(fixes)]);
  // Perigos na estrada (gravilha, óleo…) avisados pela comunidade.
  const last = fixes[fixes.length - 1];
  if (last) await checkHazardsAt(last.coord).catch((e) => console.warn('[perigos]', e));
}

TaskManager.defineTask<TaskData>(TRIP_LOCATION_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  await dispatch(data.locations);
});

let foreground: Location.LocationSubscription | null = null;

export type TrackingMode = 'segundo-plano' | 'so-app-aberta' | 'sem-permissao';

/** Quem pediu o GPS: só se desliga quando nenhum dos dois precisa dele. */
export type TrackingOwner = 'viagem' | 'gravacao';

export async function startTracking(owner: TrackingOwner = 'viagem'): Promise<TrackingMode> {
  const fg = await Location.requestForegroundPermissionsAsync();
  if (fg.status !== 'granted') return 'sem-permissao';
  await prepareNotifications();

  let mode: TrackingMode = 'so-app-aberta';
  try {
    const bg = await Location.requestBackgroundPermissionsAsync();
    if (bg.status === 'granted') {
      if (!(await Location.hasStartedLocationUpdatesAsync(TRIP_LOCATION_TASK))) {
        await Location.startLocationUpdatesAsync(TRIP_LOCATION_TASK, {
          accuracy: Location.Accuracy.High,
          distanceInterval: 50,
          timeInterval: 15000,
          activityType: Location.ActivityType.AutomotiveNavigation,
          pausesUpdatesAutomatically: false,
          showsBackgroundLocationIndicator: true,
          foregroundService: {
            notificationTitle: owner === 'gravacao' ? 'APEXRide — a gravar a volta' : 'APEXRide — viagem ativa',
            notificationBody:
              owner === 'gravacao'
                ? 'A gravar o traçado para partilhares depois.'
                : 'A seguir as etapas para avisar o teu contacto à chegada.',
            notificationColor: colors.primary,
          },
        });
      }
      mode = 'segundo-plano';
    }
  } catch (e) {
    console.warn('[gps] segundo plano indisponível (Expo Go?)', e);
  }

  // Leituras rápidas com a app aberta (o ecrã de viagem mostra a posição ao vivo).
  foreground?.remove();
  foreground = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, distanceInterval: 25, timeInterval: 5000 },
    (l) => dispatch([l]),
  );
  return mode;
}

export async function stopTracking(owner: TrackingOwner = 'viagem'): Promise<void> {
  // A outra função ainda precisa do GPS? Então fica ligado.
  const otherActive = owner === 'viagem' ? await isRecording() : (await loadTrip())?.status === 'ativa';
  if (otherActive) return;
  foreground?.remove();
  foreground = null;
  try {
    if (await Location.hasStartedLocationUpdatesAsync(TRIP_LOCATION_TASK)) {
      await Location.stopLocationUpdatesAsync(TRIP_LOCATION_TASK);
    }
  } catch {
    // tarefa não registada (Expo Go)
  }
}
