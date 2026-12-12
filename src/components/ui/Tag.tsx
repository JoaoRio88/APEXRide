import { Ionicons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/theme';
import { AppText } from './AppText';

type Props = {
  label: string;
  color?: string;
  /** Fundo translúcido da mesma cor (pílulas das maquetes) em vez de só contorno. */
  filled?: boolean;
  icon?: ComponentProps<typeof Ionicons>['name'];
};

export function Tag({ label, color = colors.textSecondary, filled, icon }: Props) {
  return (
    <View style={[styles.tag, { borderColor: filled ? `${color}55` : color }, filled && { backgroundColor: `${color}22` }]}>
      {icon ? <Ionicons name={icon} size={13} color={color} /> : null}
      <AppText variant="caption" style={{ color, fontWeight: filled ? '700' : undefined }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
