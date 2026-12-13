import { Image } from 'expo-image';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { isBackendConfigured, useSession } from '@/api/auth';
import { SignInForm } from '@/components/profile/AccountCard';
import { AppText } from '@/components/ui';
import { privacySections } from '@/data/privacy';
import { colors, spacing } from '@/theme';

const perks = [
  'Guardar as tuas voltas, a mota e o perfil',
  'Ganhar selos e subir de nível',
  'Partilhar e perguntar na comunidade',
  'Avisar o contacto de confiança em cada etapa',
];

/**
 * Registo obrigatório: sem sessão, a app abre neste ecrã. A conta cria-se com o
 * código de 6 dígitos enviado por email (o mesmo serve para voltar a entrar).
 * Fica por baixo da animação de entrada e por cima de tudo o resto.
 */
export function AuthGate() {
  const { session, ready } = useSession();
  const [showPolicy, setShowPolicy] = useState(false);
  if (!isBackendConfigured || !ready || session) return null;

  return (
    <View style={styles.root}>
      <SafeAreaView style={{ flex: 1 }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <View style={styles.brand}>
              <Image source={require('../../assets/logo-symbol.png')} style={styles.logo} contentFit="contain" accessibilityLabel="APEXRide" />
              <AppText style={styles.word} accessibilityRole="header">
                <AppText style={[styles.word, { color: colors.primary }]}>APEX</AppText>Ride
              </AppText>
              <AppText color="textSecondary" style={{ textAlign: 'center' }}>
                Rotas, etapas e chegada em segurança
              </AppText>
            </View>
            <View style={{ gap: spacing.xs }}>
              {perks.map((p) => (
                <AppText key={p} color="textSecondary">
                  <AppText style={{ color: colors.primary }}>✓ </AppText>
                  {p}
                </AppText>
              ))}
            </View>
            <SignInForm onReadPolicy={() => setShowPolicy(!showPolicy)} />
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
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.background, zIndex: 90 },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  brand: { alignItems: 'center', gap: spacing.xs, marginTop: spacing.lg },
  logo: { width: 96, height: 129 },
  word: { fontSize: 36, lineHeight: 42, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
});
