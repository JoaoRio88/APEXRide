# APEXRide

App mobile (iOS e Android) de planeamento de viagens e comunidade motard: rotas míticas, planeador com alertas de fronteira, "Ideia de Café" e aviso automático ao contacto de confiança em cada etapa.

## Stack

| Camada | Escolha | Porquê |
| --- | --- | --- |
| App | Expo SDK 58 + React Native + TypeScript, Expo Router | Um código para iOS/Android, builds na cloud (EAS), OTA updates |
| Mapas | MapLibre GL Native (`@maplibre/maplibre-react-native` v11) + tiles OSM | Sem Google Maps, regiões offline com `OfflineManager` |
| Routing | Valhalla, perfil `motorcycle` | Perfil nativo de mota: `use_highways`, `use_tolls`, `use_trails` |
| Backend | Supabase (PostgreSQL + PostGIS, Auth, Storage, Edge Functions) | Queries geoespaciais e RLS sem servidor próprio |
| Trocas | GPX 1.1 (importar/exportar) | Compatível com Garmin, TomTom, Calimoto, Kurviger |

## Arrancar

```bash
npm install
cp .env.example .env.local      # opcional: sem variáveis a app usa dados mock
npm run typecheck
npm test                        # testes dos serviços (fronteiras, Ideia de Café, GPX, Valhalla, avisos)
npx expo start                  # Expo Go / web: UI completa com mapa esquemático
```

O MapLibre é um módulo nativo. Para ver o mapa real é preciso uma development build:

```bash
npx eas-cli@latest build --profile development --platform android   # ou ios
# ou localmente: npx expo run:android
```

No Expo Go e na web o componente `ApexMap` mostra automaticamente um mapa esquemático (pontos e traçados), para iterar na UI sem build nativa.

## Estrutura

```
src/
  app/                      Ecrãs (Expo Router)
    (tabs)/                 Explorar · Planeador · Ideia de Café · Perfil & Garagem
    rota/[id].tsx           Detalhe de rota mítica
  components/
    ui/                     Design system "Modo Luvas" (botões 56px+, toggles de linha inteira…)
    map/                    ApexMap (MapLibre nativo ou esquemático), estilo e regiões offline
    planner/                Pesquisa, lista de paragens, alerta de fronteira, etapas
  theme/                    Cores, espaçamento, alvos de toque, tipografia
  domain/types.ts           Tipos do domínio
  services/                 Lógica pura e testada: routing, fronteiras, POIs, Ideia de Café, GPX, segurança
  data/mock/                Dados realistas PT/ES (+FR/AD) enquanto o backend não está ligado
  state/                    Estado global leve e localização
supabase/
  migrations/               Esquema PostgreSQL + PostGIS + RLS + Storage
  seed.sql                  Países, marcas, crachás, regulamentação (rascunho), N222
  functions/notify-stage-arrival/   Edge Function do aviso por etapa (SMS/WhatsApp via Twilio)
docs/ARQUITETURA.md         Decisões, offline-first e próximos passos
```

## Avisos importantes

- **Regulamentação por país**: os textos em `src/data/mock/regulations.ts` e `supabase/seed.sql` são um rascunho. Cada item tem de ser validado na fonte oficial (ANSR, DGT, Sécurité Routière, Govern d'Andorra) antes de ir para produção.
- **Fronteiras**: os contornos em `src/data/mock/countries.ts` são grosseiros e servem só para a demonstração. Em produção usam-se polígonos Natural Earth/OSM (PostGIS online, GeoJSON simplificado offline).
- **Aviso ao contacto**: só é enviado com consentimento do utilizador *e* confirmação do contacto (opt-in). O WhatsApp exige um template aprovado pela Meta.
