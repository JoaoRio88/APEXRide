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
   ├─ safety/    geofence de chegada + mensagem ao contacto
   └─ trip/      motor da viagem ativa
   │
Dados         mock (hoje) → Supabase/PostGIS + SQLite local (próximo)
```

Os serviços importam com caminhos relativos e não dependem de React Native, para correrem em Node (testes) e poderem ir para uma Edge Function se for preciso.

## Offline-first

| Peça | Online | Offline |
| --- | --- | --- |
| Mapa | OpenFreeMap, estilo `dark` (tiles vetoriais OSM, grátis, sem chave, uso comercial permitido; `EXPO_PUBLIC_MAP_STYLE_URL`). Se o volume crescer: PMTiles próprias numa CDN | Corredor da rota (3 km de cada lado, zoom 8–14) partido em partes de ≤1500 tiles (`services/offline/tilePlan.ts`); cada parte é descarregada com um toque do utilizador e parada se passar de 50 MB (`components/map/offline.ts`) — regras do OpenFreeMap: ≤3000 tiles e ≤50 MB por descarga, iniciada pelo utilizador, User-Agent próprio |
| Routing | MVP: servidor público do FOSSGIS (`valhalla1.openstreetmap.de`, grátis, máx. 1 pedido/s, uso comercial só se não for parte essencial do serviço). Produção: Valhalla próprio (Docker `ghcr.io/valhalla/valhalla`, extrato Geofabrik da Península + França), p. ex. numa VM gratuita (Oracle Cloud Always Free) | Tiles Valhalla por região no dispositivo (módulo nativo, Fase 2); até lá, estimativa local |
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

## Viagem ativa e aviso por etapa

1. **Iniciar viagem** (Planeador) cria a viagem no telemóvel (`api/tripRunner.ts`, persistida em AsyncStorage) e, com sessão, uma rota privada + `trip` ativa no Supabase.
2. `platform/locationTracking.ts` segue o GPS: tarefa em segundo plano (`expo-task-manager`, serviço em primeiro plano no Android) quando há permissão "sempre"; caso contrário só com a app aberta.
3. Cada leitura passa por `services/trip/tripEngine.ts` (puro e testado): a etapa termina após 3 minutos parado a menos de 400 m do fim; leituras com saltos > 5 km são ignoradas.
4. À chegada, a app regista o evento em `trip_stage_events`. Se o contacto tiver a APEXRide e estiver **ligado** (código de 8 caracteres no Perfil), o gatilho `push_stage_arrival` envia-lhe um push pelo Expo Push Service via `pg_net`, sem servidor próprio e sem custos.
5. Caso contrário, a app gera uma **notificação local** ("Chegaste a Bragança — toca para avisar a Rita") e o ecrã de viagem mostra "Enviar aviso agora", que abre o WhatsApp com o texto pronto.
6. No fim, a viagem é fechada no Supabase e os destinos das etapas entram em `visited_places` (alimenta o anti-repetição da Ideia de Café).

Decisão: tudo gratuito. Sem SMS nem WhatsApp Business API (exigem fornecedor pago). Push só funciona com o `projectId` do EAS (`npx eas-cli init`) e numa development/production build.

## Deteção de queda

- `platform/crashSensor.ts` lê o acelerómetro (até 50/s), o giroscópio (até 25/s) e o GPS (1/s, mesmo parado). `services/safety/crashDetector.ts` (puro e testado) decide.
- Só há alerta se o telemóvel ficar parado 6 s depois da pancada, e num destes casos:
  - **Impacto forte**: ≥4 g, com rotação ≥2 rad/s ou telemóvel deitado (≥45°), e ≥20 km/h nos 20 s anteriores.
  - **Queda lenta**: ≥2,5 g, com rotação e telemóvel deitado, e ≥10 km/h nos 8 s anteriores.
- Sem giroscópio ou sem GPS, a condição respetiva não se aplica ao impacto forte; a queda lenta precisa dos dois.
- Os limiares são **pontos de partida sem validação em estrada**. Limite conhecido: com GPS, uma pancada sofrida com a mota parada há mais de 20 s não dispara.
- O alerta passa por `services/safety/alertQueue.ts`: fica guardado no telemóvel e repete (5, 10, 20, 40 s e depois a cada minuto) até o servidor responder, ser cancelado ou passarem 2 h. Antes de repetir, consulta `crash_alerts` para não avisar duas vezes.
- **Só com a app no ecrã**: o `expo-sensors` desliga os sensores em `OnActivityEntersBackground`. Funcionar com o ecrã desligado exige um módulo nativo próprio (serviço em primeiro plano a ler os sensores, com wake lock) e um APK novo.

## Próximos passos

1. Criar o projeto Supabase, aplicar a migração e ligar Auth (Apple/Google/e-mail).
2. ✅ Estilo de mapa escuro e mapas offline da rota (OpenFreeMap). Antes de publicar nas lojas, Valhalla próprio em vez do servidor público.
3. Ecrã do lado do contacto: ver a viagem e as chegadas em tempo real.
4. ✅ Gravação de voltas e publicação na comunidade: GPS filtrado (`services/recording/recorder.ts`: precisão ≤50 m, passos ≥15 m, saltos >260 km/h ignorados), simplificação Douglas–Peucker (~10 m) antes de enviar, `routes` com `source = 'comunidade'`, vista `v_community_routes` (RLS de quem pergunta), classificação por estrelas (`route_ratings`, sem votar na própria). Perguntas moderadas por quem publicou (`route_questions`, `moderate_question()`, aviso push nos dois sentidos). Falta: fotos georreferenciadas.
5. ✅ Filtro de qualidade das voltas (`services/recording/quality.ts` + `supabase/migrations/20261219000000_qualidade_rotas.sql`): regras mínimas (≥15 km, ≥15 min a rodar, ≥3 pontos GPS/km, falhas de sinal ≤20% e ≤5 km seguidos) e nota de interesse 0–100 (curvas feitas a rodar, subida por km, % autoestrada/devagar, volta circular ou ponto de interesse). O trigger `routes_quality_gate` volta a aplicar os limites: nota ≥50 → pública "por validar"; 30–49 → em revisão; resto → só no perfil. Avaliações validam (≥3 com média ≥3,5) ou mandam para revisão (média <2,5); 3 denúncias (5 se validada) escondem a volta. Fila do admin: `admin_review_queue()` / `admin_review_route()`. A gravação pode ser pausada (GPS desligado; o troço até ao primeiro ponto depois de retomar não conta).
5b. ✅ Perfis públicos e mensagens privadas (`supabase/migrations/20261220000000_mensagens.sql`): `/motard/[username]` (via `rider_profile()`, voltas públicas do autor, mota), `search_riders()` para a pesquisa por motard. Mensagens em `direct_messages`, só lidas por quem enviou/recebeu e escritas apenas por `send_message()` (confirma `profiles.allow_messages` — desligado por defeito — ou que o outro já escreveu, bloqueios e limites contra spam). `user_blocks` e `user_reports` (painel de admin: `admin_user_reports()`). O sino (`HeaderActions`) soma mensagens por ler e perguntas por responder e abre `/avisos`; atualiza por Supabase Realtime e de minuto a minuto. Aviso push Expo a quem recebe.
6. Validar a regulamentação de cada país e preencher `last_verified_at`.
7. Fase 2: oficinas oficiais por marca ao longo da rota (`workshops_along_route()`).
