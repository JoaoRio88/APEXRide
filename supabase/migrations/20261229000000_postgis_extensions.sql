-- Prepara as funções para o PostGIS sair do esquema public para o extensions.
-- Motivo: em public, o PostGIS expõe a tabela spatial_ref_sys na Data API sem RLS
-- (aviso rls_disabled_in_public). O dono é supabase_admin, por isso não dá para lhe ativar
-- RLS: a mudança de esquema é feita pelo suporte da Supabase, sem perda de dados.
-- NÃO usar "drop extension postgis cascade": apagava todas as colunas geográficas.
-- Pode correr antes ou depois da mudança, e mais do que uma vez.

do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as assinatura
    from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and p.prokind in ('f', 'p')
      and not exists (select 1 from pg_depend d
                      where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
      and (
        -- funções nossas com o caminho fixo só em public
        'search_path=public' = any (p.proconfig)
        -- funções sem caminho fixo que usam PostGIS (herdavam o de quem as chama)
        or (p.prosrc ~* '\m(st_\w+|geometry|geography)\M'
            and not exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%'))
      )
  loop
    execute format('alter function %s set search_path = public, extensions', f.assinatura);
  end loop;
end $$;

-- Verificação: "funcoes_por_corrigir" tem de dar 0. "esquema_postgis" passa de public a
-- extensions depois da mudança. Linhas alteradas ou apagadas diferentes de 0 indicam mexidas.
select
  (select extnamespace::regnamespace::text from pg_extension where extname = 'postgis') as esquema_postgis,
  (select count(*) from pg_proc p
    where p.pronamespace = 'public'::regnamespace
      and 'search_path=public' = any (p.proconfig)
      and not exists (select 1 from pg_depend d
                      where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')) as funcoes_por_corrigir,
  (select n_tup_upd from pg_stat_user_tables where relname = 'spatial_ref_sys') as linhas_alteradas,
  (select n_tup_del from pg_stat_user_tables where relname = 'spatial_ref_sys') as linhas_apagadas,
  (select string_agg(c.oid::regclass::text, ', ') from pg_class c
    where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p') and not c.relrowsecurity) as tabelas_sem_rls;
