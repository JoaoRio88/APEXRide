import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { linkContactByCode, myLinkCode, unlinkContact } from '@/api/safetyContacts';
import { AppText, Card, GloveButton } from '@/components/ui';
import { colors, radius, spacing, touch, typography } from '@/theme';

type Props = {
  /** Nome da conta ligada ao meu contacto de confiança (null se não houver). */
  linkedName: string | null | undefined;
  onLinked: (name: string | null) => void;
  /** O contacto já foi guardado no servidor (requisito para ligar). */
  contactSaved: boolean;
};

/**
 * Avisos pela app (push gratuito) quando o contacto também tem a APEXRide:
 * - "O meu código": para quem me quer acompanhar;
 * - "Ligar à app do contacto": escrevo o código que ele me deu.
 */
export function AppLinkCard({ linkedName, onLinked, contactSaved }: Props) {
  const [code, setCode] = useState('');
  const [mine, setMine] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMsg(null);
    try {
      await fn();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card accent={linkedName ? colors.success : colors.route}>
      <AppText variant="h3">Avisos pela app</AppText>
      <AppText color="textSecondary">
        Se o teu contacto também tiver a APEXRide, recebe uma notificação automática e gratuita em cada chegada. Senão, envias tu pelo WhatsApp com um toque.
      </AppText>

      {linkedName ? (
        <>
          <AppText variant="bodyStrong" color="success">
            Ligado à app de {linkedName}
          </AppText>
          <GloveButton label="Desligar" variant="ghost" loading={busy} onPress={() => run(async () => { await unlinkContact(); onLinked(null); })} />
        </>
      ) : (
        <>
          <TextInput
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
            placeholder="Código do contacto"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            autoCorrect={false}
            accessibilityLabel="Código do contacto"
            style={styles.input}
          />
          <GloveButton
            label="Ligar à app do contacto"
            icon="link"
            loading={busy}
            disabled={code.length !== 8 || !contactSaved}
            onPress={() => run(async () => onLinked(await linkContactByCode(code)))}
          />
          {!contactSaved ? (
            <AppText variant="caption" color="textSecondary">
              Guarda primeiro o contacto de confiança.
            </AppText>
          ) : null}
        </>
      )}

      <View style={styles.divider} />
      <AppText variant="label" color="textSecondary">
        És tu o contacto de alguém? Dá-lhe o teu código:
      </AppText>
      {mine ? (
        <AppText variant="display" style={styles.code} selectable accessibilityLabel={`O teu código: ${mine.split('').join(' ')}`}>
          {mine}
        </AppText>
      ) : (
        <GloveButton label="Mostrar o meu código" icon="qr-code" variant="secondary" loading={busy} onPress={() => run(async () => setMine(await myLinkCode()))} />
      )}
      {msg ? (
        <AppText variant="caption" color="warning">
          {msg}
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
    letterSpacing: 4,
    ...typography.h3,
  },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  code: { letterSpacing: 6, textAlign: 'center', color: colors.primary },
});
