import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { askQuestion, deleteQuestion, moderateQuestion, RouteQuestion, useRouteQuestions } from '@/api/routeQuestions';
import { AppText, Card, GloveButton, SectionHeader, Tag } from '@/components/ui';
import type { CommunityRoute } from '@/domain/types';
import { colors, radius, spacing, touch, typography } from '@/theme';

type Props = { route: CommunityRoute; userId: string | null };

/**
 * Perguntas e respostas de uma volta. Quem pergunta vê logo a sua pergunta
 * ("à espera"); os outros só a veem quando quem publicou a aprova.
 */
export function QuestionsSection({ route, userId }: Props) {
  const { questions, available, reload } = useRouteQuestions(route.id);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  if (!available) return null;

  const published = questions.filter((q) => q.status === 'publicada');
  const pendingToModerate = route.mine ? questions.filter((q) => q.status === 'pendente') : [];
  const myWaiting = questions.filter((q) => q.mine && q.status !== 'publicada');
  const canAsk = !!userId && !route.mine && route.visibility === 'publica';

  const send = async () => {
    if (!userId || draft.trim().length < 5) return;
    setSending(true);
    try {
      await askQuestion(userId, route.id, draft);
      setDraft('');
      await reload();
    } catch (e) {
      Alert.alert('Não foi possível enviar', e instanceof Error ? e.message : String(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={{ gap: spacing.md }}>
      <SectionHeader
        title="Perguntas e respostas"
        hint={route.mine ? 'Só ficam públicas as que aprovares' : `Aprovadas por @${route.author}`}
      />

      {pendingToModerate.map((q) => (
        <ModerateCard key={q.id} question={q} onDone={reload} />
      ))}

      {published.length ? (
        published.map((q) => (
          <Card key={q.id}>
            <AppText variant="caption" color="textSecondary">
              @{q.author} perguntou
            </AppText>
            <AppText variant="bodyStrong">{q.body}</AppText>
            {q.answer ? (
              <View style={styles.answer}>
                <AppText variant="caption" color="primary">
                  {route.mine ? 'A tua resposta' : `Resposta de @${route.author}`}
                </AppText>
                <AppText>{q.answer}</AppText>
              </View>
            ) : null}
            {route.mine ? (
              <GloveButton label="Retirar" icon="eye-off" variant="ghost" onPress={() => confirmDelete(q, reload)} />
            ) : null}
          </Card>
        ))
      ) : !pendingToModerate.length ? (
        <AppText color="textSecondary">Ainda não há perguntas publicadas.</AppText>
      ) : null}

      {myWaiting.map((q) => (
        <Card key={q.id}>
          <Tag label={q.status === 'rejeitada' ? 'não publicada' : 'à espera de aprovação'} color={q.status === 'rejeitada' ? colors.textMuted : colors.warning} />
          <AppText>{q.body}</AppText>
          <GloveButton label="Apagar a minha pergunta" icon="trash" variant="ghost" onPress={() => confirmDelete(q, reload)} />
        </Card>
      ))}

      {canAsk ? (
        <Card>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={`Pergunta a @${route.author} sobre esta volta…`}
            placeholderTextColor={colors.textMuted}
            multiline
            maxLength={500}
            style={styles.input}
            accessibilityLabel="Escrever pergunta"
          />
          <AppText variant="caption" color="textMuted">
            Só fica visível para os outros depois de @{route.author} a aprovar. Recebes um aviso quando for respondida.
          </AppText>
          <GloveButton label="Enviar pergunta" icon="send" loading={sending} disabled={draft.trim().length < 5} onPress={send} />
        </Card>
      ) : !userId && !route.mine ? (
        <AppText color="textSecondary">Entra no Perfil para fazer perguntas.</AppText>
      ) : null}
    </View>
  );
}

function confirmDelete(q: RouteQuestion, after: () => Promise<void>) {
  Alert.alert('Apagar a pergunta?', q.body, [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: 'Apagar',
      style: 'destructive',
      onPress: async () => {
        try {
          await deleteQuestion(q.id);
          await after();
        } catch (e) {
          Alert.alert('Não foi possível apagar', e instanceof Error ? e.message : String(e));
        }
      },
    },
  ]);
}

/** Cartão de moderação: responder e publicar, publicar sem resposta, ou não publicar. */
function ModerateCard({ question, onDone }: { question: RouteQuestion; onDone: () => Promise<void> }) {
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);

  const act = async (publish: boolean) => {
    setBusy(true);
    try {
      await moderateQuestion(question.id, publish, publish ? answer : undefined);
      await onDone();
    } catch (e) {
      Alert.alert('Não foi possível guardar', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card accent={colors.warning}>
      <Tag label="nova pergunta" color={colors.warning} />
      <AppText variant="caption" color="textSecondary">
        @{question.author} perguntou
      </AppText>
      <AppText variant="bodyStrong">{question.body}</AppText>
      <TextInput
        value={answer}
        onChangeText={setAnswer}
        placeholder="A tua resposta (opcional)"
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={1000}
        style={styles.input}
        accessibilityLabel="Resposta"
      />
      <GloveButton
        label={answer.trim() ? 'Responder e publicar' : 'Publicar sem resposta'}
        icon="checkmark-circle"
        variant="success"
        loading={busy}
        onPress={() => act(true)}
      />
      <GloveButton label="Não publicar" icon="close-circle" variant="ghost" disabled={busy} onPress={() => act(false)} />
    </Card>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 88,
    textAlignVertical: 'top',
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
  answer: { borderLeftWidth: 3, borderLeftColor: colors.primary, paddingLeft: spacing.md, gap: spacing.xxs, minHeight: touch.min / 2 },
});
