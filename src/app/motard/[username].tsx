import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';
import { useSession } from '@/api/auth';
import { fetchRoutesByAuthor } from '@/api/communityRoutes';
import { blockRider, reportRider, riderReportLabel, RiderReportReason, unblockRider, useRiderProfile } from '@/api/riders';
import { CommunityRouteCard } from '@/components/community/CommunityRouteCard';
import { RiderAvatar } from '@/components/community/RiderAvatar';
import { AppText, Banner, Card, ChipGroup, GloveButton, Metric, Screen, SectionHeader } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import type { CommunityRoute } from '@/domain/types';
import { colors, radius, spacing, touch, typography } from '@/theme';
import { formatKm } from '@/utils/format';
import { normalizeUsername } from '@/utils/messages';

/** Perfil público de um motard: as voltas dele, a mota e, se ele deixar, mensagens privadas. */
export default function MotardScreen() {
  const { username: raw } = useLocalSearchParams<{ username: string }>();
  const username = normalizeUsername(raw ?? '');
  const { session } = useSession();
  const { profile, loading, reload } = useRiderProfile(username);
  const [routes, setRoutes] = useState<CommunityRoute[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState<RiderReportReason>('spam');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (username) fetchRoutesByAuthor(username).then(setRoutes);
  }, [username]);

  if (!profile) {
    return (
      <Screen>
        <Stack.Screen options={{ title: `@${username}` }} />
        {loading ? (
          <AppText color="textSecondary">A carregar o perfil…</AppText>
        ) : (
          <Banner tone="warning" title="Motard não encontrado">
            <AppText color="textSecondary">Não há nenhum motard com o nome @{username}.</AppText>
          </Banner>
        )}
        {!loading ? <GloveButton label="Voltar" icon="arrow-back" variant="secondary" onPress={() => router.back()} /> : null}
      </Screen>
    );
  }

  const name = profile.displayName || `@${profile.username}`;
  const signedIn = !!session;
  const real = !!profile.id;

  const run = async (fn: () => Promise<void>, fail: string) => {
    setBusy(true);
    try {
      await fn();
      reload();
    } catch (e) {
      Alert.alert(fail, e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const block = () =>
    Alert.alert(`Bloquear ${name}?`, 'Deixa de te poder enviar mensagens e a conversa desaparece. Podes desbloquear quando quiseres.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Bloquear', style: 'destructive', onPress: () => run(() => blockRider(profile.id!), 'Não foi possível bloquear') },
    ]);

  const sendReport = () =>
    run(async () => {
      await reportRider(profile.id!, reason, note);
      setReporting(false);
      Alert.alert('Obrigado', 'A denúncia foi registada e vai ser vista pela equipa da APEXRide.');
    }, 'Não foi possível denunciar');

  return (
    <Screen>
      <Stack.Screen options={{ title: name }} />
      <View style={styles.head}>
        <RiderAvatar url={profile.avatarUrl} name={name} size={96} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="h1" numberOfLines={2}>
            {name}
          </AppText>
          {profile.displayName ? (
            <AppText variant="label" color="textSecondary">
              @{profile.username}
            </AppText>
          ) : null}
          <AppText variant="caption" color="textSecondary">
            {[
              profile.homeCountry ? countryFlags[profile.homeCountry] : null,
              profile.memberSince ? `Na APEXRide desde ${new Date(profile.memberSince).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' })}` : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Metric value={String(profile.publicRides)} label="voltas públicas" color={colors.primary} />
        <Metric value={formatKm(profile.publicKm)} label="partilhados" color={colors.route} />
      </View>

      {profile.bike ? (
        <Card>
          <AppText variant="label" color="textSecondary">
            A mota
          </AppText>
          <AppText variant="h3">
            {profile.bike.brand} {profile.bike.model}
            {profile.bike.year ? ` · ${profile.bike.year}` : ''}
          </AppText>
          {profile.bike.photoUrl ? (
            <Image source={{ uri: profile.bike.photoUrl }} style={styles.bike} contentFit="cover" accessibilityLabel="Foto da mota" />
          ) : null}
        </Card>
      ) : null}

      {profile.isMe ? (
        <GloveButton label="Editar o meu perfil" icon="create" variant="secondary" onPress={() => router.push('/perfil-editar')} />
      ) : real ? (
        profile.blockedByMe ? (
          <Banner tone="info" title="Bloqueaste este motard">
            <AppText color="textSecondary">Não te pode enviar mensagens.</AppText>
            <GloveButton label="Desbloquear" icon="lock-open" variant="secondary" loading={busy} onPress={() => run(() => unblockRider(profile.id!), 'Não foi possível desbloquear')} />
          </Banner>
        ) : !signedIn ? (
          <AppText color="textSecondary">Entra na tua conta, no Perfil, para enviar mensagens.</AppText>
        ) : profile.canMessage ? (
          <GloveButton
            label="Enviar mensagem"
            icon="chatbubble-ellipses"
            size="hero"
            onPress={() => router.push({ pathname: '/mensagens/[id]', params: { id: profile.id!, nome: name, utilizador: profile.username } })}
          />
        ) : (
          <Banner tone="info" title="Não aceita mensagens">
            <AppText color="textSecondary">{name} não recebe mensagens privadas de quem ainda não conhece.</AppText>
          </Banner>
        )
      ) : null}

      <SectionHeader title={`Voltas de ${name}`} />
      {routes == null ? (
        <AppText color="textSecondary">A carregar as voltas…</AppText>
      ) : routes.length ? (
        routes.map((r) => <CommunityRouteCard key={r.id} route={r} demo={!real} />)
      ) : (
        <AppText color="textSecondary">Ainda não partilhou nenhuma volta.</AppText>
      )}

      {real && signedIn && !profile.isMe ? (
        <>
          <SectionHeader title="Segurança" />
          {!profile.blockedByMe ? <GloveButton label="Bloquear" icon="ban" variant="danger" loading={busy} onPress={block} /> : null}
          {profile.reportedByMe ? (
            <AppText variant="caption" color="textMuted">
              Já denunciaste este motard. Obrigado.
            </AppText>
          ) : reporting ? (
            <Card>
              <AppText variant="h3">Denunciar {name}</AppText>
              <ChipGroup<RiderReportReason>
                accessibilityLabel="Motivo da denúncia"
                value={reason}
                onChange={setReason}
                options={(Object.keys(riderReportLabel) as RiderReportReason[]).map((value) => ({ value, label: riderReportLabel[value] }))}
              />
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder="O que aconteceu? (opcional)"
                placeholderTextColor={colors.textMuted}
                maxLength={300}
                multiline
                style={styles.input}
                accessibilityLabel="Detalhes da denúncia"
              />
              <View style={{ flexDirection: 'row', gap: spacing.md }}>
                <GloveButton label="Cancelar" variant="ghost" onPress={() => setReporting(false)} style={{ flex: 1 }} />
                <GloveButton label="Enviar" icon="flag" variant="warning" loading={busy} onPress={sendReport} style={{ flex: 1 }} />
              </View>
            </Card>
          ) : (
            <GloveButton label="Denunciar" icon="flag-outline" variant="ghost" onPress={() => setReporting(true)} accessibilityHint="Spam, ofensivo ou assédio" />
          )}
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  bike: { height: 180, borderRadius: radius.md, marginTop: spacing.sm, backgroundColor: colors.surfaceRaised },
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
