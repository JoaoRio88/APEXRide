import { Image } from 'expo-image';
import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { AppText } from './AppText';
import { ThemeToggle } from './ThemeToggle';

type Props = {
  /** Linha pequena por baixo da marca (ex.: "Planeador de Rota · Mapas offline"). */
  subtitle?: string;
  /** Botões à direita (IconButton). */
  right?: ReactNode;
};

/** Cabeçalho fixo com o logótipo APEXRide, comum a todas as abas. */
export function AppHeader({ subtitle, right }: Props) {
  return (
    <View style={styles.bar}>
      <Image
        source={require('../../../assets/logo-symbol.png')}
        style={styles.logo}
        contentFit="contain"
        accessibilityLabel="APEXRide"
      />
      <View style={{ flex: 1 }}>
        <AppText style={styles.word} accessibilityRole="header">
          <AppText style={[styles.word, { color: colors.primary }]}>APEX</AppText>Ride
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color="textSecondary" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <View style={styles.right}>
        <ThemeToggle />
        {right}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
  },
  logo: { width: 36, height: 48 },
  word: { fontSize: 28, lineHeight: 32, fontWeight: '800', color: colors.text, letterSpacing: -0.4 },
  right: { flexDirection: 'row', alignItems: 'center' },
});
