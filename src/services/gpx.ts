import type { LngLat, PlannedRoute } from '../domain/types';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Exporta uma rota planeada para GPX 1.1 (waypoints das etapas + track). */
export function routeToGpx(route: PlannedRoute, name = 'Rota APEXRide'): string {
  const wpts = [route.stages[0]?.from, ...route.stages.map((s) => s.to)]
    .filter(Boolean)
    .map((p) => `  <wpt lat="${p!.coord[1]}" lon="${p!.coord[0]}"><name>${esc(p!.name)}</name></wpt>`)
    .join('\n');
  const trkpts = route.geometry
    .map(([lon, lat]) => `      <trkpt lat="${lat.toFixed(6)}" lon="${lon.toFixed(6)}"/>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="APEXRide" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${esc(name)}</name></metadata>
${wpts}
  <trk>
    <name>${esc(name)}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>
`;
}

/** Importa pontos de um GPX (trkpt, rtept ou wpt, por esta ordem de preferência). */
export function parseGpx(xml: string): { name?: string; points: LngLat[] } {
  const name = xml.match(/<name>([^<]*)<\/name>/)?.[1];
  for (const tag of ['trkpt', 'rtept', 'wpt']) {
    const re = new RegExp(`<${tag}\\b([^>]*)`, 'g');
    const points: LngLat[] = [];
    for (const m of xml.matchAll(re)) {
      const lat = m[1].match(/lat="([-\d.]+)"/)?.[1];
      const lon = m[1].match(/lon="([-\d.]+)"/)?.[1];
      if (lat && lon) points.push([Number(lon), Number(lat)]);
    }
    if (points.length) return { name, points };
  }
  return { name, points: [] };
}

/** Exporta uma volta gravada (com tempos) para GPX 1.1. */
export function trackToGpx(points: { coord: LngLat; at?: number }[], name = 'Volta APEXRide'): string {
  const trkpts = points
    .map(
      (p) =>
        `      <trkpt lat="${p.coord[1].toFixed(6)}" lon="${p.coord[0].toFixed(6)}">${p.at ? `<time>${new Date(p.at).toISOString()}</time>` : ''}</trkpt>`,
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="APEXRide" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${esc(name)}</name></metadata>
  <trk>
    <name>${esc(name)}</name>
    <trkseg>
${trkpts}
    </trkseg>
  </trk>
</gpx>
`;
}
