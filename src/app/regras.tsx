import { View } from 'react-native';
import { useRegulations } from '@/api/regulations';
import { AppText, Card, Screen, Tag } from '@/components/ui';
import { colors, spacing } from '@/theme';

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
            <View key={i.id} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
              <Tag
                label={i.level === 'obrigatorio' ? (i.kind === 'equipamento' ? 'OBRIGATÓRIO' : 'LEI') : 'RECOMENDADO'}
                color={i.level === 'obrigatorio' ? colors.warning : colors.textSecondary}
              />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{i.title}</AppText>
                <AppText variant="caption" color="textSecondary">
                  {i.detail}
                </AppText>
              </View>
            </View>
          ))}
        </Card>
      ))}
      <AppText variant="caption" color="textMuted">
        Informação indicativa. Confirma nas fontes oficiais antes de partir.
      </AppText>
    </Screen>
  );
}
