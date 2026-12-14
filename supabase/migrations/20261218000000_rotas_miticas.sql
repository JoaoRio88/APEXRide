-- Novas rotas míticas (N108, N222 completa, Sintra, N247, Estrela N338, Gerês, Arrábida,
-- Caramulo, Lousã) e novos miradouros. Só acrescenta: não apaga nem altera as rotas que já existem.
-- Idempotente: cada rota/miradouro só é inserido se ainda não houver um com o mesmo nome.
-- O traçado exato é calculado pelo motor de rotas (Valhalla) a partir das paragens.

-- Segurança (RLS). As tabelas já têm RLS desde a migração inicial; repete-se aqui para o
-- ficheiro poder ser corrido sozinho no SQL Editor sem o aviso do Supabase. Tudo idempotente.
--  * leitura das etapas: a mesma regra das rotas (públicas, curadas ou do próprio autor);
--  * escrita: só nas etapas das rotas do próprio autor. As rotas curadas não têm autor,
--    por isso só o admin (SQL Editor / service role) as consegue criar ou alterar.
alter table routes enable row level security;
alter table route_stages enable row level security;
alter table pois enable row level security;

drop policy if exists "ver etapas" on route_stages;
create policy "ver etapas" on route_stages for select
  using (exists (select 1 from routes r where r.id = route_id
                 and (r.visibility = 'publica' or r.source = 'curada' or r.author_id = auth.uid())));
drop policy if exists "gerir etapas próprias" on route_stages;
create policy "gerir etapas próprias" on route_stages for all
  using (exists (select 1 from routes r where r.id = route_id and r.author_id = auth.uid()))
  with check (exists (select 1 from routes r where r.id = route_id and r.author_id = auth.uid()));

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  select 'N108 — Marginal do Douro', 'Do Porto à Régua pela margem norte do rio, curva após curva', 'curada', 'publica', true, null, 'media', 'bom',
         105, 1, true, true, true, array['Marginal colada ao rio em Gondomar', 'Foz do Sousa e Entre-os-Rios', 'Socalcos de Mesão Frio']::text[], now(), ST_GeogFromText('LINESTRING(-8.5783 41.1456, -8.4962 41.095, -8.2908 41.0889, -7.8881 41.1586, -7.7894 41.1631)')
  where not exists (select 1 from routes where source = 'curada' and title = 'N108 — Marginal do Douro')
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Porto (Freixo)', 'Foz do Sousa', 'PT', 'PT', ST_GeogFromText('POINT(-8.5783 41.1456)'), ST_GeogFromText('POINT(-8.4962 41.095)')),
  (1, 'Foz do Sousa', 'Entre-os-Rios', 'PT', 'PT', ST_GeogFromText('POINT(-8.4962 41.095)'), ST_GeogFromText('POINT(-8.2908 41.0889)')),
  (2, 'Entre-os-Rios', 'Mesão Frio', 'PT', 'PT', ST_GeogFromText('POINT(-8.2908 41.0889)'), ST_GeogFromText('POINT(-7.8881 41.1586)')),
  (3, 'Mesão Frio', 'Peso da Régua', 'PT', 'PT', ST_GeogFromText('POINT(-7.8881 41.1586)'), ST_GeogFromText('POINT(-7.7894 41.1631)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  select 'N222 completa — Gaia a Foz Côa', 'Os 226 km inteiros da estrada do Douro, do Atlântico ao Côa', 'curada', 'publica', true, null, 'media', 'bom',
         226, 1, true, true, true, array['Troço Régua–Pinhão', 'Subida a São João da Pesqueira', 'Gravuras do Côa em Foz Côa']::text[], now(), ST_GeogFromText('LINESTRING(-8.6109 41.1239, -8.4853 41.0767, -8.2711 41.0411, -8.0897 41.0717, -7.965 41.105, -7.7894 41.1631, -7.5458 41.1906, -7.4047 41.1478, -7.1414 41.0817)')
  where not exists (select 1 from routes where source = 'curada' and title = 'N222 completa — Gaia a Foz Côa')
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Vila Nova de Gaia', 'Crestuma', 'PT', 'PT', ST_GeogFromText('POINT(-8.6109 41.1239)'), ST_GeogFromText('POINT(-8.4853 41.0767)')),
  (1, 'Crestuma', 'Castelo de Paiva', 'PT', 'PT', ST_GeogFromText('POINT(-8.4853 41.0767)'), ST_GeogFromText('POINT(-8.2711 41.0411)')),
  (2, 'Castelo de Paiva', 'Cinfães', 'PT', 'PT', ST_GeogFromText('POINT(-8.2711 41.0411)'), ST_GeogFromText('POINT(-8.0897 41.0717)')),
  (3, 'Cinfães', 'Resende', 'PT', 'PT', ST_GeogFromText('POINT(-8.0897 41.0717)'), ST_GeogFromText('POINT(-7.965 41.105)')),
  (4, 'Resende', 'Peso da Régua', 'PT', 'PT', ST_GeogFromText('POINT(-7.965 41.105)'), ST_GeogFromText('POINT(-7.7894 41.1631)')),
  (5, 'Peso da Régua', 'Pinhão', 'PT', 'PT', ST_GeogFromText('POINT(-7.7894 41.1631)'), ST_GeogFromText('POINT(-7.5458 41.1906)')),
  (6, 'Pinhão', 'São João da Pesqueira', 'PT', 'PT', ST_GeogFromText('POINT(-7.5458 41.1906)'), ST_GeogFromText('POINT(-7.4047 41.1478)')),
  (7, 'São João da Pesqueira', 'Vila Nova de Foz Côa', 'PT', 'PT', ST_GeogFromText('POINT(-7.4047 41.1478)'), ST_GeogFromText('POINT(-7.1414 41.0817)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  select 'Serra de Sintra', 'Mata encantada, Cabo da Roca e a estrada dos Capuchos', 'curada', 'publica', true, null, 'media', 'bom',
         40, 1, true, true, true, array['Palácio da Pena visto da estrada', 'Cabo da Roca, o ponto mais ocidental', 'Estrada dos Capuchos pela serra']::text[], now(), ST_GeogFromText('LINESTRING(-9.388 38.798, -9.4472 38.7992, -9.4985 38.7808, -9.4589 38.7381, -9.4322 38.784)')
  where not exists (select 1 from routes where source = 'curada' and title = 'Serra de Sintra')
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Sintra', 'Colares', 'PT', 'PT', ST_GeogFromText('POINT(-9.388 38.798)'), ST_GeogFromText('POINT(-9.4472 38.7992)')),
  (1, 'Colares', 'Cabo da Roca', 'PT', 'PT', ST_GeogFromText('POINT(-9.4472 38.7992)'), ST_GeogFromText('POINT(-9.4985 38.7808)')),
  (2, 'Cabo da Roca', 'Malveira da Serra', 'PT', 'PT', ST_GeogFromText('POINT(-9.4985 38.7808)'), ST_GeogFromText('POINT(-9.4589 38.7381)')),
  (3, 'Malveira da Serra', 'Convento dos Capuchos', 'PT', 'PT', ST_GeogFromText('POINT(-9.4589 38.7381)'), ST_GeogFromText('POINT(-9.4322 38.784)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  select 'N247 — Costa de Cascais à Ericeira', 'O Atlântico sempre à esquerda, do Guincho às arribas da Ericeira', 'curada', 'publica', true, null, 'facil', 'bom',
         45, 1, true, true, true, array['Estrada do Guincho', 'Azenhas do Mar', 'Arribas da Ericeira']::text[], now(), ST_GeogFromText('LINESTRING(-9.4215 38.6979, -9.4727 38.73, -9.4614 38.8403, -9.4183 38.9625)')
  where not exists (select 1 from routes where source = 'curada' and title = 'N247 — Costa de Cascais à Ericeira')
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Cascais', 'Praia do Guincho', 'PT', 'PT', ST_GeogFromText('POINT(-9.4215 38.6979)'), ST_GeogFromText('POINT(-9.4727 38.73)')),
  (1, 'Praia do Guincho', 'Azenhas do Mar', 'PT', 'PT', ST_GeogFromText('POINT(-9.4727 38.73)'), ST_GeogFromText('POINT(-9.4614 38.8403)')),
  (2, 'Azenhas do Mar', 'Ericeira', 'PT', 'PT', ST_GeogFromText('POINT(-9.4614 38.8403)'), ST_GeogFromText('POINT(-9.4183 38.9625)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  select 'Serra da Estrela — Vale Glaciar (N338)', 'De Manteigas à Torre pelo vale do Zêzere', 'curada', 'publica', true, null, 'exigente', 'bom',
         55, 1, true, true, true, array['Vale glaciar do Zêzere', 'Covão d''Ametade', 'Pode fechar com neve no inverno']::text[], now(), ST_GeogFromText('LINESTRING(-7.5381 40.4017, -7.5869 40.3297, -7.6127 40.3217, -7.643 40.364, -7.7044 40.4213)')
  where not exists (select 1 from routes where source = 'curada' and title = 'Serra da Estrela — Vale Glaciar (N338)')
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Manteigas', 'Covão d''Ametade', 'PT', 'PT', ST_GeogFromText('POINT(-7.5381 40.4017)'), ST_GeogFromText('POINT(-7.5869 40.3297)')),
  (1, 'Covão d''Ametade', 'Torre (Serra da Estrela)', 'PT', 'PT', ST_GeogFromText('POINT(-7.5869 40.3297)'), ST_GeogFromText('POINT(-7.6127 40.3217)')),
  (2, 'Torre (Serra da Estrela)', 'Lagoa Comprida', 'PT', 'PT', ST_GeogFromText('POINT(-7.6127 40.3217)'), ST_GeogFromText('POINT(-7.643 40.364)')),
  (3, 'Lagoa Comprida', 'Seia', 'PT', 'PT', ST_GeogFromText('POINT(-7.643 40.364)'), ST_GeogFromText('POINT(-7.7044 40.4213)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  select 'Gerês — Caniçada à Portela do Homem', 'Barragens, mata da Albergaria e a fronteira com a Galiza', 'curada', 'publica', true, null, 'media', 'bom',
         60, 1, true, true, true, array['Albufeira da Caniçada', 'Mata da Albergaria', 'Cascata da Portela do Homem']::text[], now(), ST_GeogFromText('LINESTRING(-8.4265 41.5454, -8.1917 41.6683, -8.1636 41.7277, -8.13 41.806)')
  where not exists (select 1 from routes where source = 'curada' and title = 'Gerês — Caniçada à Portela do Homem')
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Braga', 'Rio Caldo (Caniçada)', 'PT', 'PT', ST_GeogFromText('POINT(-8.4265 41.5454)'), ST_GeogFromText('POINT(-8.1917 41.6683)')),
  (1, 'Rio Caldo (Caniçada)', 'Gerês', 'PT', 'PT', ST_GeogFromText('POINT(-8.1917 41.6683)'), ST_GeogFromText('POINT(-8.1636 41.7277)')),
  (2, 'Gerês', 'Portela do Homem', 'PT', 'PT', ST_GeogFromText('POINT(-8.1636 41.7277)'), ST_GeogFromText('POINT(-8.13 41.806)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  select 'Serra da Arrábida', 'Estrada da serra sobre o mar, até ao Cabo Espichel', 'curada', 'publica', true, null, 'media', 'bom',
         55, 1, true, true, true, array['Estrada de cumeada sobre o Portinho', 'Azeitão', 'Cabo Espichel']::text[], now(), ST_GeogFromText('LINESTRING(-8.8926 38.5244, -8.9786 38.4826, -9.0125 38.5197, -9.1011 38.4444, -9.2153 38.4153)')
  where not exists (select 1 from routes where source = 'curada' and title = 'Serra da Arrábida')
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Setúbal', 'Convento da Arrábida', 'PT', 'PT', ST_GeogFromText('POINT(-8.8926 38.5244)'), ST_GeogFromText('POINT(-8.9786 38.4826)')),
  (1, 'Convento da Arrábida', 'Vila Nogueira de Azeitão', 'PT', 'PT', ST_GeogFromText('POINT(-8.9786 38.4826)'), ST_GeogFromText('POINT(-9.0125 38.5197)')),
  (2, 'Vila Nogueira de Azeitão', 'Sesimbra', 'PT', 'PT', ST_GeogFromText('POINT(-9.0125 38.5197)'), ST_GeogFromText('POINT(-9.1011 38.4444)')),
  (3, 'Sesimbra', 'Cabo Espichel', 'PT', 'PT', ST_GeogFromText('POINT(-9.1011 38.4444)'), ST_GeogFromText('POINT(-9.2153 38.4153)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  select 'Serra do Caramulo (N230)', 'De Águeda ao Caramulo e descida até Tondela', 'curada', 'publica', true, null, 'media', 'bom',
         55, 1, true, true, true, array['Subida da N230', 'Museu do Caramulo', 'Vista do Caramulinho']::text[], now(), ST_GeogFromText('LINESTRING(-8.4452 40.5774, -8.1717 40.5683, -8.0806 40.5167)')
  where not exists (select 1 from routes where source = 'curada' and title = 'Serra do Caramulo (N230)')
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Águeda', 'Caramulo', 'PT', 'PT', ST_GeogFromText('POINT(-8.4452 40.5774)'), ST_GeogFromText('POINT(-8.1717 40.5683)')),
  (1, 'Caramulo', 'Tondela', 'PT', 'PT', ST_GeogFromText('POINT(-8.1717 40.5683)'), ST_GeogFromText('POINT(-8.0806 40.5167)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  select 'Serra da Lousã', 'Aldeias do xisto e curvas pela serra até Castanheira de Pera e Góis', 'curada', 'publica', true, null, 'media', 'bom',
         70, 1, true, true, true, array['Castelo da Lousã', 'Alto do Trevim', 'N2 em Góis']::text[], now(), ST_GeogFromText('LINESTRING(-8.2475 40.1121, -8.2111 40.0071, -8.1106 40.1567)')
  where not exists (select 1 from routes where source = 'curada' and title = 'Serra da Lousã')
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Lousã', 'Castanheira de Pera', 'PT', 'PT', ST_GeogFromText('POINT(-8.2475 40.1121)'), ST_GeogFromText('POINT(-8.2111 40.0071)')),
  (1, 'Castanheira de Pera', 'Góis', 'PT', 'PT', ST_GeogFromText('POINT(-8.2111 40.0071)'), ST_GeogFromText('POINT(-8.1106 40.1567)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

insert into pois (name, category, location, country_code, description)
select v.name, v.category::poi_category, v.location, v.country_code, v.description from (values
  ('Casal de São Simão e Fragas de São Simão', 'miradouro', ST_GeogFromText('POINT(-8.3317 39.9083)'), 'PT', 'Aldeia do xisto com vista sobre as fragas e a ribeira de Alge.'),
  ('Senhora da Graça (Monte Farinha)', 'miradouro', ST_GeogFromText('POINT(-7.9137 41.416)'), 'PT', 'Subida mítica sobre Mondim de Basto, com o vale do Tâmega aos pés.'),
  ('Miradouro das Fisgas de Ermelo', 'miradouro', ST_GeogFromText('POINT(-7.8556 41.3728)'), 'PT', 'Cascatas do Olo na serra do Alvão.'),
  ('Miradouro de Santa Luzia', 'miradouro', ST_GeogFromText('POINT(-8.8343 41.702)'), 'PT', 'Viana do Castelo, a foz do Lima e o mar.'),
  ('Cabo da Roca', 'miradouro', ST_GeogFromText('POINT(-9.4989 38.7804)'), 'PT', 'O ponto mais ocidental da Europa continental.'),
  ('Covão d''Ametade', 'miradouro', ST_GeogFromText('POINT(-7.5869 40.3297)'), 'PT', 'Início do vale glaciar do Zêzere, na N338.'),
  ('Alto do Trevim', 'miradouro', ST_GeogFromText('POINT(-8.1922 40.0586)'), 'PT', 'O ponto mais alto da serra da Lousã.'),
  ('Caramulinho', 'miradouro', ST_GeogFromText('POINT(-8.1789 40.5747)'), 'PT', 'Topo da serra do Caramulo, vista até ao mar em dias limpos.')
) as v (name, category, location, country_code, description)
where not exists (select 1 from pois p where p.name = v.name);
