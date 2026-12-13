import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCrashDetector } from './crashDetector';

const feed = (d: ReturnType<typeof createCrashDetector>, from: number, to: number, f: (t: number) => [number, number, number], step = 50) => {
  let st = d.state;
  for (let t = from; t <= to; t += step) {
    const [x, y, z] = f(t);
    st = d.push({ t, x, y, z });
  }
  return st;
};
const riding = (t: number): [number, number, number] => [0.3 * Math.sin(t / 90), 0.25 * Math.cos(t / 70), 1 + 0.4 * Math.sin(t / 50)];
const lying = (): [number, number, number] => [0.98, 0.05, 0.03];

test('a andar normalmente não dispara', () => {
  const d = createCrashDetector();
  assert.equal(feed(d, 0, 60000, riding), 'vigia');
});

test('impacto forte seguido de imobilidade é queda', () => {
  const d = createCrashDetector();
  feed(d, 0, 5000, riding);
  d.push({ t: 5050, x: 5, y: 3, z: 2 });
  assert.equal(d.state, 'impacto');
  assert.equal(feed(d, 5100, 7000, riding), 'impacto');
  assert.equal(feed(d, 7050, 14000, lying), 'queda');
});

test('buraco: impacto mas a mota continua a andar, não é queda', () => {
  const d = createCrashDetector();
  d.push({ t: 0, x: 4.5, y: 0, z: 1 });
  assert.equal(feed(d, 50, 25000, riding), 'vigia');
});

test('imobilidade curta (semáforo) depois do impacto não chega', () => {
  const d = createCrashDetector();
  d.push({ t: 0, x: 4.2, y: 0, z: 1 });
  feed(d, 50, 3000, riding);
  feed(d, 3050, 7000, lying); // 4 s parado
  assert.equal(feed(d, 7050, 30000, riding), 'vigia');
});

test('reset depois de cancelar', () => {
  const d = createCrashDetector();
  d.push({ t: 0, x: 6, y: 0, z: 0 });
  feed(d, 2050, 9000, lying);
  assert.equal(d.state, 'queda');
  d.reset();
  assert.equal(d.state, 'vigia');
});
