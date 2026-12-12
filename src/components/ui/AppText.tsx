import { Text, TextProps } from 'react-native';
import { colors, ColorToken, typography, TypographyVariant } from '@/theme';

type Props = TextProps & {
  variant?: TypographyVariant;
  color?: ColorToken;
};

export function AppText({ variant = 'body', color = 'text', style, ...rest }: Props) {
  return <Text {...rest} style={[typography[variant], { color: colors[color] }, style]} />;
}
