# Arquitetura APEXRide

## Decisão: Expo (React Native) em vez de Flutter

As duas opções têm bindings MapLibre maduros. Escolhemos Expo porque:

- `@maplibre/maplibre-react-native` (v11) suporta a nova arquitetura do React Native, tem config plugin Expo e expõe o `OfflineManager` para descarregar regiões.
- EAS Build/Submit/Update elimina a necessidade de Xcode/Android Studio locais e permite correções OTA durante viagens.
- TypeScript partilhado com as Edge Functions do Supabase (Deno) e com uma futura app web.

## Camadas

```
UI (src/app, src/components)          ← só apresentação, Modo Luvas
   │
Estado (src/state)                    ← contexto leve; mais tarde cache offline + sync Supabase
   │
Serviços (src/services)               ← lógica pura, sem React, testada com node:test
   ├─ routing/   Valhalla (online/on-device) → fallback estimativa local
   ├─ borders    deteção de travessias de fronteira
   ├─ cafeIdea   janelas de tempo + anti-repetição 60 dias
   ├─ gpx        import/export GPX 1.1
   └─ safety/    geofence de chegada + envio via Edge Function
   │
Dados         mock (hoje) → Supabase/PostGIS + SQLite local (próximo)
```

Os serviços importam com caminhos relativos e não dependem de React Native, para correrem em Node (testes) e poderem ir para uma Edge Function se for preciso.

## Offline-first

| Peça | Online | Offline |
| --- | --- | --- |
| Mapa | Tiles vetoriais OSM (Protomaps/PMTiles numa CDN, estilo escuro APEXRide) | `OfflineManager.createPack` por região (`components/map/offline.ts`) |
| Routing | Servidor Valhalla próprio (Docker `ghcr.io/valhalla/valhalla`, extrato Geofabrik da Península + França) | Tiles Valhalla por região no dispositivo (módulo nativo, Fase 2); até lá, estimativa local |
| Fronteiras | `route_countries()` no PostGIS | GeoJSON simplificado (Natural Earth 1:10m) embutido |
| Regulamentação | Tabela `country_regulations` | Cópia local sincronizada no arranque |
| POIs | `pois_along_route()` | Pacote de POIs por região descarregado com o mapa |

## Base de dados

Ver `supabase/migrations/20261212000000_schema_inicial.sql`. Tabelas principais:

- **Utilizadores e garagem**: `profiles`, `motorcycles`, `brands`
- **Rotas**: `routes` (geografia LineString, países calculados por gatilho), `route_stages`, `route_photos`, `route_ratings`, `road_reports`
- **Países**: `countries` (polígono), `country_regulations`
- **POIs e oficinas**: `pois`, `workshops`, `workshop_brands` (`is_official`)
- **Segurança**: `safety_contacts` (consentimento + confirmação), `trips`, `trip_stage_events` (um aviso por etapa)
- **Ideia de Café**: `visited_places` + RPC `cafe_candidates()`
- **Gamificação**: `badges`, `user_badges`, `octane_ledger` (gatilho atualiza octanas e nível), `reputation_levels`

Todas as tabelas têm RLS. Octanas e nível só mudam pelo servidor (gatilho `protect_profile_stats`).

Para carregar as fronteiras reais:

```bash
ogr2ogr -f PostgreSQL "PG:$DATABASE_URL" ne_10m_admin_0_countries.shp \
  -nln tmp_countries -nlt MULTIPOLYGON -lco GEOMETRY_NAME=geom
# depois: update countries c set geom = t.geom::geography from tmp_countries t where t.iso_a2 = c.code;
```

## Aviso por etapa

1. Ao iniciar a viagem cria-se um `trip` com `status = 'ativa'`.
2. A app segue a localização (`expo-location`, com permissão "sempre" pedida só quando o aviso está ativo) e alimenta `updateArrival()`: considera a etapa terminada após 3 minutos parado a menos de 400 m do fim.
3. Chama a Edge Function `notify-stage-arrival`, que valida o JWT, o consentimento e a confirmação do contacto, regista o evento (único por etapa) e envia por SMS ou WhatsApp (Twilio). As credenciais ficam só nos segredos do Supabase.

## Próximos passos

1. Criar o projeto Supabase, aplicar a migração e ligar Auth (Apple/Google/e-mail).
2. Montar o servidor Valhalla e o estilo de mapa escuro; definir `EXPO_PUBLIC_VALHALLA_URL` e `EXPO_PUBLIC_MAP_STYLE_URL`.
3. Navegação ativa (iniciar viagem, seguir traçado, deteção de chegada em background).
4. Gravação de rotas, fotos georreferenciadas e publicação na comunidade.
5. Validar a regulamentação de cada país e preencher `last_verified_at`.
6. Fase 2: oficinas oficiais por marca ao longo da rota (`workshops_along_route()`).
