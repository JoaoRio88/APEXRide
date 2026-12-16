/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LngLat } from '../../domain/types';
import { parseGpx, trackToGpx } from '../gpx';
import { addFixes, createRecording, isShareable, pauseRecording, resumeRecording, simplify, stopRecording, toEwktLineString } from '../recording/recorder';

const t0 = Date.UTC(2026, 11, 13, 9, 0, 0);
// ~110 m por passo para norte, a cada 10 s (≈ 40 km/h).
const fixes = Array.from({ length: 60 }, (_, i) => ({ coord: [-8.6, 41.15 + i * 0.001] as LngLat, at: t0 + i * 10_000, accuracyM: 8 }));

test('gravação soma distância e tempo em andamento', () => {
  let r = createRecording(t0);
  r = addFixes(r, fixes.slice(0, 30));
  r = addFixes(r, fixes.slice(30));
  assert.equal(r.points.length, 60);
  assert.ok(Math.abs(r.distanceKm - 6.56) < 0.1, `distância ${r.distanceKm}`);
  assert.ok(Math.abs(r.movingMin - 9.83) < 0.1, `tempo ${r.movingMin}`);
  assert.ok(isShareable(r));
});

test('ignora leituras imprecisas, repetidas, fora de ordem e saltos impossíveis', () => {
  let r = createRecording(t0);
  r = addFixes(r, [fixes[0], fixes[1]]);
  r = addFixes(r, [
    { coord: [-8.6, 41.1515], at: t0 + 15_000, accuracyM: 200 }, // imprecisa
    { coord: [-8.6, 41.15101], at: t0 + 16_000 }, // a menos de 15 m
    { coord: [-8.6, 41.149], at: t0 + 5_000 }, // fora de ordem
    { coord: [-7.0, 41.15], at: t0 + 20_000 }, // 134 km em 10 s
  ]);
  assert.equal(r.points.length, 2);
});

test('depois de parar não aceita mais pontos', () => {
  let r = addFixes(createRecording(t0), fixes.slice(0, 5));
  r = stopRecording(r, t0 + 60_000);
  assert.equal(r.status, 'parada');
  assert.equal(addFixes(r, fixes.slice(5, 10)).points.length, 5);
});

test('simplify mantém extremos e retira pontos alinhados', () => {
  const line = fixes.map((f) => f.coord);
  const s = simplify(line, 15);
  assert.deepEqual(s, [line[0], line[line.length - 1]]);
  const zig: LngLat[] = [[-8.6, 41.15], [-8.59, 41.16], [-8.6, 41.17]];
  assert.equal(simplify(zig, 15).length, 3);
});

test('EWKT e GPX da volta', () => {
  assert.equal(toEwktLineString([[-8.6, 41.15], [-8.5, 41.2]]), 'SRID=4326;LINESTRING(-8.600000 41.150000,-8.500000 41.200000)');
  assert.throws(() => toEwktLineString([[-8.6, 41.15]]));
  const gpx = trackToGpx(fixes.slice(0, 3), 'Volta & teste');
  assert.match(gpx, /<time>2026-12-13T09:00:00.000Z<\/time>/);
  assert.match(gpx, /Volta &amp; teste/);
  assert.equal(parseGpx(gpx).points.length, 3);
});

test('pausa: ignora pontos, e o troço até ao primeiro ponto depois de retomar não conta', () => {
  let r = addFixes(createRecording(t0), fixes.slice(0, 10));
  const km = r.distanceKm;
  const min = r.movingMin;
  r = pauseRecording(r, t0 + 100_000);
  assert.equal(r.status, 'pausada');
  assert.equal(addFixes(r, fixes.slice(10, 15)).points.length, 10);
  // Retoma 1 h depois, 3 km mais à frente (foi almoçar a outro lado).
  r = resumeRecording(r, t0 + 3_700_000);
  assert.equal(r.status, 'a-gravar');
  assert.ok(Math.abs((r.pausedMin ?? 0) - 60) < 0.01);
  const later = fixes.slice(40, 50).map((f) => ({ ...f, at: f.at + 3_700_000 }));
  r = addFixes(r, later);
  assert.equal(r.points.length, 20);
  assert.equal(r.points[10].afterPause, true);
  assert.ok(r.distanceKm - km < 1.1, `somou o salto: ${r.distanceKm - km} km`);
  assert.ok(r.movingMin - min < 2, `contou a pausa: ${r.movingMin - min} min`);
  r = stopRecording(r, t0 + 4_000_000);
  assert.equal(r.status, 'parada');
});
