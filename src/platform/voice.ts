import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Voz da navegação (expo-speech, motor de voz do telemóvel em português).
 * Sai pelo áudio "multimédia", por isso ouve-se no intercomunicador Bluetooth.
 * Enquanto fala, um som silencioso do expo-audio pede foco de áudio com
 * "ducking": a música baixa e volta ao volume normal no fim da frase.
 */
const VOICE_KEY = 'apex.vozNavegacao.v1';

type SpeechModule = typeof import('expo-speech');
type AudioModuleT = typeof import('expo-audio');
type Player = ReturnType<AudioModuleT['createAudioPlayer']>;

let Speech: SpeechModule | null = null;
let Audio: AudioModuleT | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Speech = require('expo-speech') as SpeechModule;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  Audio = require('expo-audio') as AudioModuleT;
} catch (e) {
  console.warn('[voz] módulos de áudio indisponíveis (APK antigo?)', e);
}

/** Este APK tem voz? (os APK anteriores a esta versão não trazem o módulo). */
export const voiceAvailable = !!Speech;

let duck: Player | null = null;
let ready: Promise<void> | null = null;

function prepare(): Promise<void> {
  if (!Audio) return Promise.resolve();
  ready ??= (async () => {
    await Audio!.setAudioModeAsync({ interruptionMode: 'duckOthers', playsInSilentMode: true, shouldPlayInBackground: false });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    duck = Audio!.createAudioPlayer(require('../../assets/sons/silencio.wav'));
    duck.loop = true;
    duck.volume = 0;
  })().catch((e) => {
    console.warn('[voz] sem ducking da música', e);
  });
  return ready;
}

let utterance = 0;

function release(id?: number) {
  // Uma frase interrompida não pode libertar o foco da frase nova.
  if (id !== undefined && id !== utterance) return;
  try {
    duck?.pause();
  } catch {
    // já parado
  }
}

export async function speak(text: string): Promise<void> {
  if (!Speech) return;
  await prepare();
  const id = ++utterance;
  Speech.stop();
  try {
    duck?.play();
  } catch {
    // continua sem baixar a música
  }
  const done = () => release(id);
  Speech.speak(text, { language: 'pt-PT', rate: 1.0, onDone: done, onStopped: done, onError: done });
}

export function stopSpeaking(): void {
  Speech?.stop();
  release();
}

export async function voiceEnabled(): Promise<boolean> {
  return (await AsyncStorage.getItem(VOICE_KEY)) !== 'off';
}

export async function setVoiceEnabled(on: boolean): Promise<void> {
  await AsyncStorage.setItem(VOICE_KEY, on ? 'on' : 'off');
  if (!on) stopSpeaking();
}
