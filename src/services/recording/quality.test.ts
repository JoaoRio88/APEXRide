import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LngLat, Poi } from '../../domain/types';
import { assessRecording, SCORE_PUBLIC } from './quality';
import { addFixes, createRecording, type Fix } from './recorder';

const T0 = 1_700_000_000_000;
const KM_LAT = 1 / 110.54; // graus de latitude por km
const KM_LNG = 1 / (111.32 * Math.cos((41 * Math.PI) / 180)); // graus de longitude por km a 41°N

/** Constrói uma gravação a partir de uma linha percorrida a velocidade constante, com um ponto a cada ~stepM. */
function ride(line: LngLat[], kmh: number, opts: { alt?: (i: number) => number } = {}) {
  const fixes: Fix[] = [];
  let at = T0;
  for (let i = 0; i < line.length; i++) {
    if (i > 0) {
      const dx = (line[i][0] - line[i - 1][0]) / KM_LNG;
      const dy = (line[i][1] - line[i - 1][1]) / KM_LAT;
      at += (Math.hypot(dx, dy) / kmh) * 3_600_000;
    }
    fixes.push({ coord: line[i], at: Math.round(at), accuracyM: 5, altitudeM: opts.alt?.(i) });
  }
  return addFixes(createRecording(T0), fixes);
}

/** Reta para norte com um ponto a cada 50 m. */
function straight(km: number, from: LngLat = [-8.6, 41]): LngLat[] {
  const n = Math.round(km * 20);
  return Array.from({ length: n + 1 }, (_, i) => [from[0], from[1] + i * 0.05 * KM_LAT]);
}

/** Estrada de serra: avança para norte em ziguezague (curvas a cada ~400 m). */
function twisty(km: number, from: LngLat = [-8.0, 41]): LngLat[] {
  const n = Math.round(km * 20);
  return Array.from({ length: n + 1 }, (_, i) => {
    const d = i * 0.05;
    return [from[0] + Math.sin((d / 0.4) * Math.PI) * 0.12 * KM_LNG, from[1] + d * 0.7 * KM_LAT];
  });
}

/** Ida e volta por traçados ligeiramente diferentes (fecha a volta). */
function loopOf(half: LngLat[]): LngLat[] {
  const back = half
    .slice()
    .reverse()
    .map(([lng, lat]) => [lng + 0.3 * KM_LNG, lat] as LngLat);
  return [...half, ...back];
}

test('ida ao supermercado: falha as regras mínimas e fica só no perfil', () => {
  const q = assessRecording(ride(straight(3), 40), []);
  assert.equal(q.minimumsOk, false);
  assert.equal(q.verdict, 'so-perfil');
  assert.ok(q.problems.some((p) => p.includes('15 km')));
  assert.ok(q.problems.some((p) => p.includes('min')));
});

test('falha de sinal grande: traçado mal gravado não vai para a comunidade', () => {
  const line = twisty(40);
  // Tira 12 km do meio (túnel / telemóvel sem GPS).
  const cut = [...line.slice(0, 300), ...line.slice(540)];
  const q = assessRecording(ride(cut, 70), []);
  assert.equal(q.minimumsOk, false);
  assert.equal(q.verdict, 'so-perfil');
  assert.ok(q.metrics.longestGapKm > 5);
});

test('poucos pontos GPS por km reprova a gravação', () => {
  const sparse = straight(30).filter((_, i) => i % 15 === 0); // um ponto a cada 750 m
  const q = assessRecording(ride(sparse, 80), []);
  assert.ok(q.problems.some((p) => p.includes('poucos pontos')));
});

test('trajeto de autoestrada em linha reta tem nota baixa', () => {
  const q = assessRecording(ride(straight(40), 120), []);
  assert.equal(q.minimumsOk, true);
  assert.ok(q.metrics.motorwayShare > 0.9);
  assert.ok(q.parts.curvas < 10, `curvas ${q.parts.curvas}`);
  assert.ok(q.score < 30, `nota ${q.score}`);
  assert.equal(q.verdict, 'so-perfil');
});

test('volta de serra circular, com curvas e subidas, fica pública', () => {
  const line = loopOf(twisty(15));
  const q = assessRecording(ride(line, 60, { alt: (i) => 300 + 400 * Math.sin((i / line.length) * Math.PI) + (i % 7) }), []);
  assert.equal(q.minimumsOk, true, q.problems.join(' / '));
  assert.ok(q.metrics.loop);
  assert.ok(q.parts.curvas >= 60, `curvas ${q.parts.curvas}`);
  assert.ok(q.parts.altitude != null && q.parts.altitude > 0);
  assert.ok(q.score >= SCORE_PUBLIC, `nota ${q.score}`);
  assert.equal(q.verdict, 'publica');
});

test('curvas feitas devagar (cruzamentos na cidade) não contam como curvas', () => {
  const line = loopOf(twisty(15));
  const q = assessRecording(ride(line, 20), []);
  assert.equal(q.parts.curvas, 0);
  assert.ok(q.metrics.slowShare > 0.9);
});

test('acabar num miradouro conta como destino', () => {
  const line = straight(20, [-7.0, 41]);
  const end = line[line.length - 1];
  const poi: Poi = { id: 'm', name: 'Miradouro de teste', category: 'miradouro', coord: [end[0] + 0.002, end[1]], country: 'PT' };
  const q = assessRecording(ride(line, 70), [poi]);
  assert.equal(q.parts.destino, 100);
  assert.equal(q.metrics.poi, 'Miradouro de teste');
});

test('sem altitude, a nota usa só os outros critérios', () => {
  const q = assessRecording(ride(loopOf(twisty(15)), 60), []);
  assert.equal(q.parts.altitude, null);
  assert.equal(q.metrics.ascentMPerKm, null);
  assert.ok(q.score >= SCORE_PUBLIC);
});

test('paragem para almoçar a meio não conta como falha de sinal nem como tempo a rodar', () => {
  const line = loopOf(twisty(15));
  const before = ride(line.slice(0, 300), 60);
  const lastAt = before.points[before.points.length - 1].at;
  const parked = line[299];
  // 1 h parado: leituras a tremer no mesmo sítio (descartadas) e depois retoma.
  const lunch: Fix[] = Array.from({ length: 60 }, (_, i) => ({ coord: [parked[0] + (i % 2) * 0.00005, parked[1]] as LngLat, at: lastAt + (i + 1) * 60_000, accuracyM: 8 }));
  let rec = addFixes(before, lunch);
  const restart = lastAt + 61 * 60_000;
  const rest = ride(line.slice(300), 60).points.map((p) => ({ ...p, at: p.at - T0 + restart }));
  rec = addFixes(rec, rest);
  const q = assessRecording(rec, []);
  assert.equal(q.metrics.gapKm, 0);
  assert.ok(rec.movingMin < 45, `em andamento ${rec.movingMin} min`);
  assert.equal(q.minimumsOk, true, q.problems.join(' / '));
  assert.equal(q.verdict, 'publica');
});
