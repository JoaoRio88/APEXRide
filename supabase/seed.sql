-- GERADO por tools/generate-seed.ts a partir de src/data/mock — não editar à mão.
-- Dados de arranque (desenvolvimento). Na regulamentação,
-- last_verified_at a null quer dizer que a regra está por confirmar na fonte oficial.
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
insert into country_regulations (country_code, kind, level, title, detail, source_url, last_verified_at, sort_order) values
  ('PT', 'equipamento', 'obrigatorio', 'Capacete homologado', 'Condutor e passageiro, bem ajustado e apertado (art. 82.º).', 'https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-116041830', '2026-12-28', 1),
  ('PT', 'regra', 'obrigatorio', 'Médios sempre ligados', 'As motas circulam com a luz de cruzamento e a de presença atrás acesas (art. 93.º).', 'https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-116041830', '2026-12-28', 2),
  ('PT', 'regra', 'obrigatorio', 'Álcool: abaixo de 0,5 g/l', 'A partir de 0,2 g/l já é infração nos 3 primeiros anos de carta e para condutores de táxi, TVDE, socorro e pesados (art. 81.º).', 'https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-116041830', '2026-12-28', 3),
  ('PT', 'regra', 'obrigatorio', 'Sem auscultadores nos dois ouvidos', 'É permitido um só auricular, ou microfone com altifalante, que não obrigue a manuseamento continuado (art. 84.º).', 'https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-116041830', '2026-12-28', 4),
  ('PT', 'regra', 'obrigatorio', 'Detetores de radar proibidos', 'É proibido instalar ou usar aparelhos que revelem ou perturbem os radares (art. 84.º).', 'https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-116041830', '2026-12-28', 5),
  ('PT', 'regra', 'recomendado', 'Portagens eletrónicas', 'Algumas autoestradas só têm cobrança eletrónica. Com matrícula estrangeira, trata do pagamento antes: EASYToll, TollCard, TollService ou Via Verde Visitors.', 'https://www.gov.pt/guias/regras-de-transito-e-mobilidade-em-portugal', '2026-12-28', 6),
  ('PT', 'equipamento', 'recomendado', 'Luvas de proteção', 'Não são exigidas por lei em Portugal, mas são muito recomendadas.', 'https://ansr.pt/sites/default/files/noticias-docs/2%20Rodas%20a%20Motor.pdf', '2026-12-28', 7),
  ('PT', 'equipamento', 'recomendado', 'Colete refletor na mota', 'As motas não são obrigadas a levá-lo (art. 88.º), mas é útil numa paragem na berma.', 'https://diariodarepublica.pt/dr/legislacao-consolidada/lei/2013-116041830', '2026-12-28', 8),
  ('ES', 'equipamento', 'obrigatorio', 'Capacete homologado', 'Condutor e passageiro, em todas as vias.', 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-13889', '2026-12-28', 1),
  ('ES', 'equipamento', 'obrigatorio', 'Luvas de proteção', 'Condutor e passageiro, fora das localidades, desde 1 de outubro de 2026. Até sair a ordem com as características técnicas, servem as luvas de proteção atuais.', 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-13889', '2026-12-28', 2),
  ('ES', 'equipamento', 'obrigatorio', 'Calçado fechado', 'Condutor e passageiro, em todas as vias, desde 1 de outubro de 2026. Tem de cobrir o pé todo.', 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-13889', '2026-12-28', 3),
  ('ES', 'equipamento', 'obrigatorio', 'Colete refletor na mota', 'Tem de ir na mota desde 1 de outubro de 2026. O condutor veste-o ao sair da mota para a faixa ou a berma, fora das localidades.', 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-13889', '2026-12-28', 4),
  ('ES', 'regra', 'obrigatorio', 'Médios sempre ligados', 'Obrigatórios para motas, também de dia.', 'https://europa.eu/youreurope/citizens/travel/driving-abroad/road-rules-and-safety/spain/index_pt.htm', '2026-12-28', 5),
  ('ES', 'regra', 'obrigatorio', 'Álcool: 0,5 g/l (0,25 mg/l ar)', '0,3 g/l nos 2 primeiros anos de carta e para profissionais. Zero para menores de 18 anos.', 'https://europa.eu/youreurope/citizens/travel/driving-abroad/road-rules-and-safety/spain/index_pt.htm', '2026-12-28', 6),
  ('ES', 'regra', 'obrigatorio', 'Sem auriculares', 'Só são permitidos intercomunicadores sem fios, certificados ou homologados e integrados no capacete, para comunicar ou navegar.', 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-13889', '2026-12-28', 7),
  ('ES', 'regra', 'obrigatorio', 'Berma só em troços sinalizados', 'As motas podem usar a berma direita com o trânsito parado, só onde estiver sinalizado, em fila e até 30 km/h.', 'https://www.boe.es/buscar/doc.php?id=BOE-A-2026-13889', '2026-12-28', 8),
  ('ES', 'equipamento', 'recomendado', 'Luz V16', 'Obrigatória para automóveis. Nas motas não é, mas a DGT recomenda-a para sinalizar uma avaria.', 'https://www.interior.gob.es/opencms/es/detalle/articulo/DGT-recuerda-la-obligacion-de-disponer-de-la-baliza-V-16-para-senalizar-averias-y-accidentes-en-carretera/', '2026-12-28', 9),
  ('FR', 'equipamento', 'obrigatorio', 'Capacete homologado', 'Condutor e passageiro, homologado (ECE 22.05 ou 22.06) e apertado.', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F34168', '2026-12-28', 1),
  ('FR', 'equipamento', 'obrigatorio', 'Refletores no capacete', 'O capacete tem de ter quatro elementos retrorrefletores.', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F34168', '2026-12-28', 2),
  ('FR', 'equipamento', 'obrigatorio', 'Luvas de proteção', 'Condutor e passageiro, com marcação CE.', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F34168', '2026-12-28', 3),
  ('FR', 'equipamento', 'obrigatorio', 'Colete refletor na mota', 'Contigo ou arrumado na mota. Veste-o se saíres da mota numa paragem de emergência.', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F34168', '2026-12-28', 4),
  ('FR', 'regra', 'obrigatorio', 'Médios sempre ligados', 'Obrigatórios para as motas, também de dia.', 'https://www.securite-routiere.gouv.fr/actualites/lallumage-des-feux-de-croisement-le-jour-devient-obligatoire-pour-lensemble-des-deux', '2026-12-28', 5),
  ('FR', 'regra', 'obrigatorio', 'Álcool: abaixo de 0,5 g/l', 'A partir de 0,2 g/l já é infração para quem tem carta há 3 anos ou menos.', 'https://www.securite-routiere.gouv.fr/sites/default/files/2026-02/dsr_livret_conduire_en_france_v240529.pdf', '2026-12-28', 6),
  ('FR', 'regra', 'obrigatorio', 'Avisadores de radar proibidos', 'Inclui avisos em tempo real de radares fixos ou móveis. Desliga-os no GPS antes de entrar.', 'https://www.securite-routiere.gouv.fr/radars/radars-et-sanctions/avertisseurs-de-controle-radar', '2026-12-28', 7),
  ('FR', 'regra', 'obrigatorio', 'Sem auriculares', 'É proibido qualquer aparelho no ouvido que emita som. Os sistemas integrados no capacete são permitidos.', 'https://www.securite-routiere.gouv.fr/chacun-son-mode-de-deplacement/a-moto/equipement-du-motard/equipements-de-communication-et-de', '2026-12-28', 8),
  ('FR', 'regra', 'obrigatorio', 'Vinheta Crit’Air nas ZFE', 'Também se aplica a motas, nas zonas de baixas emissões. As restrições mudam de cidade para cidade. Pede-a só em certificat-air.gouv.fr.', 'https://www.service-public.gouv.fr/particuliers/vosdroits/F33371', '2026-12-28', 9),
  ('FR', 'regra', 'obrigatorio', 'Entre filas: máximo 50 km/h', 'Só com trânsito denso, em vias com separador, duas ou mais faixas por sentido e limite de 70 a 130 km/h. Baixa para 30 km/h se uma das filas estiver parada.', 'https://www.service-public.gouv.fr/particuliers/actualites/A17992', '2026-12-28', 10),
  ('AD', 'equipamento', 'obrigatorio', 'Capacete homologado', 'Condutor e passageiro, bem apertado (art. 70).', 'https://www.mobilitat.ad/uploads/llei_12_2021_13_maig_codi_11_20210929115147_ca-ES.pdf', '2026-12-28', 1),
  ('AD', 'equipamento', 'obrigatorio', 'Luvas de proteção', 'Condutor e passageiro, adaptadas à condução de motas (art. 70).', 'https://www.mobilitat.ad/uploads/llei_12_2021_13_maig_codi_11_20210929115147_ca-ES.pdf', '2026-12-28', 2),
  ('AD', 'regra', 'obrigatorio', 'Médios sempre ligados', 'Obrigatórios para motas, também de dia (art. 78).', 'https://www.mobilitat.ad/uploads/reglament_regim_sancionador_codi_circulacio_11_20210929115942_ca-ES.pdf', '2026-12-28', 3),
  ('AD', 'regra', 'obrigatorio', 'Álcool: 0,5 g/l', 'Limite geral para condutores (art. 79).', 'https://www.mobilitat.ad/uploads/llei_12_2021_13_maig_codi_11_20210929115147_ca-ES.pdf', '2026-12-28', 4),
  ('AD', 'regra', 'obrigatorio', 'Sem auriculares', 'São permitidos intercomunicadores homologados nas motas (art. 4).', 'https://www.mobilitat.ad/uploads/llei_12_2021_13_maig_codi_11_20210929115147_ca-ES.pdf', '2026-12-28', 5),
  ('AD', 'regra', 'obrigatorio', 'Detetores de radar proibidos', 'Os avisos de localização de radares são permitidos (art. 4). Atenção: em França não são.', 'https://www.mobilitat.ad/uploads/llei_12_2021_13_maig_codi_11_20210929115147_ca-ES.pdf', '2026-12-28', 6),
  ('AD', 'regra', 'obrigatorio', 'Neve: equipamento de inverno', 'Com neve ou gelo na estrada é obrigatório equipamento especial. De 1 de novembro a 15 de maio, leva correntes, exceto com pneus de inverno ou M+S. A lei não refere exceção para motas (art. 72).', 'https://www.mobilitat.ad/uploads/llei_12_2021_13_maig_codi_11_20210929115147_ca-ES.pdf', '2026-12-28', 7),
  ('AD', 'regra', 'obrigatorio', 'Alfândega à saída', 'Limites por adulto na saída para Espanha: 900 € em compras, 300 cigarros, 1,5 l de bebidas acima de 22% e 10 l de combustível além do depósito.', 'https://sede.agenciatributaria.gob.es/Sede/ca_es/viajeros-trabajadores-desplazados-fronterizos/viajeros/franquicias-tabaco-alcohol-otras-mercancias.html', '2026-12-28', 8),
  ('AD', 'equipamento', 'recomendado', 'Colete refletor na mota', 'A regra geral de o vestir na berma exclui as motas, mas a lei também o pede em caso de acidente. Leva um.', 'https://www.mobilitat.ad/uploads/llei_12_2021_13_maig_codi_11_20210929115147_ca-ES.pdf', null, 9);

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
  values ('N108 — Marginal do Douro', 'Do Porto à Régua pela margem norte do rio, curva após curva', 'curada', 'publica', true, null, 'media', 'bom',
          105, 1, true, true, true, array['Marginal colada ao rio em Gondomar', 'Foz do Sousa e Entre-os-Rios', 'Socalcos de Mesão Frio']::text[], now(), ST_GeogFromText('LINESTRING(-8.5783 41.1456, -8.4962 41.095, -8.2908 41.0889, -7.8881 41.1586, -7.7894 41.1631)'))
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
  values ('N222 completa — Gaia a Foz Côa', 'Os 226 km inteiros da estrada do Douro, do Atlântico ao Côa', 'curada', 'publica', true, null, 'media', 'bom',
          226, 1, true, true, true, array['Troço Régua–Pinhão', 'Subida a São João da Pesqueira', 'Gravuras do Côa em Foz Côa']::text[], now(), ST_GeogFromText('LINESTRING(-8.6109 41.1239, -8.4853 41.0767, -8.2711 41.0411, -8.0897 41.0717, -7.965 41.105, -7.7894 41.1631, -7.5458 41.1906, -7.4047 41.1478, -7.1414 41.0817)'))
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
  values ('Serra de Sintra', 'Mata encantada, Cabo da Roca e a estrada dos Capuchos', 'curada', 'publica', true, null, 'media', 'bom',
          40, 1, true, true, true, array['Palácio da Pena visto da estrada', 'Cabo da Roca, o ponto mais ocidental', 'Estrada dos Capuchos pela serra']::text[], now(), ST_GeogFromText('LINESTRING(-9.388 38.798, -9.4472 38.7992, -9.4985 38.7808, -9.4589 38.7381, -9.4322 38.784)'))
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
  values ('N247 — Costa de Cascais à Ericeira', 'O Atlântico sempre à esquerda, do Guincho às arribas da Ericeira', 'curada', 'publica', true, null, 'facil', 'bom',
          45, 1, true, true, true, array['Estrada do Guincho', 'Azenhas do Mar', 'Arribas da Ericeira']::text[], now(), ST_GeogFromText('LINESTRING(-9.4215 38.6979, -9.4727 38.73, -9.4614 38.8403, -9.4183 38.9625)'))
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
  values ('Serra da Estrela — Vale Glaciar (N338)', 'De Manteigas à Torre pelo vale do Zêzere', 'curada', 'publica', true, null, 'exigente', 'bom',
          55, 1, true, true, true, array['Vale glaciar do Zêzere', 'Covão d''Ametade', 'Pode fechar com neve no inverno']::text[], now(), ST_GeogFromText('LINESTRING(-7.5381 40.4017, -7.5869 40.3297, -7.6127 40.3217, -7.643 40.364, -7.7044 40.4213)'))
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
  values ('Gerês — Caniçada à Portela do Homem', 'Barragens, mata da Albergaria e a fronteira com a Galiza', 'curada', 'publica', true, null, 'media', 'bom',
          60, 1, true, true, true, array['Albufeira da Caniçada', 'Mata da Albergaria', 'Cascata da Portela do Homem']::text[], now(), ST_GeogFromText('LINESTRING(-8.4265 41.5454, -8.1917 41.6683, -8.1636 41.7277, -8.13 41.806)'))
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
  values ('Serra da Arrábida', 'Estrada da serra sobre o mar, até ao Cabo Espichel', 'curada', 'publica', true, null, 'media', 'bom',
          55, 1, true, true, true, array['Estrada de cumeada sobre o Portinho', 'Azeitão', 'Cabo Espichel']::text[], now(), ST_GeogFromText('LINESTRING(-8.8926 38.5244, -8.9786 38.4826, -9.0125 38.5197, -9.1011 38.4444, -9.2153 38.4153)'))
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
  values ('Serra do Caramulo (N230)', 'De Águeda ao Caramulo e descida até Tondela', 'curada', 'publica', true, null, 'media', 'bom',
          55, 1, true, true, true, array['Subida da N230', 'Museu do Caramulo', 'Vista do Caramulinho']::text[], now(), ST_GeogFromText('LINESTRING(-8.4452 40.5774, -8.1717 40.5683, -8.0806 40.5167)'))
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
  values ('Serra da Lousã', 'Aldeias do xisto e curvas pela serra até Castanheira de Pera e Góis', 'curada', 'publica', true, null, 'media', 'bom',
          70, 1, true, true, true, array['Castelo da Lousã', 'Alto do Trevim', 'N2 em Góis']::text[], now(), ST_GeogFromText('LINESTRING(-8.2475 40.1121, -8.2111 40.0071, -8.1106 40.1567)'))
  returning id
)
insert into route_stages (route_id, idx, start_name, end_name, start_country, end_country, start_point, end_point)
select r.id, s.* from r, (values
  (0, 'Lousã', 'Castanheira de Pera', 'PT', 'PT', ST_GeogFromText('POINT(-8.2475 40.1121)'), ST_GeogFromText('POINT(-8.2111 40.0071)')),
  (1, 'Castanheira de Pera', 'Góis', 'PT', 'PT', ST_GeogFromText('POINT(-8.2111 40.0071)'), ST_GeogFromText('POINT(-8.1106 40.1567)'))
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
  ('Casal de São Simão e Fragas de São Simão', 'miradouro', ST_GeogFromText('POINT(-8.3317 39.9083)'), 'PT', 'Aldeia do xisto com vista sobre as fragas e a ribeira de Alge.'),
  ('Senhora da Graça (Monte Farinha)', 'miradouro', ST_GeogFromText('POINT(-7.9137 41.416)'), 'PT', 'Subida mítica sobre Mondim de Basto, com o vale do Tâmega aos pés.'),
  ('Miradouro das Fisgas de Ermelo', 'miradouro', ST_GeogFromText('POINT(-7.8556 41.3728)'), 'PT', 'Cascatas do Olo na serra do Alvão.'),
  ('Miradouro de Santa Luzia', 'miradouro', ST_GeogFromText('POINT(-8.8343 41.702)'), 'PT', 'Viana do Castelo, a foz do Lima e o mar.'),
  ('Cabo da Roca', 'miradouro', ST_GeogFromText('POINT(-9.4989 38.7804)'), 'PT', 'O ponto mais ocidental da Europa continental.'),
  ('Covão d''Ametade', 'miradouro', ST_GeogFromText('POINT(-7.5869 40.3297)'), 'PT', 'Início do vale glaciar do Zêzere, na N338.'),
  ('Alto do Trevim', 'miradouro', ST_GeogFromText('POINT(-8.1922 40.0586)'), 'PT', 'O ponto mais alto da serra da Lousã.'),
  ('Caramulinho', 'miradouro', ST_GeogFromText('POINT(-8.1789 40.5747)'), 'PT', 'Topo da serra do Caramulo, vista até ao mar em dias limpos.'),
  ('Torre — ponto mais alto de Portugal continental', 'turistico', ST_GeogFromText('POINT(-7.6127 40.3217)'), 'PT', null),
  ('Aldeia histórica de Monsanto', 'turistico', ST_GeogFromText('POINT(-7.1149 40.0389)'), 'PT', null),
  ('Marco do Km 0 da N2', 'turistico', ST_GeogFromText('POINT(-7.4703 41.7412)'), 'PT', 'Início oficial da Estrada Nacional 2.'),
  ('Marco do Km 738 da N2', 'turistico', ST_GeogFromText('POINT(-7.9332 37.0215)'), 'PT', null),
  ('Mirador del Fito', 'miradouro', ST_GeogFromText('POINT(-5.2158 43.4553)'), 'ES', 'Picos da Europa e o Cantábrico no mesmo olhar.'),
  ('Teleférico de Fuente Dé', 'turistico', ST_GeogFromText('POINT(-4.8126 43.1458)'), 'ES', null),
  ('Lagos de Covadonga', 'turistico', ST_GeogFromText('POINT(-4.9853 43.2706)'), 'ES', null),
  ('Col du Pourtalet', 'miradouro', ST_GeogFromText('POINT(-0.4167 42.8058)'), 'FR', null);
