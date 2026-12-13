import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { startAccelerometer } from '@/platform/crashSensor';
import { createCrashDetector } from '@/services/safety/crashDetector';

/** Fases do alerta: a vigiar, contagem para cancelar (30 s) ou alerta já enviado. */
export type CrashPhase = { kind: 'parado' } | { kind: 'vigia' } | { kind: 'contagem'; deadline: number; test?: boolean } | { kind: 'enviado'; test?: boolean };

export const COUNTDOWN_S = 30;
const KEY = 'apex.queda';

let phase: CrashPhase = { kind: 'parado' };
const listeners = new Set<(p: CrashPhase) => void>();
const detector = createCrashDetector();
let stopSensor: (() => void) | null = null;
let owners = 0;

function set(p: CrashPhase) {
  phase = p;
  listeners.forEach((l) => l(p));
}

export function useCrashPhase(): CrashPhase {
  const [p, setP] = useState(phase);
  useEffect(() => {
    listeners.add(setP);
    return () => {
      listeners.delete(setP);
    };
  }, []);
  return p;
}

/** Simula uma queda para experimentar o alerta: no fim não envia nada a ninguém. */
export function simulateCrash() {
  set({ kind: 'contagem', deadline: Date.now() + COUNTDOWN_S * 1000, test: true });
}

/** "Estou bem": cancela e volta a vigiar. */
export function dismissCrash() {
  detector.reset();
  set(owners > 0 ? { kind: 'vigia' } : { kind: 'parado' });
}

export function markCrashSent(test = false) {
  set({ kind: 'enviado', test });
}

async function start() {
  if (stopSensor) return;
  stopSensor = await startAccelerometer((s) => {
    if (phase.kind !== 'vigia') return;
    if (detector.push(s) === 'queda') set({ kind: 'contagem', deadline: Date.now() + COUNTDOWN_S * 1000 });
  });
  if (stopSensor && phase.kind === 'parado') set({ kind: 'vigia' });
}

function stop() {
  stopSensor?.();
  stopSensor = null;
  detector.reset();
  if (phase.kind === 'vigia') set({ kind: 'parado' });
}

/** Preferência do motard (ligada por defeito). */
export async function crashDetectionEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(KEY).catch(() => null)) !== 'off';
}
export async function setCrashDetectionEnabled(on: boolean): Promise<void> {
  await AsyncStorage.setItem(KEY, on ? 'on' : 'off');
}

/** Liga a vigia enquanto o ecrã que a pede estiver aberto (viagem ou gravação). */
export function useCrashWatch(active: boolean): { watching: boolean } {
  const p = useCrashPhase();
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let counted = false;
    crashDetectionEnabled().then((on) => {
      if (cancelled || !on) return;
      owners += 1;
      counted = true;
      start();
    });
    return () => {
      cancelled = true;
      if (counted) {
        owners -= 1;
        if (owners <= 0) {
          owners = 0;
          stop();
        }
      }
    };
  }, [active]);
  return { watching: p.kind !== 'parado' };
}
