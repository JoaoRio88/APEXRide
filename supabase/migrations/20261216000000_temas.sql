-- =====================================================================
-- Temas das voltas da comunidade (para separar e filtrar na app).
-- Quem publica escolhe o tema; as voltas antigas ficam em "rotas".
-- =====================================================================

alter table routes add column if not exists theme text not null default 'rotas';
do $$ begin
  alter table routes add constraint routes_theme_check
    check (theme in ('miradouros', 'rotas', 'marginais', 'curvas', 'montanha'));
exception when duplicate_object then null;
end $$;
create index if not exists routes_theme_idx on routes (theme) where source = 'comunidade';

-- A vista ganha a coluna theme (no fim, para o "create or replace" ser aceite).
create or replace view v_community_routes with (security_invoker = true) as
select
  r.id,
  r.title,
  r.description,
  r.surface,
  r.distance_km,
  r.duration_min,
  r.countries,
  r.visibility,
  r.published_at,
  r.created_at,
  (r.author_id = auth.uid()) as is_mine,
  p.username as author,
  rt.avg_stars,
  coalesce(rt.ratings, 0) as ratings,
  (select count(*) from route_photos ph where ph.route_id = r.id) as photos,
  (ST_AsGeoJSON(ST_Simplify(r.geom::geometry, 0.0003), 5)::jsonb -> 'coordinates') as coords,
  (select count(*) from route_questions q where q.route_id = r.id and q.status = 'publicada') as questions,
  (select count(*) from route_questions q where q.route_id = r.id and q.status = 'pendente' and r.author_id = auth.uid()) as pending_questions,
  r.theme
from routes r
left join profiles p on p.id = r.author_id
left join lateral (
  select round(avg(x.stars)::numeric, 1) as avg_stars, count(*) as ratings
  from route_ratings x
  where x.route_id = r.id
) rt on true
where r.source = 'comunidade'
  and r.geom is not null
  and (r.visibility = 'publica' or r.author_id = auth.uid());
