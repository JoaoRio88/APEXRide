import * as Location from 'expo-location';
import { Accelerometer, Gyroscope } from 'expo-sensors';
import type { LngLat } from '@/domain/types';
import type { Place } from '@/services/safety/alertQueue';
import type { Sample } from '@/services/safety/crashDetector';
import { speedKmh, type SpeedFix } from '@/services/safety/gpsSpeed';

type Handlers = {
  onAcceleration(s: Sample): void;
  onRotation(s: Sample): void;
  onSpeed(t: number, kmh: number): void;
};

/** Uma pancada dura poucas centésimas de segundo: a 20 leituras por segundo podia passar despercebida. */
const ACCELEROMETER_MS = 20;
const GYROSCOPE_MS = 40;
/** Uma posição mais antiga do que isto pode já não ser o sítio da queda. */
const MAX_POSITION_AGE_MS = 5 * 60 * 1000;
const POSITION_TIMEOUT_MS = 10000;

let lastFix: { place: Place; at: number } | null = null;

/**
 * Acelerómetro (g), giroscópio (rad/s) e velocidade do GPS para a deteção de queda.
 * Só o acelerómetro é obrigatório: sem giroscópio ou sem GPS a deteção continua.
 * Atenção: o expo-sensors desliga os sensores quando a app sai do ecrã, por isso
 * a deteção só funciona com a app aberta (ex.: telemóvel no suporte).
 */
export async function startCrashSensors(h: Handlers): Promise<(() => void) | null> {
  try {
    if (!(await Accelerometer.isAvailableAsync())) return null;
    Accelerometer.setUpdateInterval(ACCELEROMETER_MS);
    const subs = [Accelerometer.addListener((m) => h.onAcceleration({ t: Date.now(), x: m.x, y: m.y, z: m.z }))];
    let stopped = false;

    Gyroscope.isAvailableAsync()
      .then((ok) => {
        if (!ok || stopped) return;
        Gyroscope.setUpdateInterval(GYROSCOPE_MS);
        subs.push(Gyroscope.addListener((m) => h.onRotation({ t: Date.now(), x: m.x, y: m.y, z: m.z })));
      })
      .catch((e) => console.warn('[queda] giroscópio indisponível', e));

    watchSpeed(h.onSpeed)
      .then((sub) => {
        if (!sub) return;
        if (stopped) sub.remove();
        else subs.push(sub);
      })
      .catch((e) => console.warn('[queda] velocidade indisponível', e));

    return () => {
      stopped = true;
      subs.forEach((s) => s.remove());
    };
  } catch (e) {
    console.warn('[queda] acelerómetro indisponível', e);
    return null;
  }
}

/** GPS a cada segundo, mesmo parado (o da viagem só dá sinal a cada 25 m). Não pede permissão. */
async function watchSpeed(onSpeed: Handlers['onSpeed']): Promise<Location.LocationSubscription | null> {
  if ((await Location.getForegroundPermissionsAsync()).status !== 'granted') return null;
  let reference: SpeedFix | null = null;
  return Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 1000, distanceInterval: 0 }, (l) => {
    const now = Date.now();
    const coord: LngLat = [l.coords.longitude, l.coords.latitude];
    lastFix = { place: { lon: coord[0], lat: coord[1] }, at: now };
    const fix: SpeedFix = { coord, at: l.timestamp, accuracyM: l.coords.accuracy, speedMs: l.coords.speed };
    const kmh = speedKmh(fix, reference);
    if (kmh !== null) onSpeed(now, kmh);
    // A referência só avança quando serviu ou ficou velha, para haver distância que medir.
    if (!reference || kmh !== null || fix.at - reference.at > 30000) reference = fix;
  });
}

/** Onde está o telemóvel agora, sem ficar preso à espera do GPS. */
export async function crashPlace(): Promise<Place | null> {
  if (lastFix && Date.now() - lastFix.at < MAX_POSITION_AGE_MS) return lastFix.place;
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: MAX_POSITION_AGE_MS });
    const pos =
      last ??
      (await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), POSITION_TIMEOUT_MS)),
      ]));
    return pos ? { lon: pos.coords.longitude, lat: pos.coords.latitude } : null;
  } catch {
    return null;
  }
}
