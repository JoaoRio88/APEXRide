import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ALERT_EXPIRES_MS, createAlertQueue, retryDelayMs, type AlertQueueDeps, type AlertResult, type PendingAlert } from './alertQueue';

const PLACE = { lon: -8.6, lat: 41.1 };
const settle = () => new Promise((r) => setImmediate(r));

/** Relógio, rede e armazenamento a fingir. */
function setup(over: Partial<AlertQueueDeps> = {}, saved: PendingAlert | null = null) {
  const w = {
    now: 1_000_000,
    saved,
    sends: 0,
    results: [] as AlertResult[],
    timers: [] as { at: number; run: () => void }[],
  };
  const deps: AlertQueueDeps = {
    locate: async () => PLACE,
    send: async () => {
      w.sends += 1;
      return w.results.shift() ?? 'sem_rede';
    },
    alreadySent: async () => null,
    save: async (a) => {
      w.saved = a ? { ...a } : null;
    },
    load: async () => w.saved,
    now: () => w.now,
    schedule: (run, ms) => {
      const timer = { at: w.now + ms, run };
      w.timers.push(timer);
      return () => {
        w.timers = w.timers.filter((x) => x !== timer);
      };
    },
    ...over,
  };
  const advance = async (ms: number) => {
    w.now += ms;
    const due = w.timers.filter((x) => x.at <= w.now);
    w.timers = w.timers.filter((x) => x.at > w.now);
    due.forEach((x) => x.run());
    await settle();
  };
  return { w, advance, queue: createAlertQueue(deps) };
}

test('intervalos: crescem e param em 1 minuto', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 9].map(retryDelayMs), [5000, 10000, 20000, 40000, 60000, 60000]);
});

test('com rede: envia uma vez e não deixa nada guardado', async () => {
  const { w, queue } = setup();
  w.results = ['enviado'];
  await queue.start();
  assert.equal(queue.view?.status, 'enviado');
  assert.equal(w.sends, 1);
  assert.equal(w.saved, null);
  assert.equal(w.timers.length, 0);
});

test('sem rede: guarda, tenta outra vez e envia quando a rede volta', async () => {
  const { w, advance, queue } = setup();
  w.results = ['sem_rede', 'sem_rede', 'enviado'];
  await queue.start();
  assert.equal(queue.view?.status, 'sem_rede');
  assert.deepEqual(w.saved?.place, PLACE);
  await advance(5000);
  assert.equal(w.sends, 2);
  await advance(10000);
  assert.equal(queue.view?.status, 'enviado');
  assert.equal(w.saved, null);
});

test('resposta perdida: confirma no servidor e não avisa duas vezes', async () => {
  const { w, advance, queue } = setup({ alreadySent: async () => 'enviado' });
  await queue.start();
  await advance(5000);
  assert.equal(queue.view?.status, 'enviado');
  assert.equal(w.sends, 1);
});

test('"Estou bem" cancela as tentativas seguintes', async () => {
  const { w, advance, queue } = setup();
  await queue.start();
  await queue.cancel();
  await advance(ALERT_EXPIRES_MS);
  assert.equal(w.sends, 1);
  assert.equal(w.saved, null);
  assert.equal(queue.view, null);
});

test('cancelar durante o envio não volta a mostrar o alerta', async () => {
  let reply: (r: AlertResult) => void = () => undefined;
  const { w, queue } = setup({ send: () => new Promise((r) => (reply = r)) });
  const started = queue.start();
  await settle();
  await queue.cancel();
  reply('sem_rede');
  await started;
  assert.equal(queue.view, null);
  assert.equal(w.timers.length, 0);
});

test('sem localização: não envia, mas continua a tentar', async () => {
  let place: typeof PLACE | null = null;
  const { w, advance, queue } = setup({ locate: async () => place });
  w.results = ['enviado'];
  await queue.start();
  assert.equal(queue.view?.status, 'sem_local');
  assert.equal(w.sends, 0);
  place = PLACE;
  await advance(5000);
  assert.equal(queue.view?.status, 'enviado');
});

test('a app fechou a meio: retoma ao abrir', async () => {
  const { w, queue } = setup({}, { id: 'queda-1', at: 999_000, place: PLACE, attempts: 2 });
  w.results = ['enviado'];
  assert.equal(await queue.resume(), true);
  await settle();
  assert.equal(queue.view?.status, 'enviado');
});

test('alerta antigo não é retomado nem enviado', async () => {
  const { w, queue } = setup({}, { id: 'queda-1', at: 1_000_000 - ALERT_EXPIRES_MS - 1, place: PLACE, attempts: 2 });
  assert.equal(await queue.resume(), false);
  assert.equal(w.sends, 0);
  assert.equal(w.saved, null);
});

test('limite do servidor: não insiste', async () => {
  const { w, queue } = setup();
  w.results = ['limite'];
  await queue.start();
  assert.equal(queue.view?.status, 'limite');
  assert.equal(w.timers.length, 0);
});
