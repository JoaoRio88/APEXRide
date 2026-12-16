-- =====================================================================
-- Qualidade das voltas da comunidade: filtrar idas ao supermercado e
-- gravações cortadas sem o admin ter de rever tudo à mão.
--
--  1. Regras mínimas e pontuação (0–100) calculadas na app ao gravar
--     (src/services/recording/quality.ts). O servidor volta a aplicar os
--     limites no trigger `routes_quality_gate`:
--       * não cumpre as regras ou nota < 30  → fica privada (só no perfil);
--       * nota 30–49                          → privada e em revisão (fila do admin);
--       * nota ≥ 50                           → pública, "por validar".
--       * sem nota (gravada antes do filtro)  → privada e em revisão.
--  2. "Por validar" passa a "validada" com 3 ou mais avaliações e média ≥ 3,5.
--     Com 3 ou mais avaliações e média < 2,5 sai do mapa e vai para a fila.
--  3. Denúncias: 3 denúncias (5 se já estiver validada) tiram a volta do mapa
--     e põem-na na fila do admin. O admin mantém-na ou rejeita-a.
--
-- Estados (review_status):
--   null          volta privada que nunca pediu para ser pública
--   por_validar   pública, à espera de avaliações
--   validada      pública e confirmada (pela comunidade ou pelo admin)
--   em_revisao    pediu para ser pública, mas a nota é intermédia ou as avaliações são más
--   denunciada    escondida por denúncias, à espera do admin
--   rejeitada     o admin decidiu que não vai para a comunidade (continua no perfil do autor)
--
-- Uma volta só é vista pelos outros com visibility = 'publica'; o trigger
-- garante que isso só acontece em por_validar/validada, por isso o RLS que
-- já existe (rotas, etapas, fotos, perguntas) continua certo. Idempotente.
-- =====================================================================

alter table routes add column if not exists quality_score smallint;
alter table routes add column if not exists quality jsonb;
alter table routes add column if not exists review_status text;
alter table routes add column if not exists review_note text;
alter table routes add column if not exists reviewed_at timestamptz;
do $$ begin
  alter table routes add constraint routes_review_status_check
    check (review_status in ('por_validar', 'validada', 'em_revisao', 'denunciada', 'rejeitada'));
exception when duplicate_object then null;
end $$;
do $$ begin
  alter table routes add constraint routes_quality_score_check check (quality_score between 0 and 100);
exception when duplicate_object then null;
end $$;
create index if not exists routes_review_idx on routes (review_status, created_at desc) where source = 'comunidade';

-- As voltas públicas que já existiam ficam validadas (antes de criar o trigger).
update routes set review_status = 'validada', reviewed_at = now()
where source = 'comunidade' and visibility = 'publica' and review_status is null;

-- ---------------------------------------------------------------------
-- Barreira no servidor
-- ---------------------------------------------------------------------
-- As funções de moderação (admin, avaliações, denúncias) ligam a flag
-- `apex.moderacao` na transação e passam por cima das regras do autor.
create or replace function routes_quality_gate() returns trigger
language plpgsql set search_path = public as $$
declare
  sistema boolean := coalesce(current_setting('apex.moderacao', true), '') = 'on';
  km_real numeric;
  cumpre boolean;
begin
  if new.source <> 'comunidade' or sistema then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    -- O autor não mexe na nota, no estado de revisão nem no traçado.
    new.quality_score := old.quality_score;
    new.quality := old.quality;
    new.review_status := old.review_status;
    new.review_note := old.review_note;
    new.reviewed_at := old.reviewed_at;
    new.geom := old.geom;
    new.distance_km := old.distance_km;
    new.duration_min := old.duration_min;
  else
    new.review_status := null;
    new.review_note := null;
    new.reviewed_at := null;
  end if;

  if new.visibility <> 'publica' then
    return new;
  end if;
  -- Já era pública: é só uma edição (título, notas…).
  if tg_op = 'UPDATE' and old.visibility = 'publica' then
    return new;
  end if;
  -- Validada antes: pode voltar a ser pública.
  if new.review_status = 'validada' then
    new.published_at := coalesce(new.published_at, now());
    return new;
  end if;
  -- Escondida, em revisão ou rejeitada: só o admin a pode publicar.
  if new.review_status in ('em_revisao', 'denunciada', 'rejeitada') then
    new.visibility := 'privada';
    new.published_at := null;
    return new;
  end if;

  -- Regras mínimas (iguais às da app). O traçado guardado já perdeu 1 km nas pontas.
  km_real := coalesce(ST_Length(new.geom) / 1000.0, 0);
  cumpre := coalesce(new.distance_km, 0) >= 15
        and km_real >= 13
        and coalesce(new.duration_min, 0) >= 15
        and coalesce((new.quality ->> 'minimumsOk')::boolean, false);

  if new.quality_score is null then
    -- Voltas gravadas antes deste filtro (sem nota): o admin decide.
    new.visibility := 'privada';
    new.published_at := null;
    new.review_status := 'em_revisao';
    new.review_note := 'Gravada antes do filtro de qualidade';
  elsif not cumpre or new.quality_score < 30 then
    new.visibility := 'privada';
    new.published_at := null;
  elsif new.quality_score < 50 then
    new.visibility := 'privada';
    new.published_at := null;
    new.review_status := 'em_revisao';
  else
    new.review_status := 'por_validar';
    new.published_at := coalesce(new.published_at, now());
  end if;
  return new;
end $$;

drop trigger if exists routes_quality_gate on routes;
create trigger routes_quality_gate before insert or update on routes
  for each row execute function routes_quality_gate();

-- ---------------------------------------------------------------------
-- Avaliações → validar ou mandar para revisão
-- ---------------------------------------------------------------------
create or replace function route_ratings_review() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  rid uuid := coalesce(new.route_id, old.route_id);
  n integer;
  media numeric;
begin
  select count(*), avg(stars) into n, media from route_ratings where route_id = rid;
  if n < 3 then
    return null;
  end if;
  perform set_config('apex.moderacao', 'on', true);
  if media >= 3.5 then
    update routes set review_status = 'validada', reviewed_at = now()
    where id = rid and source = 'comunidade' and review_status = 'por_validar';
  elsif media < 2.5 then
    update routes set review_status = 'em_revisao', visibility = 'privada', published_at = null,
                      review_note = 'Avaliações baixas'
    where id = rid and source = 'comunidade' and review_status = 'por_validar';
  end if;
  perform set_config('apex.moderacao', '', true);
  return null;
end $$;

drop trigger if exists route_ratings_review on route_ratings;
create trigger route_ratings_review after insert or update of stars on route_ratings
  for each row execute function route_ratings_review();

-- ---------------------------------------------------------------------
-- Denúncias
-- ---------------------------------------------------------------------
create table if not exists route_reports (
  route_id uuid not null references routes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  reason text not null check (reason in ('sem_interesse', 'mal_gravada', 'perigosa', 'outro')),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  primary key (route_id, user_id)
);
create index if not exists route_reports_open_idx on route_reports (route_id) where resolved_at is null;

alter table route_reports enable row level security;
drop policy if exists "ver as minhas denúncias" on route_reports;
create policy "ver as minhas denúncias" on route_reports for select using (user_id = auth.uid());
drop policy if exists "denunciar" on route_reports;
create policy "denunciar" on route_reports for insert with check (
  user_id = auth.uid()
  and resolved_at is null
  and exists (select 1 from routes r where r.id = route_id and r.source = 'comunidade'
              and r.visibility = 'publica' and r.author_id is distinct from auth.uid())
);
revoke all on route_reports from anon, authenticated;
grant select, insert on route_reports to authenticated;

create or replace function route_reports_hide() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  abertas integer;
  estado text;
begin
  select review_status into estado from routes where id = new.route_id;
  select count(*) into abertas from route_reports where route_id = new.route_id and resolved_at is null;
  if abertas >= (case when estado = 'validada' then 5 else 3 end) then
    perform set_config('apex.moderacao', 'on', true);
    update routes set review_status = 'denunciada', visibility = 'privada', published_at = null,
                      review_note = 'Escondida por denúncias'
    where id = new.route_id and source = 'comunidade' and visibility = 'publica';
    perform set_config('apex.moderacao', '', true);
  end if;
  return null;
end $$;

drop trigger if exists route_reports_hide on route_reports;
create trigger route_reports_hide after insert on route_reports
  for each row execute function route_reports_hide();

-- ---------------------------------------------------------------------
-- Vista da comunidade: ganha o estado e a nota (no fim, para o replace ser aceite).
-- ---------------------------------------------------------------------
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
  r.theme,
  r.review_status,
  r.quality_score,
  case when r.author_id = auth.uid() then r.review_note end as review_note,
  exists (select 1 from route_reports x where x.route_id = r.id and x.user_id = auth.uid()) as reported_by_me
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

-- ---------------------------------------------------------------------
-- Painel de admin: fila de revisão e decisão
-- ---------------------------------------------------------------------
create or replace function admin_review_queue() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  result jsonb;
begin
  if not exists (select 1 from app_admins where user_id = auth.uid()) then
    raise exception 'Sem acesso ao painel.' using errcode = '42501';
  end if;
  select coalesce(jsonb_agg(q order by q.prioridade, q.created_at), '[]'::jsonb) into result
  from (
    select
      r.id, r.title, r.description, r.distance_km, r.duration_min, r.theme, r.created_at,
      r.review_status, r.review_note, r.quality_score, r.quality,
      p.username as author,
      case r.review_status when 'denunciada' then 0 else 1 end as prioridade,
      (select count(*) from route_reports x where x.route_id = r.id and x.resolved_at is null) as reports,
      (select jsonb_object_agg(reason, n) from (
         select reason, count(*) n from route_reports x where x.route_id = r.id and x.resolved_at is null group by reason
       ) m) as report_reasons,
      (select round(avg(stars)::numeric, 1) from route_ratings x where x.route_id = r.id) as avg_stars,
      (select count(*) from route_ratings x where x.route_id = r.id) as ratings,
      (ST_AsGeoJSON(ST_Simplify(r.geom::geometry, 0.0005), 5)::jsonb -> 'coordinates') as coords
    from routes r
    left join profiles p on p.id = r.author_id
    where r.source = 'comunidade' and r.review_status in ('em_revisao', 'denunciada')
    limit 100
  ) q;
  return result;
end $$;
revoke all on function admin_review_queue() from public, anon;
grant execute on function admin_review_queue() to authenticated;

-- Aprovar: fica pública e validada. Rejeitar: volta ao perfil do autor e não pode ser republicada.
create or replace function admin_review_route(p_route_id uuid, p_approve boolean, p_note text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from app_admins where user_id = auth.uid()) then
    raise exception 'Sem acesso ao painel.' using errcode = '42501';
  end if;
  perform set_config('apex.moderacao', 'on', true);
  if p_approve then
    update routes set visibility = 'publica', published_at = coalesce(published_at, now()),
                      review_status = 'validada', review_note = p_note, reviewed_at = now()
    where id = p_route_id and source = 'comunidade';
  else
    update routes set visibility = 'privada', published_at = null,
                      review_status = 'rejeitada', review_note = coalesce(p_note, 'Não cumpre as regras da comunidade'),
                      reviewed_at = now()
    where id = p_route_id and source = 'comunidade';
  end if;
  update route_reports set resolved_at = now() where route_id = p_route_id and resolved_at is null;
  perform set_config('apex.moderacao', '', true);
end $$;
revoke all on function admin_review_route(uuid, boolean, text) from public, anon;
grant execute on function admin_review_route(uuid, boolean, text) to authenticated;
