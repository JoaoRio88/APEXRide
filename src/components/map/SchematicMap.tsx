import { useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { countryRings } from '@/data/mock/countries';
import type { LngLat } from '@/domain/types';
import { colors, radius, spacing } from '@/theme';
import { boundsOf, densify } from '@/utils/geo';

const densifyRing = (ring: LngLat[]) => ring.slice(1).flatMap((p, i) => densify(ring[i], p, 12).slice(1));
import { ApexMapProps, IBERIA } from './types';

/**
 * Mapa esquemático em Views puras: usado no Expo Go e na web, onde o MapLibre nativo
 * não está disponível. Desenha rotas como pontos e aceita toques (convertidos para lon/lat).
 */
export function SchematicMap({ lines = [], points = [], fitTo, height = 260, onPressCoord, hint }: ApexMapProps) {
  const [size, setSize] = useState({ w: 0, h: 0 });
  const all = fitTo && fitTo.length ? fitTo : [];
  let [w, s, e, n] = all.length ? boundsOf(all) : IBERIA;
  // margem e proporção
  const padX = Math.max((e - w) * 0.12, 0.15);
  const padY = Math.max((n - s) * 0.12, 0.15);
  w -= padX; e += padX; s -= padY; n += padY;
  const latScale = Math.cos((((s + n) / 2) * Math.PI) / 180);
  if (size.w && size.h) {
    const geoW = (e - w) * latScale;
    const geoH = n - s;
    const boxRatio = size.w / size.h;
    if (geoW / geoH < boxRatio) {
      const extra = (geoH * boxRatio) / latScale - (e - w);
      w -= extra / 2; e += extra / 2;
    } else {
      const extra = ((e - w) * latScale) / boxRatio - geoH;
      s -= extra / 2; n += extra / 2;
    }
  }
  const project = ([lon, lat]: LngLat) => ({
    x: ((lon - w) / (e - w)) * size.w,
    y: ((n - lat) / (n - s)) * size.h,
  });
  const unproject = (x: number, y: number): LngLat => [w + (x / size.w) * (e - w), n - (y / size.h) * (n - s)];

  const onLayout = (ev: LayoutChangeEvent) =>
    setSize({ w: ev.nativeEvent.layout.width, h: ev.nativeEvent.layout.height });
  const onPress = (ev: GestureResponderEvent) => {
    if (!onPressCoord || !size.w) return;
    onPressCoord(unproject(ev.nativeEvent.locationX, ev.nativeEvent.locationY));
  };

  const sample = (coords: LngLat[], max = 160) => {
    const step = Math.max(1, Math.floor(coords.length / max));
    return coords.filter((_, i) => i % step === 0);
  };

  return (
    <Pressable
      onPress={onPress}
      onLayout={onLayout}
      accessibilityLabel="Mapa esquemático"
      style={[styles.box, { height }]}
    >
      {size.w > 0 && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {countryRings
            .filter((c) => c.country !== 'ES')
            .flatMap((c) =>
              densifyRing(c.ring).map((p, i) => {
                const { x, y } = project(p);
                return <View key={`${c.country}-${i}`} style={[styles.border, { left: x - 1, top: y - 1 }]} />;
              }),
            )}
          {lines.flatMap((l) =>
            sample(l.coords).map((p, i) => {
              const { x, y } = project(p);
              const d = l.width ?? 5;
              return (
                <View
                  key={`${l.id}-${i}`}
                  style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, width: d, height: d, borderRadius: d, backgroundColor: l.color, opacity: l.dashed && i % 2 ? 0 : 1 }}
                />
              );
            }),
          )}
          {points.map((pt) => {
            const { x, y } = project(pt.coord);
            const d = pt.size ?? 16;
            return (
              <View key={pt.id} style={{ position: 'absolute', left: x - d / 2, top: y - d / 2, alignItems: 'center' }}>
                <View style={{ width: d, height: d, borderRadius: d, backgroundColor: pt.color, borderWidth: 2, borderColor: colors.background }} />
                {pt.label ? (
                  <AppText variant="caption" style={styles.label} numberOfLines={1}>
                    {pt.label}
                  </AppText>
                ) : null}
              </View>
            );
          })}
        </View>
      )}
      <View pointerEvents="none" style={styles.badge}>
        <AppText variant="caption" color="textSecondary">
          {hint ?? 'Pré-visualização — o mapa MapLibre corre na development build'}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: '#0E1013',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  border: { position: 'absolute', width: 2, height: 2, borderRadius: 1, backgroundColor: colors.textMuted },
  label: { color: colors.text, marginTop: 2, maxWidth: 110, textShadowColor: '#000', textShadowRadius: 3 },
  badge: {
    position: 'absolute',
    left: spacing.sm,
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: 'rgba(18,20,23,0.8)',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
