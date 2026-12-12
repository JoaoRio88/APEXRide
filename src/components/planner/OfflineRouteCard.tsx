import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, View } from 'react-native';
import { AppText, Card, GloveButton } from '@/components/ui';
import {
  deleteRoutePacks,
  deleteSavedPack,
  downloadRoutePack,
  listSavedPacks,
  offlineAvailable,
  routeOfflineKey,
} from '@/components/map/offline';
import type { PlannedRoute } from '@/domain/types';
import { DEFAULT_PACK_OPTIONS, planRoutePacks, totalEstimatedMb } from '@/services/offline/tilePlan';
import { colors, spacing } from '@/theme';

type PartState = { kind: 'idle' } | { kind: 'loading'; pct: number; mb: number } | { kind: 'done'; mb: number } | { kind: 'error'; message: string };

type Props = { route: PlannedRoute; routeName: string };

/**
 * Mapa offline da rota, em partes. Cada parte é descarregada por um toque do
 * utilizador (regras do OpenFreeMap: uma descarga ≤ 3000 tiles / 50 MB, iniciada
 * pelo utilizador). Uma de cada vez, para não sobrecarregar o servidor gratuito.
 */
export function OfflineRouteCard({ route, routeName }: Props) {
  const routeKey = useMemo(() => routeOfflineKey(route), [route]);
  const packs = useMemo(() => planRoutePacks(route.geometry), [route]);
  const [parts, setParts] = useState<Record<number, PartState>>({});

  const refresh = useCallback(async () => {
    try {
      const saved = (await listSavedPacks()).filter((p) => p.routeKey === routeKey);
      const next: Record<number, PartState> = {};
      for (const p of saved) next[p.part] = p.complete ? { kind: 'done', mb: p.sizeMb } : { kind: 'error', message: 'Incompleta — volta a descarregar' };
      setParts(next);
    } catch {
      setParts({});
    }
  }, [routeKey]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  if (!offlineAvailable) {
    return (
      <Card>
        <AppText variant="bodyStrong">Mapa offline</AppText>
        <AppText color="textSecondary">
          Disponível na app instalada (development build). Aqui vês o mapa esquemático.
        </AppText>
      </Card>
    );
  }

  const busy = Object.values(parts).some((p) => p.kind === 'loading');
  const doneCount = packs.filter((p) => parts[p.part]?.kind === 'done').length;
  const set = (part: number, s: PartState) => setParts((prev) => ({ ...prev, [part]: s }));

  const start = async (part: number) => {
    const pack = packs.find((p) => p.part === part);
    if (!pack) return;
    set(part, { kind: 'loading', pct: 0, mb: 0 });
    try {
      // Uma parte incompleta é apagada antes de recomeçar, para não duplicar.
      const stale = (await listSavedPacks()).filter((p) => p.routeKey === routeKey && p.part === part);
      for (const old of stale) await deleteSavedPack(old.id);
      await downloadRoutePack(
        { routeKey, routeName, part, total: packs.length },
        pack,
        DEFAULT_PACK_OPTIONS.minZoom,
        DEFAULT_PACK_OPTIONS.maxZoom,
        {
          onProgress: (pct, mb) => set(part, { kind: 'loading', pct, mb }),
          onDone: () => void refresh(),
          onError: (message) => set(part, { kind: 'error', message }),
        },
      );
    } catch (e) {
      set(part, { kind: 'error', message: e instanceof Error ? e.message : String(e) });
    }
  };

  const removeAll = () =>
    Alert.alert('Apagar mapa offline?', `Remove as partes guardadas de "${routeName}" deste telemóvel.`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Apagar',
        style: 'destructive',
        onPress: async () => {
          await deleteRoutePacks(routeKey);
          await refresh();
        },
      },
    ]);

  return (
    <Card accent={doneCount === packs.length ? colors.success : colors.route}>
      <AppText variant="bodyStrong">
        Mapa offline · {doneCount}/{packs.length} {packs.length === 1 ? 'parte' : 'partes'}
      </AppText>
      <AppText color="textSecondary">
        Corredor de {DEFAULT_PACK_OPTIONS.padKm} km para cada lado, cerca de {totalEstimatedMb(packs)} MB no total.
        Descarrega com Wi-Fi antes de partir; cada parte arranca com um toque teu.
      </AppText>
      <View style={{ gap: spacing.sm }}>
        {packs.map((p) => {
          const s = parts[p.part] ?? { kind: 'idle' };
          const label =
            s.kind === 'done'
              ? `Parte ${p.part} de ${packs.length} guardada (${s.mb} MB)`
              : s.kind === 'loading'
                ? `A descarregar parte ${p.part}… ${Math.floor(s.pct)}%`
                : `Descarregar parte ${p.part} de ${packs.length} (~${p.estimatedMb} MB)`;
          return (
            <View key={p.part} style={{ gap: spacing.xs }}>
              <GloveButton
                label={label}
                icon={s.kind === 'done' ? 'checkmark-circle' : s.kind === 'loading' ? 'hourglass' : 'cloud-download'}
                variant={s.kind === 'done' ? 'secondary' : 'ghost'}
                disabled={s.kind === 'done' || busy}
                onPress={() => void start(p.part)}
              />
              {s.kind === 'loading' ? (
                <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.surfaceRaised, overflow: 'hidden' }}>
                  <View style={{ width: `${Math.min(100, s.pct)}%`, height: '100%', backgroundColor: colors.route }} />
                </View>
              ) : null}
              {s.kind === 'error' ? (
                <AppText variant="caption" color="warning">
                  {s.message}
                </AppText>
              ) : null}
            </View>
          );
        })}
      </View>
      {doneCount > 0 && !busy ? (
        <GloveButton label="Apagar mapa offline desta rota" icon="trash" variant="ghost" onPress={removeAll} />
      ) : null}
      <AppText variant="caption" color="textMuted">
        Mapa: OpenFreeMap · © OpenMapTiles · Dados © OpenStreetMap contributors
      </AppText>
    </Card>
  );
}
