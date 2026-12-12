import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, touch } from '@/theme';

type Props = { value: number | null; onChange?: (stars: number) => void; size?: number };

/** Estrelas 1–5. Com onChange são botões de 56px (Modo Luvas); sem ele, só leitura. */
export function StarRating({ value, onChange, size = 32 }: Props) {
  const v = value ?? 0;
  return (
    <View style={styles.row} accessibilityLabel={`${v} de 5 estrelas`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = v >= n ? 'star' : v >= n - 0.5 ? 'star-half' : 'star-outline';
        const star = <Ionicons name={icon} size={size} color={v >= n - 0.5 ? colors.warning : colors.textMuted} />;
        if (!onChange) return <View key={n}>{star}</View>;
        return (
          <Pressable
            key={n}
            onPress={() => onChange(n)}
            accessibilityRole="button"
            accessibilityLabel={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
            style={({ pressed }) => [styles.btn, { opacity: pressed ? 0.7 : 1 }]}
          >
            {star}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { width: touch.glove, height: touch.glove, alignItems: 'center', justifyContent: 'center' },
});
