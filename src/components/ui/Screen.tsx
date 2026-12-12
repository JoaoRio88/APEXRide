import { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, spacing } from '@/theme';
import { AppHeader } from './AppHeader';
import { AppText } from './AppText';

type Props = {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  scroll?: boolean;
  children: ReactNode;
  contentStyle?: ViewStyle;
  /** Cabeçalho fixo com o logótipo (abas principais). */
  brand?: { subtitle?: string; right?: ReactNode } | true;
};

/**
 * Permite a um filho (ex.: o mapa) bloquear o scroll do ecrã enquanto tem o dedo em cima.
 * Sem isto, no Android a lista "rouba" o gesto e o mapa não faz zoom nem arrasta.
 */
const ScrollLockContext = createContext<(locked: boolean) => void>(() => undefined);
export const useScrollLock = () => useContext(ScrollLockContext);

export function Screen({ title, subtitle, right, scroll = true, children, contentStyle, brand }: Props) {
  const brandBar = brand ? <AppHeader {...(brand === true ? {} : brand)} /> : null;
  const [locked, setLocked] = useState(false);
  const lock = useMemo(() => (v: boolean) => setLocked(v), []);
  const header = title ? (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <AppText variant="h1">{title}</AppText>
        {subtitle ? (
          <AppText variant="label" color="textSecondary">
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  ) : null;

  return (
    <SafeAreaView style={styles.root} edges={['top']}>
      {brandBar}
      {scroll ? (
        <ScrollLockContext.Provider value={lock}>
          <ScrollView
            contentContainerStyle={[styles.content, contentStyle]}
            keyboardShouldPersistTaps="handled"
            scrollEnabled={!locked}
          >
            {header}
            {children}
          </ScrollView>
        </ScrollLockContext.Provider>
      ) : (
        <View style={[styles.content, { flex: 1 }, contentStyle]}>
          {header}
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, gap: spacing.lg, paddingBottom: spacing.xxxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xs },
});
