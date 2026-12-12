import { router } from 'expo-router';
import { View } from 'react-native';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { CommunityRouteCard } from '@/components/community/CommunityRouteCard';
import { AppText, Banner, GloveButton, Screen, SectionHeader } from '@/components/ui';
import { communityRoutes as demoRoutes } from '@/data/mock/community';
import { useRecording } from '@/state/useRecording';
import { spacing } from '@/theme';
import { formatKm } from '@/utils/format';

export default function ComunidadeScreen() {
  const { source, routes } = useCommunityRoutes();
  const { recording } = useRecording();
  const mine = routes.filter((r) => r.mine);
  const others = routes.filter((r) => !r.mine);
  const pendingTotal = mine.reduce((a, r) => a + (r.pendingQuestions ?? 0), 0);
  const showDemo = source === 'exemplos' || others.length === 0;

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
      {source === 'supabase' && !others.length ? (
        <Banner tone="info" title="Ainda não há voltas partilhadas">
          <AppText color="textSecondary">Grava a tua próxima volta e sê o primeiro a partilhar.</AppText>
        </Banner>
      ) : null}

      {showDemo && source === 'supabase' ? (
        <View style={{ gap: spacing.md }}>
          <SectionHeader title="Exemplos" hint="Dados de demonstração, para veres como fica" />
          {demoRoutes.map((r) => (
            <CommunityRouteCard key={r.id} route={r} demo />
          ))}
        </View>
      ) : null}
      {source === 'exemplos' ? (
        <AppText variant="caption" color="textMuted">
          Sem ligação ao servidor: a mostrar exemplos de demonstração.
        </AppText>
      ) : null}
    </Screen>
  );
}
