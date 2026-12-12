-- =====================================================================
-- Privacidade (RGPD): consentimento, apagar conta e contacto de confiança
-- encriptado. Idempotente: pode correr mais de uma vez no SQL Editor.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- Esquema privado: não é exposto pela API (só "public" é), ninguém de fora lhe toca.
create schema if not exists privado;
revoke all on schema privado from public;
revoke all on schema privado from anon, authenticated;

-- ---------------------------------------------------------------------
-- 1. Consentimento da política de privacidade
-- ---------------------------------------------------------------------
alter table profiles add column if not exists privacy_version text;
alter table profiles add column if not exists privacy_accepted_at timestamptz;

create or replace function accept_privacy(p_version text) returns void
language sql security invoker set search_path = public as $$
  update profiles set privacy_version = p_version, privacy_accepted_at = now() where id = auth.uid();
$$;
grant execute on function accept_privacy(text) to authenticated;

-- ---------------------------------------------------------------------
-- 2. Apagar a conta e todos os dados
--    (as fotos do Storage são apagadas pela app antes de chamar isto)
-- ---------------------------------------------------------------------
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = public as $$
declare
  v uuid := auth.uid();
begin
  if v is null then raise exception 'sessão necessária'; end if;
  -- As voltas publicadas ficariam anónimas (author_id → null); apagam-se também.
  delete from routes where author_id = v;
  -- O resto (perfil, motas, viagens, contactos, perguntas, votos…) cai em cascata.
  delete from auth.users where id = v;
end $$;
revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;

-- ---------------------------------------------------------------------
-- 3. Contacto de confiança encriptado (nome e telemóvel)
--    Chave guardada na Vault do Supabase; a app nunca a vê. Só o dono lê
--    o contacto desencriptado, através de my_safety_contact().
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'apexride_contactos') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'apexride_contactos', 'Chave dos contactos de confiança (APEXRide)');
  end if;
end $$;

create or replace function privado.contact_key() returns text
language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = 'apexride_contactos' limit 1;
$$;
revoke all on function privado.contact_key() from public, anon, authenticated;

alter table safety_contacts add column if not exists name_enc bytea;
alter table safety_contacts add column if not exists phone_enc bytea;
alter table safety_contacts alter column name drop not null;
alter table safety_contacts alter column phone_e164 drop not null;

-- Ao gravar: valida, encripta e apaga o texto simples.
create or replace function privado.encrypt_contact() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  k text := privado.contact_key();
begin
  if k is null then raise exception 'chave de encriptação em falta'; end if;
  if new.phone_e164 is not null then
    if new.phone_e164 !~ '^\+[1-9][0-9]{7,14}$' then
      raise exception 'número de telemóvel inválido';
    end if;
    new.phone_enc := extensions.pgp_sym_encrypt(new.phone_e164, k);
    new.phone_e164 := null;
  end if;
  if new.name is not null then
    new.name_enc := extensions.pgp_sym_encrypt(new.name, k);
    new.name := null;
  end if;
  return new;
end $$;
revoke all on function privado.encrypt_contact() from public, anon, authenticated;

drop trigger if exists safety_contacts_encrypt on public.safety_contacts;
create trigger safety_contacts_encrypt before insert or update on public.safety_contacts
for each row execute function privado.encrypt_contact();

-- Encripta os contactos que já existiam (o trigger trata de tudo).
update safety_contacts set name = name where name is not null or phone_e164 is not null;

-- Leitura do meu contacto ativo, desencriptado (só o dono).
create or replace function my_safety_contact()
returns table (id uuid, name text, phone_e164 text, contact_user_id uuid, message_template text, consent_given_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select sc.id,
         extensions.pgp_sym_decrypt(sc.name_enc, privado.contact_key()),
         extensions.pgp_sym_decrypt(sc.phone_enc, privado.contact_key()),
         sc.contact_user_id, sc.message_template, sc.consent_given_at
  from public.safety_contacts sc
  where sc.user_id = auth.uid() and sc.active
  limit 1;
$$;
revoke all on function my_safety_contact() from public, anon;
grant execute on function my_safety_contact() to authenticated;
