import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { completeSignInFromUrl } from '@/api/auth';
import { AppText, Banner, GloveButton, Screen } from '@/components/ui';
import { colors, spacing } from '@/theme';

/** Destino do magic link: apexride://auth/callback#access_token=… */
export default function AuthCallbackScreen() {
  const url = Linking.useURL();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!url) return;
    completeSignInFromUrl(url)
      .then((ok) => {
        if (ok) router.replace('/perfil');
        else setError('O link não trazia dados de sessão. Pede um novo link.');
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [url]);

  return (
    <Screen title="A entrar…">
      {error ? (
        <>
          <Banner tone="warning" title="Não foi possível entrar">
            <AppText color="textSecondary">{error}</AppText>
          </Banner>
          <GloveButton label="Voltar ao Perfil" onPress={() => router.replace('/perfil')} />
        </>
      ) : (
        <View style={{ paddingVertical: spacing.xxl }}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}
    </Screen>
  );
}
