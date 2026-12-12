-- GERADO por tools/generate-seed.ts a partir de src/data/mock — não editar à mão.
-- Dados de arranque (desenvolvimento). A regulamentação está em rascunho:
-- last_verified_at fica a null até alguém validar cada item na fonte oficial.
-- Idempotente: pode ser corrido mais do que uma vez.

insert into countries (code, name_pt, emergency_number) values
  ('PT', 'Portugal', '112'),
  ('ES', 'Espanha', '112'),
  ('FR', 'França', '112'),
  ('AD', 'Andorra', '112')
on conflict (code) do update set name_pt = excluded.name_pt;

-- Geometrias dos países: importar Natural Earth — ver docs/ARQUITETURA.md.

insert into brands (name) values ('Aprilia'), ('Benelli'), ('Beta'), ('Bimota'), ('BMW'), ('Brixton'), ('CFMoto'), ('Ducati'), ('Fantic'), ('GasGas'), ('Harley-Davidson'), ('Honda'), ('Husqvarna'), ('Hyosung'), ('Indian'), ('Kawasaki'), ('Keeway'), ('KTM'), ('Kymco'), ('Macbor'), ('Moto Guzzi'), ('Moto Morini'), ('MV Agusta'), ('Peugeot'), ('Piaggio'), ('Royal Enfield'), ('Sherco'), ('Suzuki'), ('SWM'), ('SYM'), ('Triumph'), ('Voge'), ('Yamaha'), ('Zero Motorcycles'), ('Zontes'), ('Outra')
on conflict (name) do nothing;

insert into badges (id, name, description, octanas_reward) values
  ('conquistador-n2', 'Conquistador N2', 'Completou a Estrada Nacional 2 de Chaves a Faro.', 300),
  ('senhor-do-douro', 'Senhor do Douro', 'Rodou a N222 entre a Régua e o Pinhão.', 50),
  ('rei-dos-picos', 'Rei dos Picos', 'Completou a rota dos Picos da Europa.', 250),
  ('cruzador-fronteiras', 'Cruzador de Fronteiras', 'Atravessou três ou mais países numa só viagem.', 150)
on conflict (id) do update set name = excluded.name, description = excluded.description, octanas_reward = excluded.octanas_reward;

delete from country_regulations;
insert into country_regulations (country_code, kind, level, title, detail, source_url, sort_order) values
  ('PT', 'equipamento', 'obrigatorio', 'Capacete homologado', 'Condutor e passageiro, devidamente apertado.', 'https://www.ansr.pt', 1),
  ('PT', 'regra', 'obrigatorio', 'Médios sempre ligados', 'Motociclos circulam com luz de cruzamento acesa, de dia e de noite.', 'https://www.ansr.pt', 2),
  ('PT', 'regra', 'obrigatorio', 'Álcool: 0,5 g/l', '0,2 g/l para carta com menos de 3 anos e condutores profissionais.', 'https://www.ansr.pt', 3),
  ('PT', 'regra', 'recomendado', 'Portagens eletrónicas', 'Algumas autoestradas só têm cobrança eletrónica: matrículas estrangeiras devem registar-se antes de entrar.', 'https://www.ansr.pt', 4),
  ('PT', 'equipamento', 'recomendado', 'Luvas certificadas CE', 'Não exigidas por lei, mas fortemente recomendadas.', 'https://www.ansr.pt', 5),
  ('PT', 'equipamento', 'recomendado', 'Colete refletor', 'Útil numa paragem na berma.', 'https://www.ansr.pt', 6),
  ('ES', 'equipamento', 'obrigatorio', 'Capacete homologado', 'Condutor e passageiro.', 'https://www.dgt.es', 1),
  ('ES', 'regra', 'obrigatorio', 'Luz de cruzamento acesa', 'Obrigatória para motociclos em qualquer via, de dia e de noite.', 'https://www.dgt.es', 2),
  ('ES', 'regra', 'obrigatorio', 'Álcool: 0,5 g/l (0,25 mg/l ar)', '0,3 g/l para condutores noveis e profissionais.', 'https://www.dgt.es', 3),
  ('ES', 'equipamento', 'recomendado', 'Colete refletor', 'Usar ao sair da mota numa via interurbana com pouca visibilidade.', 'https://www.dgt.es', 4),
  ('ES', 'equipamento', 'recomendado', 'Luz V16', 'Obrigatória para automóveis; nas motas é recomendada para sinalizar uma avaria.', 'https://www.dgt.es', 5),
  ('ES', 'equipamento', 'recomendado', 'Luvas certificadas CE', 'Recomendadas; não exigidas por lei.', 'https://www.dgt.es', 6),
  ('FR', 'equipamento', 'obrigatorio', 'Luvas certificadas CE', 'Obrigatórias para condutor e passageiro.', 'https://www.securite-routiere.gouv.fr', 1),
  ('FR', 'equipamento', 'obrigatorio', 'Autocolantes refletores no capacete', 'Quatro autocolantes retrorrefletores (frente, trás e lados).', 'https://www.securite-routiere.gouv.fr', 2),
  ('FR', 'equipamento', 'obrigatorio', 'Colete refletor a bordo', 'Tem de ir na mota e ser vestido em caso de paragem de emergência.', 'https://www.securite-routiere.gouv.fr', 3),
  ('FR', 'regra', 'obrigatorio', 'Detetores de radar proibidos', 'Inclui avisos de radares fixos no GPS: desativar antes de entrar.', 'https://www.securite-routiere.gouv.fr', 4),
  ('FR', 'regra', 'obrigatorio', 'Sem auriculares', 'Proibidos auriculares e headsets; intercomunicadores integrados no capacete são tolerados.', 'https://www.securite-routiere.gouv.fr', 5),
  ('FR', 'regra', 'obrigatorio', 'Vinheta Crit’Air nas ZFE', 'Necessária para circular em zonas de baixas emissões de várias cidades.', 'https://www.securite-routiere.gouv.fr', 6),
  ('FR', 'regra', 'obrigatorio', 'Álcool: 0,5 g/l', '0,2 g/l para carta probatória.', 'https://www.securite-routiere.gouv.fr', 7),
  ('AD', 'equipamento', 'obrigatorio', 'Capacete homologado', 'Condutor e passageiro.', 'https://www.govern.ad', 1),
  ('AD', 'regra', 'obrigatorio', 'Alfândega à saída', 'Andorra está fora da UE: limites de tabaco, álcool e combustível extra no regresso.', 'https://www.govern.ad', 2),
  ('AD', 'equipamento', 'recomendado', 'Colete refletor', 'Recomendado nas estradas de montanha.', 'https://www.govern.ad', 3);

delete from routes where source = 'curada';
with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  values ('Estrada Nacional 2', 'De Chaves a Faro, 738 km pelo interior do país', 'curada', 'publica', true, 'conquistador-n2', 'media', 'bom',
          738, 4, true, true, true, array['Marco do Km 0 em Chaves', 'Douro vinhateiro', 'Serra do Caldeirão']::text[], now(), ST_GeogFromText('LINESTRING(-7.4716 41.74, -7.7894 41.1631, -7.9131 40.6566, -8.1106 40.1567, -8.1977 39.4636, -8.2131 38.6487, -8.0597 37.5114, -7.9304 37.0194)'))
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Chaves', 'Peso da Régua', 'PT', 'PT', ST_GeogFromText('POINT(-7.4716 41.74)'), ST_GeogFromText('POINT(-7.7894 41.1631)')),
  (1, 'Peso da Régua', 'Viseu', 'PT', 'PT', ST_GeogFromText('POINT(-7.7894 41.1631)'), ST_GeogFromText('POINT(-7.9131 40.6566)')),
  (2, 'Viseu', 'Góis', 'PT', 'PT', ST_GeogFromText('POINT(-7.9131 40.6566)'), ST_GeogFromText('POINT(-8.1106 40.1567)')),
  (3, 'Góis', 'Abrantes', 'PT', 'PT', ST_GeogFromText('POINT(-8.1106 40.1567)'), ST_GeogFromText('POINT(-8.1977 39.4636)')),
  (4, 'Abrantes', 'Montemor-o-Novo', 'PT', 'PT', ST_GeogFromText('POINT(-8.1977 39.4636)'), ST_GeogFromText('POINT(-8.2131 38.6487)')),
  (5, 'Montemor-o-Novo', 'Almodôvar', 'PT', 'PT', ST_GeogFromText('POINT(-8.2131 38.6487)'), ST_GeogFromText('POINT(-8.0597 37.5114)')),
  (6, 'Almodôvar', 'Faro', 'PT', 'PT', ST_GeogFromText('POINT(-8.0597 37.5114)'), ST_GeogFromText('POINT(-7.9304 37.0194)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  values ('N222 — Régua ao Pinhão', 'Muitas vezes apontada como uma das melhores estradas para conduzir', 'curada', 'publica', true, 'senhor-do-douro', 'facil', 'excelente',
          27, 1, true, true, true, array['Curvas sobre o rio Douro', 'Quintas e socalcos']::text[], now(), ST_GeogFromText('LINESTRING(-7.7894 41.1631, -7.5458 41.1906)'))
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Peso da Régua', 'Pinhão', 'PT', 'PT', ST_GeogFromText('POINT(-7.7894 41.1631)'), ST_GeogFromText('POINT(-7.5458 41.1906)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  values ('Rota Norte — Minho e Gerês', 'Verde, granito e curvas sem fim', 'curada', 'publica', true, null, 'media', 'bom',
          210, 1, true, true, true, array['Miradouro da Pedra Bela', 'Barragens do Cávado', 'Planalto do Barroso']::text[], now(), ST_GeogFromText('LINESTRING(-8.4265 41.5454, -8.5836 41.7672, -8.4189 41.8466, -8.1636 41.7277, -7.7907 41.8236, -7.4716 41.74)'))
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Braga', 'Ponte de Lima', 'PT', 'PT', ST_GeogFromText('POINT(-8.4265 41.5454)'), ST_GeogFromText('POINT(-8.5836 41.7672)')),
  (1, 'Ponte de Lima', 'Arcos de Valdevez', 'PT', 'PT', ST_GeogFromText('POINT(-8.5836 41.7672)'), ST_GeogFromText('POINT(-8.4189 41.8466)')),
  (2, 'Arcos de Valdevez', 'Gerês', 'PT', 'PT', ST_GeogFromText('POINT(-8.4189 41.8466)'), ST_GeogFromText('POINT(-8.1636 41.7277)')),
  (3, 'Gerês', 'Montalegre', 'PT', 'PT', ST_GeogFromText('POINT(-8.1636 41.7277)'), ST_GeogFromText('POINT(-7.7907 41.8236)')),
  (4, 'Montalegre', 'Chaves', 'PT', 'PT', ST_GeogFromText('POINT(-7.7907 41.8236)'), ST_GeogFromText('POINT(-7.4716 41.74)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  values ('Serra da Estrela (N339)', 'Até ao teto de Portugal continental', 'curada', 'publica', true, null, 'exigente', 'irregular',
          48, 1, true, true, true, array['Torre, 1993 m', 'Lagoa Comprida']::text[], now(), ST_GeogFromText('LINESTRING(-7.5045 40.2806, -7.6127 40.3217, -7.7044 40.4213)'))
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Covilhã', 'Torre (Serra da Estrela)', 'PT', 'PT', ST_GeogFromText('POINT(-7.5045 40.2806)'), ST_GeogFromText('POINT(-7.6127 40.3217)')),
  (1, 'Torre (Serra da Estrela)', 'Seia', 'PT', 'PT', ST_GeogFromText('POINT(-7.6127 40.3217)'), ST_GeogFromText('POINT(-7.7044 40.4213)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  values ('Picos da Europa', 'De Bragança às Astúrias pela montanha leonesa', 'curada', 'publica', true, 'rei-dos-picos', 'exigente', 'bom',
          520, 3, true, true, true, array['Desfiladeiro de La Hermida', 'Mirador del Fito', 'Lagos de Covadonga']::text[], now(), ST_GeogFromText('LINESTRING(-6.7567 41.8061, -6.6347 42.0539, -5.5671 42.5987, -5.0063 42.9706, -4.6236 43.1542, -5.1295 43.3507)'))
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Bragança', 'Puebla de Sanabria', 'PT', 'ES', ST_GeogFromText('POINT(-6.7567 41.8061)'), ST_GeogFromText('POINT(-6.6347 42.0539)')),
  (1, 'Puebla de Sanabria', 'León', 'ES', 'ES', ST_GeogFromText('POINT(-6.6347 42.0539)'), ST_GeogFromText('POINT(-5.5671 42.5987)')),
  (2, 'León', 'Riaño', 'ES', 'ES', ST_GeogFromText('POINT(-5.5671 42.5987)'), ST_GeogFromText('POINT(-5.0063 42.9706)')),
  (3, 'Riaño', 'Potes', 'ES', 'ES', ST_GeogFromText('POINT(-5.0063 42.9706)'), ST_GeogFromText('POINT(-4.6236 43.1542)')),
  (4, 'Potes', 'Cangas de Onís', 'ES', 'ES', ST_GeogFromText('POINT(-4.6236 43.1542)'), ST_GeogFromText('POINT(-5.1295 43.3507)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

with r as (
  insert into routes (title, tagline, source, visibility, is_mythic, badge_id, difficulty, surface, distance_km,
                      suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, highlights, published_at, geom)
  values ('Travessia dos Pirenéus', 'Jaca, Pourtalet e o País Basco francês', 'curada', 'publica', true, 'cruzador-fronteiras', 'exigente', 'bom',
          240, 2, true, true, true, array['Col du Pourtalet', 'Cols bascos']::text[], now(), ST_GeogFromText('LINESTRING(-0.5498 42.57, -0.3707 43.2951, -1.2364 43.1631, -1.5586 43.4832)'))
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Jaca', 'Pau', 'ES', 'FR', ST_GeogFromText('POINT(-0.5498 42.57)'), ST_GeogFromText('POINT(-0.3707 43.2951)')),
  (1, 'Pau', 'Saint-Jean-Pied-de-Port', 'FR', 'FR', ST_GeogFromText('POINT(-0.3707 43.2951)'), ST_GeogFromText('POINT(-1.2364 43.1631)')),
  (2, 'Saint-Jean-Pied-de-Port', 'Biarritz', 'FR', 'FR', ST_GeogFromText('POINT(-1.2364 43.1631)'), ST_GeogFromText('POINT(-1.5586 43.4832)'))
) as s (idx, start_name, end_name, start_country, end_country, start_point, end_point);

delete from pois where osm_id is null;
insert into pois (name, category, location, country_code, description) values
  ('Miradouro de São Leonardo de Galafura', 'miradouro', ST_GeogFromText('POINT(-7.7187 41.1946)'), 'PT', 'Vista sobre o Douro vinhateiro.'),
  ('Miradouro de Casal de Loivos', 'miradouro', ST_GeogFromText('POINT(-7.5285 41.2087)'), 'PT', 'Os socalcos do Pinhão vistos de cima.'),
  ('Miradouro da Pedra Bela', 'miradouro', ST_GeogFromText('POINT(-8.1196 41.7287)'), 'PT', 'Albufeira da Caniçada e serra do Gerês.'),
  ('Torre — ponto mais alto de Portugal continental', 'turistico', ST_GeogFromText('POINT(-7.6127 40.3217)'), 'PT', null),
  ('Aldeia histórica de Monsanto', 'turistico', ST_GeogFromText('POINT(-7.1149 40.0389)'), 'PT', null),
  ('Marco do Km 0 da N2', 'turistico', ST_GeogFromText('POINT(-7.4703 41.7412)'), 'PT', 'Início oficial da Estrada Nacional 2.'),
  ('Marco do Km 738 da N2', 'turistico', ST_GeogFromText('POINT(-7.9332 37.0215)'), 'PT', null),
  ('Mirador del Fito', 'miradouro', ST_GeogFromText('POINT(-5.2158 43.4553)'), 'ES', 'Picos da Europa e o Cantábrico no mesmo olhar.'),
  ('Teleférico de Fuente Dé', 'turistico', ST_GeogFromText('POINT(-4.8126 43.1458)'), 'ES', null),
  ('Lagos de Covadonga', 'turistico', ST_GeogFromText('POINT(-4.9853 43.2706)'), 'ES', null),
  ('Col du Pourtalet', 'miradouro', ST_GeogFromText('POINT(-0.4167 42.8058)'), 'FR', null);
