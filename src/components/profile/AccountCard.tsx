import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { isBackendConfigured, sendLoginCode, signOut, useSession, verifyLoginCode } from '@/api/auth';
import { AppText, Banner, Card, GloveButton } from '@/components/ui';
import { colors, radius, spacing, touch, typography } from '@/theme';

/** Entrar com código enviado por email (sem palavra-passe, fácil de usar numa paragem). */
export function AccountCard() {
  const { session } = useSession();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'email' | 'code'>('email');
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
          <AppText color="textSecondary">Enviamos-te um código por email. Sem palavras-passe.</AppText>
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
            label="Enviar código"
            icon="mail"
            loading={busy}
            disabled={!/^\S+@\S+\.\S+$/.test(email.trim())}
            onPress={() => run(async () => {
              await sendLoginCode(email);
              setStep('code');
            })}
          />
        </>
      ) : (
        <>
          <AppText color="textSecondary">Escreve o código que recebeste em {email.trim()}.</AppText>
          <TextInput
            value={code}
            onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 8))}
            placeholder="123456"
            placeholderTextColor={colors.textMuted}
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            accessibilityLabel="Código"
            style={[styles.input, styles.code]}
          />
          <GloveButton
            label="Confirmar"
            icon="checkmark"
            loading={busy}
            disabled={code.length < 6}
            onPress={() => run(() => verifyLoginCode(email, code))}
          />
          <GloveButton label="Usar outro email" variant="ghost" onPress={() => { setStep('email'); setCode(''); }} />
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
  code: { ...typography.metric, letterSpacing: 8, textAlign: 'center' },
});
