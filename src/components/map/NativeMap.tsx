import { Camera, GeoJSONSource, Layer, Map, TransformRequestManager } from '@maplibre/maplibre-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import type { LngLat } from '@/domain/types';
import { colors, radius, spacing } from '@/theme';
import { boundsOf } from '@/utils/geo';
import { ApexMapProps, IBERIA } from './types';
import { configureMapRequests } from './offline';
import { MAP_STYLE_URL } from './style';

configureMapRequests({ TransformRequestManager });

/** Mapa MapLibre GL Native (development build / produção). */
export default function NativeMap({ lines = [], points = [], fitTo, height = 260, onPressCoord, hint }: ApexMapProps) {
  const bounds = fitTo && fitTo.length > 1 ? boundsOf(fitTo) : IBERIA;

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
    <View style={[styles.box, { height }]}>
      <Map
        style={StyleSheet.absoluteFill}
        mapStyle={MAP_STYLE_URL}
        attribution
        logo={false}
        compass
        onPress={(e) => {
          const lngLat = e.nativeEvent.lngLat as LngLat;
          onPressCoord?.(lngLat);
        }}
      >
        <Camera initialViewState={{ bounds, padding: { top: 40, bottom: 40, left: 40, right: 40 } }} />
        <GeoJSONSource id="apex-lines" data={lineFc}>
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
              'circle-stroke-color': colors.background,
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
      {hint ? (
        <View pointerEvents="none" style={styles.badge}>
          <AppText variant="caption" color="textSecondary">
            {hint}
          </AppText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  badge: {
    position: 'absolute',
    left: spacing.sm,
    top: spacing.sm,
    backgroundColor: 'rgba(18,20,23,0.85)',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
