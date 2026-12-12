import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useSession } from './auth';
import { supabase } from './supabase';

/**
 * Regista o token Expo Push deste telemóvel na conta, para receber os avisos
 * de chegada de quem nos tem como contacto de confiança. Precisa do projectId
 * do EAS (npx eas-cli init); sem ele, simplesmente não regista.
 */
export async function registerPushToken(userId: string): Promise<boolean> {
  if (!supabase) return false;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId) {
    console.warn('[push] sem EAS projectId: corre "npx eas-cli init" para ativar os avisos pela app');
    return false;
  }
  const perm = await Notifications.getPermissionsAsync();
  if (perm.status !== 'granted') return false;
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await supabase
    .from('push_tokens')
    .upsert({ token, user_id: userId, platform: Platform.OS, updated_at: new Date().toISOString() });
  if (error) throw error;
  return true;
}

/** Usar uma vez no arranque: regista o token sempre que há sessão. */
export function usePushRegistration() {
  const { session } = useSession();
  const userId = session?.user.id;
  useEffect(() => {
    if (!userId || Platform.OS === 'web') return;
    registerPushToken(userId).catch((e) => console.warn('[push] registo falhou', e));
  }, [userId]);
}
