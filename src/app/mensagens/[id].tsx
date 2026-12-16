import { Ionicons } from '@expo/vector-icons';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '@/api/auth';
import { sendMessage, useInbox, useThread } from '@/api/messages';
import { AppText, Banner } from '@/components/ui';
import { colors, radius, spacing, touch, typography } from '@/theme';
import { MESSAGE_MAX, messageTime } from '@/utils/messages';

/** Conversa privada com um motard. */
export default function ConversaScreen() {
  const params = useLocalSearchParams<{ id: string; nome?: string; utilizador?: string }>();
  const id = params.id;
  // Aberta por um aviso push: o nome vem da lista de conversas.
  const conv = useInbox().conversations.find((c) => c.otherId === id);
  const utilizador = params.utilizador || conv?.username;
  const nome = params.nome || conv?.displayName || undefined;
  const { session } = useSession();
  const { messages, loading, error, reload } = useThread(id);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const insets = useSafeAreaInsets();
  const title = nome || (utilizador ? `@${utilizador}` : 'Mensagens');

  const send = async () => {
    if (!id || !text.trim()) return;
    setSending(true);
    try {
      await sendMessage(id, text);
      setText('');
      reload();
    } catch (e) {
      Alert.alert('Não foi possível enviar', e instanceof Error ? e.message : String(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}>
      <Stack.Screen
        options={{
          title,
          headerRight: utilizador
            ? () => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Ver o perfil de ${title}`}
                  onPress={() => router.push({ pathname: '/motard/[username]', params: { username: utilizador } })}
                  style={styles.headerBtn}
                >
                  <Ionicons name="person-circle-outline" size={30} color={colors.text} />
                </Pressable>
              )
            : undefined,
        }}
      />
      <ScrollView
        ref={scroll}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}
        keyboardShouldPersistTaps="handled"
      >
        {!session ? (
          <Banner tone="info" title="Entra na tua conta">
            <AppText color="textSecondary">As mensagens privadas precisam de sessão iniciada.</AppText>
          </Banner>
        ) : null}
        {error ? (
          <Banner tone="warning" title="Não foi possível ler a conversa">
            <AppText color="textSecondary">{error}</AppText>
          </Banner>
        ) : null}
        {loading ? (
          <AppText color="textSecondary">A carregar…</AppText>
        ) : !messages.length && session ? (
          <AppText color="textSecondary" style={{ textAlign: 'center', marginTop: spacing.xl }}>
            Ainda não há mensagens. Diz olá a {title}!
          </AppText>
        ) : null}
        {messages.map((m) => (
          <View key={m.id} style={[styles.bubble, m.fromMe ? styles.mine : styles.theirs]}>
            <AppText style={{ color: m.fromMe ? colors.onPrimary : colors.text }}>{m.body}</AppText>
            <AppText variant="caption" style={{ color: m.fromMe ? colors.onPrimary : colors.textMuted, opacity: 0.85, alignSelf: 'flex-end' }}>
              {messageTime(m.createdAt)}
              {m.fromMe && m.readAt ? ' · lida' : ''}
            </AppText>
          </View>
        ))}
      </ScrollView>
      {session ? (
        <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Escreve uma mensagem…"
            placeholderTextColor={colors.textMuted}
            maxLength={MESSAGE_MAX}
            multiline
            style={styles.input}
            accessibilityLabel="Mensagem"
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Enviar mensagem"
            accessibilityState={{ disabled: sending || !text.trim(), busy: sending }}
            disabled={sending || !text.trim()}
            onPress={send}
            style={({ pressed }) => [styles.send, { opacity: sending || !text.trim() ? 0.5 : pressed ? 0.85 : 1 }]}
          >
            <Ionicons name="send" size={24} color={colors.onPrimary} />
          </Pressable>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  list: { padding: spacing.lg, gap: spacing.sm },
  bubble: { maxWidth: '82%', borderRadius: radius.lg, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, gap: 2 },
  mine: { alignSelf: 'flex-end', backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  theirs: { alignSelf: 'flex-start', backgroundColor: colors.surfaceRaised, borderBottomLeftRadius: 4 },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  input: {
    flex: 1,
    minHeight: touch.glove,
    maxHeight: 140,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
  send: { width: touch.glove, height: touch.glove, borderRadius: touch.glove / 2, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  headerBtn: { width: touch.glove, height: touch.glove, alignItems: 'center', justifyContent: 'center' },
});
