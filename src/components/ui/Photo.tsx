import { Image } from 'expo-image';
import { ReactNode, useState } from 'react';
import { Linking, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import type { Photo as PhotoData } from '@/data/mock/media';
import { colors } from '@/theme';
import { AppText } from './AppText';

type Props = {
  photo: PhotoData | null;
  height: number;
  width?: number | `${number}%`;
  /** Mostrado se não houver foto ou se falhar a carregar (ex.: miniatura do traçado). */
  fallback?: ReactNode;
  style?: ViewStyle;
  /** Escurece a parte de baixo para o texto por cima ler bem. */
  shade?: boolean;
  children?: ReactNode;
};

/** Fotografia com crédito (toque abre a página do autor/licença) e alternativa offline. */
export function Photo({ photo, height, width = '100%', fallback, style, shade, children }: Props) {
  const [failed, setFailed] = useState(false);
  const show = photo && !failed;
  return (
    <View style={[{ height, width, backgroundColor: colors.placeholder, overflow: 'hidden' }, style]}>
      {show ? (
        <Image
          source={{ uri: photo.uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={250}
          cachePolicy="memory-disk"
          onError={() => setFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        fallback
      )}
      {shade ? <View pointerEvents="none" style={styles.shade} /> : null}
      {children}
      {show && photo.credit ? (
        <Pressable
          onPress={() => Linking.openURL(photo.page)}
          accessibilityRole="link"
          accessibilityLabel={`Crédito da foto: ${photo.credit}`}
          style={styles.credit}
          hitSlop={8}
        >
          <AppText style={styles.creditText}>© {photo.credit}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shade: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.75) 100%)',
  },
  credit: { position: 'absolute', right: 6, bottom: 4, backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 4, paddingHorizontal: 4 },
  creditText: { fontSize: 9, lineHeight: 12, color: colors.textSecondary },
});
