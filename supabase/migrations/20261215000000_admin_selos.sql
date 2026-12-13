-- =====================================================================
-- Painel de administração e estatísticas para os selos.
--  * app_admins: quem tem acesso ao painel. Só se gere no editor SQL
--    (sem grants de escrita), e cada um só consegue ver a sua linha.
--  * am_i_admin(): a app pergunta se mostra o botão do painel.
--  * admin_stats(): números agregados (nunca dados pessoais) para o painel.
--  * my_stats(): as métricas do próprio motard que dão os selos e o nível.
-- =====================================================================

create table if not exists app_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table app_admins enable row level security;
drop policy if exists "ver o próprio registo de admin" on app_admins;
create policy "ver o próprio registo de admin" on app_admins for select using (user_id = auth.uid());
revoke all on app_admins from anon, authenticated;
grant select on app_admins to authenticated;

create or replace function am_i_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from app_admins where user_id = auth.uid());
$$;
revoke all on function am_i_admin() from public, anon;
grant execute on function am_i_admin() to authenticated;

-- Métricas do próprio motard (contam para os selos e para o nível).
create or replace function my_stats() returns jsonb
language sql stable security definer set search_path = public as $$
  with mine as (
    select * from routes where author_id = auth.uid() and source = 'comunidade'
  )
  select jsonb_build_object(
    'rides', (select count(*) from mine),
    'public_rides', (select count(*) from mine where visibility = 'publica'),
    'km', coalesce((select round(sum(distance_km)) from mine), 0),
    'longest_ride', coalesce((select round(max(distance_km)) from mine), 0),
    'countries', (select count(distinct c) from mine, unnest(countries) c),
    'questions_asked', (select count(*) from route_questions where author_id = auth.uid()),
    'answers_given', (
      select count(*) from route_questions q join routes r on r.id = q.route_id
      where r.author_id = auth.uid() and q.answer is not null and q.status = 'publicada'
    ),
    'ratings_given', (select count(*) from route_ratings where user_id = auth.uid()),
    'trips_done', (select count(*) from trips where user_id = auth.uid() and status = 'concluida')
  )
  where auth.uid() is not null;
$$;
revoke all on function my_stats() from public, anon;
grant execute on function my_stats() to authenticated;

-- Painel: só agregados. Recusa quem não é admin.
create or replace function admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  result jsonb;
begin
  if not exists (select 1 from app_admins where user_id = auth.uid()) then
    raise exception 'Sem acesso ao painel.' using errcode = '42501';
  end if;

  with weeks as (
    select generate_series(date_trunc('week', now()) - interval '11 weeks', date_trunc('week', now()), interval '1 week') as wk
  ),
  community as (
    select * from routes where source = 'comunidade'
  )
  select jsonb_build_object(
    'generated_at', now(),
    'users', (select count(*) from profiles),
    'users_7d', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'users_30d', (select count(*) from profiles where created_at > now() - interval '30 days'),
    'active_30d', (
      select count(distinct uid) from (
        select author_id uid from routes where created_at > now() - interval '30 days'
        union select author_id from route_questions where created_at > now() - interval '30 days'
        union select user_id from route_ratings where created_at > now() - interval '30 days'
        union select user_id from trips where created_at > now() - interval '30 days'
      ) a where uid is not null
    ),
    'rides', (select count(*) from community),
    'rides_public', (select count(*) from community where visibility = 'publica'),
    'km', coalesce((select round(sum(distance_km)) from community), 0),
    'questions', (select count(*) from route_questions),
    'answers', (select count(*) from route_questions where answer is not null),
    'ratings', (select count(*) from route_ratings),
    'trips', (select count(*) from trips),
    'trips_done', (select count(*) from trips where status = 'concluida'),
    'bikes', (select count(*) from motorcycles),
    'weekly', (
      select jsonb_agg(jsonb_build_object(
        'week', to_char(w.wk, 'YYYY-MM-DD'),
        'users', (select count(*) from profiles p where p.created_at >= w.wk and p.created_at < w.wk + interval '1 week'),
        'rides', (select count(*) from community c where c.created_at >= w.wk and c.created_at < w.wk + interval '1 week')
      ) order by w.wk)
      from weeks w
    ),
    'top_routes', coalesce((
      select jsonb_agg(t) from (
        select r.title, round(r.distance_km) as km,
               count(rr.user_id) as ratings, round(avg(rr.stars)::numeric, 1) as stars
        from routes r join route_ratings rr on rr.route_id = r.id
        where r.visibility = 'publica'
        group by r.id
        order by count(rr.user_id) desc, avg(rr.stars) desc
        limit 5
      ) t
    ), '[]'::jsonb)
  ) into result;
  return result;
end $$;
revoke all on function admin_stats() from public, anon;
grant execute on function admin_stats() to authenticated;
