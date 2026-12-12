-- =====================================================================
-- Comunidade: voltas gravadas na app e partilhadas.
-- As rotas gravadas vão para `routes` com source = 'comunidade'.
-- Públicas: visíveis para todos. Privadas: só para o autor (RLS de `routes`).
-- =====================================================================

-- Uma volta gravada tem de ter traçado e um título curto.
alter table routes drop constraint if exists community_route_shape;
alter table routes add constraint community_route_shape
  check (source <> 'comunidade' or (geom is not null and char_length(title) between 3 and 80));

-- Lista da comunidade + as voltas do próprio utilizador.
-- security_invoker: aplica o RLS de quem pergunta (as privadas dos outros não aparecem).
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
  -- Traçado simplificado (~30 m) para miniaturas e mapa; o GPX completo fica no Storage.
  (ST_AsGeoJSON(ST_Simplify(r.geom::geometry, 0.0003), 5)::jsonb -> 'coordinates') as coords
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

grant select on v_community_routes to anon, authenticated;

-- A minha classificação de uma rota (para pré-selecionar as estrelas).
create or replace function my_route_rating(p_route_id uuid) returns smallint
language sql stable security invoker set search_path = public as $$
  select stars from route_ratings where route_id = p_route_id and user_id = auth.uid();
$$;
grant execute on function my_route_rating(uuid) to authenticated;

-- Não se classifica a própria rota.
drop policy if exists "classificar" on route_ratings;
create policy "classificar" on route_ratings for all
  using (user_id = auth.uid())
  with check (
    user_id = auth.uid()
    and not exists (select 1 from routes r where r.id = route_id and r.author_id = auth.uid())
  );
