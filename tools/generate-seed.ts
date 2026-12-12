/**
 * Gera supabase/seed.sql a partir dos dados mock (fonte única durante o MVP).
 * Uso: npm run seed:generate
 */
import { writeFileSync } from 'node:fs';
import { countryNames } from '../src/data/mock/countries';
import { mythicRoutes } from '../src/data/mock/mythicRoutes';
import { pois } from '../src/data/mock/pois';
import { regulations } from '../src/data/mock/regulations';

const q = (s: string | null | undefined) => (s == null ? 'null' : `'${s.replace(/'/g, "''")}'`);
const pt = ([lon, lat]: [number, number]) => `ST_GeogFromText('POINT(${lon} ${lat})')`;
const arr = (xs: string[]) => `array[${xs.map(q).join(', ')}]::text[]`;
const difficulty = { 'fácil': 'facil', 'média': 'media', exigente: 'exigente' } as const;

const badges = [
  ['conquistador-n2', 'Conquistador N2', 'Completou a Estrada Nacional 2 de Chaves a Faro.', 300],
  ['senhor-do-douro', 'Senhor do Douro', 'Rodou a N222 entre a Régua e o Pinhão.', 50],
  ['rei-dos-picos', 'Rei dos Picos', 'Completou a rota dos Picos da Europa.', 250],
  ['cruzador-fronteiras', 'Cruzador de Fronteiras', 'Atravessou três ou mais países numa só viagem.', 150],
] as const;

const brands = ['BMW', 'Honda', 'Yamaha', 'Kawasaki', 'Suzuki', 'KTM', 'Ducati', 'Triumph', 'Harley-Davidson', 'Royal Enfield'];

const out: string[] = [];
out.push(`-- GERADO por tools/generate-seed.ts a partir de src/data/mock — não editar à mão.
-- Dados de arranque (desenvolvimento). A regulamentação está em rascunho:
-- last_verified_at fica a null até alguém validar cada item na fonte oficial.
-- Idempotente: pode ser corrido mais do que uma vez.
`);

out.push('insert into countries (code, name_pt, emergency_number) values');
out.push(
  Object.entries(countryNames)
    .map(([code, name]) => `  (${q(code)}, ${q(name)}, '112')`)
    .join(',\n') + '\non conflict (code) do update set name_pt = excluded.name_pt;\n',
);
out.push('-- Geometrias dos países: importar Natural Earth — ver docs/ARQUITETURA.md.\n');

out.push(`insert into brands (name) values ${brands.map((b) => `(${q(b)})`).join(', ')}\non conflict (name) do nothing;\n`);

out.push('insert into badges (id, name, description, octanas_reward) values');
out.push(
  badges.map(([id, n, d, o]) => `  (${q(id)}, ${q(n)}, ${q(d)}, ${o})`).join(',\n') +
    '\non conflict (id) do update set name = excluded.name, description = excluded.description, octanas_reward = excluded.octanas_reward;\n',
);

out.push('delete from country_regulations;');
out.push('insert into country_regulations (country_code, kind, level, title, detail, source_url, sort_order) values');
out.push(
  regulations
    .flatMap((r) =>
      r.items.map((i, idx) => `  (${q(r.country)}, ${q(i.kind)}, ${q(i.level)}, ${q(i.title)}, ${q(i.detail)}, ${q(r.sourceUrl)}, ${idx + 1})`),
    )
    .join(',\n') + ';\n',
);

out.push("delete from routes where source = 'curada';");
for (const r of mythicRoutes) {
  const line = `ST_GeogFromText('LINESTRING(${r.stops.map((s) => `${s.coord[0]} ${s.coord[1]}`).join(', ')})')`;
  const stages = r.stops.slice(1).map((to, i) => {
    const from = r.stops[i];
    return `(${i}, ${q(from.name)}, ${q(to.name)}, ${q(from.country)}, ${q(to.country)}, ${pt(from.coord)}, ${pt(to.coord)})`;
  });
  out.push(`with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  values (${q(r.name)}, ${q(r.tagline)}, 'curada', 'publica', true, ${q(r.badgeId)}, ${q(difficulty[r.difficulty])}, ${q(r.surface)},
          ${r.distanceKm}, ${r.days}, true, true, true, ${arr(r.highlights)}, now(), ${line})
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  ${stages.join(',\n  ')}
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);
`);
}

const realPois = pois.filter((p) => !p.name.includes('(demo)'));
out.push('delete from pois where osm_id is null;');
out.push('insert into pois (name, category, location, country_code, description) values');
out.push(
  realPois.map((p) => `  (${q(p.name)}, ${q(p.category)}, ${pt(p.coord)}, ${q(p.country)}, ${q(p.description)})`).join(',\n') + ';\n',
);

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), out.join('\n'));
console.log('supabase/seed.sql gerado');
