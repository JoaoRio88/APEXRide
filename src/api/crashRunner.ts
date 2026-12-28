import AsyncStorage from '@react-native-async-storage/async-storage';
import { crashPlace } from '@/platform/crashSensor';
import { createAlertQueue, type PendingAlert } from '@/services/safety/alertQueue';
import { crashAlertSentSince, sendCrashAlert } from './crash';

/** Alerta de queda por enviar: sobrevive ao fecho da app. */
const KEY = 'apex.queda.pendente.v1';

export const crashAlerts = createAlertQueue({
  locate: crashPlace,
  send: sendCrashAlert,
  alreadySent: crashAlertSentSince,
  save: (a) => (a ? AsyncStorage.setItem(KEY, JSON.stringify(a)) : AsyncStorage.removeItem(KEY)),
  load: async () => {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PendingAlert) : null;
  },
  now: Date.now,
  schedule: (run, ms) => {
    const id = setTimeout(run, ms);
    return () => clearTimeout(id);
  },
});
