// Regista a tarefa de GPS em segundo plano antes de qualquer ecrã.
import '@/platform/locationTracking';
import { useEffect } from 'react';
import { usePushRegistration } from '@/api/pushTokens';
import { listenNotificationTaps } from '@/platform/notifications';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppStateProvider } from '@/state/AppState';
import { IntroSplash } from '@/components/IntroSplash';
import { PrivacyGate } from '@/components/PrivacyGate';
import { AuthGate } from '@/components/AuthGate';
import { CrashAlert } from '@/components/CrashAlert';
import { AuthLinkHandler } from '@/components/AuthLinkHandler';
import { colors, isLight } from '@/theme';

export default function RootLayout() {
  useEffect(() => listenNotificationTaps(), []);
  usePushRegistration();
  return (
    <SafeAreaProvider>
      <AppStateProvider>
        <StatusBar style={isLight ? 'dark' : 'light'} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.background },
            headerTintColor: colors.text,
            headerTitleStyle: { fontWeight: '800' },
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="rota/[id]" options={{ title: 'Rota mítica' }} />
          <Stack.Screen name="desejo/[id]" options={{ title: 'Viagem que quero fazer' }} />
          <Stack.Screen name="auth/callback" options={{ headerShown: false }} />
          <Stack.Screen name="gravar" options={{ title: 'Gravar volta', gestureEnabled: false }} />
          <Stack.Screen name="volta/[id]" options={{ title: 'Volta' }} />
          <Stack.Screen name="regras" options={{ title: 'Regras por país' }} />
          <Stack.Screen name="rotas" options={{ title: 'Rotas míticas' }} />
          <Stack.Screen name="perfil-editar" options={{ title: 'O meu perfil' }} />
          <Stack.Screen name="privacidade" options={{ title: 'Privacidade' }} />
          <Stack.Screen name="selos" options={{ title: 'Caderneta de selos' }} />
          <Stack.Screen name="admin" options={{ title: 'Painel de administração' }} />
          <Stack.Screen name="motard/[username]" options={{ title: 'Motard' }} />
          <Stack.Screen name="avisos" options={{ title: 'Avisos' }} />
          <Stack.Screen name="mensagens/[id]" options={{ title: 'Mensagens' }} />
          <Stack.Screen name="viagem" options={{ headerShown: false, gestureEnabled: false }} />
        </Stack>
        <AuthLinkHandler />
        <AuthGate />
        <PrivacyGate />
        <IntroSplash />
        <CrashAlert />
      </AppStateProvider>
    </SafeAreaProvider>
  );
}
