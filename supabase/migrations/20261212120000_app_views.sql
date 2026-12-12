-- Vistas e ajustes para a app ler dados sem depender da serialização de geography no PostgREST.

alter table routes add column if not exists tagline text;
alter table routes add column if not exists highlights text[] not null default '{}';
alter table route_stages add column if not exists start_country char(2) references countries (code);
alter table route_stages add column if not exists end_country char(2) references countries (code);

-- Um contacto de confiança ativo por utilizador.
create unique index if not exists safety_contacts_one_active on safety_contacts (user_id) where active;

-- Rotas míticas com etapas em JSON (coordenadas [lon, lat]).
-- security_invoker: a vista respeita as políticas RLS de quem consulta.
create or replace view v_mythic_routes with (security_invoker = true) as
select
  r.id,
  r.title,
  r.tagline,
  r.description,
  r.countries,
  r.distance_km,
  r.suggested_days,
  r.difficulty,
  r.surface,
  r.badge_id,
  r.highlights,
  coalesce(
    (select json_agg(json_build_object(
              'idx', s.idx,
              'start_name', s.start_name,
              'end_name', s.end_name,
              'start_country', s.start_country,
              'end_country', s.end_country,
              'start', json_build_array(ST_X(s.start_point::geometry), ST_Y(s.start_point::geometry)),
              'end', json_build_array(ST_X(s.end_point::geometry), ST_Y(s.end_point::geometry))
            ) order by s.idx)
     from route_stages s where s.route_id = r.id),
    '[]'::json
  ) as stages
from routes r
where r.is_mythic;

-- Regulamentação com dados do país, pronta para o banner de fronteira.
create or replace view v_country_regulations with (security_invoker = true) as
select cr.*, c.name_pt as country_name, c.emergency_number
from country_regulations cr
join countries c on c.code = cr.country_code;

grant select on v_mythic_routes, v_country_regulations to anon, authenticated;
