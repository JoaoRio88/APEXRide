import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Alert } from 'react-native';
import { completeSignInFromUrl, isAuthUrl } from '@/api/auth';

const handled = new Set<string>();

async function handle(url: string | null) {
  if (!url || !isAuthUrl(url) || handled.has(url)) return;
  handled.add(url);
  try {
    if (await completeSignInFromUrl(url)) {
      router.replace('/perfil');
      Alert.alert('Sessão iniciada', 'Bem-vindo à APEXRide!');
    }
  } catch (e) {
    Alert.alert('Não foi possível entrar', `${e instanceof Error ? e.message : String(e)}\n\nPede um novo código no Perfil.`);
  }
}

/**
 * Trata o link do email ao nível da app, venha ele com a app fechada ou aberta,
 * sem depender de o router abrir o ecrã auth/callback com o fragmento (#…) intacto.
 */
export function AuthLinkHandler() {
  useEffect(() => {
    Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => sub.remove();
  }, []);
  return null;
}
