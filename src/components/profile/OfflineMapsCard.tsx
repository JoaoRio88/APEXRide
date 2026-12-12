import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, View } from 'react-native';
import { AppText, Card, GloveButton } from '@/components/ui';
import { deleteRoutePacks, listSavedPacks, offlineAvailable, type SavedPack } from '@/components/map/offline';
import { spacing } from '@/theme';

type RouteGroup = { routeKey: string; routeName: string; total: number; saved: number; sizeMb: number };

function group(packs: SavedPack[]): RouteGroup[] {
  const map = new Map<string, RouteGroup>();
  for (const p of packs) {
    const g = map.get(p.routeKey) ?? { routeKey: p.routeKey, routeName: p.routeName, total: p.total, saved: 0, sizeMb: 0 };
    if (p.complete) g.saved += 1;
    g.sizeMb += p.sizeMb;
    map.set(p.routeKey, g);
  }
  return [...map.values()];
}

/** Mapas offline guardados no telemóvel, por rota, com opção de apagar. */
export function OfflineMapsCard() {
  const [routes, setRoutes] = useState<RouteGroup[]>([]);

  const refresh = useCallback(() => {
    listSavedPacks()
      .then((p) => setRoutes(group(p)))
      .catch(() => setRoutes([]));
  }, []);

  useFocusEffect(refresh);

  if (!offlineAvailable) {
    return (
      <Card>
        <AppText color="textSecondary">Os mapas offline ficam disponíveis na app instalada.</AppText>
      </Card>
    );
  }

  if (!routes.length) {
    return (
      <Card>
        <AppText color="textSecondary">
          Ainda não guardaste nenhum mapa. No Planeador, calcula a rota e descarrega as partes em “Sem rede”.
        </AppText>
      </Card>
    );
  }

  const total = Math.round(routes.reduce((a, r) => a + r.sizeMb, 0) * 10) / 10;
  return (
    <Card>
      <AppText color="textSecondary">{total} MB ocupados neste telemóvel</AppText>
      {routes.map((r) => (
        <View key={r.routeKey} style={{ gap: spacing.xs }}>
          <AppText variant="bodyStrong">{r.routeName}</AppText>
          <AppText variant="caption" color="textSecondary">
            {r.saved}/{r.total} partes · {Math.round(r.sizeMb * 10) / 10} MB
          </AppText>
          <GloveButton
            label="Apagar"
            icon="trash"
            variant="ghost"
            onPress={() =>
              Alert.alert('Apagar mapa offline?', r.routeName, [
                { text: 'Cancelar', style: 'cancel' },
                { text: 'Apagar', style: 'destructive', onPress: () => void deleteRoutePacks(r.routeKey).then(refresh) },
              ])
            }
          />
        </View>
      ))}
    </Card>
  );
}
