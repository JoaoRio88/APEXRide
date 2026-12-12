import { File } from 'expo-file-system';

export type PickedImage = { uri: string; mimeType: string };

/**
 * Escolhe uma foto da galeria (com recorte). O módulo nativo só existe nas builds
 * feitas depois de ser adicionado: numa build antiga devolve um erro explicativo.
 */
export async function pickImage(aspect: [number, number]): Promise<PickedImage | null> {
  let ImagePicker: typeof import('expo-image-picker');
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ImagePicker = require('expo-image-picker');
  } catch {
    throw new Error('Esta versão da app ainda não escolhe fotos. Instala o APK novo.');
  }
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect, quality: 0.6 });
  if (res.canceled || !res.assets?.length) return null;
  const a = res.assets[0];
  return { uri: a.uri, mimeType: a.mimeType ?? 'image/jpeg' };
}

/** Lê a foto escolhida para enviar ao servidor. */
export async function readImageBytes(uri: string): Promise<ArrayBuffer> {
  return new File(uri).arrayBuffer();
}
