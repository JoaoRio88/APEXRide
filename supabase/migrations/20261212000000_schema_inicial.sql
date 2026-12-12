-- =====================================================================
-- APEXRide — esquema inicial (Supabase: PostgreSQL 15+ com PostGIS)
-- Convenções: geografia em EPSG:4326 (geography), distâncias em metros
-- nas funções PostGIS e em km nas colunas *_km.
-- =====================================================================

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Tipos
-- ---------------------------------------------------------------------
create type poi_category as enum ('miradouro', 'cafe_motard', 'combustivel', 'turistico', 'oficina');
create type road_surface as enum ('excelente', 'bom', 'irregular', 'mau');
create type route_source as enum ('curada', 'comunidade', 'privada');
create type route_visibility as enum ('privada', 'amigos', 'publica');
create type route_difficulty as enum ('facil', 'media', 'exigente');
create type requirement_level as enum ('obrigatorio', 'recomendado');
create type regulation_kind as enum ('equipamento', 'regra');
create type notify_channel as enum ('whatsapp', 'sms', 'push');
create type trip_status as enum ('planeada', 'ativa', 'concluida', 'cancelada');
create type notify_status as enum ('pendente', 'enviado', 'falhou', 'ignorado');
create type octane_reason as enum ('rota_partilhada', 'rota_validada', 'foto_publicada', 'estado_estrada', 'rota_mitica_concluida', 'ajuste_admin');

-- ---------------------------------------------------------------------
-- Utilizadores e garagem
-- ---------------------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_.]{3,30}$'),
  display_name text,
  avatar_url text,
  home_country char(2),
  total_km numeric(10, 1) not null default 0,
  octanas integer not null default 0,
  reputation_level text not null default 'Novato',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table brands (
  id smallserial primary key,
  name text unique not null
);

create table motorcycles (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id) on delete cascade,
  brand_id smallint not null references brands (id),
  model text not null,
  year smallint check (year between 1900 and 2100),
  odometer_km integer check (odometer_km >= 0),
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index motorcycles_one_primary on motorcycles (owner_id) where is_primary;

-- ---------------------------------------------------------------------
-- Países, fronteiras e regulamentação
-- ---------------------------------------------------------------------
create table countries (
  code char(2) primary key,               -- ISO 3166-1 alpha-2
  name_pt text not null,
  emergency_number text not null default '112',
  -- Polígono simplificado (ex.: Natural Earth 1:10m) para detetar travessias.
  geom geography (multipolygon, 4326)
);
create index countries_geom_idx on countries using gist (geom);

create table country_regulations (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null references countries (code) on delete cascade,
  kind regulation_kind not null,
  level requirement_level not null,
  title text not null,
  detail text not null,
  source_url text not null,
  valid_from date,
  last_verified_at date,                   -- obrigatório preencher antes de publicar
  sort_order smallint not null default 0
);
create index country_regulations_country_idx on country_regulations (country_code);

-- ---------------------------------------------------------------------
-- POIs e oficinas
-- ---------------------------------------------------------------------
create table pois (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category poi_category not null,
  location geography (point, 4326) not null,
  country_code char(2) references countries (code),
  description text,
  osm_id bigint unique,
  created_at timestamptz not null default now()
);
create index pois_location_idx on pois using gist (location);
create index pois_category_idx on pois (category);

create table workshops (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  location geography (point, 4326) not null,
  country_code char(2) references countries (code),
  phone text,
  website text,
  osm_id bigint unique,
  created_at timestamptz not null default now()
);
create index workshops_location_idx on workshops using gist (location);

create table workshop_brands (
  workshop_id uuid references workshops (id) on delete cascade,
  brand_id smallint references brands (id) on delete cascade,
  is_official boolean not null default false,   -- concessionário/oficina oficial da marca
  primary key (workshop_id, brand_id)
);

-- ---------------------------------------------------------------------
-- Rotas, etapas e conteúdo da comunidade
-- ---------------------------------------------------------------------
create table badges (
  id text primary key,                     -- ex.: 'conquistador-n2'
  name text not null,
  description text not null,
  icon text,
  octanas_reward integer not null default 0
);

create table routes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references profiles (id) on delete set null,  -- null nas rotas curadas
  title text not null,
  description text,
  source route_source not null default 'privada',
  visibility route_visibility not null default 'privada',
  is_mythic boolean not null default false,
  badge_id text references badges (id),
  difficulty route_difficulty,
  surface road_surface,
  distance_km numeric(8, 1),
  duration_min integer,
  suggested_days smallint,
  avoid_motorways boolean,
  avoid_tolls boolean,
  prefer_curvy boolean,
  countries char(2)[] not null default '{}',
  geom geography (linestring, 4326),
  gpx_path text,                           -- ficheiro original no Storage (bucket 'gpx')
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint curated_has_no_author check (source <> 'curada' or author_id is null),
  constraint public_needs_publish_date check (visibility <> 'publica' or published_at is not null)
);
create index routes_geom_idx on routes using gist (geom);
create index routes_public_idx on routes (published_at desc) where visibility = 'publica';
create index routes_author_idx on routes (author_id);

create table route_stages (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references routes (id) on delete cascade,
  idx smallint not null check (idx >= 0),
  start_name text not null,
  end_name text not null,
  start_point geography (point, 4326) not null,
  end_point geography (point, 4326) not null,
  geom geography (linestring, 4326),
  distance_km numeric(7, 1),
  duration_min integer,
  unique (route_id, idx)
);
create index route_stages_route_idx on route_stages (route_id);

create table route_photos (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references routes (id) on delete cascade,
  author_id uuid not null references profiles (id) on delete cascade,
  storage_path text not null,              -- bucket 'route-photos'
  location geography (point, 4326),
  caption text,
  taken_at timestamptz,
  created_at timestamptz not null default now()
);
create index route_photos_route_idx on route_photos (route_id);
create index route_photos_location_idx on route_photos using gist (location);

create table route_ratings (
  route_id uuid references routes (id) on delete cascade,
  user_id uuid references profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  surface road_surface,
  created_at timestamptz not null default now(),
  primary key (route_id, user_id)
);

create table road_reports (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles (id) on delete cascade,
  route_id uuid references routes (id) on delete set null,
  location geography (point, 4326) not null,
  surface road_surface not null,
  note text,
  created_at timestamptz not null default now()
);
create index road_reports_location_idx on road_reports using gist (location);

-- ---------------------------------------------------------------------
-- Viagens, segurança e histórico
-- ---------------------------------------------------------------------
create table safety_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  name text not null,
  phone_e164 text not null check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  channel notify_channel not null default 'sms',
  message_template text not null default 'Chegou a [Localidade], está tudo bem, daqui a pouco liga.',
  consent_given_at timestamptz,            -- consentimento do utilizador (obrigatório para enviar)
  contact_confirmed_at timestamptz,        -- o contacto confirmou que aceita receber (opt-in)
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index safety_contacts_user_idx on safety_contacts (user_id);

create table trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  route_id uuid references routes (id) on delete set null,
  motorcycle_id uuid references motorcycles (id) on delete set null,
  status trip_status not null default 'planeada',
  notify_contact_id uuid references safety_contacts (id) on delete set null,
  started_at timestamptz,
  finished_at timestamptz,
  distance_km numeric(8, 1),
  track geography (linestring, 4326),      -- trajeto realmente percorrido
  created_at timestamptz not null default now()
);
create index trips_user_idx on trips (user_id, created_at desc);

create table trip_stage_events (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references trips (id) on delete cascade,
  stage_idx smallint not null,
  arrived_at timestamptz not null default now(),
  channel notify_channel,
  status notify_status not null default 'pendente',
  provider_message_id text,
  error text,
  unique (trip_id, stage_idx)              -- no máximo um aviso por etapa
);

-- Locais visitados (alimenta o filtro anti-repetição de 60 dias da "Ideia de Café").
create table visited_places (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles (id) on delete cascade,
  name text not null,
  location geography (point, 4326) not null,
  poi_id uuid references pois (id) on delete set null,
  visited_on date not null default current_date
);
create index visited_places_user_idx on visited_places (user_id, visited_on desc);
create index visited_places_location_idx on visited_places using gist (location);

-- ---------------------------------------------------------------------
-- Gamificação
-- ---------------------------------------------------------------------
create table user_badges (
  user_id uuid references profiles (id) on delete cascade,
  badge_id text references badges (id) on delete cascade,
  trip_id uuid references trips (id) on delete set null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create table octane_ledger (
  id bigserial primary key,
  user_id uuid not null references profiles (id) on delete cascade,
  points integer not null,
  reason octane_reason not null,
  ref_id uuid,                             -- rota/foto/relatório que originou os pontos
  created_at timestamptz not null default now(),
  unique (user_id, reason, ref_id)         -- evita pontos duplicados pelo mesmo conteúdo
);

create table reputation_levels (
  name text primary key,
  min_octanas integer not null unique
);
insert into reputation_levels (name, min_octanas) values
  ('Novato', 0), ('Rodador', 250), ('Estradista', 750), ('Road Captain', 1200), ('Lenda do Asfalto', 5000);

-- ---------------------------------------------------------------------
-- Gatilhos
-- ---------------------------------------------------------------------
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger profiles_updated_at before update on profiles for each row execute function set_updated_at();
create trigger routes_updated_at before update on routes for each row execute function set_updated_at();

-- Perfil criado automaticamente no registo.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, username, display_name)
  values (
    new.id,
    'motard_' || substr(replace(new.id::text, '-', ''), 1, 10),
    coalesce(new.raw_user_meta_data ->> 'name', null)
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function handle_new_user();

-- Octanas e nível de reputação mantidos a partir do livro de pontos.
create or replace function apply_octanes() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  new_total integer;
begin
  update profiles set octanas = octanas + new.points where id = new.user_id
  returning octanas into new_total;

  update profiles
  set reputation_level = (
    select name from reputation_levels where min_octanas <= new_total order by min_octanas desc limit 1
  )
  where id = new.user_id;
  return new;
end $$;

create trigger octane_ledger_apply after insert on octane_ledger
for each row execute function apply_octanes();

-- Países atravessados calculados a partir do traçado.
create or replace function route_countries(p_geom geography) returns char(2)[]
language sql stable as $$
  select coalesce(array_agg(c.code order by ST_LineLocatePoint(
           p_geom::geometry,
           ST_ClosestPoint(p_geom::geometry, ST_PointOnSurface(ST_Intersection(c.geom::geometry, p_geom::geometry)))
         )), '{}')
  from countries c
  where c.geom is not null and ST_Intersects(c.geom, p_geom);
$$;

create or replace function routes_fill_countries() returns trigger language plpgsql as $$
begin
  if new.geom is not null then
    new.countries := route_countries(new.geom);
  end if;
  return new;
end $$;

create trigger routes_countries before insert or update of geom on routes
for each row execute function routes_fill_countries();

-- ---------------------------------------------------------------------
-- Funções de consulta (RPC)
-- ---------------------------------------------------------------------

-- POIs ao longo de uma rota.
create or replace function pois_along_route(p_route_id uuid, p_buffer_m integer default 12000, p_categories poi_category[] default null)
returns setof pois language sql stable as $$
  select p.*
  from pois p, routes r
  where r.id = p_route_id
    and ST_DWithin(p.location, r.geom, p_buffer_m)
    and (p_categories is null or p.category = any (p_categories))
  order by ST_LineLocatePoint(r.geom::geometry, p.location::geometry);
$$;

-- Oficinas (oficiais primeiro) da marca da mota ao longo de uma rota.
create or replace function workshops_along_route(p_route_id uuid, p_brand_id smallint, p_buffer_m integer default 20000)
returns table (workshop_id uuid, name text, is_official boolean, distance_m double precision)
language sql stable as $$
  select w.id, w.name, wb.is_official, ST_Distance(w.location, r.geom)
  from workshops w
  join workshop_brands wb on wb.workshop_id = w.id and wb.brand_id = p_brand_id
  join routes r on r.id = p_route_id
  where ST_DWithin(w.location, r.geom, p_buffer_m)
  order by wb.is_official desc, ST_LineLocatePoint(r.geom::geometry, w.location::geometry);
$$;

-- Candidatos para a "Ideia de Café": POIs dentro do raio, excluindo locais visitados
-- pelo utilizador nos últimos p_days dias (a 2 km ou menos).
create or replace function cafe_candidates(p_lon double precision, p_lat double precision, p_max_km double precision, p_days integer default 60)
returns table (poi_id uuid, name text, category poi_category, distance_km double precision)
language sql stable security invoker as $$
  with origin as (select ST_SetSRID(ST_MakePoint(p_lon, p_lat), 4326)::geography as g)
  select p.id, p.name, p.category, ST_Distance(p.location, o.g) / 1000.0
  from pois p, origin o
  where p.category in ('miradouro', 'cafe_motard', 'turistico')
    and ST_DWithin(p.location, o.g, p_max_km * 1000)
    and not exists (
      select 1 from visited_places v
      where v.user_id = auth.uid()
        and v.visited_on >= current_date - p_days
        and ST_DWithin(v.location, p.location, 2000)
    );
$$;

-- Regulamentação dos países de uma rota (para o banner de fronteira).
create or replace function regulations_for_route(p_route_id uuid)
returns setof country_regulations language sql stable as $$
  select cr.* from country_regulations cr
  join routes r on cr.country_code = any (r.countries)
  where r.id = p_route_id
  order by array_position(r.countries, cr.country_code), cr.level, cr.sort_order;
$$;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table profiles enable row level security;
alter table motorcycles enable row level security;
alter table brands enable row level security;
alter table countries enable row level security;
alter table country_regulations enable row level security;
alter table pois enable row level security;
alter table workshops enable row level security;
alter table workshop_brands enable row level security;
alter table badges enable row level security;
alter table routes enable row level security;
alter table route_stages enable row level security;
alter table route_photos enable row level security;
alter table route_ratings enable row level security;
alter table road_reports enable row level security;
alter table safety_contacts enable row level security;
alter table trips enable row level security;
alter table trip_stage_events enable row level security;
alter table visited_places enable row level security;
alter table user_badges enable row level security;
alter table octane_ledger enable row level security;
alter table reputation_levels enable row level security;

-- Catálogos: leitura pública, escrita só pelo service role (sem políticas de escrita).
create policy "leitura pública" on brands for select using (true);
create policy "leitura pública" on countries for select using (true);
create policy "leitura pública" on country_regulations for select using (true);
create policy "leitura pública" on pois for select using (true);
create policy "leitura pública" on workshops for select using (true);
create policy "leitura pública" on workshop_brands for select using (true);
create policy "leitura pública" on badges for select using (true);
create policy "leitura pública" on reputation_levels for select using (true);

-- Perfis: visíveis a todos, editáveis pelo próprio (octanas/nível só via ledger).
create policy "perfis visíveis" on profiles for select using (true);
create policy "editar o próprio perfil" on profiles for update using (auth.uid() = id)
  with check (auth.uid() = id);

-- Octanas, nível e km só mudam pelo backend (ledger / service role), nunca pelo cliente.
create or replace function protect_profile_stats() returns trigger language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon')
     and (new.octanas is distinct from old.octanas
          or new.reputation_level is distinct from old.reputation_level
          or new.total_km is distinct from old.total_km) then
    raise exception 'campos de gamificação só podem ser alterados pelo servidor';
  end if;
  return new;
end $$;
create trigger profiles_protect_stats before update on profiles
for each row execute function protect_profile_stats();

-- Garagem: só o dono.
create policy "garagem do próprio" on motorcycles for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Rotas: públicas e curadas para todos; privadas só para o autor.
create policy "ver rotas" on routes for select
  using (visibility = 'publica' or source = 'curada' or author_id = auth.uid());
create policy "criar rotas" on routes for insert
  with check (author_id = auth.uid() and source <> 'curada' and is_mythic = false);
create policy "editar rotas próprias" on routes for update
  using (author_id = auth.uid()) with check (author_id = auth.uid() and source <> 'curada' and is_mythic = false);
create policy "apagar rotas próprias" on routes for delete using (author_id = auth.uid());

create policy "ver etapas" on route_stages for select
  using (exists (select 1 from routes r where r.id = route_id
                 and (r.visibility = 'publica' or r.source = 'curada' or r.author_id = auth.uid())));
create policy "gerir etapas próprias" on route_stages for all
  using (exists (select 1 from routes r where r.id = route_id and r.author_id = auth.uid()))
  with check (exists (select 1 from routes r where r.id = route_id and r.author_id = auth.uid()));

create policy "ver fotos" on route_photos for select
  using (exists (select 1 from routes r where r.id = route_id
                 and (r.visibility = 'publica' or r.source = 'curada' or r.author_id = auth.uid())));
create policy "publicar fotos" on route_photos for insert with check (author_id = auth.uid());
create policy "apagar fotos próprias" on route_photos for delete using (author_id = auth.uid());

create policy "ver classificações" on route_ratings for select using (true);
create policy "classificar" on route_ratings for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "ver relatórios de estrada" on road_reports for select using (true);
create policy "reportar estrada" on road_reports for insert with check (author_id = auth.uid());

-- Dados pessoais e de segurança: estritamente do próprio.
create policy "contactos do próprio" on safety_contacts for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "viagens do próprio" on trips for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "eventos das próprias viagens" on trip_stage_events for select
  using (exists (select 1 from trips t where t.id = trip_id and t.user_id = auth.uid()));
create policy "histórico do próprio" on visited_places for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Gamificação: leitura pública dos crachás; atribuição só pelo backend.
create policy "ver crachás" on user_badges for select using (true);
create policy "ver os próprios pontos" on octane_ledger for select using (user_id = auth.uid());

-- ---------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public) values
  ('route-photos', 'route-photos', true),
  ('gpx', 'gpx', false)
on conflict (id) do nothing;

-- Cada utilizador só escreve na sua pasta: <bucket>/<user_id>/...
create policy "fotos: upload na própria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'route-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos: apagar as próprias" on storage.objects for delete to authenticated
  using (bucket_id = 'route-photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "gpx: ler os próprios" on storage.objects for select to authenticated
  using (bucket_id = 'gpx' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "gpx: upload na própria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'gpx' and (storage.foldername(name))[1] = auth.uid()::text);
