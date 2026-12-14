import { Platform } from 'react-native';

/**
 * Preferência de tema (escuro/claro), guardada num ficheiro pequeno e lida de forma
 * síncrona no arranque: as cores entram nos StyleSheet quando os módulos carregam,
 * por isso o tema tem de ser conhecido antes de qualquer ecrã.
 */
export type ThemeMode = 'escuro' | 'claro';

const FILE_NAME = 'apex-tema.txt';
const WEB_KEY = 'apex.tema';

function themeFile() {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { File, Paths } = require('expo-file-system') as typeof import('expo-file-system');
  return new File(Paths.document, FILE_NAME);
}

export function readThemeModeSync(): ThemeMode {
  try {
    if (Platform.OS === 'web') return globalThis.localStorage?.getItem(WEB_KEY) === 'claro' ? 'claro' : 'escuro';
    const f = themeFile();
    return f.exists && f.textSync().trim() === 'claro' ? 'claro' : 'escuro';
  } catch {
    return 'escuro';
  }
}

export function saveThemeMode(mode: ThemeMode): void {
  if (Platform.OS === 'web') {
    globalThis.localStorage?.setItem(WEB_KEY, mode);
    return;
  }
  const f = themeFile();
  if (!f.exists) f.create();
  f.write(mode);
}

/** Recarrega a app para aplicar o tema novo (as cores são lidas no arranque). */
export async function reloadApp(): Promise<void> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Updates = require('expo-updates') as typeof import('expo-updates');
    await Updates.reloadAsync();
    return;
  } catch {
    // em desenvolvimento (Metro) o expo-updates não recarrega
  }
  if (Platform.OS === 'web') {
    globalThis.location?.reload();
    return;
  }
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DevSettings } = require('react-native') as typeof import('react-native');
  DevSettings.reload();
}
