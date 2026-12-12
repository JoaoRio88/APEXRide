import { useMythicRoutes } from '@/api/mythicRoutes';
import { MythicCard } from '@/components/explore/MythicCard';
import { AppText, Screen } from '@/components/ui';

/** "Ver todas": lista completa das rotas míticas. */
export default function RotasScreen() {
  const routes = useMythicRoutes();
  return (
    <Screen>
      <AppText color="textSecondary">Rotas clássicas divididas por etapas, com regras de cada país pelo caminho.</AppText>
      {routes.map((r) => (
        <MythicCard key={r.id} route={r} photoHeight={190} />
      ))}
    </Screen>
  );
}
