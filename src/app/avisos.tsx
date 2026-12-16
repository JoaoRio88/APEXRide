import { router } from 'expo-router';
import { View } from 'react-native';
import { useSession } from '@/api/auth';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { useInbox } from '@/api/messages';
import { RiderAvatar } from '@/components/community/RiderAvatar';
import { AppText, Banner, Card, GloveButton, Screen, SectionHeader } from '@/components/ui';
import { colors, radius, spacing } from '@/theme';
import { badgeText, messageTime } from '@/utils/messages';

/** O que o sino assinala: mensagens privadas por ler e perguntas às minhas voltas. */
export default function AvisosScreen() {
  const { session } = useSession();
  const { conversations, loaded } = useInbox();
  const { routes } = useCommunityRoutes();
  const withQuestions = routes.filter((r) => r.mine && (r.pendingQuestions ?? 0) > 0);

  return (
    <Screen>
      {withQuestions.length ? (
        <>
          <SectionHeader title="Perguntas por responder" />
          {withQuestions.map((r) => (
            <Card
              key={r.id}
              accent={colors.warning}
              onPress={() => router.push({ pathname: '/volta/[id]', params: { id: r.id } })}
              accessibilityLabel={`Responder às perguntas de ${r.title}`}
            >
              <AppText variant="h3" numberOfLines={1}>
                {r.title}
              </AppText>
              <AppText color="textSecondary">
                {r.pendingQuestions === 1 ? '1 pergunta à espera da tua resposta' : `${r.pendingQuestions} perguntas à espera da tua resposta`}
              </AppText>
            </Card>
          ))}
        </>
      ) : null}

      <SectionHeader title="Mensagens" />
      {!session ? (
        <Banner tone="info" title="Entra na tua conta">
          <AppText color="textSecondary">Com sessão iniciada podes trocar mensagens privadas com outros motards.</AppText>
          <GloveButton label="Ir para o Perfil" icon="person" variant="secondary" onPress={() => router.navigate('/perfil')} />
        </Banner>
      ) : !loaded ? (
        <AppText color="textSecondary">A carregar…</AppText>
      ) : conversations.length ? (
        conversations.map((c) => {
          const name = c.displayName || `@${c.username}`;
          const badge = badgeText(c.unread);
          return (
            <Card
              key={c.otherId}
              accent={c.unread ? colors.primary : undefined}
              onPress={() => router.push({ pathname: '/mensagens/[id]', params: { id: c.otherId, nome: name, utilizador: c.username } })}
              accessibilityLabel={`Conversa com ${name}${c.unread ? `, ${c.unread} por ler` : ''}`}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <RiderAvatar url={c.avatarUrl} name={name} size={52} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <AppText variant="bodyStrong" numberOfLines={1} style={{ flex: 1 }}>
                      {name}
                    </AppText>
                    <AppText variant="caption" color="textMuted">
                      {messageTime(c.lastAt)}
                    </AppText>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                    <AppText color={c.unread ? 'text' : 'textSecondary'} numberOfLines={1} style={{ flex: 1 }}>
                      {c.lastFromMe ? 'Tu: ' : ''}
                      {c.lastBody}
                    </AppText>
                    {badge ? (
                      <View style={{ minWidth: 24, height: 24, borderRadius: radius.pill, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 }}>
                        <AppText variant="caption" style={{ color: colors.onPrimary, fontWeight: '800' }}>
                          {badge}
                        </AppText>
                      </View>
                    ) : null}
                  </View>
                </View>
              </View>
            </Card>
          );
        })
      ) : (
        <AppText color="textSecondary">
          Ainda não tens mensagens. Abre o perfil de um motard (toca no nome dele numa volta) para lhe escrever, se ele aceitar mensagens.
        </AppText>
      )}
    </Screen>
  );
}
