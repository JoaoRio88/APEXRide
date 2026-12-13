import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useSession } from '@/api/auth';
import { AppText, Banner, GloveButton, Screen } from '@/components/ui';
import { colors, spacing } from '@/theme';

/**
 * Destino do link do email (apexride://auth/callback#…). O login em si é feito
 * pelo AuthLinkHandler na raiz da app; aqui só esperamos pela sessão.
 */
export default function AuthCallbackScreen() {
  const { session } = useSession();
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (session) router.replace('/perfil');
  }, [session]);

  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(id);
  }, []);

  return (
    <Screen title="A entrar…">
      {slow ? (
        <>
          <Banner tone="warning" title="O link não iniciou a sessão">
            <AppText color="textSecondary">Volta ao Perfil e escreve o código de 6 dígitos que vem no email.</AppText>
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
