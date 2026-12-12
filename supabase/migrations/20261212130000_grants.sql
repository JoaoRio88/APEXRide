-- Privilégios explícitos para a Data API (PostgREST).
-- Projetos Supabase recentes não expõem automaticamente as tabelas criadas no SQL Editor.
-- O controlo fino continua a ser feito pelas políticas RLS: estas permissões só abrem a porta.

grant usage on schema public to anon, authenticated;

-- Leitura (o RLS decide que linhas cada um vê).
grant select on all tables in schema public to anon, authenticated;

-- Escrita só para utilizadores autenticados, nas tabelas que têm políticas de escrita.
grant insert, update, delete on
  profiles, motorcycles, routes, route_stages, route_photos, route_ratings,
  road_reports, safety_contacts, trips, visited_places
to authenticated;

grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated;

-- Tabelas futuras criadas pelo mesmo dono ficam com a mesma leitura por defeito.
alter default privileges in schema public grant select on tables to anon, authenticated;
