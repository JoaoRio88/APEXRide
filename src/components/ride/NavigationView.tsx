import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ComponentProps, useEffect, useRef, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { endTrip, markNoticeSentManually, nextStage, rerouteFrom, storedContact } from '@/api/tripRunner';
import { useHazards } from '@/api/hazards';
import { ApexMap, MapPoint } from '@/components/map/ApexMap';
import { AppText, GloveButton } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import type { ManeuverKind } from '@/domain/types';
import { openManualNotice } from '@/platform/messaging';
import { stopTracking, TrackingMode } from '@/platform/locationTracking';
import { setVoiceEnabled, speak, stopSpeaking, voiceAvailable, voiceEnabled } from '@/platform/voice';
import { voiceCue } from '@/services/trip/voice';
import { formatNavDistance } from '@/services/trip/navigation';
import { ActiveTrip, tripProgress } from '@/services/trip/tripEngine';
import { colors, isLight, radius, shadows, spacing, touch } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';
import { hazardPoints, RideSafetyPanel } from './RideSafetyPanel';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const maneuverIcon: Record<ManeuverKind, IconName> = {
  partida: 'navigation',
  chegada: 'flag-checkered',
  seguir: 'arrow-up',
  'ligeira-direita': 'arrow-top-right',
  direita: 'arrow-right-top',
  'apertada-direita': 'arrow-right-bottom',
  'ligeira-esquerda': 'arrow-top-left',
  esquerda: 'arrow-left-top',
  'apertada-esquerda': 'arrow-left-bottom',
  inversao: 'arrow-u-left-top',
  rotunda: 'rotate-left',
  'saida-direita': 'arrow-top-right',
  'saida-esquerda': 'arrow-top-left',
  juntar: 'call-merge',
  ferry: 'ferry',
};

export const trackingLabel: Record<TrackingMode, string> = {
  'segundo-plano': 'GPS ativo, também com o ecrã bloqueado',
  'so-app-aberta': 'GPS só com a app aberta: mantém este ecrã ligado',
  'sem-permissao': 'Sem acesso à localização: a navegação não consegue seguir-te',
};

/** Fora da rota durante mais do que isto (km ao traçado): pede uma rota nova. */
const REROUTE_KM = 0.12;

const clock = (ms: number) => new Date(ms).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });

/**
 * Navegação em ecrã inteiro: mapa a seguir a posição, instrução da próxima
 * manobra em cima e, em baixo, o botão grande para avisar um perigo.
 */
export function NavigationView({ trip, mode }: { trip: ActiveTrip; mode: TrackingMode | null }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const hazards = useHazards(trip.lastPosition ?? null);
  const [following, setFollowing] = useState(true);
  const [overview, setOverview] = useState(false);
  const [menu, setMenu] = useState(false);
  const [rerouting, setRerouting] = useState(false);
  const [voice, setVoice] = useState(false);
  const spoken = useRef(new Set<string>());

  const p = tripProgress(trip);
  const nav = p.nav;
  const pos = trip.lastPosition;
  const pending = trip.notices.filter((n) => n.status === 'pendente');

  // Saiu da rota: recalcula a partir daqui (no máximo de 30 em 30 segundos).
  const off = !!nav && nav.snap.distKm > REROUTE_KM;
  useEffect(() => {
    if (!off || !pos || rerouting) return;
    setRerouting(true);
    rerouteFrom(pos).finally(() => setRerouting(false));
  }, [off, pos?.[0], pos?.[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  // Voz: liga com a preferência guardada (ligada por defeito) e anuncia a partida.
  useEffect(() => {
    if (!voiceAvailable) return;
    voiceEnabled().then((on) => {
      setVoice(on);
      if (on) speak(`A iniciar a navegação para ${trip.stages[trip.current].to.name}.`);
    });
    return () => stopSpeaking();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!voice || !nav) return;
    if (off) {
      const key = `fora:${trip.current}:${trip.reroutedAt ?? 0}`;
      if (!spoken.current.has(key)) {
        spoken.current.add(key);
        speak('Saiu da rota. A recalcular.');
      }
      return;
    }
    const cue = voiceCue(nav, `${trip.current}.${trip.reroutedAt ?? 0}`, p.stage.to.name, spoken.current);
    if (cue) {
      spoken.current.add(cue.key);
      speak(cue.text);
    }
  }, [voice, pos?.[0], pos?.[1], off, trip.current, trip.reroutedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleVoice = () => {
    const on = !voice;
    setVoice(on);
    setVoiceEnabled(on);
    if (on) speak('Indicações por voz ligadas.');
  };

  const laterMin = trip.stages.slice(trip.current + 1).reduce((a, s) => a + s.durationMin, 0);
  const eta = Date.now() + (p.remainingMin + laterMin) * 60000;

  const points: MapPoint[] = [
    ...trip.stages.map((s, i) => ({
      id: `end-${i}`,
      coord: s.to.coord,
      label: i === trip.current ? s.to.name : undefined,
      color: i < trip.current ? colors.success : i === trip.current ? colors.primary : colors.routeLine,
      size: i === trip.current ? 20 : 14,
    })),
    ...hazardPoints(hazards),
    ...(pos ? [{ id: 'me', coord: pos, color: colors.primary, size: 24 }] : []),
  ];

  const topPad = insets.top + 150;
  const bottomPad = insets.bottom + 210;
  const follow = following && !overview && pos ? { center: pos, bearing: nav?.bearing ?? 0 } : null;

  const sendManual = async (stageIndex: number, message: string) => {
    const contact = await storedContact();
    if (!contact) return;
    await openManualNotice(contact, message);
    Alert.alert('Mensagem enviada?', `Confirmas que enviaste o aviso a ${contact.name || 'o teu contacto'}?`, [
      { text: 'Ainda não', style: 'cancel' },
      { text: 'Sim, enviei', onPress: () => markNoticeSentManually(stageIndex) },
    ]);
  };

  const confirmEnd = () =>
    Alert.alert('Terminar viagem?', 'O GPS deixa de seguir a rota e não há mais avisos.', [
      { text: 'Continuar a viagem', style: 'cancel' },
      {
        text: 'Terminar',
        style: 'destructive',
        onPress: async () => {
          setMenu(false);
          await stopTracking();
          await endTrip(true);
          router.replace('/planeador');
        },
      },
    ]);

  return (
    <View style={styles.root}>
      <StatusBar hidden />
      <ApexMap
        lines={trip.stages.map((s, i) => ({
          id: `s${i}`,
          coords: s.geometry,
          color: i < trip.current ? colors.routeDone : colors.routeLine,
          width: i === trip.current ? 9 : 6,
        }))}
        points={points}
        fitTo={overview || !pos ? trip.stages.slice(trip.current).flatMap((s) => s.geometry) : [pos, p.stage.to.coord]}
        follow={follow}
        followPadding={{ top: topPad, bottom: bottomPad }}
        onUserPan={() => setFollowing(false)}
        overview={overview}
        height={height}
        expandable={false}
      />

      {/* Instrução da próxima manobra */}
      <View style={[styles.top, { paddingTop: insets.top + spacing.sm }]} pointerEvents="box-none">
        <View style={[styles.instruction, off && { borderColor: colors.warning }]}>
          <View style={[styles.maneuver, off && { backgroundColor: colors.warning }]}>
            <MaterialCommunityIcons
              name={off ? 'map-search-outline' : nav?.next ? maneuverIcon[nav.next.kind] : 'crosshairs-gps'}
              size={44}
              color={off ? colors.onWarning : colors.onPrimary}
            />
          </View>
          <View style={{ flex: 1 }}>
            {!pos ? (
              <>
                <AppText variant="h2">À espera do GPS…</AppText>
                <AppText color="textSecondary">{mode === 'sem-permissao' ? trackingLabel[mode] : 'A navegação começa assim que houver sinal.'}</AppText>
              </>
            ) : off ? (
              <>
                <AppText variant="h2">Fora da rota</AppText>
                <AppText color="textSecondary">{rerouting ? 'A recalcular a partir daqui…' : `Volta ao traçado azul ou segue para ${p.stage.to.name}.`}</AppText>
              </>
            ) : nav?.next ? (
              <>
                <AppText style={styles.distance}>{formatNavDistance(nav.distanceToNextKm)}</AppText>
                <AppText variant="bodyStrong" numberOfLines={2}>
                  {nav.next.instruction}
                </AppText>
              </>
            ) : null}
          </View>
        </View>
        {pos && !off && nav?.then && nav.next?.kind !== 'chegada' ? (
          <View style={styles.then}>
            <AppText variant="caption" color="textSecondary">
              Depois
            </AppText>
            <MaterialCommunityIcons name={maneuverIcon[nav.then.kind]} size={20} color={colors.text} />
            <AppText variant="caption" numberOfLines={1} style={{ flex: 1, color: colors.text, fontWeight: '700' }}>
              {nav.then.instruction}
            </AppText>
          </View>
        ) : null}

        <View style={styles.side}>
          {voiceAvailable ? (
            <RoundButton
              icon={voice ? 'volume-high' : 'volume-off'}
              label={voice ? 'Desligar a voz' : 'Ligar a voz'}
              onPress={toggleVoice}
            />
          ) : null}
          {!following || overview ? (
            <RoundButton
              icon="navigation-variant"
              label="Recentrar"
              onPress={() => {
                setOverview(false);
                setFollowing(true);
              }}
            />
          ) : (
            <RoundButton icon="map-outline" label="Ver a rota toda" onPress={() => setOverview(true)} />
          )}
        </View>
      </View>

      {/* Fundo: avisos, perigo e resumo */}
      <View style={[styles.bottom, { paddingBottom: insets.bottom + spacing.sm }]} pointerEvents="box-none">
        {pending.map((n) => (
          <Pressable
            key={n.stageIndex}
            accessibilityRole="button"
            onPress={() => sendManual(n.stageIndex, n.message)}
            style={[styles.notice]}
          >
            <MaterialCommunityIcons name="message-alert" size={26} color={colors.onWarning} />
            <AppText variant="bodyStrong" style={{ flex: 1, color: colors.onWarning }}>
              Toca para enviar o aviso de chegada a {trip.stages[n.stageIndex].to.name}
            </AppText>
          </Pressable>
        ))}
        {p.inArrivalZone ? (
          <View style={styles.pill}>
            <AppText variant="label" color="success">
              Chegaste. Ao fim de 3 minutos parado, a etapa fica concluída.
            </AppText>
          </View>
        ) : null}

        <View style={styles.panel}>
          <View style={styles.summary}>
            <View style={{ flex: 1 }}>
              <AppText variant="h3" numberOfLines={1}>
                {countryFlags[p.stage.to.country]} {p.stage.to.name}
              </AppText>
              <AppText variant="label" color="textSecondary">
                {formatKm(p.remainingKm)} · {formatDuration(p.remainingMin)} · chegada {clock(eta)}
              </AppText>
            </View>
            <RoundButton icon="dots-horizontal" label="Mais opções da viagem" onPress={() => setMenu(true)} />
          </View>
          <RideSafetyPanel active variant="nav" />
        </View>
      </View>

      <Modal visible={menu} animationType="slide" transparent onRequestClose={() => setMenu(false)}>
        <View style={styles.backdrop}>
          <SafeAreaView edges={['bottom']} style={styles.sheet}>
            <AppText variant="label" color="textSecondary">
              Etapa {trip.current + 1} de {trip.stages.length}
            </AppText>
            <AppText variant="h2">
              {countryFlags[p.stage.to.country]} {p.stage.to.name}
            </AppText>
            {nav?.currentStreet ? <AppText color="textSecondary">Agora em: {nav.currentStreet}</AppText> : null}
            {mode ? (
              <AppText variant="caption" color={mode === 'segundo-plano' ? 'success' : 'warning'}>
                {trackingLabel[mode]}
                {trip.notify ? '' : ' · avisos ao contacto desligados'}
              </AppText>
            ) : null}
            {trip.stages.length > 1 ? (
              <GloveButton
                label={trip.current + 1 < trip.stages.length ? 'Saltar para a etapa seguinte' : 'Dar a última etapa por feita'}
                icon="play-skip-forward"
                variant="secondary"
                onPress={() => {
                  setMenu(false);
                  nextStage();
                }}
              />
            ) : null}
            <GloveButton label="Terminar navegação" icon="stop-circle" variant="danger" onPress={confirmEnd} />
            <GloveButton label="Voltar ao mapa" icon="close" variant="secondary" onPress={() => setMenu(false)} />
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.round, { opacity: pressed ? 0.75 : 1 }]}
    >
      <MaterialCommunityIcons name={icon} size={28} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: spacing.md, gap: spacing.sm },
  instruction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primary,
    boxShadow: shadows.card,
  },
  maneuver: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  distance: { fontSize: 34, lineHeight: 40, fontWeight: '900', color: colors.text },
  then: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    alignSelf: 'flex-start',
    maxWidth: '85%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.overlay,
  },
  side: { alignItems: 'flex-end', gap: spacing.sm },
  round: {
    width: touch.glove,
    height: touch.glove,
    borderRadius: touch.glove / 2,
    backgroundColor: colors.overlay,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: isLight ? '0px 3px 10px rgba(60,50,35,0.2)' : '0px 4px 12px rgba(0,0,0,0.45)',
  },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: spacing.md, gap: spacing.sm },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.glove,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.warning,
  },
  pill: { alignSelf: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.pill, backgroundColor: colors.overlay },
  panel: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    boxShadow: shadows.card,
  },
  summary: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: colors.backdrop },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
});
