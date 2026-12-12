import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { signOut, useSession } from '@/api/auth';
import { acceptPrivacy, usePrivacyConsent } from '@/api/privacy';
import { ConsentCheck } from '@/components/ConsentCheck';
import { AppText, GloveButton } from '@/components/ui';
import { privacySections } from '@/data/privacy';
import { colors, spacing } from '@/theme';

/**
 * Quem já tem sessão mas ainda não aceitou esta versão da política (ex.: contas
 * criadas antes de existir) tem de aceitar ou sair. Sem sessão não bloqueia nada.
 */
export function PrivacyGate() {
  const { session } = useSession();
  const { ready, accepted } = usePrivacyConsent();
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPolicy, setShowPolicy] = useState(false);
  if (!session || !ready || accepted) return null;

  return (
    <Modal visible animationType="fade" onRequestClose={() => undefined}>
      <SafeAreaView style={styles.root}>
        <ScrollView contentContainerStyle={styles.content}>
          <AppText variant="h1">A tua privacidade</AppText>
          <AppText color="textSecondary">
            Para continuares, confirma que aceitas que a APEXRide guarde os teus dados. Guardamos só o necessário, o
            contacto de confiança fica encriptado, as voltas são privadas por defeito e podes apagar a conta e tudo o que
            é teu a qualquer momento no Perfil.
          </AppText>
          <ConsentCheck value={checked} onChange={setChecked} onReadPolicy={() => setShowPolicy(!showPolicy)} />
          {showPolicy
            ? privacySections.map((sec) => (
                <View key={sec.title} style={{ gap: spacing.xs }}>
                  <AppText variant="h3">{sec.title}</AppText>
                  {sec.body.map((b) => (
                    <AppText key={b} color="textSecondary">
                      • {b}
                    </AppText>
                  ))}
                </View>
              ))
            : null}
          <View style={{ gap: spacing.md }}>
            <GloveButton
              label="Aceitar e continuar"
              icon="checkmark-circle"
              variant="success"
              size="hero"
              disabled={!checked}
              loading={busy}
              onPress={async () => {
                setBusy(true);
                try {
                  await acceptPrivacy();
                } finally {
                  setBusy(false);
                }
              }}
            />
            <GloveButton label="Não aceito, terminar sessão" icon="log-out" variant="secondary" onPress={() => signOut()} />
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg },
});
