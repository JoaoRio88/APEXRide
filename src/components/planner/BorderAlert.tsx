import { View } from 'react-native';
import { AppText, Banner, Tag } from '@/components/ui';
import { countryFlags, countryNames } from '@/data/mock/countries';
import { useRegulations } from '@/api/regulations';
import type { PlannedRoute } from '@/domain/types';
import { colors, spacing } from '@/theme';

/**
 * Banner âmbar com a regulamentação e o equipamento obrigatório de cada país
 * atravessado. Só aparece quando a rota cruza pelo menos uma fronteira.
 */
export function BorderAlert({ route }: { route: PlannedRoute }) {
  const regulations = useRegulations();
  if (!route.crossings.length) return null;

  const title = route.crossings
    .map((c, i) => (i === 0 ? `${countryFlags[c.from]} → ${countryFlags[c.to]}` : `→ ${countryFlags[c.to]}`))
    .join(' ');

  return (
    <Banner tone="warning" title={`Atravessas ${route.crossings.length === 1 ? 'uma fronteira' : `${route.crossings.length} fronteiras`}  ${title}`}>
      {route.countries.map((code) => {
        const reg = regulations.find((r) => r.country === code);
        if (!reg) return null;
        const mandatory = reg.items.filter((i) => i.level === 'obrigatorio');
        const recommended = reg.items.filter((i) => i.level === 'recomendado');
        return (
          <View key={code} style={{ gap: spacing.xs, marginTop: spacing.sm }}>
            <AppText variant="h3">
              {reg.flag} {countryNames[code]} · SOS {reg.emergencyNumber}
            </AppText>
            {mandatory.map((i) => (
              <View key={i.id} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
                <Tag label={i.kind === 'equipamento' ? 'OBRIGATÓRIO' : 'LEI'} color={colors.warning} />
                <View style={{ flex: 1 }}>
                  <AppText variant="bodyStrong">{i.title}</AppText>
                  <AppText variant="caption" color="textSecondary">
                    {i.detail}
                  </AppText>
                </View>
              </View>
            ))}
            {recommended.length ? (
              <AppText variant="caption" color="textSecondary">
                Recomendado: {recommended.map((i) => i.title).join(' · ')}
              </AppText>
            ) : null}
          </View>
        );
      })}
      <AppText variant="caption" color="textMuted" style={{ marginTop: spacing.sm }}>
        Informação indicativa. Confirma nas fontes oficiais antes de partir.
      </AppText>
    </Banner>
  );
}
