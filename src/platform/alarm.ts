/**
 * Som de alarme da contagem de queda. Sai pelo áudio "multimédia" (e pelo
 * intercomunicador Bluetooth, se estiver ligado), com o volume que o telemóvel
 * tiver: a app não consegue aumentá-lo.

 * O módulo carrega-se como em voice.ts: sem ele (APK antigo), fica só a vibração.
 */
type AudioModuleT = typeof import('expo-audio');

let Audio: AudioModuleT | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Audio = require('expo-audio') as AudioModuleT;
} catch (e) {
  console.warn('[queda] módulo de áudio indisponível (APK antigo?)', e);
}

let player: ReturnType<AudioModuleT['createAudioPlayer']> | null = null;
let wanted = false;

export async function startAlarm(): Promise<void> {
  if (!Audio) return;
  wanted = true;
  try {
    // Pára a música em vez de só a baixar.
    await Audio.setAudioModeAsync({ interruptionMode: 'doNotMix', playsInSilentMode: true });
    if (!wanted) return restoreMode();
    if (!player) {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      player = Audio.createAudioPlayer(require('../../assets/sons/alarme.wav'));
      player.loop = true;
    }
    player.volume = 1;
    player.play();
  } catch (e) {
    console.warn('[queda] sem som de alarme', e);
  }
}

export function stopAlarm(): void {
  if (!wanted) return;
  wanted = false;
  try {
    player?.pause();
    player?.seekTo(0).catch(() => undefined);
  } catch {
    // já parado
  }
  restoreMode();
}

/** Volta ao modo da voz da navegação (ver voice.ts). */
function restoreMode() {
  Audio?.setAudioModeAsync({ interruptionMode: 'duckOthers', playsInSilentMode: true }).catch(() => undefined);
}
