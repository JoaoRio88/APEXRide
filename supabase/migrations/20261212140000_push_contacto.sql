-- Aviso por etapa sem custos: WhatsApp (enviado pelo próprio motard) e, quando o
-- contacto também tem a APEXRide, notificação push gratuita via Expo Push Service.
-- O envio do push é feito pela base de dados (pg_net), sem servidor nem Edge Function.

create extension if not exists pg_net;

-- Contacto ligado a uma conta APEXRide.
alter table safety_contacts add column if not exists contact_user_id uuid references profiles (id) on delete set null;
alter table safety_contacts alter column channel set default 'whatsapp';

-- Tokens Expo Push de cada dispositivo.
create table if not exists push_tokens (
  token text primary key check (token like 'ExponentPushToken[%' or token like 'ExpoPushToken[%'),
  user_id uuid not null references profiles (id) on delete cascade,
  platform text,
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on push_tokens (user_id);
alter table push_tokens enable row level security;
create policy "tokens do próprio" on push_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on push_tokens to authenticated;

-- Código pessoal para alguém nos adicionar como contacto de confiança (privado).
create table if not exists contact_link_codes (
  user_id uuid primary key references profiles (id) on delete cascade,
  code text unique not null
);
alter table contact_link_codes enable row level security;
create policy "código do próprio" on contact_link_codes for select using (user_id = auth.uid());
grant select on contact_link_codes to authenticated;

create or replace function my_link_code() returns text
language plpgsql security definer set search_path = public as $$
declare
  v_code text;
begin
  if auth.uid() is null then raise exception 'sessão necessária'; end if;
  select code into v_code from contact_link_codes where user_id = auth.uid();
  if v_code is null then
    loop
      -- 8 caracteres sem ambiguidades (sem 0/O, 1/I)
      v_code := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
                 from generate_series(1, 8));
      begin
        insert into contact_link_codes (user_id, code) values (auth.uid(), v_code);
        exit;
      exception when unique_violation then
        -- colisão rara: tenta outro código
      end;
    end loop;
  end if;
  return v_code;
end $$;

-- O motard liga o seu contacto ativo à conta de quem lhe deu o código.
create or replace function link_contact_by_code(p_code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  v_contact_user uuid;
  v_name text;
begin
  if auth.uid() is null then raise exception 'sessão necessária'; end if;
  select user_id into v_contact_user from contact_link_codes where code = upper(trim(p_code));
  if v_contact_user is null then raise exception 'código inválido'; end if;
  if v_contact_user = auth.uid() then raise exception 'não te podes adicionar a ti próprio'; end if;

  update safety_contacts set contact_user_id = v_contact_user
  where user_id = auth.uid() and active;
  if not found then raise exception 'guarda primeiro o contacto de confiança'; end if;

  select coalesce(display_name, username) into v_name from profiles where id = v_contact_user;
  return v_name;
end $$;

create or replace function unlink_contact() returns void
language sql security definer set search_path = public as $$
  update safety_contacts set contact_user_id = null where user_id = auth.uid() and active;
$$;

grant execute on function my_link_code(), link_contact_by_code(text), unlink_contact() to authenticated;

-- Eventos de chegada: inseridos pela app do motard; a inserção dispara o push.
alter table trip_stage_events add column if not exists message text check (char_length(message) <= 320);
create policy "registar chegadas das próprias viagens" on trip_stage_events for insert
  with check (exists (select 1 from trips t where t.id = trip_id and t.user_id = auth.uid() and t.status = 'ativa'));
grant insert on trip_stage_events to authenticated;

create or replace function push_stage_arrival() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_contact_user uuid;
  v_rider text;
  v_messages jsonb;
begin
  select sc.contact_user_id, coalesce(p.display_name, p.username)
    into v_contact_user, v_rider
  from trips t
  join safety_contacts sc on sc.id = t.notify_contact_id
  join profiles p on p.id = t.user_id
  where t.id = new.trip_id and sc.active and sc.consent_given_at is not null;

  if v_contact_user is null then
    update trip_stage_events set status = 'ignorado' where id = new.id;
    return new;
  end if;

  select jsonb_agg(jsonb_build_object(
           'to', pt.token,
           'title', 'APEXRide · ' || v_rider,
           'body', coalesce(new.message, 'Chegou ao fim de uma etapa. Está tudo bem.'),
           'sound', 'default',
           'priority', 'high',
           'data', jsonb_build_object('trip_id', new.trip_id, 'stage_idx', new.stage_idx)))
    into v_messages
  from push_tokens pt where pt.user_id = v_contact_user;

  if v_messages is null then
    update trip_stage_events set status = 'falhou', error = 'contacto sem dispositivo registado' where id = new.id;
    return new;
  end if;

  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    body := v_messages,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json')
  );
  update trip_stage_events set status = 'enviado', channel = 'push' where id = new.id;
  return new;
end $$;

drop trigger if exists trip_stage_events_push on trip_stage_events;
create trigger trip_stage_events_push after insert on trip_stage_events
for each row execute function push_stage_arrival();
