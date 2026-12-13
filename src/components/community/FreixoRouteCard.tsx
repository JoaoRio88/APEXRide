import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { RouteThumb } from '@/components/map/RouteThumb';
import { AppText, Card, GloveButton, Photo, Tag } from '@/components/ui';
import { FreixoRoute, GALP_FREIXO } from '@/data/freixoRoutes';
import { commons } from '@/data/mock/media';
import { useAppState } from '@/state/AppState';
import { colors, spacing } from '@/theme';
import { lineLengthKm, wigglyLine } from '@/utils/geo';

/** Volta clássica com partida na Galp do Freixo: abre no Planear com as paragens. */
export function FreixoRouteCard({ route }: { route: FreixoRoute }) {
  const { dispatch } = useAppState();
  const pts = [GALP_FREIXO, ...route.stops];
  // Traçado ilustrativo para a miniatura; o real é calculado no Planear.
  const sketch = pts.slice(1).flatMap((p, i) => wigglyLine(pts[i].coord, p.coord, 0.02, 2));
  const approxKm = Math.round((lineLengthKm(pts.map((p) => p.coord)) * 1.3) / 5) * 5;

  const plan = () => {
    dispatch({ type: 'setWaypoints', places: pts });
    dispatch({ type: 'setPref', key: 'preferCurvy', value: true });
    router.navigate('/planeador');
  };

  return (
    <Card style={{ paddingTop: 0, overflow: 'hidden' }}>
      <View style={styles.photo}>
        <Photo
          photo={route.photoFile ? commons(route.photoFile) : null}
          height={140}
          shade
          fallback={<RouteThumb coords={sketch} width={400} height={140} />}
        >
          {route.photoFile ? (
            <View style={styles.mapInset}>
              <RouteThumb coords={sketch} width={84} height={64} />
            </View>
          ) : null}
        </Photo>
      </View>
      <AppText variant="h3">{route.title}</AppText>
      <AppText variant="caption" color="textSecondary">
        Saída: Galp do Freixo (Porto) · ≈ {approxKm} km · {route.roads}
      </AppText>
      <AppText color="textSecondary">{route.pitch}</AppText>
      <View style={styles.tags}>
        {route.stops.map((s) => (
          <Tag key={s.id} label={s.name} />
        ))}
      </View>
      <GloveButton label="Planear esta volta" icon="navigate" variant="outlineRoute" onPress={plan} />
    </Card>
  );
}

const styles = StyleSheet.create({
  photo: { marginHorizontal: -spacing.lg, marginBottom: spacing.xs },
  mapInset: { position: 'absolute', right: spacing.sm, top: spacing.sm, borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
});
