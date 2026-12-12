import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { colors, radius, touch } from '@/theme';

type Props = {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  /** Com moldura (ex.: botão de filtros ao lado da pesquisa). */
  framed?: boolean;
  color?: string;
};

/** Botão só com ícone, com alvo de toque "Modo Luvas" (56px). */
export function IconButton({ icon, label, onPress, framed, color = colors.text }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={touch.hitSlop}
      style={({ pressed }) => [styles.base, framed && styles.framed, { opacity: pressed ? 0.7 : 1 }]}
    >
      <Ionicons name={icon} size={26} color={color} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { width: touch.glove, height: touch.glove, alignItems: 'center', justifyContent: 'center', borderRadius: radius.md },
  framed: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
});
