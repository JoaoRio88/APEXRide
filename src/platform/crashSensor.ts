import { Accelerometer } from 'expo-sensors';
import type { Sample } from '@/services/safety/crashDetector';

/**
 * Leituras do acelerómetro (em g) a 20 por segundo, para a deteção de queda.
 * Atenção: no Android o sistema pára o acelerómetro quando a app sai do ecrã,
 * por isso a deteção só funciona com a app aberta (ex.: telemóvel no suporte).
 */
export async function startAccelerometer(onSample: (s: Sample) => void): Promise<(() => void) | null> {
  try {
    if (!(await Accelerometer.isAvailableAsync())) return null;
    Accelerometer.setUpdateInterval(50);
    const sub = Accelerometer.addListener((m) => onSample({ t: Date.now(), x: m.x, y: m.y, z: m.z }));
    return () => sub.remove();
  } catch (e) {
    console.warn('[queda] acelerómetro indisponível', e);
    return null;
  }
}
