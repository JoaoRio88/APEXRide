import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { ReactNode, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, View, ViewStyle } from 'react-native';
import type { Photo as PhotoData } from '@/data/mock/media';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText } from './AppText';
import { GloveButton } from './GloveButton';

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

/**
 * Fotografia com alternativa offline. O crédito (autor e licença) fica atrás de um
 * ícone ⓘ discreto num canto: ao tocar abre um aviso com o crédito e o link para a
 * página do ficheiro, onde está a licença (atribuição razoável para o meio, CC BY).
 */
export function Photo({ photo, height, width = '100%', fallback, style, shade, children }: Props) {
  const [failed, setFailed] = useState(false);
  const [info, setInfo] = useState(false);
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
        <>
          <Pressable
            onPress={() => setInfo(true)}
            accessibilityRole="button"
            accessibilityLabel="Ver o autor e a licença da foto"
            style={styles.info}
            // Ícone pequeno, mas com área de toque para luvas.
            hitSlop={(touch.glove - 22) / 2}
          >
            <Ionicons name="information-circle-outline" size={16} color="rgba(255,255,255,0.8)" />
          </Pressable>
          <Modal visible={info} transparent animationType="fade" onRequestClose={() => setInfo(false)}>
            <Pressable style={styles.backdrop} onPress={() => setInfo(false)} accessibilityLabel="Fechar">
              <Pressable style={styles.sheet} onPress={() => {}}>
                <AppText variant="h3">Sobre esta foto</AppText>
                <AppText color="textSecondary">{photo.credit}</AppText>
                <AppText variant="caption" color="textSecondary">
                  Wikimedia Commons. A página do ficheiro tem o autor e o texto da licença.
                </AppText>
                <GloveButton label="Abrir página da foto" icon="open-outline" variant="secondary" onPress={() => Linking.openURL(photo.page)} />
                <GloveButton label="Fechar" icon="close" variant="secondary" onPress={() => setInfo(false)} />
              </Pressable>
            </Pressable>
          </Modal>
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shade: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.75) 100%)',
  },
  info: { position: 'absolute', right: 6, bottom: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: spacing.lg },
  sheet: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.sm },
});
