-- Dados de arranque (desenvolvimento). A regulamentação está em rascunho:
-- last_verified_at fica a null até alguém validar cada item na fonte oficial.

insert into countries (code, name_pt, emergency_number) values
  ('PT', 'Portugal', '112'), ('ES', 'Espanha', '112'), ('FR', 'França', '112'), ('AD', 'Andorra', '112')
on conflict (code) do nothing;
-- Geometrias: importar Natural Earth (ne_10m_admin_0_countries) com ogr2ogr — ver docs/ARQUITETURA.md.

insert into brands (name) values
  ('BMW'), ('Honda'), ('Yamaha'), ('Kawasaki'), ('Suzuki'), ('KTM'), ('Ducati'), ('Triumph'), ('Harley-Davidson'), ('Royal Enfield')
on conflict (name) do nothing;

insert into badges (id, name, description, octanas_reward) values
  ('conquistador-n2', 'Conquistador N2', 'Completou a Estrada Nacional 2 de Chaves a Faro.', 300),
  ('senhor-do-douro', 'Senhor do Douro', 'Rodou a N222 entre a Régua e o Pinhão.', 50),
  ('rei-dos-picos', 'Rei dos Picos', 'Completou a rota dos Picos da Europa.', 250),
  ('cruzador-fronteiras', 'Cruzador de Fronteiras', 'Atravessou três ou mais países numa só viagem.', 150)
on conflict (id) do nothing;

insert into country_regulations (country_code, kind, level, title, detail, source_url, sort_order) values
  ('PT', 'equipamento', 'obrigatorio', 'Capacete homologado', 'Condutor e passageiro, devidamente apertado.', 'https://www.ansr.pt', 1),
  ('PT', 'regra', 'obrigatorio', 'Médios sempre ligados', 'Motociclos circulam com luz de cruzamento acesa.', 'https://www.ansr.pt', 2),
  ('PT', 'regra', 'obrigatorio', 'Álcool: 0,5 g/l', '0,2 g/l para carta com menos de 3 anos e profissionais.', 'https://www.ansr.pt', 3),
  ('ES', 'equipamento', 'obrigatorio', 'Capacete homologado', 'Condutor e passageiro.', 'https://www.dgt.es', 1),
  ('ES', 'regra', 'obrigatorio', 'Luz de cruzamento acesa', 'Obrigatória para motociclos em qualquer via.', 'https://www.dgt.es', 2),
  ('ES', 'equipamento', 'recomendado', 'Luz V16', 'Obrigatória para automóveis; recomendada nas motas.', 'https://www.dgt.es', 3),
  ('FR', 'equipamento', 'obrigatorio', 'Luvas certificadas CE', 'Obrigatórias para condutor e passageiro.', 'https://www.securite-routiere.gouv.fr', 1),
  ('FR', 'equipamento', 'obrigatorio', 'Autocolantes refletores no capacete', 'Quatro autocolantes retrorrefletores.', 'https://www.securite-routiere.gouv.fr', 2),
  ('FR', 'equipamento', 'obrigatorio', 'Colete refletor a bordo', 'Vestir em caso de paragem de emergência.', 'https://www.securite-routiere.gouv.fr', 3),
  ('FR', 'regra', 'obrigatorio', 'Detetores de radar proibidos', 'Desativar avisos de radares no GPS.', 'https://www.securite-routiere.gouv.fr', 4),
  ('AD', 'regra', 'obrigatorio', 'Alfândega à saída', 'Fora da UE: limites de tabaco, álcool e combustível.', 'https://www.govern.ad', 1);

-- Rota curada de exemplo: N222 (traçado simplificado; substituir pelo GPX real).
with r as (
  insert into routes (title, description, source, visibility, is_mythic, badge_id, difficulty, surface,
                      distance_km, suggested_days, avoid_motorways, avoid_tolls, prefer_curvy, published_at, geom)
  values ('N222 — Régua ao Pinhão', 'Curvas sobre o rio Douro.', 'curada', 'publica', true, 'senhor-do-douro',
          'facil', 'excelente', 27, 1, true, true, true, now(),
          ST_GeogFromText('LINESTRING(-7.7894 41.1631, -7.7187 41.1946, -7.6100 41.1800, -7.5458 41.1906)'))
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_point, end_point, distance_km)
select id, 0, 'Peso da Régua', 'Pinhão',
       ST_GeogFromText('POINT(-7.7894 41.1631)'), ST_GeogFromText('POINT(-7.5458 41.1906)'), 27
from r;

insert into pois (name, category, location, country_code, description) values
  ('Miradouro de São Leonardo de Galafura', 'miradouro', ST_GeogFromText('POINT(-7.7187 41.1946)'), 'PT', 'Vista sobre o Douro vinhateiro.'),
  ('Miradouro de Casal de Loivos', 'miradouro', ST_GeogFromText('POINT(-7.5285 41.2087)'), 'PT', 'Socalcos do Pinhão.'),
  ('Mirador del Fito', 'miradouro', ST_GeogFromText('POINT(-5.2158 43.4553)'), 'ES', 'Picos da Europa e o Cantábrico.');
