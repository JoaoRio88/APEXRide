import { Linking, Pressable, View } from 'react-native';
import { useRegulations } from '@/api/regulations';
import { AppText, Card, Screen, Tag } from '@/components/ui';
import { colors, spacing, touch } from '@/theme';
import { formatIsoDate } from '@/utils/format';

/** Regras e equipamento obrigatório por país (Portugal, Espanha, França, Andorra). */
export default function RegrasScreen() {
  const regulations = useRegulations();
  return (
    <Screen title="Regras por país" subtitle="Equipamento obrigatório e regras para motas">
      {regulations.map((reg) => (
        <Card key={reg.country} accent={colors.warning}>
          <AppText variant="h2">
            {reg.flag} {reg.name}
          </AppText>
          <AppText variant="label" color="textSecondary">
            Emergência: {reg.emergencyNumber}
          </AppText>
          {reg.items.map((i) => (
            <Pressable
              key={i.id}
              accessibilityRole="link"
              accessibilityHint="Abre a fonte oficial"
              onPress={() => Linking.openURL(i.sourceUrl).catch(() => undefined)}
              style={({ pressed }) => ({
                flexDirection: 'row',
                gap: spacing.sm,
                alignItems: 'flex-start',
                minHeight: touch.glove,
                opacity: pressed ? 0.7 : 1,
              })}
            >
              <Tag
                label={i.level === 'obrigatorio' ? (i.kind === 'equipamento' ? 'OBRIGATÓRIO' : 'LEI') : 'RECOMENDADO'}
                color={i.level === 'obrigatorio' ? colors.warning : colors.textSecondary}
              />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{i.title}</AppText>
                <AppText variant="caption" color="textSecondary">
                  {i.detail}
                </AppText>
                <AppText variant="caption" color={i.lastVerified ? 'textMuted' : 'warning'}>
                  {i.lastVerified ? `Fonte verificada em ${formatIsoDate(i.lastVerified)}` : 'Por confirmar na fonte oficial'}
                </AppText>
              </View>
            </Pressable>
          ))}
        </Card>
      ))}
      <AppText variant="caption" color="textMuted">
        Toca numa regra para abrir a fonte. Informação indicativa: as leis mudam. Confirma nas fontes oficiais antes de partir.
      </AppText>
    </Screen>
  );
}
