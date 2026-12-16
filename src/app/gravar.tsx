import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { useSession } from '@/api/auth';
import { publishRecording } from '@/api/communityRoutes';
import { beginRecording, clearRecording, finishRecording, pauseRecording, resumeRecording } from '@/api/recordingRunner';
import { ApexMap } from '@/components/map/ApexMap';
import { SignInForm } from '@/components/profile/AccountCard';
import { AppText, Banner, Card, ChipGroup, GloveButton, Metric, Screen } from '@/components/ui';
import type { RoadSurface, RouteTheme } from '@/domain/types';
import { ROUTE_THEMES } from '@/data/themes';
import { useHazards } from '@/api/hazards';
import { hazardPoints, RideSafetyPanel } from '@/components/ride/RideSafetyPanel';
import { startTracking, stopTracking, type TrackingMode } from '@/platform/locationTracking';
import { shareGpx } from '@/platform/share';
import { trackToGpx } from '@/services/gpx';
import { isShareable } from '@/services/recording/recorder';
import { assessRecording, type RideQuality } from '@/services/recording/quality';
import { useRecording } from '@/state/useRecording';
import { colors, radius, spacing, touch, typography } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

const modeText: Record<TrackingMode, string> = {
  'segundo-plano': 'GPS ativo também com o ecrã bloqueado',
  'so-app-aberta': 'Sem permissão "sempre": deixa a app aberta para gravar',
  'sem-permissao': 'Sem acesso à localização: não é possível gravar',
};

type Visibility = 'publica' | 'privada';

/** Gravar uma volta: começar, parar e guardar/partilhar. */
export default function GravarScreen() {
  const { recording, ready } = useRecording();
  const { session } = useSession();
  const [mode, setMode] = useState<TrackingMode | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [surface, setSurface] = useState<RoadSurface>('bom');
  const [visibility, setVisibility] = useState<Visibility>('privada');
  const [theme, setTheme] = useState<RouteTheme>('curvas');
  const [saving, setSaving] = useState(false);
  const lastFix = recording?.points.length ? recording.points[recording.points.length - 1].coord : null;
  const hazards = useHazards(recording?.status === 'a-gravar' ? lastFix : null);
  const [, tick] = useState(0);
  // Só se avalia a volta depois de parar (é o que vai para o servidor).
  const quality = useMemo(() => (recording?.status === 'parada' ? assessRecording(recording) : null), [recording]);
  const communityAllowed = quality != null && quality.verdict !== 'so-perfil';

  // Se a volta não pode ir para a comunidade, fica "Só eu".
  useEffect(() => {
    if (quality && !communityAllowed && visibility === 'publica') setVisibility('privada');
  }, [quality, communityAllowed, visibility]);

  // Retoma o GPS se a app foi reaberta a meio de uma gravação.
  useEffect(() => {
    if (recording?.status === 'a-gravar' && !mode) startTracking('gravacao').then(setMode);
  }, [recording?.status, mode]);

  // Atualiza o tempo decorrido no ecrã.
  useEffect(() => {
    if (recording?.status !== 'a-gravar') return;
    const id = setInterval(() => tick((n) => n + 1), 5000);
    return () => clearInterval(id);
  }, [recording?.status]);

  if (!ready) return <Screen title="Gravar volta">{null}</Screen>;

  const start = async () => {
    await beginRecording();
    setMode(await startTracking('gravacao'));
  };

  // Pausa (almoço, café): desliga o GPS para poupar bateria; ao retomar começa um troço novo.
  const pause = async () => {
    await pauseRecording();
    await stopTracking('gravacao');
    setMode(null);
  };

  const resume = async () => {
    await resumeRecording();
    setMode(await startTracking('gravacao'));
  };

  const stop = () =>
    Alert.alert('Parar a gravação?', 'Depois podes guardar e partilhar a volta.', [
      { text: 'Continuar a gravar', style: 'cancel' },
      {
        text: 'Parar',
        style: 'destructive',
        onPress: async () => {
          await finishRecording();
          await stopTracking('gravacao');
        },
      },
    ]);

  const discard = () =>
    Alert.alert('Descartar esta volta?', 'O traçado gravado é apagado do telemóvel.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Descartar',
        style: 'destructive',
        onPress: async () => {
          await clearRecording();
          router.back();
        },
      },
    ]);

  if (!recording) {
    return (
      <Screen title="Gravar uma volta" subtitle="O GPS grava o traçado enquanto rodas">
        <Banner tone="warning" title="Não comeces à porta de casa">
          <AppText color="textSecondary">
            Para tua proteção, começa e acaba a gravação longe de casa ou do trabalho (por exemplo, na primeira bomba de
            gasolina). Mesmo assim, a APEXRide esconde sempre os primeiros e os últimos 500 m de cada volta guardada.
          </AppText>
        </Banner>
        <Card>
          <AppText color="textSecondary">
            Toca em começar antes de arrancar. No fim, dá-lhe um nome, diz como estava o asfalto e escolhe se fica só para
            ti (por defeito) ou se a partilhas com a comunidade.
          </AppText>
        </Card>
        <GloveButton label="Começar a gravar" icon="radio-button-on" size="hero" variant="success" onPress={start} />
      </Screen>
    );
  }

  const line = recording.points.map((p) => p.coord);
  const elapsedMin = ((recording.finishedAt ?? Date.now()) - recording.startedAt) / 60000;
  const metrics = (
    <View style={{ gap: spacing.xs }}>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Metric value={formatKm(recording.distanceKm)} label="percorridos" color={colors.route} />
        <Metric value={formatDuration(recording.movingMin)} label="em andamento" />
      </View>
      <AppText variant="caption" color="textSecondary">
        {formatDuration(elapsedMin)} desde o início · {recording.points.length} pontos GPS
      </AppText>
    </View>
  );
  const map = (
    <ApexMap
      lines={line.length > 1 ? [{ id: 'gravacao', coords: line, color: colors.primary, width: 5 }] : []}
      points={[...hazardPoints(hazards), ...(line.length ? [{ id: 'eu', coord: line[line.length - 1], color: colors.text, size: 16 }] : [])]}
      fitTo={line.length > 1 ? line : undefined}
      height={260}
    />
  );

  if (recording.status === 'a-gravar') {
    return (
      <Screen title="A gravar" subtitle={mode ? modeText[mode] : 'A ligar o GPS…'}>
        {mode === 'sem-permissao' ? <Banner tone="warning" title="Ativa a localização nas definições" /> : null}
        {metrics}
        {map}
        <RideSafetyPanel active />
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <GloveButton label="Pausar" icon="pause" size="hero" variant="secondary" onPress={pause} style={{ flex: 1 }} accessibilityHint="Desliga o GPS durante uma paragem longa, como o almoço" />
          <GloveButton label="Parar" icon="stop-circle" size="hero" variant="warning" onPress={stop} style={{ flex: 1 }} />
        </View>
      </Screen>
    );
  }

  if (recording.status === 'pausada') {
    const pausedFor = recording.pausedAt ? (Date.now() - recording.pausedAt) / 60000 : 0;
    return (
      <Screen title="Gravação em pausa" subtitle={`GPS desligado há ${formatDuration(pausedFor)} para poupar bateria`}>
        {metrics}
        {map}
        <Banner tone="info" title="Bom descanso">
          <AppText color="textSecondary">
            Carrega em retomar quando voltares à estrada. O tempo em pausa não conta como tempo a rodar e o troço até ao primeiro ponto
            depois de retomar não entra na distância.
          </AppText>
        </Banner>
        <GloveButton label="Retomar gravação" icon="play" size="hero" variant="success" onPress={resume} />
        <GloveButton label="Terminar a volta" icon="stop-circle" variant="warning" onPress={stop} />
      </Screen>
    );
  }

  const save = async () => {
    if (!session) return;
    if (title.trim().length < 3) {
      Alert.alert('Falta o nome', 'Dá um nome à volta (pelo menos 3 letras).');
      return;
    }
    setSaving(true);
    try {
      const res = await publishRecording(session.user.id, recording, { title, description, surface, visibility, theme }, quality!);
      await clearRecording();
      if (res.visibility === 'publica') {
        Alert.alert('Volta partilhada', 'Já aparece na comunidade como "por validar". Fica validada quando tiver boas avaliações.');
      } else if (res.reviewStatus === 'em_revisao') {
        Alert.alert('Volta guardada', 'Vai ser revista antes de aparecer na comunidade. Entretanto está em "As minhas voltas".');
      } else if (visibility === 'publica') {
        Alert.alert('Volta guardada só para ti', 'Não cumpre os mínimos para a comunidade. Está em "As minhas voltas".');
      } else {
        Alert.alert('Volta guardada', 'Está em "As minhas voltas".');
      }
      router.back();
    } catch (e) {
      Alert.alert('Não foi possível guardar', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const exportGpx = () => shareGpx(trackToGpx(recording.points, title || 'Volta APEXRide'), title || 'Volta APEXRide');

  return (
    <Screen title="Volta gravada" subtitle="Guarda-a, partilha-a ou exporta o GPX">
      {metrics}
      {map}
      {!isShareable(recording) ? (
        <Banner tone="warning" title="Volta demasiado curta">
          <AppText color="textSecondary">Só se guardam voltas com pelo menos 1 km.</AppText>
        </Banner>
      ) : (
        <Card>
          <AppText variant="label" color="textSecondary">
            Nome
          </AppText>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Ex.: Serra da Freita ao fim da tarde"
            placeholderTextColor={colors.textMuted}
            maxLength={80}
            style={styles.input}
            accessibilityLabel="Nome da volta"
          />
          <AppText variant="label" color="textSecondary">
            Notas (opcional)
          </AppText>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Curvas, cafés, troços a evitar…"
            placeholderTextColor={colors.textMuted}
            multiline
            style={[styles.input, { minHeight: 88, textAlignVertical: 'top' }]}
            accessibilityLabel="Notas da volta"
          />
          <AppText variant="label" color="textSecondary">
            Tema
          </AppText>
          <ChipGroup<RouteTheme>
            accessibilityLabel="Tema da volta"
            value={theme}
            onChange={setTheme}
            options={ROUTE_THEMES.map((t) => ({ value: t.id, label: t.label }))}
          />
          <AppText variant="label" color="textSecondary">
            Estado do asfalto
          </AppText>
          <ChipGroup<RoadSurface>
            accessibilityLabel="Estado do asfalto"
            value={surface}
            onChange={setSurface}
            options={[
              { value: 'excelente', label: 'Excelente' },
              { value: 'bom', label: 'Bom' },
              { value: 'irregular', label: 'Irregular' },
              { value: 'mau', label: 'Mau' },
            ]}
          />
          <AppText variant="label" color="textSecondary">
            Quem vê
          </AppText>
          {quality ? <QualityCard quality={quality} /> : null}
          <ChipGroup<Visibility>
            accessibilityLabel="Quem vê"
            value={visibility}
            onChange={setVisibility}
            options={
              communityAllowed
                ? [
                    { value: 'privada', label: 'Só eu' },
                    { value: 'publica', label: quality?.verdict === 'revisao' ? 'Comunidade (após revisão)' : 'Comunidade' },
                  ]
                : [{ value: 'privada', label: 'Só eu' }]
            }
          />
          <AppText variant="caption" color="textMuted">
            Os primeiros e últimos 500 m nunca são guardados, mesmo nas voltas só tuas.
          </AppText>
        </Card>
      )}
      {isShareable(recording) && !session ? (
        <>
          <Banner tone="info" title="Entra para guardar">
            <AppText color="textSecondary">A volta fica guardada no telemóvel até entrares.</AppText>
          </Banner>
          <SignInForm />
        </>
      ) : null}
      {isShareable(recording) && session ? (
        <GloveButton
          label={visibility === 'publica' ? (quality?.verdict === 'revisao' ? 'Enviar para revisão' : 'Partilhar com a comunidade') : 'Guardar só para mim'}
          icon={visibility === 'publica' ? 'people' : 'lock-closed'}
          size="hero"
          loading={saving}
          onPress={save}
        />
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <GloveButton label="Exportar GPX" icon="download" variant="secondary" onPress={exportGpx} disabled={recording.points.length < 2} style={{ flex: 1 }} />
        <GloveButton label="Descartar" icon="trash" variant="ghost" onPress={discard} style={{ flex: 1 }} />
      </View>
    </Screen>
  );
}

const verdictText: Record<RideQuality['verdict'], { tone: 'success' | 'info' | 'warning'; title: string; body: string }> = {
  publica: { tone: 'success', title: 'Boa volta para a comunidade', body: 'Se a partilhares, aparece logo como "por validar" e fica validada com boas avaliações.' },
  revisao: { tone: 'info', title: 'Volta razoável', body: 'Se a partilhares, é revista antes de aparecer na comunidade.' },
  'so-perfil': { tone: 'warning', title: 'Fica só no teu perfil', body: 'Podes guardá-la para ti, mas não vai para a comunidade.' },
};

/** Nota de interesse e regras mínimas, para quem grava perceber porque fica (ou não) pública. */
function QualityCard({ quality }: { quality: RideQuality }) {
  const v = verdictText[quality.verdict];
  const lines = quality.minimumsOk ? quality.notes : quality.problems;
  return (
    <Banner tone={v.tone} title={`${v.title} · interesse ${quality.score}/100`}>
      <AppText color="textSecondary">{v.body}</AppText>
      {lines.map((l) => (
        <AppText key={l} variant="caption" color="textSecondary">
          • {l}
        </AppText>
      ))}
    </Banner>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: touch.glove,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    ...typography.body,
  },
});
