import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors } from '@/theme';

/** Foto redonda do motard, ou a inicial quando não tem foto. */
export function RiderAvatar({ url, name, size = 48 }: { url: string | null; name: string; size?: number }) {
  const initial = (name.replace(/^@/, '') || '?').slice(0, 1).toUpperCase();
  return (
    <View style={[styles.box, { width: size, height: size, borderRadius: size / 2 }]}>
      {url ? (
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityIgnoresInvertColors />
      ) : (
        <AppText style={{ color: colors.text, fontSize: size * 0.42, lineHeight: size * 0.5, fontWeight: '800' }}>{initial}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    overflow: 'hidden',
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
