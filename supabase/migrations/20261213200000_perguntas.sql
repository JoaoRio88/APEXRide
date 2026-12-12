-- =====================================================================
-- Perguntas sobre voltas da comunidade, moderadas por quem publicou.
-- Uma pergunta nasce "pendente" e só fica visível a todos quando o autor
-- da volta a aprova (com ou sem resposta). Quem perguntou vê sempre a sua.
-- =====================================================================

do $$ begin
  create type question_status as enum ('pendente', 'publicada', 'rejeitada');
exception when duplicate_object then null;
end $$;

create table if not exists route_questions (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references routes (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 5 and 500),
  status question_status not null default 'pendente',
  answer text check (answer is null or char_length(btrim(answer)) between 1 and 1000),
  answered_at timestamptz,
  moderated_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists route_questions_route_idx on route_questions (route_id, status, created_at desc);
create index if not exists route_questions_author_idx on route_questions (author_id, created_at desc);
alter table route_questions enable row level security;

-- Ver: publicadas de voltas públicas; as próprias; e todas as das minhas voltas (para moderar).
drop policy if exists "ver perguntas" on route_questions;
create policy "ver perguntas" on route_questions for select using (
  author_id = auth.uid()
  or exists (select 1 from routes r where r.id = route_id and r.author_id = auth.uid())
  or (status = 'publicada' and exists (select 1 from routes r where r.id = route_id and r.visibility = 'publica'))
);

-- Perguntar: em voltas públicas de outros, sempre como pendente e sem resposta.
drop policy if exists "perguntar" on route_questions;
create policy "perguntar" on route_questions for insert with check (
  author_id = auth.uid()
  and status = 'pendente'
  and answer is null and answered_at is null and moderated_at is null
  and exists (
    select 1 from routes r
    where r.id = route_id and r.visibility = 'publica' and r.source = 'comunidade' and r.author_id <> auth.uid()
  )
);

-- Apagar a própria pergunta (o autor da volta pode apagar qualquer uma das suas voltas).
drop policy if exists "apagar perguntas" on route_questions;
create policy "apagar perguntas" on route_questions for delete using (
  author_id = auth.uid()
  or exists (select 1 from routes r where r.id = route_id and r.author_id = auth.uid())
);
-- Sem política de update: a moderação faz-se só por moderate_question().

grant select, insert, delete on route_questions to authenticated;
grant select on route_questions to anon;

-- Antispam: no máximo 3 pendentes por pessoa e volta, e 20 perguntas por dia.
create or replace function route_questions_limits() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from route_questions
      where author_id = new.author_id and route_id = new.route_id and status = 'pendente') >= 3 then
    raise exception 'Já tens 3 perguntas à espera de resposta nesta volta.';
  end if;
  if (select count(*) from route_questions
      where author_id = new.author_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'Limite de perguntas por dia atingido.';
  end if;
  new.body := btrim(new.body);
  return new;
end $$;

drop trigger if exists route_questions_limits on route_questions;
create trigger route_questions_limits before insert on route_questions
for each row execute function route_questions_limits();

-- Moderar: só o autor da volta. Aprovar (com resposta opcional) ou rejeitar.
-- Pode voltar a chamar para editar a resposta de uma pergunta já publicada.
create or replace function moderate_question(p_question_id uuid, p_publish boolean, p_answer text default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_owner uuid;
begin
  select r.author_id into v_owner
  from route_questions q join routes r on r.id = q.route_id
  where q.id = p_question_id;

  if v_owner is null or v_owner <> auth.uid() then
    raise exception 'Só quem publicou a volta pode moderar as perguntas.';
  end if;

  update route_questions
  set status = case when p_publish then 'publicada'::question_status else 'rejeitada'::question_status end,
      answer = nullif(btrim(coalesce(p_answer, '')), ''),
      answered_at = case when nullif(btrim(coalesce(p_answer, '')), '') is null then null else now() end,
      moderated_at = now()
  where id = p_question_id;
end $$;

revoke all on function moderate_question(uuid, boolean, text) from public, anon;
grant execute on function moderate_question(uuid, boolean, text) to authenticated;

-- Perguntas pendentes nas minhas voltas (para o aviso no Perfil/Comunidade).
create or replace function my_pending_questions() returns integer
language sql stable security invoker set search_path = public as $$
  select count(*)::integer
  from route_questions q join routes r on r.id = q.route_id
  where r.author_id = auth.uid() and q.status = 'pendente';
$$;
grant execute on function my_pending_questions() to authenticated;

-- Lista com o nome de quem perguntou (o RLS de route_questions aplica-se).
create or replace view v_route_questions with (security_invoker = true) as
select q.id, q.route_id, q.body, q.status, q.answer, q.answered_at, q.created_at,
       p.username as author, (q.author_id = auth.uid()) as is_mine,
       (r.author_id = auth.uid()) as i_moderate
from route_questions q
join routes r on r.id = q.route_id
left join profiles p on p.id = q.author_id;
grant select on v_route_questions to anon, authenticated;

-- Avisos push (Expo): ao autor da volta quando chega uma pergunta;
-- a quem perguntou quando é publicada/respondida.
create or replace function push_route_question() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_to uuid;
  v_title text;
  v_body text;
  v_route text;
  v_messages jsonb;
begin
  select r.title into v_route from routes r where r.id = new.route_id;

  if tg_op = 'INSERT' then
    select r.author_id into v_to from routes r where r.id = new.route_id;
    v_title := 'Nova pergunta · ' || v_route;
    v_body := left(new.body, 140);
  elsif new.status = 'publicada' and (old.status is distinct from new.status or old.answer is distinct from new.answer) then
    v_to := new.author_id;
    v_title := 'Resposta · ' || v_route;
    v_body := coalesce(left(new.answer, 140), 'A tua pergunta foi publicada.');
  else
    return new;
  end if;

  select jsonb_agg(jsonb_build_object(
           'to', pt.token, 'title', v_title, 'body', v_body, 'sound', 'default',
           'data', jsonb_build_object('url', '/volta/' || new.route_id, 'route_id', new.route_id, 'question_id', new.id)))
    into v_messages
  from push_tokens pt where pt.user_id = v_to;

  if v_messages is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_messages,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json')
    );
  end if;
  return new;
end $$;

drop trigger if exists route_questions_push on route_questions;
create trigger route_questions_push after insert or update on route_questions
for each row execute function push_route_question();

-- Contagens de perguntas na lista da comunidade (colunas novas no fim da vista).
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
  (select count(*) from route_questions q where q.route_id = r.id and q.status = 'pendente' and r.author_id = auth.uid()) as pending_questions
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
