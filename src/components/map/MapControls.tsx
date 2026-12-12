import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';

type Btn = { icon: ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void };

/** Coluna de botões flutuantes do mapa (52px, fáceis de acertar com luvas). */
export function MapControls({ buttons, top = spacing.sm }: { buttons: Btn[]; top?: number }) {
  return (
    <View style={[styles.col, { top }]} pointerEvents="box-none">
      {buttons.map((b) => (
        <Pressable
          key={b.label}
          accessibilityRole="button"
          accessibilityLabel={b.label}
          onPress={b.onPress}
          hitSlop={6}
          style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.75 : 1 }]}
        >
          <Ionicons name={b.icon} size={26} color={colors.text} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  col: { position: 'absolute', right: spacing.sm, gap: spacing.sm },
  btn: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: 'rgba(28,31,36,0.92)',
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 4px 12px rgba(0,0,0,0.45)',
  },
});
