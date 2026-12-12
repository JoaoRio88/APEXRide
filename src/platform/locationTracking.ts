import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { ingestPositions } from '@/api/tripRunner';
import { prepareNotifications } from './notifications';
import { colors } from '@/theme';

/**
 * Seguimento de localização durante a viagem.
 * - Com permissão "sempre": tarefa em segundo plano (ecrã bloqueado / outra app à frente).
 * - Sem ela: só com a app aberta (watchPositionAsync).
 * Este módulo tem de ser importado no arranque (app/_layout.tsx) para registar a tarefa.
 */
export const TRIP_LOCATION_TASK = 'apexride-trip-location';

type TaskData = { locations?: Location.LocationObject[] };

TaskManager.defineTask<TaskData>(TRIP_LOCATION_TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) return;
  await ingestPositions(
    data.locations.map((l) => ({ coord: [l.coords.longitude, l.coords.latitude], at: l.timestamp })),
  );
});

let foreground: Location.LocationSubscription | null = null;

export type TrackingMode = 'segundo-plano' | 'so-app-aberta' | 'sem-permissao';

export async function startTracking(): Promise<TrackingMode> {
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
            notificationTitle: 'APEXRide — viagem ativa',
            notificationBody: 'A seguir as etapas para avisar o teu contacto à chegada.',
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
    (l) => ingestPositions([{ coord: [l.coords.longitude, l.coords.latitude], at: l.timestamp }]),
  );
  return mode;
}

export async function stopTracking(): Promise<void> {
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
