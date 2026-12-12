import { View } from 'react-native';
import { AppText, Card, Screen } from '@/components/ui';
import { PRIVACY_VERSION, privacySections } from '@/data/privacy';
import { colors, spacing } from '@/theme';

/** Política de privacidade (sempre acessível, também antes de entrar). */
export default function PrivacidadeScreen() {
  return (
    <Screen>
      <AppText color="textSecondary">Em linguagem simples: o que a APEXRide guarda, porquê e como podes apagar tudo.</AppText>
      {privacySections.map((s) => (
        <Card key={s.title}>
          <AppText variant="h3">{s.title}</AppText>
          {s.body.map((b) => (
            <View key={b} style={{ flexDirection: 'row', gap: spacing.sm }}>
              <AppText style={{ color: colors.primary }}>•</AppText>
              <AppText color="textSecondary" style={{ flex: 1 }}>
                {b}
              </AppText>
            </View>
          ))}
        </Card>
      ))}
      <AppText variant="caption" color="textMuted">
        Versão de {PRIVACY_VERSION.split('-').reverse().join('/')}.
      </AppText>
    </Screen>
  );
}
