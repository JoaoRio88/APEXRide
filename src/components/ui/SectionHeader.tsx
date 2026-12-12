import { View } from 'react-native';
import { spacing } from '@/theme';
import { AppText } from './AppText';

type Props = { title: string; hint?: string };

export function SectionHeader({ title, hint }: Props) {
  return (
    <View style={{ gap: spacing.xxs, marginTop: spacing.sm }}>
      <AppText variant="h2">{title}</AppText>
      {hint ? (
        <AppText variant="caption" color="textSecondary">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}
