import { router } from 'expo-router';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { CommunityRouteCard } from '@/components/community/CommunityRouteCard';
import { AppText, Banner, GloveButton, Screen, SectionHeader } from '@/components/ui';
import { FreixoRouteCard } from '@/components/community/FreixoRouteCard';
import { freixoRoutes } from '@/data/freixoRoutes';
import { useRecording } from '@/state/useRecording';
import { formatKm } from '@/utils/format';

export default function ComunidadeScreen() {
  const { source, routes } = useCommunityRoutes();
  const { recording } = useRecording();
  const mine = routes.filter((r) => r.mine);
  // Sem servidor não mostramos voltas inventadas: só as reais da comunidade.
  const others = source === 'supabase' ? routes.filter((r) => !r.mine) : [];
  const pendingTotal = mine.reduce((a, r) => a + (r.pendingQuestions ?? 0), 0);

  return (
    <Screen brand title="Comunidade" subtitle="Grava as tuas voltas e descobre as dos outros motards">
      {recording?.status === 'a-gravar' ? (
        <GloveButton
          label={`A gravar · ${formatKm(recording.distanceKm)} — abrir`}
          icon="radio-button-on"
          size="hero"
          variant="success"
          onPress={() => router.push('/gravar')}
        />
      ) : recording?.status === 'parada' ? (
        <GloveButton label="Guardar a volta gravada" icon="save" size="hero" onPress={() => router.push('/gravar')} />
      ) : (
        <GloveButton label="Gravar uma volta" icon="radio-button-on" size="hero" onPress={() => router.push('/gravar')} />
      )}

      {pendingTotal ? (
        <Banner tone="warning" title={`${pendingTotal} ${pendingTotal === 1 ? 'pergunta nova' : 'perguntas novas'} nas tuas voltas`}>
          <AppText color="textSecondary">Abre a volta para responder e decidir se a pergunta fica pública.</AppText>
        </Banner>
      ) : null}

      {mine.length ? (
        <>
          <SectionHeader title="As minhas voltas" />
          {mine.map((r) => (
            <CommunityRouteCard key={r.id} route={r} />
          ))}
        </>
      ) : null}

      <SectionHeader title="Da comunidade" hint="Voltas públicas, as mais recentes primeiro" />
      {others.map((r) => (
        <CommunityRouteCard key={r.id} route={r} />
      ))}
      {!others.length ? (
        <Banner tone="info" title="Ainda não há voltas partilhadas">
          <AppText color="textSecondary">Grava a tua próxima volta e sê o primeiro a partilhar.</AppText>
        </Banner>
      ) : null}

      <SectionHeader title="Voltas míticas a partir do Freixo" hint="Saída da Galp do Freixo (Porto). Toca para planear com o traçado real." />
      {freixoRoutes.map((r) => (
        <FreixoRouteCard key={r.id} route={r} />
      ))}

    </Screen>
  );
}
