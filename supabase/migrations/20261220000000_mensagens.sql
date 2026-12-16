-- =====================================================================
-- Perfis públicos e mensagens privadas entre motards.
--
--  * profiles.allow_messages: cada um decide se aceita mensagens de quem
--    não conhece (desligado por defeito). Quem já nos escreveu pode
--    sempre receber resposta, mesmo com a opção desligada.
--  * direct_messages: as mensagens. Só as lêem quem enviou e quem recebeu.
--    Não se escreve diretamente na tabela: o envio passa por send_message(),
--    que confirma a permissão, os bloqueios e um limite contra spam.
--  * user_blocks: quem bloqueamos deixa de nos poder escrever e a conversa
--    desaparece da lista dos dois lados.
--  * user_reports: denúncias de motards (só o admin as lê).
--  * rider_profile(): o perfil público (nome, foto, mota, números).
--  * search_riders(): pesquisa por nome ou @utilizador.
--  * Aviso push (Expo) a quem recebe, como nas perguntas das voltas.
-- Idempotente: pode correr mais de uma vez no SQL Editor.
-- =====================================================================

alter table profiles add column if not exists allow_messages boolean not null default false;

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table if not exists direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references profiles (id) on delete cascade,
  recipient_id uuid not null references profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender_id <> recipient_id)
);
create index if not exists direct_messages_recipient_idx on direct_messages (recipient_id, created_at desc);
create index if not exists direct_messages_sender_idx on direct_messages (sender_id, created_at desc);
create index if not exists direct_messages_unread_idx on direct_messages (recipient_id) where read_at is null;

create table if not exists user_blocks (
  blocker_id uuid not null references profiles (id) on delete cascade,
  blocked_id uuid not null references profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists user_blocks_blocked_idx on user_blocks (blocked_id);

create table if not exists user_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references profiles (id) on delete cascade,
  reported_id uuid not null references profiles (id) on delete cascade,
  reason text not null check (reason in ('spam', 'ofensivo', 'assedio', 'outro')),
  note text check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  check (reporter_id <> reported_id)
);
create unique index if not exists user_reports_once on user_reports (reporter_id, reported_id);

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table direct_messages enable row level security;
alter table user_blocks enable row level security;
alter table user_reports enable row level security;

drop policy if exists "mensagens: quem enviou ou recebeu" on direct_messages;
create policy "mensagens: quem enviou ou recebeu" on direct_messages for select to authenticated
  using (auth.uid() in (sender_id, recipient_id));

drop policy if exists "bloqueios: os próprios" on user_blocks;
create policy "bloqueios: os próprios" on user_blocks for all to authenticated
  using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

drop policy if exists "denúncias: criar as próprias" on user_reports;
create policy "denúncias: criar as próprias" on user_reports for insert to authenticated
  with check (reporter_id = auth.uid());
drop policy if exists "denúncias: admin lê" on user_reports;
create policy "denúncias: admin lê" on user_reports for select to authenticated
  using (exists (select 1 from app_admins a where a.user_id = auth.uid()));

-- Mensagens: só leitura direta (o envio e o "lido" passam pelas funções abaixo).
revoke all on direct_messages from anon, authenticated;
grant select on direct_messages to authenticated;
revoke all on user_blocks from anon;
grant select, insert, delete on user_blocks to authenticated;
revoke all on user_reports from anon;
grant select, insert on user_reports to authenticated;

-- Só o próprio muda a opção de mensagens (o "editar o próprio perfil" já o garante).

-- ---------------------------------------------------------------------
-- Funções
-- ---------------------------------------------------------------------

-- Há bloqueio entre os dois (em qualquer sentido)?
create or replace function riders_blocked(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from user_blocks
    where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a)
  );
$$;
revoke all on function riders_blocked(uuid, uuid) from public, anon, authenticated;

-- Posso escrever a esta pessoa? (aceita mensagens, ou já me escreveu, e ninguém bloqueou)
create or replace function can_message(p_to uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null
     and p_to <> auth.uid()
     and not riders_blocked(auth.uid(), p_to)
     and (
       coalesce((select allow_messages from profiles where id = p_to), false)
       or exists (select 1 from direct_messages where sender_id = p_to and recipient_id = auth.uid())
     );
$$;
revoke all on function can_message(uuid) from public, anon;
grant execute on function can_message(uuid) to authenticated;

create or replace function send_message(p_to uuid, p_body text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_body text := btrim(p_body);
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'sessão necessária'; end if;
  if coalesce(v_body, '') = '' then raise exception 'mensagem vazia'; end if;
  if char_length(v_body) > 1000 then raise exception 'mensagem demasiado longa (máx. 1000 caracteres)'; end if;
  if not can_message(p_to) then
    raise exception 'este motard não aceita mensagens' using errcode = 'P0001';
  end if;
  -- Limite contra spam: 30 mensagens em 10 minutos e 10 conversas novas por dia.
  if (select count(*) from direct_messages where sender_id = auth.uid() and created_at > now() - interval '10 minutes') >= 30 then
    raise exception 'estás a enviar muitas mensagens seguidas; espera um pouco';
  end if;
  if not exists (
       select 1 from direct_messages
       where (sender_id = auth.uid() and recipient_id = p_to) or (sender_id = p_to and recipient_id = auth.uid())
     )
     and (select count(distinct recipient_id) from direct_messages
          where sender_id = auth.uid() and created_at > now() - interval '1 day'
            and recipient_id not in (select d.sender_id from direct_messages d where d.recipient_id = auth.uid())) >= 10 then
    raise exception 'já começaste muitas conversas hoje; tenta amanhã';
  end if;
  insert into direct_messages (sender_id, recipient_id, body) values (auth.uid(), p_to, v_body)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function send_message(uuid, text) from public, anon;
grant execute on function send_message(uuid, text) to authenticated;

-- Marca como lidas as mensagens recebidas dessa pessoa.
create or replace function mark_messages_read(p_from uuid) returns void
language sql security definer set search_path = public as $$
  update direct_messages set read_at = now()
  where recipient_id = auth.uid() and sender_id = p_from and read_at is null;
$$;
revoke all on function mark_messages_read(uuid) from public, anon;
grant execute on function mark_messages_read(uuid) to authenticated;

-- Conversas: a última mensagem com cada pessoa e quantas faltam ler (sem bloqueados).
create or replace function my_conversations() returns table (
  other_id uuid,
  username text,
  display_name text,
  avatar_url text,
  last_body text,
  last_at timestamptz,
  last_from_me boolean,
  unread bigint
)
language sql stable security definer set search_path = public as $$
  with mine as (
    select case when sender_id = auth.uid() then recipient_id else sender_id end as other_id, *
    from direct_messages
    where auth.uid() in (sender_id, recipient_id)
  ),
  last as (
    select distinct on (other_id) other_id, body, created_at, sender_id = auth.uid() as from_me
    from mine order by other_id, created_at desc
  )
  select l.other_id, p.username, p.display_name, p.avatar_url, l.body, l.created_at, l.from_me,
         (select count(*) from mine m where m.other_id = l.other_id and m.recipient_id = auth.uid() and m.read_at is null)
  from last l
  join profiles p on p.id = l.other_id
  where not riders_blocked(auth.uid(), l.other_id)
  order by l.created_at desc;
$$;
revoke all on function my_conversations() from public, anon;
grant execute on function my_conversations() to authenticated;

-- Total por ler (para o sino), sem contar quem está bloqueado.
create or replace function my_unread_messages() returns bigint
language sql stable security definer set search_path = public as $$
  select count(*) from direct_messages d
  where d.recipient_id = auth.uid() and d.read_at is null
    and not riders_blocked(auth.uid(), d.sender_id);
$$;
revoke all on function my_unread_messages() from public, anon;
grant execute on function my_unread_messages() to authenticated;

-- Perfil público de um motard (por @utilizador). Nunca devolve email nem km da mota.
create or replace function rider_profile(p_username text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'display_name', p.display_name,
    'avatar_url', p.avatar_url,
    'home_country', p.home_country,
    'member_since', p.created_at,
    'reputation_level', p.reputation_level,
    'bike', (select jsonb_build_object('brand', b.name, 'model', m.model, 'year', m.year, 'photo_url', m.photo_url)
             from motorcycles m join brands b on b.id = m.brand_id
             where m.owner_id = p.id and m.is_primary),
    'public_rides', (select count(*) from routes r where r.author_id = p.id and r.source = 'comunidade' and r.visibility = 'publica'),
    'public_km', coalesce((select round(sum(r.distance_km)) from routes r where r.author_id = p.id and r.source = 'comunidade' and r.visibility = 'publica'), 0),
    'is_me', p.id = auth.uid(),
    'allow_messages', p.allow_messages,
    'can_message', can_message(p.id),
    'blocked_by_me', exists (select 1 from user_blocks x where x.blocker_id = auth.uid() and x.blocked_id = p.id),
    'reported_by_me', exists (select 1 from user_reports x where x.reporter_id = auth.uid() and x.reported_id = p.id)
  )
  from profiles p
  where p.username = lower(btrim(p_username, ' @'));
$$;
grant execute on function rider_profile(text) to anon, authenticated;

-- Pesquisa de motards por nome ou @utilizador (máx. 20, os com mais voltas primeiro).
create or replace function search_riders(p_query text) returns table (
  id uuid, username text, display_name text, avatar_url text, public_rides bigint
)
language sql stable security definer set search_path = public as $$
  with q as (select lower(btrim(p_query, ' @')) as t)
  select p.id, p.username, p.display_name, p.avatar_url,
         (select count(*) from routes r where r.author_id = p.id and r.source = 'comunidade' and r.visibility = 'publica')
  from profiles p, q
  where char_length(q.t) >= 2
    and (p.username like '%' || replace(replace(q.t, '%', ''), '_', '\_') || '%'
         or lower(coalesce(p.display_name, '')) like '%' || replace(replace(q.t, '%', ''), '_', '\_') || '%')
    and (auth.uid() is null or not riders_blocked(auth.uid(), p.id))
  order by 5 desc, p.username
  limit 20;
$$;
grant execute on function search_riders(text) to anon, authenticated;

-- A minha opção de mensagens.
create or replace function set_allow_messages(p_allow boolean) returns void
language sql security definer set search_path = public as $$
  update profiles set allow_messages = p_allow where id = auth.uid();
$$;
revoke all on function set_allow_messages(boolean) from public, anon;
grant execute on function set_allow_messages(boolean) to authenticated;

-- Quem bloqueei (para poder desbloquear no perfil).
create or replace function my_blocked_riders() returns table (id uuid, username text, display_name text, avatar_url text)
language sql stable security definer set search_path = public as $$
  select p.id, p.username, p.display_name, p.avatar_url
  from user_blocks b join profiles p on p.id = b.blocked_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;
revoke all on function my_blocked_riders() from public, anon;
grant execute on function my_blocked_riders() to authenticated;

-- Denúncias de motards para o painel de admin (as mais recentes primeiro).
create or replace function admin_user_reports() returns table (
  reported_username text, reason text, note text, created_at timestamptz, total bigint
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from app_admins where user_id = auth.uid()) then raise exception 'Sem acesso'; end if;
  return query
    select p.username, r.reason, r.note, r.created_at,
           count(*) over (partition by r.reported_id)
    from user_reports r join profiles p on p.id = r.reported_id
    order by r.created_at desc
    limit 100;
end $$;
revoke all on function admin_user_reports() from public, anon;
grant execute on function admin_user_reports() to authenticated;

-- ---------------------------------------------------------------------
-- Aviso push a quem recebe (Expo Push via pg_net, como nas perguntas).
-- ---------------------------------------------------------------------
create or replace function push_direct_message() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_from text;
  v_messages jsonb;
begin
  select coalesce(display_name, '@' || username) into v_from from profiles where id = new.sender_id;
  select jsonb_agg(jsonb_build_object(
           'to', pt.token, 'title', 'Mensagem de ' || v_from, 'body', left(new.body, 140), 'sound', 'default',
           'data', jsonb_build_object('url', '/mensagens/' || new.sender_id)))
    into v_messages
  from push_tokens pt where pt.user_id = new.recipient_id;
  if v_messages is not null then
    perform net.http_post(
      url := 'https://exp.host/--/api/v2/push/send',
      body := v_messages,
      headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json')
    );
  end if;
  return new;
end $$;

drop trigger if exists direct_messages_push on direct_messages;
create trigger direct_messages_push after insert on direct_messages
for each row execute function push_direct_message();

-- Tempo real: a app recebe as mensagens novas sem ter de perguntar (o RLS aplica-se).
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'direct_messages') then
    alter publication supabase_realtime add table direct_messages;
  end if;
end $$;
