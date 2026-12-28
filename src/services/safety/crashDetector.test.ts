import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCrashDetector } from './crashDetector';

type V = [number, number, number];
type Detector = ReturnType<typeof createCrashDetector>;
type Scene = { accel: (t: number) => V; kmh?: number; gyro?: (t: number) => V };

/** Alimenta o detetor como no telemóvel: acelerómetro 50/s, giroscópio 25/s, GPS 1/s. */
const play = (d: Detector, from: number, to: number, s: Scene) => {
  for (let t = from; t < to; t += 20) {
    if (s.kmh !== undefined && t % 1000 === 0) d.pushSpeed(t, s.kmh);
    if (s.gyro && t % 40 === 0) {
      const [x, y, z] = s.gyro(t);
      d.pushRotation({ t, x, y, z });
    }
    const [x, y, z] = s.accel(t);
    d.push({ t, x, y, z });
  }
  return d.state;
};

const riding = (t: number): V => [0.3 * Math.sin(t / 90), 0.25 * Math.cos(t / 70), 1 + 0.4 * Math.sin(t / 50)];
const upright = (): V => [0.02, 0.05, 0.99];
const lying = (): V => [0.98, 0.05, 0.03];
const hit = (g: number) => (): V => [g, 0, 0];
const calm = (): V => [0.05, 0.05, 0.02];
const spin = (): V => [4, 1, 0];

/** 30 s de estrada, pancada de 100 ms e telemóvel imóvel. */
const scenario = (o: { kmh?: number; g: number; gyro?: boolean; spins?: boolean; end: () => V; after?: number }) => {
  const d = createCrashDetector();
  const gyro = o.gyro === false ? undefined : calm;
  const kmhAfter = o.after ?? (o.kmh === undefined ? undefined : 0);
  play(d, 0, 30000, { accel: riding, kmh: o.kmh, gyro });
  play(d, 30000, 30100, { accel: hit(o.g), kmh: o.kmh, gyro: gyro && (o.spins === false ? calm : spin) });
  return play(d, 30100, 45000, { accel: o.end, kmh: kmhAfter, gyro });
};

test('a andar normalmente não dispara', () => {
  assert.equal(play(createCrashDetector(), 0, 60000, { accel: riding, kmh: 80, gyro: calm }), 'vigia');
});

test('impacto forte em andamento, com rotação e imobilidade, é queda', () => {
  assert.equal(scenario({ kmh: 70, g: 6, end: lying }), 'queda');
});

test('sem GPS nem giroscópio, impacto forte e imobilidade continuam a chegar', () => {
  assert.equal(scenario({ g: 6, gyro: false, end: lying }), 'queda');
});

test('telemóvel que cai ao chão com a mota parada não é queda', () => {
  assert.equal(scenario({ kmh: 0, g: 9, end: lying }), 'impacto');
});

test('queda lenta: pancada fraca, mas o telemóvel rodou e ficou deitado', () => {
  assert.equal(scenario({ kmh: 14, g: 2.8, end: lying }), 'queda');
});

test('pancada fraca que deixa o telemóvel direito não é queda', () => {
  assert.equal(scenario({ kmh: 50, g: 2.8, end: upright }), 'impacto');
});

test('pancada fraca sem GPS não chega para queda lenta', () => {
  assert.equal(scenario({ g: 2.8, end: lying }), 'impacto');
});

test('buraco fundo e paragem logo a seguir, sem rotação nem inclinação, não é queda', () => {
  assert.equal(scenario({ kmh: 60, g: 5, spins: false, end: upright }), 'impacto');
});

test('buraco: impacto mas a mota continua a andar, não é queda', () => {
  const d = createCrashDetector();
  play(d, 0, 100, { accel: hit(5), kmh: 60, gyro: spin });
  assert.equal(play(d, 100, 25000, { accel: riding, kmh: 60, gyro: calm }), 'vigia');
});

test('estrada lisa: sem vibração, mas o GPS diz que ainda vai a andar', () => {
  assert.equal(scenario({ kmh: 90, g: 5, end: lying, after: 90 }), 'impacto');
});

test('imobilidade curta (semáforo) depois do impacto não chega', () => {
  const d = createCrashDetector();
  play(d, 0, 100, { accel: hit(5) });
  play(d, 100, 3000, { accel: riding });
  play(d, 3000, 7000, { accel: lying }); // 4 s parado
  assert.equal(play(d, 7000, 30000, { accel: riding }), 'vigia');
});

test('um toque solto durante a imobilidade não esconde a queda', () => {
  const nudge = (t: number): V => (t >= 35000 && t < 35200 ? [1.4, 0.2, 0] : lying());
  const d = createCrashDetector();
  play(d, 0, 30000, { accel: riding, kmh: 70, gyro: calm });
  play(d, 30000, 30100, { accel: hit(6), kmh: 70, gyro: spin });
  assert.equal(play(d, 30100, 39000, { accel: nudge, kmh: 0, gyro: calm }), 'queda');
});

test('reset depois de cancelar', () => {
  const d = createCrashDetector();
  play(d, 0, 100, { accel: hit(6) });
  assert.equal(play(d, 100, 9000, { accel: lying }), 'queda');
  d.reset();
  assert.equal(d.state, 'vigia');
  assert.equal(play(d, 9000, 30000, { accel: lying }), 'vigia');
});
