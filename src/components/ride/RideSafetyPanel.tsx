import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { ComponentProps, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { reportHazard, useHazardAlert, voteHazard } from '@/api/hazards';
import type { MapPoint } from '@/components/map/ApexMap';
import { AppText, Card, GloveButton } from '@/components/ui';
import { HAZARD_KINDS, hazardInfo, type Hazard, type HazardKind } from '@/data/hazards';
import { ageLabel } from '@/services/hazards/proximity';
import { useCrashWatch } from '@/state/crashWatch';
import { colors, radius, spacing, touch } from '@/theme';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Perigos no mapa (pontos amarelos com o nome). */
export const hazardPoints = (hazards: Hazard[]): MapPoint[] =>
  hazards.map((h) => ({ id: `perigo-${h.id}`, coord: h.coord, color: colors.warning, size: 16, label: hazardInfo(h.kind).label }));

/**
 * Painel de segurança durante a viagem ou a gravação: deteção de queda (com a
 * app aberta), último perigo avisado e o botão para avisar um perigo aqui.
 */
export function RideSafetyPanel({ active, variant = 'panel' }: { active: boolean; variant?: 'panel' | 'nav' }) {
  const nav = variant === 'nav';
  useKeepAwake();
  const { watching } = useCrashWatch(active);
  const alert = useHazardAlert();
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState<HazardKind | null>(null);
  const [voted, setVoted] = useState<string | null>(null);

  const report = async (kind: HazardKind) => {
    setBusy(kind);
    try {
      const pos = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({}));
      await reportHazard(kind, [pos.coords.longitude, pos.coords.latitude]);
      setPicking(false);
      Alert.alert('Obrigado!', `${hazardInfo(kind).label}: os motards que passarem aqui vão ser avisados.`);
    } catch (e) {
      Alert.alert('Não foi possível avisar', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };

  const vote = (id: string, still: boolean) =>
    voteHazard(id, still)
      .then(() => setVoted(id))
      .catch(() => undefined);

  return (
    <>
      {alert ? (
        <Card accent={colors.warning}>
          <View style={styles.row}>
            <MaterialCommunityIcons name={hazardInfo(alert.hazard.kind).icon as IconName} size={34} color={colors.warning} />
            <View style={{ flex: 1 }}>
              <AppText variant="h2">
                {hazardInfo(alert.hazard.kind).label} a {alert.distanceM} m
              </AppText>
              <AppText color="textSecondary">
                Avisado {ageLabel(alert.hazard.createdAt)}
                {alert.hazard.confirmations ? ` · confirmado por ${alert.hazard.confirmations}` : ''}
              </AppText>
            </View>
          </View>
          {voted === alert.hazard.id ? (
            <AppText variant="caption" color="success">
              Obrigado pela confirmação.
            </AppText>
          ) : (
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <GloveButton label="Ainda lá está" variant="warning" onPress={() => vote(alert.hazard.id, true)} />
              </View>
              <View style={{ flex: 1 }}>
                <GloveButton label="Já não está" variant="secondary" onPress={() => vote(alert.hazard.id, false)} />
              </View>
            </View>
          )}
        </Card>
      ) : null}

      <GloveButton
        label={nav ? 'Avisar perigo' : 'Avisar perigo aqui'}
        icon="warning"
        variant="warning"
        size={nav ? 'hero' : 'glove'}
        onPress={() => setPicking(true)}
        accessibilityHint="Marca um perigo na tua posição para avisar os outros motards"
      />
      {nav ? null : (
      <View style={styles.row}>
        <MaterialCommunityIcons
          name={watching ? 'shield-check' : 'shield-off-outline'}
          size={20}
          color={watching ? colors.success : colors.textMuted}
        />
        <AppText variant="caption" color="textSecondary" style={{ flex: 1 }}>
          {watching
            ? 'Deteção de queda ligada. Só funciona com a app aberta no ecrã (telemóvel no suporte).'
            : 'Deteção de queda desligada (podes ligá-la no Perfil).'}
        </AppText>
      </View>
      )}

      <Modal visible={picking} animationType="slide" transparent onRequestClose={() => setPicking(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView style={styles.sheet}>
            <AppText variant="h2">Que perigo há aqui?</AppText>
            <AppText color="textSecondary">Fica marcado na tua posição e caduca sozinho ao fim de umas horas.</AppText>
            <View style={styles.grid}>
              {HAZARD_KINDS.map((k) => (
                <Pressable
                  key={k.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Avisar ${k.label}`}
                  disabled={!!busy}
                  onPress={() => report(k.id)}
                  style={({ pressed }) => [styles.tile, { opacity: pressed || busy === k.id ? 0.7 : 1 }]}
                >
                  <MaterialCommunityIcons name={k.icon as IconName} size={34} color={colors.warning} />
                  <AppText variant="bodyStrong" style={{ textAlign: 'center' }}>
                    {busy === k.id ? 'A avisar…' : k.label}
                  </AppText>
                  <AppText variant="caption" color="textMuted">
                    caduca em {k.hours < 24 ? `${k.hours} h` : `${k.hours / 24} dias`}
                  </AppText>
                </Pressable>
              ))}
            </View>
            <GloveButton label="Cancelar" variant="secondary" onPress={() => setPicking(false)} />
          </SafeAreaView>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.backdrop },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '31.5%',
    minHeight: touch.glove * 2,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    padding: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
