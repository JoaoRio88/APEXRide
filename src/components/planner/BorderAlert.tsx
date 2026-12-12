import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { AppText, Banner, GloveButton, Tag } from '@/components/ui';
import { countryFlags, countryNames } from '@/data/mock/countries';
import { useRegulations } from '@/api/regulations';
import type { PlannedRoute } from '@/domain/types';
import { colors, spacing } from '@/theme';

/**
 * Banner âmbar com a regulamentação dos países onde a rota entra. Mostra primeiro
 * um resumo (equipamento obrigatório); o detalhe abre com um toque.
 * Só aparece quando a rota cruza pelo menos uma fronteira.
 */
export function BorderAlert({ route }: { route: PlannedRoute }) {
  const regulations = useRegulations();
  const [open, setOpen] = useState(false);
  if (!route.crossings.length) return null;

  const entered = [...new Set(route.crossings.map((c) => c.to))];
  const title = `REGULAMENTAÇÃO · ${entered.map((c) => `${countryFlags[c]} ${countryNames[c].toUpperCase()}`).join(', ')}`;

  return (
    <Banner tone="warning" title={title}>
      {entered.map((code) => {
        const reg = regulations.find((r) => r.country === code);
        if (!reg) return null;
        const mandatory = reg.items.filter((i) => i.level === 'obrigatorio');
        const recommended = reg.items.filter((i) => i.level === 'recomendado');
        return (
          <View key={code} style={{ gap: spacing.xs, marginTop: spacing.xs }}>
            <AppText variant="bodyStrong">
              {countryNames[code]}: {mandatory.map((i) => i.title).join(' · ')}
            </AppText>
            {recommended.length ? (
              <AppText variant="caption" color="textSecondary">
                Recomendado: {recommended.map((i) => i.title).join(' · ')} · SOS {reg.emergencyNumber}
              </AppText>
            ) : null}
            {open
              ? mandatory.map((i) => (
                  <View key={i.id} style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' }}>
                    <Tag label={i.kind === 'equipamento' ? 'OBRIGATÓRIO' : 'LEI'} color={colors.warning} />
                    <View style={{ flex: 1 }}>
                      <AppText variant="bodyStrong">{i.title}</AppText>
                      <AppText variant="caption" color="textSecondary">
                        {i.detail}
                      </AppText>
                    </View>
                  </View>
                ))
              : null}
          </View>
        );
      })}
      <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
        <GloveButton
          label={open ? 'Menos' : 'Detalhes'}
          icon={open ? 'chevron-up' : 'chevron-down'}
          variant="secondary"
          onPress={() => setOpen(!open)}
          style={{ flex: 1 }}
        />
        <GloveButton label="Ver regras" icon="shield-checkmark" variant="secondary" onPress={() => router.push('/regras')} style={{ flex: 1 }} />
      </View>
      <AppText variant="caption" color="textMuted" style={{ marginTop: spacing.xs }}>
        Informação indicativa. Confirma nas fontes oficiais antes de partir.
      </AppText>
    </Banner>
  );
}
