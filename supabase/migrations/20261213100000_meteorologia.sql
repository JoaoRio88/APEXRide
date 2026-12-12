-- =====================================================================
-- Meteorologia por etapa: previsão da MET Norway (api.met.no), gratuita,
-- licença CC BY 4.0 (crédito "Dados: MET Norway").
-- Os termos da MET pedem que as apps NÃO chamem a API diretamente: o Supabase
-- serve de intermediário, com User-Agent identificado e cache até ao "Expires".
-- =====================================================================

create extension if not exists http with schema extensions;

-- Contacto que a MET pede no User-Agent (site ou email). Editável sem mexer no código:
--   update app_settings set value = 'APEXRide/1.0 (contacto@exemplo.pt)' where key = 'met_user_agent';
create table if not exists app_settings (
  key text primary key,
  value text not null
);
alter table app_settings enable row level security;  -- sem políticas: só funções security definer lhe acedem
insert into app_settings (key, value)
values ('met_user_agent', 'APEXRide/1.0 app de planeamento de viagens de mota')
on conflict (key) do nothing;

-- Cache por célula de 0,1° (~10 km): todos os motards da zona partilham o mesmo pedido.
create table if not exists weather_cache (
  lat numeric(5, 1) not null,
  lon numeric(5, 1) not null,
  forecast jsonb not null,                 -- [{t, temp, wind, rain, symbol}] por hora
  expires_at timestamptz not null,
  fetched_at timestamptz not null default now(),
  primary key (lat, lon)
);
alter table weather_cache enable row level security;  -- leitura só através de weather_forecast()

-- Converte a resposta "compact" da MET numa lista leve por hora.
create or replace function met_compact_to_hourly(p jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           't', ts ->> 'time',
           'temp', (ts #>> '{data,instant,details,air_temperature}')::numeric,
           'wind', (ts #>> '{data,instant,details,wind_speed}')::numeric,
           'rain', coalesce(
                     (ts #>> '{data,next_1_hours,details,precipitation_amount}')::numeric,
                     round((ts #>> '{data,next_6_hours,details,precipitation_amount}')::numeric / 6, 2)),
           'symbol', coalesce(
                     ts #>> '{data,next_1_hours,summary,symbol_code}',
                     ts #>> '{data,next_6_hours,summary,symbol_code}')
         ) order by ts ->> 'time'), '[]'::jsonb)
  from jsonb_array_elements(p #> '{properties,timeseries}') as ts;
$$;

-- Previsão horária para um ponto. Devolve a cache se ainda for válida; senão pede à MET.
-- Limite global de 60 pedidos/minuto à MET (muito abaixo dos 20/s dos termos).
create or replace function weather_forecast(p_lat double precision, p_lon double precision)
returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_lat numeric(5, 1) := round(p_lat::numeric, 1);
  v_lon numeric(5, 1) := round(p_lon::numeric, 1);
  v_cached weather_cache;
  v_resp extensions.http_response;
  v_expires timestamptz;
  v_hourly jsonb;
  v_header text;
begin
  if p_lat is null or p_lon is null or abs(p_lat) > 85 or abs(p_lon) > 180 then
    raise exception 'coordenadas inválidas';
  end if;

  select * into v_cached from weather_cache where lat = v_lat and lon = v_lon;
  if found and v_cached.expires_at > now() then
    return jsonb_build_object('lat', v_lat, 'lon', v_lon, 'hours', v_cached.forecast, 'cached', true);
  end if;

  if (select count(*) from weather_cache where fetched_at > now() - interval '1 minute') >= 60 then
    -- Demasiados pedidos: devolve a previsão antiga (se houver) em vez de sobrecarregar a MET.
    return case when v_cached.forecast is null then null
           else jsonb_build_object('lat', v_lat, 'lon', v_lon, 'hours', v_cached.forecast, 'cached', true, 'stale', true) end;
  end if;

  perform extensions.http_set_curlopt('CURLOPT_TIMEOUT', '8');
  v_resp := extensions.http((
    'GET',
    format('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=%s&lon=%s', v_lat, v_lon),
    array[extensions.http_header('User-Agent', (select value from app_settings where key = 'met_user_agent'))],
    null,
    null
  )::extensions.http_request);

  if v_resp.status <> 200 then
    return case when v_cached.forecast is null then null
           else jsonb_build_object('lat', v_lat, 'lon', v_lon, 'hours', v_cached.forecast, 'cached', true, 'stale', true) end;
  end if;

  v_hourly := met_compact_to_hourly(v_resp.content::jsonb);

  select h.value into v_header from unnest(v_resp.headers) h where lower(h.field) = 'expires' limit 1;
  begin
    v_expires := to_timestamp(v_header, 'Dy, DD Mon YYYY HH24:MI:SS')::timestamp at time zone 'UTC';
  exception when others then
    v_expires := null;
  end;
  v_expires := greatest(coalesce(v_expires, now() + interval '30 minutes'), now() + interval '10 minutes');

  insert into weather_cache (lat, lon, forecast, expires_at, fetched_at)
  values (v_lat, v_lon, v_hourly, v_expires, now())
  on conflict (lat, lon) do update
    set forecast = excluded.forecast, expires_at = excluded.expires_at, fetched_at = excluded.fetched_at;

  return jsonb_build_object('lat', v_lat, 'lon', v_lon, 'hours', v_hourly, 'cached', false);
end $$;

revoke all on function weather_forecast(double precision, double precision) from public;
grant execute on function weather_forecast(double precision, double precision) to anon, authenticated;
revoke all on function met_compact_to_hourly(jsonb) from public, anon, authenticated;
revoke all on table weather_cache, app_settings from anon, authenticated;
