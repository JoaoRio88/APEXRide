import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { crashAlerts } from '@/api/crashRunner';
import { startCrashSensors } from '@/platform/crashSensor';
import { createCrashDetector } from '@/services/safety/crashDetector';

/** Fases do alerta: a vigiar, contagem para cancelar (30 s) ou alerta entregue à fila de envio. */
export type CrashPhase = { kind: 'parado' } | { kind: 'vigia' } | { kind: 'contagem'; deadline: number; test?: boolean } | { kind: 'enviado'; test?: boolean };

export const COUNTDOWN_S = 30;
const KEY = 'apex.queda';

let phase: CrashPhase = { kind: 'parado' };
const listeners = new Set<(p: CrashPhase) => void>();
const detector = createCrashDetector();
let stopSensors: (() => void) | null = null;
/** Muda a cada arranque ou paragem, para descartar sensores que só ligaram depois de já não serem precisos. */
let session = 0;
let running = false;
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

/** "Estou bem": cancela (também um alerta ainda por enviar) e volta a vigiar. */
export function dismissCrash() {
  detector.reset();
  crashAlerts.cancel();
  set(owners > 0 ? { kind: 'vigia' } : { kind: 'parado' });
}

/** Fim da contagem ou "Pedir ajuda já". Num teste não envia nada. */
export function confirmCrash() {
  if (phase.kind !== 'contagem') return;
  const { test } = phase;
  set({ kind: 'enviado', test });
  if (!test) crashAlerts.start();
}

/** No arranque: retoma um alerta que ficou por enviar quando a app fechou. */
export async function resumePendingCrash() {
  if ((await crashAlerts.resume()) && phase.kind !== 'contagem') set({ kind: 'enviado' });
}

async function start() {
  if (running) return;
  running = true;
  const id = ++session;
  const watching = () => phase.kind === 'vigia';
  const stopAll = await startCrashSensors({
    onAcceleration: (s) => {
      if (watching() && detector.push(s) === 'queda') set({ kind: 'contagem', deadline: Date.now() + COUNTDOWN_S * 1000 });
    },
    onRotation: (s) => {
      if (watching()) detector.pushRotation(s);
    },
    onSpeed: (t, kmh) => {
      if (watching()) detector.pushSpeed(t, kmh);
    },
  });
  if (id !== session) {
    stopAll?.();
    return;
  }
  stopSensors = stopAll;
  if (!stopAll) running = false;
  else if (phase.kind === 'parado') set({ kind: 'vigia' });
}

function stop() {
  session += 1;
  running = false;
  stopSensors?.();
  stopSensors = null;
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
