import { StyleSheet, View } from 'react-native';
import type { LngLat } from '@/domain/types';
import { colors, isLight, radius } from '@/theme';

type Props = {
  coords: LngLat[];
  width: number;
  height: number;
  color?: string;
  /** Máximo de segmentos desenhados (o traçado é simplificado). */
  maxSegments?: number;
};

/**
 * Miniatura do traçado de uma rota, desenhada com Views (sem módulos nativos nem
 * pedidos de tiles): funciona no Expo Go, na web e offline.
 */
export function RouteThumb({ coords, width, height, color = colors.primary, maxSegments = 48 }: Props) {
  if (coords.length < 2) return <View style={[styles.box, { width, height }]} />;
  const step = Math.max(1, Math.floor(coords.length / maxSegments));
  const pts = coords.filter((_, i) => i % step === 0);
  if (pts[pts.length - 1] !== coords[coords.length - 1]) pts.push(coords[coords.length - 1]);

  // Projeção simples (equiretangular corrigida pela latitude), com margem.
  const lats = pts.map((p) => p[1]);
  const midLat = ((Math.min(...lats) + Math.max(...lats)) / 2) * (Math.PI / 180);
  const xs = pts.map((p) => p[0] * Math.cos(midLat));
  const ys = lats;
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const pad = 14;
  const scale = Math.min((width - 2 * pad) / (maxX - minX || 1e-6), (height - 2 * pad) / (maxY - minY || 1e-6));
  const offX = (width - (maxX - minX) * scale) / 2;
  const offY = (height - (maxY - minY) * scale) / 2;
  const P = pts.map((_, i) => ({ x: offX + (xs[i] - minX) * scale, y: offY + (maxY - ys[i]) * scale }));

  const stroke = 4;
  return (
    <View style={[styles.box, { width, height }]} pointerEvents="none">
      {/* grelha discreta, a lembrar um mapa */}
      {[1, 2, 3].map((i) => (
        <View key={`h${i}`} style={[styles.grid, { top: (height * i) / 4, left: 0, right: 0, height: StyleSheet.hairlineWidth }]} />
      ))}
      {[1, 2, 3].map((i) => (
        <View key={`v${i}`} style={[styles.grid, { left: (width * i) / 4, top: 0, bottom: 0, width: StyleSheet.hairlineWidth }]} />
      ))}
      {P.slice(1).map((b, i) => {
        const a = P[i];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        if (len < 0.5) return null;
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        return (
          <View
            key={i}
            style={{
              position: 'absolute',
              left: (a.x + b.x) / 2 - (len + stroke) / 2,
              top: (a.y + b.y) / 2 - stroke / 2,
              width: len + stroke,
              height: stroke,
              borderRadius: stroke / 2,
              backgroundColor: color,
              transform: [{ rotate: `${angle}rad` }],
            }}
          />
        );
      })}
      <View style={[styles.dot, { left: P[0].x - 5, top: P[0].y - 5 }]} />
      <View style={[styles.dot, { left: P[P.length - 1].x - 5, top: P[P.length - 1].y - 5 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.placeholder, borderRadius: radius.md, overflow: 'hidden' },
  grid: { position: 'absolute', backgroundColor: isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)' },
  dot: { position: 'absolute', width: 10, height: 10, borderRadius: 5, backgroundColor: colors.textSecondary, borderWidth: 2, borderColor: colors.background },
});
