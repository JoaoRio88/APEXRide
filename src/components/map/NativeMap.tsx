import { Camera, CameraRef, GeoJSONSource, Layer, Map, MapRef, TransformRequestManager } from '@maplibre/maplibre-react-native';
import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, useScrollLock } from '@/components/ui';
import type { LngLat } from '@/domain/types';
import { colors, radius, spacing } from '@/theme';
import { boundsOf } from '@/utils/geo';
import { MapControls } from './MapControls';
import { configureMapRequests } from './offline';
import { MAP_STYLE_URL } from './style';
import { IBERIA, NativeMapProps } from './types';

configureMapRequests({ TransformRequestManager });

/** Mapa MapLibre GL Native (development build / produção). */
export default function NativeMap({
  lines = [],
  points = [],
  fitTo,
  height = 260,
  onPressCoord,
  hint,
  bleed,
  badge,
  expandable = true,
  fullscreen,
  onExpand,
  onClose,
}: NativeMapProps) {
  // No Planeador o painel de baixo sobrepõe-se ~48px ao mapa: sobe as etiquetas.
  const inset = bleed && !fullscreen ? spacing.xxxl + spacing.sm : 0;
  const bounds = fitTo && fitTo.length > 1 ? boundsOf(fitTo) : IBERIA;
  const mapRef = useRef<MapRef>(null);
  const cameraRef = useRef<CameraRef>(null);
  const lockScroll = useScrollLock();

  const zoomBy = async (delta: number) => {
    try {
      const z = (await mapRef.current?.getZoom()) ?? 6;
      cameraRef.current?.zoomTo(Math.max(2, Math.min(18, z + delta)), { duration: 250 });
    } catch {
      // mapa ainda a carregar
    }
  };
  const recenter = () =>
    cameraRef.current?.fitBounds(bounds, { padding: { top: 48, bottom: 48 + inset, left: 48, right: 72 }, duration: 400 });

  const lineFc: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: lines.map((l) => ({
      type: 'Feature',
      properties: { id: l.id, color: l.color, width: l.width ?? 5 },
      geometry: { type: 'LineString', coordinates: l.coords },
    })),
  };
  const pointFc: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: points.map((p) => ({
      type: 'Feature',
      properties: { id: p.id, color: p.color, label: p.label ?? '', size: (p.size ?? 16) / 2 },
      geometry: { type: 'Point', coordinates: p.coord },
    })),
  };

  return (
    <View
      style={[fullscreen ? styles.full : bleed ? styles.bleed : styles.box, !fullscreen && { height }]}
      // Enquanto o dedo está no mapa, a lista não faz scroll (senão "rouba" o pinch e o arrastar).
      onTouchStart={() => lockScroll(true)}
      onTouchEnd={() => lockScroll(false)}
      onTouchCancel={() => lockScroll(false)}
    >
      <Map
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        mapStyle={MAP_STYLE_URL}
        attribution
        attributionPosition={{ bottom: inset + 8, left: 8 }}
        logo={false}
        compass
        dragPan
        touchZoom
        doubleTapZoom
        touchRotate={false}
        touchPitch={false}
        onPress={(e) => {
          const lngLat = e.nativeEvent.lngLat as LngLat;
          onPressCoord?.(lngLat);
        }}
      >
        <Camera ref={cameraRef} initialViewState={{ bounds, padding: { top: 48, bottom: 48 + inset, left: 48, right: 72 } }} />
        <GeoJSONSource id="apex-lines" data={lineFc}>
          {/* brilho por baixo da linha, como nas maquetes */}
          <Layer
            id="apex-lines-glow"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': ['get', 'color'], 'line-width': ['+', ['get', 'width'], 10], 'line-opacity': 0.25, 'line-blur': 6 }}
          />
          <Layer
            id="apex-lines-casing"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': '#000000', 'line-width': ['+', ['get', 'width'], 3], 'line-opacity': 0.6 }}
          />
          <Layer
            id="apex-lines-main"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': ['get', 'color'], 'line-width': ['get', 'width'] }}
          />
        </GeoJSONSource>
        <GeoJSONSource id="apex-points" data={pointFc}>
          <Layer
            id="apex-points-circle"
            type="circle"
            paint={{
              'circle-color': ['get', 'color'],
              'circle-radius': ['get', 'size'],
              'circle-stroke-color': '#FFFFFF',
              'circle-stroke-width': 2,
            }}
          />
          <Layer
            id="apex-points-label"
            type="symbol"
            layout={{ 'text-field': ['get', 'label'], 'text-size': 14, 'text-offset': [0, 1.4], 'text-anchor': 'top' }}
            paint={{ 'text-color': colors.text, 'text-halo-color': '#000000', 'text-halo-width': 1.5 }}
          />
        </GeoJSONSource>
      </Map>

      <MapControls
        top={fullscreen ? spacing.xxxl + spacing.lg : spacing.sm}
        buttons={[
          ...(fullscreen && onClose ? [{ icon: 'close' as const, label: 'Fechar mapa', onPress: onClose }] : []),
          { icon: 'add', label: 'Aproximar', onPress: () => zoomBy(1) },
          { icon: 'remove', label: 'Afastar', onPress: () => zoomBy(-1) },
          { icon: 'locate', label: 'Ver tudo', onPress: recenter },
          ...(!fullscreen && expandable && onExpand ? [{ icon: 'expand' as const, label: 'Mapa em ecrã inteiro', onPress: onExpand }] : []),
        ]}
      />

      {hint ? (
        <View pointerEvents="none" style={[styles.hint, fullscreen && { top: spacing.xxxl + spacing.lg }]}>
          <AppText variant="caption" color="textSecondary">
            {hint}
          </AppText>
        </View>
      ) : null}
      {badge ? (
        <View pointerEvents="none" style={[styles.badge, { bottom: spacing.xl + inset }]}>
          <View style={styles.dot} />
          <AppText variant="caption" style={{ color: colors.text, fontWeight: '700' }}>
            {badge}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  bleed: { marginHorizontal: -spacing.lg, overflow: 'hidden' },
  full: { flex: 1, backgroundColor: colors.background },
  hint: {
    position: 'absolute',
    left: spacing.sm,
    top: spacing.sm,
    maxWidth: '70%',
    backgroundColor: 'rgba(18,20,23,0.85)',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  badge: {
    position: 'absolute',
    right: spacing.sm,
    bottom: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(18,20,23,0.9)',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.success },
});
