import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Share } from 'react-native';

/** Grava o GPX na cache e abre a folha de partilha do sistema (fallback: partilha como texto). */
export async function shareGpx(gpx: string, fileName: string): Promise<void> {
  try {
    const safe = fileName.replace(/[^\w\-]+/g, '_');
    const file = new File(Paths.cache, `${safe}.gpx`);
    file.create({ overwrite: true });
    file.write(gpx);
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType: 'application/gpx+xml', UTI: 'com.topografix.gpx' });
      return;
    }
  } catch (e) {
    console.warn('[gpx] partilha de ficheiro falhou, a partilhar como texto', e);
  }
  await Share.share({ title: fileName, message: gpx });
}
