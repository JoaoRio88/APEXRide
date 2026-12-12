@AGENTS.md

## APEXRide

- Língua da UI e dos comentários: português de Portugal.
- Antes de dar uma tarefa por concluída: `npm run typecheck` e `npm test`.
- `src/services`, `src/utils`, `src/domain` e `src/data` usam imports relativos e não podem importar React Native (correm em Node nos testes).
- Acesso ao Supabase só em `src/api/` (sempre com fallback para os dados mock); APIs da plataforma (partilha, ficheiros) em `src/platform/`.
- `supabase/seed.sql` é gerado: alterar `src/data/mock` e correr `npm run seed:generate`.
- Alvos de toque: mínimo `touch.glove` (56px). Não usar sliders finos; usar `ChipGroup`.
