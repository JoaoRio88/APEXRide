-- =====================================================================
-- Alertas de piso (gravilha, óleo, obras...) e aviso de queda.
-- =====================================================================

-- ---------- Alertas de piso ----------
create table if not exists road_hazards (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles (id) on delete cascade,
  kind text not null check (kind in ('gravilha', 'oleo', 'obras', 'buraco', 'animais', 'acidente')),
  location geography (point, 4326) not null,
  note text check (note is null or char_length(note) <= 140),
  confirmations integer not null default 0,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists road_hazards_location_idx on road_hazards using gist (location);
create index if not exists road_hazards_expires_idx on road_hazards (expires_at);
alter table road_hazards enable row level security;

drop policy if exists "ver perigos ativos" on road_hazards;
create policy "ver perigos ativos" on road_hazards for select using (expires_at > now());
drop policy if exists "apagar os meus perigos" on road_hazards;
create policy "apagar os meus perigos" on road_hazards for delete using (author_id = auth.uid());
grant select, delete on road_hazards to authenticated;
-- Criar e votar só pelas funções abaixo (validam a duração e o antispam).

create table if not exists road_hazard_votes (
  hazard_id uuid references road_hazards (id) on delete cascade,
  user_id uuid references profiles (id) on delete cascade,
  still_there boolean not null,
  created_at timestamptz not null default now(),
  primary key (hazard_id, user_id)
);
alter table road_hazard_votes enable row level security;

create or replace function hazard_hours(p_kind text) returns integer
language sql immutable as $$
  select case p_kind
    when 'gravilha' then 6 when 'oleo' then 4 when 'buraco' then 48
    when 'obras' then 72 when 'animais' then 1 when 'acidente' then 2 else 4 end;
$$;

create or replace function report_hazard(p_kind text, p_lon double precision, p_lat double precision, p_note text default null)
returns uuid language plpgsql security definer set search_path = public, extensions as $$
declare
  v_id uuid;
  v_point geography := ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326)::geography;
begin
  if auth.uid() is null then raise exception 'Entra na tua conta para avisar.'; end if;
  if (select count(*) from road_hazards where author_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Limite de avisos por hora atingido.';
  end if;
  -- O mesmo perigo a menos de 100 m e ainda ativo: conta como confirmação.
  select id into v_id from road_hazards
   where kind = p_kind and expires_at > now() and ST_DWithin(location, v_point, 100)
   order by created_at desc limit 1;
  if v_id is not null then
    perform vote_hazard(v_id, true);
    return v_id;
  end if;
  insert into road_hazards (author_id, kind, location, note, expires_at)
  values (auth.uid(), p_kind, v_point, nullif(btrim(p_note), ''), now() + make_interval(hours => hazard_hours(p_kind)))
  returning id into v_id;
  return v_id;
end $$;

-- "Ainda lá está" prolonga o aviso; dois "Já não está" fazem-no caducar.
create or replace function vote_hazard(p_id uuid, p_still boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_gone integer;
begin
  if auth.uid() is null then raise exception 'Entra na tua conta.'; end if;
  insert into road_hazard_votes (hazard_id, user_id, still_there) values (p_id, auth.uid(), p_still)
  on conflict (hazard_id, user_id) do update set still_there = excluded.still_there, created_at = now();
  if p_still then
    update road_hazards
       set confirmations = confirmations + 1,
           expires_at = greatest(expires_at, now() + make_interval(hours => hazard_hours(kind)))
     where id = p_id and expires_at > now();
  else
    select count(*) into v_gone from road_hazard_votes where hazard_id = p_id and not still_there;
    if v_gone >= 2 or exists (select 1 from road_hazards where id = p_id and author_id = auth.uid()) then
      update road_hazards set expires_at = now() where id = p_id;
    end if;
  end if;
end $$;

-- Perigos ativos num raio (km) à volta de um ponto.
create or replace function hazards_near(p_lon double precision, p_lat double precision, p_km double precision default 50)
returns table (id uuid, kind text, lon double precision, lat double precision, note text, confirmations integer,
               created_at timestamptz, expires_at timestamptz, mine boolean)
language sql stable security invoker set search_path = public, extensions as $$
  select h.id, h.kind, ST_X(h.location::geometry), ST_Y(h.location::geometry), h.note, h.confirmations,
         h.created_at, h.expires_at, h.author_id = auth.uid()
  from road_hazards h
  where h.expires_at > now()
    and ST_DWithin(h.location, ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326)::geography, least(p_km, 200) * 1000)
  order by h.created_at desc
  limit 300;
$$;

revoke all on function report_hazard(text, double precision, double precision, text) from public, anon;
revoke all on function vote_hazard(uuid, boolean) from public, anon;
grant execute on function report_hazard(text, double precision, double precision, text), vote_hazard(uuid, boolean),
  hazards_near(double precision, double precision, double precision) to authenticated;

-- Limpeza: avisos caducados há mais de 7 dias (corre sempre que alguém avisa).
create or replace function purge_old_hazards() returns trigger language plpgsql security definer set search_path = public as $$
begin
  delete from road_hazards where expires_at < now() - interval '7 days';
  return null;
end $$;
drop trigger if exists road_hazards_purge on road_hazards;
create trigger road_hazards_purge after insert on road_hazards for each statement execute function purge_old_hazards();

-- ---------- Aviso de queda ----------
create table if not exists crash_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  location geography (point, 4326),
  status text not null default 'pendente',
  created_at timestamptz not null default now()
);
alter table crash_alerts enable row level security;
drop policy if exists "ver os meus alertas" on crash_alerts;
create policy "ver os meus alertas" on crash_alerts for select using (user_id = auth.uid());
grant select on crash_alerts to authenticated;

-- Envia um push urgente ao contacto de confiança (se tiver a APEXRide ligada).
-- Devolve 'enviado', 'sem_app' (o contacto não tem a app ligada) ou 'sem_contacto'.
create or replace function send_crash_alert(p_lon double precision, p_lat double precision)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare
  v_contact_user uuid;
  v_rider text;
  v_messages jsonb;
  v_map text := 'https://www.google.com/maps?q=' || round(p_lat::numeric, 5) || ',' || round(p_lon::numeric, 5);
  v_status text;
begin
  if auth.uid() is null then raise exception 'Sem sessão.'; end if;
  if (select count(*) from crash_alerts where user_id = auth.uid() and created_at > now() - interval '10 minutes') >= 3 then
    raise exception 'Já foram enviados vários alertas nos últimos minutos.';
  end if;

  select sc.contact_user_id, coalesce(p.display_name, p.username)
    into v_contact_user, v_rider
  from safety_contacts sc
  join profiles p on p.id = sc.user_id
  where sc.user_id = auth.uid() and sc.active and sc.consent_given_at is not null
  order by sc.created_at desc limit 1;

  if not found then
    v_status := 'sem_contacto';
  elsif v_contact_user is null then
    v_status := 'sem_app';
  else
    select jsonb_agg(jsonb_build_object(
             'to', pt.token,
             'title', '⚠️ APEXRide · possível queda de ' || v_rider,
             'body', 'A app detetou uma possível queda e ' || v_rider || ' não respondeu. Localização: ' || v_map,
             'sound', 'default',
             'priority', 'high',
             'data', jsonb_build_object('type', 'queda', 'url', v_map)))
      into v_messages
    from push_tokens pt where pt.user_id = v_contact_user;
    if v_messages is null then
      v_status := 'sem_app';
    else
      perform net.http_post(
        url := 'https://exp.host/--/api/v2/push/send',
        body := v_messages,
        headers := jsonb_build_object('Content-Type', 'application/json', 'Accept', 'application/json')
      );
      v_status := 'enviado';
    end if;
  end if;

  insert into crash_alerts (user_id, location, status)
  values (auth.uid(), ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326)::geography, v_status);
  return v_status;
end $$;
revoke all on function send_crash_alert(double precision, double precision) from public, anon;
grant execute on function send_crash_alert(double precision, double precision) to authenticated;
