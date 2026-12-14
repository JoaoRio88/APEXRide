import { useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { countryRings } from '@/data/mock/countries';
import type { LngLat } from '@/domain/types';
import { colors, isLight, radius, spacing } from '@/theme';
import { boundsOf, densify } from '@/utils/geo';

const densifyRing = (ring: LngLat[]) => ring.slice(1).flatMap((p, i) => densify(ring[i], p, 12).slice(1));
import { ApexMapProps, IBERIA } from './types';

/**
 * Mapa esquemático em Views puras: usado no Expo Go e na web, onde o MapLibre nativo
 * não está disponível. Desenha rotas como pontos e aceita toques (convertidos para lon/lat).
 */
export function SchematicMap({ lines = [], points: given = [], fitTo, height = 260, onPressCoord, hint, bleed, badge, me }: ApexMapProps) {
  const points = me ? [...given, { id: 'apex-me', coord: me, color: colors.routeLine, size: 18 }] : given;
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
      style={[styles.box, bleed && styles.bleed, { height }]}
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
              const g = d * 3;
              return (
                <View key={`${l.id}-${i}`} style={{ position: 'absolute', left: x - g / 2, top: y - g / 2, width: g, height: g, alignItems: 'center', justifyContent: 'center', opacity: l.dashed && i % 2 ? 0 : 1 }}>
                  {/* halo para imitar o traçado luminoso do mapa real */}
                  <View style={{ position: 'absolute', width: g, height: g, borderRadius: g, backgroundColor: l.color, opacity: 0.12 }} />
                  <View style={{ width: d, height: d, borderRadius: d, backgroundColor: l.color }} />
                </View>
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
      {hint ? (
        <View pointerEvents="none" style={[styles.hint, !badge && { right: spacing.sm }, bleed && { bottom: spacing.xxxl + spacing.md }]}>
          <AppText variant="caption" color="textSecondary">
            {hint}
          </AppText>
        </View>
      ) : null}
      {badge ? (
        <View pointerEvents="none" style={[styles.offline, bleed && { bottom: spacing.xxxl + spacing.md }]}>
          <View style={styles.dot} />
          <AppText variant="caption" style={{ color: colors.text, fontWeight: '700' }}>
            {badge}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: isLight ? '#DDD8CF' : '#0E1013',
    backgroundImage: isLight
      ? 'radial-gradient(circle at 50% 40%, #E9E5DE 0%, #D8D2C8 75%)'
      : 'radial-gradient(circle at 50% 40%, #1A1E24 0%, #0E1013 75%)',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  border: { position: 'absolute', width: 2, height: 2, borderRadius: 1, backgroundColor: colors.textMuted },
  label: { color: colors.text, marginTop: 2, maxWidth: 110, textShadowColor: colors.mapHalo, textShadowRadius: 3 },
  bleed: { marginHorizontal: -spacing.lg, borderRadius: 0, borderLeftWidth: 0, borderRightWidth: 0 },
  offline: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.overlay,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success },
  hint: {
    position: 'absolute',
    left: spacing.sm,
    bottom: spacing.sm,
    right: 140,
    backgroundColor: colors.overlay,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
