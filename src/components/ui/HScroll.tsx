import { ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { spacing, touch } from '@/theme';

/** Fila horizontal que sangra até às margens do ecrã (cartões, pílulas). */
export function HScroll({ children, gap = touch.gap }: { children: ReactNode; gap?: number }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -spacing.lg, flexGrow: 0 }}
      contentContainerStyle={{ paddingHorizontal: spacing.lg, gap }}
    >
      {children}
    </ScrollView>
  );
}
