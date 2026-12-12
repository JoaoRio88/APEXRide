-- =====================================================================
-- Perfil com foto e mota principal (com foto).
-- Idempotente: pode correr mais de uma vez no SQL Editor.
-- =====================================================================

-- Todas as marcas do catálogo da app (src/data/motorcycles.ts) + "Outra".
insert into brands (name) values
  ('Aprilia'), ('Benelli'), ('Beta'), ('Bimota'), ('BMW'), ('Brixton'), ('CFMoto'), ('Ducati'),
  ('Fantic'), ('GasGas'), ('Harley-Davidson'), ('Honda'), ('Husqvarna'), ('Hyosung'), ('Indian'),
  ('Kawasaki'), ('Keeway'), ('KTM'), ('Kymco'), ('Macbor'), ('Moto Guzzi'), ('Moto Morini'),
  ('MV Agusta'), ('Peugeot'), ('Piaggio'), ('Royal Enfield'), ('Sherco'), ('Suzuki'), ('SWM'),
  ('SYM'), ('Triumph'), ('Voge'), ('Yamaha'), ('Zero Motorcycles'), ('Zontes'), ('Outra')
on conflict (name) do nothing;

alter table motorcycles add column if not exists photo_url text;

-- Guarda (cria ou atualiza) a mota principal do utilizador autenticado.
-- Marca desconhecida fica como "Outra" e o nome vai junto do modelo.
create or replace function save_my_bike(
  p_brand text, p_model text, p_year int default null, p_km int default null, p_photo_url text default null
) returns uuid
language plpgsql security invoker set search_path = public as $$
declare
  v_brand smallint;
  v_model text := trim(p_model);
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'sessão necessária'; end if;
  if coalesce(v_model, '') = '' then raise exception 'modelo em falta'; end if;
  select id into v_brand from brands where name = p_brand;
  if v_brand is null then
    select id into v_brand from brands where name = 'Outra';
    v_model := trim(p_brand) || ' ' || v_model;
  end if;
  select id into v_id from motorcycles where owner_id = auth.uid() and is_primary;
  if v_id is null then
    insert into motorcycles (owner_id, brand_id, model, year, odometer_km, is_primary, photo_url)
    values (auth.uid(), v_brand, left(v_model, 80), p_year, p_km, true, p_photo_url)
    returning id into v_id;
  else
    update motorcycles
       set brand_id = v_brand, model = left(v_model, 80), year = p_year, odometer_km = p_km, photo_url = p_photo_url
     where id = v_id;
  end if;
  return v_id;
end $$;
grant execute on function save_my_bike(text, text, int, int, text) to authenticated;

-- Mota principal com o nome da marca (para a app ler numa só chamada).
create or replace view v_my_bike with (security_invoker = true) as
select m.id, b.name as brand, m.model, m.year, m.odometer_km, m.photo_url
from motorcycles m join brands b on b.id = m.brand_id
where m.owner_id = auth.uid() and m.is_primary;
grant select on v_my_bike to authenticated;

-- ---------------------------------------------------------------------
-- Fotos: bucket público "perfil"; cada utilizador só escreve na sua pasta
-- (perfil/<id do utilizador>/avatar.jpg e mota.jpg). Máx. 5 MB, só imagens.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('perfil', 'perfil', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do update
  set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "perfil: enviar na própria pasta" on storage.objects;
create policy "perfil: enviar na própria pasta" on storage.objects for insert to authenticated
  with check (bucket_id = 'perfil' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "perfil: substituir na própria pasta" on storage.objects;
create policy "perfil: substituir na própria pasta" on storage.objects for update to authenticated
  using (bucket_id = 'perfil' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'perfil' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "perfil: apagar na própria pasta" on storage.objects;
create policy "perfil: apagar na própria pasta" on storage.objects for delete to authenticated
  using (bucket_id = 'perfil' and (storage.foldername(name))[1] = auth.uid()::text);

-- O upsert do Storage precisa de ver o próprio ficheiro.
drop policy if exists "perfil: ver a própria pasta" on storage.objects;
create policy "perfil: ver a própria pasta" on storage.objects for select to authenticated
  using (bucket_id = 'perfil' and (storage.foldername(name))[1] = auth.uid()::text);
