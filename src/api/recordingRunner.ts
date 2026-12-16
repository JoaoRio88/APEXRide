import AsyncStorage from '@react-native-async-storage/async-storage';
import { addFixes, createRecording, Fix, pauseRecording as pause, Recording, resumeRecording as resume, stopRecording } from '@/services/recording/recorder';

/**
 * Dono da volta a ser gravada. Persiste em AsyncStorage: a tarefa de GPS em
 * segundo plano escreve aqui mesmo com a app fechada.
 */
const KEY = 'apex.recording.v1';

type Listener = (rec: Recording | null) => void;
const listeners = new Set<Listener>();
let current: Recording | null = null;
let loaded = false;
let queue: Promise<unknown> = Promise.resolve();

function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function save(rec: Recording | null) {
  current = rec;
  if (rec) await AsyncStorage.setItem(KEY, JSON.stringify(rec));
  else await AsyncStorage.removeItem(KEY);
  listeners.forEach((l) => l(rec));
}

export async function loadRecording(): Promise<Recording | null> {
  if (!loaded) {
    const raw = await AsyncStorage.getItem(KEY);
    current = raw ? (JSON.parse(raw) as Recording) : null;
    loaded = true;
  }
  return current;
}

export function subscribeRecording(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function isRecording(): Promise<boolean> {
  return loadRecording().then((r) => r?.status === 'a-gravar');
}

export function beginRecording(): Promise<Recording> {
  return serial(async () => {
    const rec = createRecording(Date.now());
    await save(rec);
    return rec;
  });
}

/** Ponto de entrada das leituras de GPS (primeiro e segundo plano). */
export function ingestRecordingFixes(fixes: Fix[]): Promise<void> {
  return serial(async () => {
    const rec = await loadRecording();
    if (!rec || rec.status !== 'a-gravar') return;
    const next = addFixes(rec, fixes);
    if (next !== rec) await save(next);
  });
}

/** Pausa a gravação (o GPS é desligado por quem chama). */
export function pauseRecording(): Promise<Recording | null> {
  return serial(async () => {
    const rec = await loadRecording();
    if (!rec) return null;
    const next = pause(rec, Date.now());
    if (next !== rec) await save(next);
    return next;
  });
}

/** Retoma depois de uma pausa (o GPS é ligado por quem chama). */
export function resumeRecording(): Promise<Recording | null> {
  return serial(async () => {
    const rec = await loadRecording();
    if (!rec) return null;
    const next = resume(rec, Date.now());
    if (next !== rec) await save(next);
    return next;
  });
}

export function finishRecording(): Promise<Recording | null> {
  return serial(async () => {
    const rec = await loadRecording();
    if (!rec) return null;
    const done = stopRecording(rec, Date.now());
    await save(done);
    return done;
  });
}

/** Descarta a volta (depois de guardada ou se o utilizador desistir). */
export function clearRecording(): Promise<void> {
  return serial(() => save(null));
}
