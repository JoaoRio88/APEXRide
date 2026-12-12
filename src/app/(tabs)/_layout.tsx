import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];
const icon =
  (name: IconName) =>
  ({ color }: { color: ColorValue }) => <Ionicons name={name} size={28} color={(color ?? colors.textSecondary) as string} />;

/**
 * Navegação inferior "Modo Luvas": 5 abas, barra alta (72px + safe area), ícones de 28px
 * e rótulos legíveis. Cada aba tem ~78px de largura num ecrã de 390px.
 */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          height: 72 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700', letterSpacing: -0.3 },
        tabBarItemStyle: { minHeight: 56, paddingHorizontal: 0 },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explorar', tabBarIcon: icon('compass') }} />
      <Tabs.Screen name="planeador" options={{ title: 'Planeador', tabBarIcon: icon('navigate') }} />
      <Tabs.Screen name="cafe" options={{ title: 'Ideia de Café', tabBarIcon: icon('cafe') }} />
      <Tabs.Screen name="comunidade" options={{ title: 'Comunidade', tabBarIcon: icon('people') }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icon('person') }} />
    </Tabs>
  );
}
