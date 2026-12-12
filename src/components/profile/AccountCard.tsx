import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { isBackendConfigured, sendLoginLink, signOut, useSession } from '@/api/auth';
import { AppText, Banner, Card, GloveButton } from '@/components/ui';
import { colors, radius, spacing, touch, typography } from '@/theme';

/** Entrar com link enviado por email (sem palavra-passe). */
export function AccountCard() {
  const { session } = useSession();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<'email' | 'sent'>('email');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isBackendConfigured) {
    return (
      <Banner tone="info" title="Modo demonstração">
        <AppText color="textSecondary">Sem servidor ligado: os dados são de exemplo e não ficam guardados.</AppText>
      </Banner>
    );
  }

  if (session) {
    return (
      <Card accent={colors.success}>
        <AppText variant="caption" color="textSecondary">
          Sessão iniciada
        </AppText>
        <AppText variant="bodyStrong">{session.user.email}</AppText>
        <GloveButton label="Terminar sessão" icon="log-out" variant="secondary" onPress={() => signOut()} />
      </Card>
    );
  }

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card accent={colors.primary}>
      <AppText variant="h3">Entrar</AppText>
      {step === 'email' ? (
        <>
          <AppText color="textSecondary">Enviamos-te um link por email. Sem palavras-passe.</AppText>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="o.teu@email.pt"
            placeholderTextColor={colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            accessibilityLabel="Email"
            style={styles.input}
          />
          <GloveButton
            label="Enviar link"
            icon="mail"
            loading={busy}
            disabled={!/^\S+@\S+\.\S+$/.test(email.trim())}
            onPress={() => run(async () => {
              await sendLoginLink(email);
              setStep('sent');
            })}
          />
        </>
      ) : (
        <>
          <AppText color="textSecondary">
            Enviámos um link para {email.trim()}. Abre o email neste telemóvel e toca em “Log In”: a app abre já com a sessão iniciada.
          </AppText>
          <GloveButton label="Reenviar link" icon="refresh" variant="secondary" loading={busy} onPress={() => run(() => sendLoginLink(email))} />
          <GloveButton label="Usar outro email" variant="ghost" onPress={() => setStep('email')} />
        </>
      )}
      {error ? (
        <AppText variant="caption" style={{ color: colors.danger }}>
          {error}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: touch.glove,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.lg,
    ...typography.body,
  },
});
