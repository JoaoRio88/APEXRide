/**
 * Fila do alerta de queda: guarda o alerta no telemóvel e volta a tentar até o
 * servidor responder, até ser cancelado ou até caducar. Não depende do React
 * Native nem do Supabase: quem usa passa-lhe essas funções.
 */
export type Place = { lon: number; lat: number };

/** Resposta de uma tentativa. Só 'sem_rede' faz tentar outra vez. */
export type AlertResult = 'enviado' | 'sem_app' | 'sem_contacto' | 'limite' | 'demo' | 'sem_rede';

export type PendingAlert = { id: string; at: number; place: Place | null; attempts: number };

export type AlertStatus = Exclude<AlertResult, 'sem_rede'> | 'a_enviar' | 'sem_rede' | 'sem_local' | 'caducado';

export type AlertView = { status: AlertStatus; at: number; place: Place | null; attempts: number };

export type AlertQueueDeps = {
  locate(): Promise<Place | null>;
  send(place: Place, signal: AbortSignal): Promise<AlertResult>;
  /** O alerta criado depois de `since` já chegou ao servidor? (a resposta pode ter-se perdido) */
  alreadySent(since: number, signal: AbortSignal): Promise<AlertResult | null>;
  save(alert: PendingAlert | null): Promise<void>;
  load(): Promise<PendingAlert | null>;
  now(): number;
  /** Agenda `run` e devolve como cancelar. */
  schedule(run: () => void, ms: number): () => void;
};

/** Ao fim deste tempo, uma localização antiga já pode enganar quem recebe. */
export const ALERT_EXPIRES_MS = 2 * 60 * 60 * 1000;
export const ATTEMPT_TIMEOUT_MS = 15000;

/** Espera antes da próxima tentativa: 5 s, 10 s, 20 s, 40 s e depois de minuto a minuto. */
export const retryDelayMs = (attempts: number) => Math.min(60000, 5000 * 2 ** Math.max(0, attempts - 1));

export function createAlertQueue(deps: AlertQueueDeps) {
  let alert: PendingAlert | null = null;
  let view: AlertView | null = null;
  let running = false;
  let abort: AbortController | null = null;
  let cancelTimer: (() => void) | null = null;
  const listeners = new Set<(v: AlertView | null) => void>();

  const show = (v: AlertView | null) => {
    view = v;
    listeners.forEach((l) => l(v));
  };
  const showStatus = (status: AlertStatus, a: PendingAlert) => show({ status, at: a.at, place: a.place, attempts: a.attempts });

  const stopTimer = () => {
    cancelTimer?.();
    cancelTimer = null;
  };

  const persist = (a: PendingAlert | null) => deps.save(a).catch(() => undefined);

  const finish = async (status: AlertStatus, a: PendingAlert) => {
    alert = null;
    stopTimer();
    showStatus(status, a);
    await persist(null);
  };

  /** Uma tentativa. Chamar à vontade (rede de volta, app aberta): nunca corre duas ao mesmo tempo. */
  async function flush(): Promise<void> {
    if (!alert || running) return;
    running = true;
    stopTimer();
    const current = alert;
    const controller = new AbortController();
    abort = controller;
    let stopTimeout: (() => void) | null = null;
    // Cancelado ou substituído entretanto: o resultado já não interessa.
    const stale = () => alert?.id !== current.id;
    try {
      if (deps.now() - current.at > ALERT_EXPIRES_MS) {
        await finish('caducado', current);
        return;
      }
      if (!current.place) {
        current.place = await deps.locate().catch(() => null);
        if (stale()) return;
      }
      let result: AlertResult = 'sem_rede';
      if (current.place) {
        stopTimeout = deps.schedule(() => controller.abort(), ATTEMPT_TIMEOUT_MS);
        // Antes de repetir, confirma se a tentativa anterior afinal chegou.
        const before = current.attempts > 0 ? await deps.alreadySent(current.at, controller.signal).catch(() => null) : null;
        if (stale()) return;
        current.attempts += 1;
        await persist(current);
        if (stale()) {
          // Cancelado durante a gravação: não deixa o alerta guardado para a próxima abertura.
          await persist(alert);
          return;
        }
        result = before ?? (await deps.send(current.place, controller.signal).catch(() => 'sem_rede' as const));
        if (stale()) return;
      }
      if (result !== 'sem_rede') {
        await finish(result, current);
        return;
      }
      showStatus(current.place ? 'sem_rede' : 'sem_local', current);
      cancelTimer = deps.schedule(() => void flush(), retryDelayMs(current.attempts));
    } finally {
      stopTimeout?.();
      running = false;
      // Um alerta novo, criado enquanto o anterior ainda corria, começa agora.
      if (alert && alert.id !== current.id) void flush();
    }
  }

  return {
    get view() {
      return view;
    },
    subscribe(l: (v: AlertView | null) => void): () => void {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    /** Novo alerta: fica guardado antes da primeira tentativa. */
    async start(place: Place | null = null): Promise<void> {
      stopTimer();
      const at = deps.now();
      const created: PendingAlert = { id: `queda-${at}`, at, place, attempts: 0 };
      alert = created;
      showStatus('a_enviar', created);
      await persist(created);
      if (alert !== created) {
        await persist(alert);
        return;
      }
      await flush();
    },
    /** Retoma um alerta que ficou por enviar quando a app fechou. Devolve true se havia. */
    async resume(): Promise<boolean> {
      if (alert) return true;
      const saved = await deps.load().catch(() => null);
      if (!saved || alert) return !!alert;
      if (deps.now() - saved.at > ALERT_EXPIRES_MS) {
        await persist(null);
        return false;
      }
      alert = saved;
      showStatus('a_enviar', saved);
      void flush();
      return true;
    },
    flush,
    /** "Estou bem": deixa de tentar. */
    async cancel(): Promise<void> {
      alert = null;
      stopTimer();
      abort?.abort();
      show(null);
      await persist(null);
    },
  };
}
