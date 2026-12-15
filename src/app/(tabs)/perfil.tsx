import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ComponentProps, useEffect, useMemo, useState } from 'react';
import { useIsAdmin } from '@/api/stats';
import { BadgeMedal } from '@/components/profile/BadgeMedal';
import { useRiderProgress } from '@/state/useRiderProgress';
import { ApexMap } from '@/components/map/ApexMap';
import { useSession } from '@/api/auth';
import { useMyProfile } from '@/api/profile';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { loadSafetyContact, saveSafetyContact } from '@/api/safetyContacts';
import { HeaderActions } from '@/components/HeaderActions';
import { AccountCard } from '@/components/profile/AccountCard';
import { AppLinkCard } from '@/components/profile/AppLinkCard';
import { CrashSettings } from '@/components/profile/CrashSettings';
import { OfflineMapsCard } from '@/components/profile/OfflineMapsCard';
import { TripWishesCard } from '@/components/profile/TripWishesCard';
import { StyleSheet, Switch, TextInput, View } from 'react-native';
import { AppText, Banner, Card, Collapsible, GloveButton, HScroll, Photo, ProgressBar, Screen, SectionHeader, Tag } from '@/components/ui';
import { bikePhoto } from '@/data/mock/media';
import { Ionicons } from '@expo/vector-icons';
import { arrivalMessage, DEFAULT_ARRIVAL_TEMPLATE, TrustedContact } from '@/services/safety/stageArrival';
import { useAppState } from '@/state/AppState';
import { placeById } from '@/data/mock/places';
import { colors, gradients, radius, shadows, spacing, touch, typography } from '@/theme';

const demoBike = { brand: 'BMW', model: 'R 1300 GS', year: 2024 as number | null, km: 21350 as number | null, serviceEveryKm: 10000, nextServiceInKm: 1200 };
export default function PerfilScreen() {
  const { state, dispatch } = useAppState();
  const contact = state.contact!;
  const set = (patch: Partial<TrustedContact>) => {
    setSaved(null);
    dispatch({ type: 'setContact', contact: { ...contact, ...patch } });
  };
  const { session } = useSession();
  const userId = session?.user.id;
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [savedOnce, setSavedOnce] = useState(false);

  // Carrega o contacto guardado quando há sessão.
  useEffect(() => {
    if (!userId) return;
    loadSafetyContact(userId)
      .then((c) => {
        if (!c) return;
        dispatch({ type: 'setContact', contact: c });
        setSavedOnce(true);
      })
      .catch((e) => console.warn('[perfil] contacto', e));
  }, [userId, dispatch]);

  const [showDealers, setShowDealers] = useState(false);
  const profile = useMyProfile(userId);
  const riderName = profile.displayName || session?.user.email?.split('@')[0] || 'Motard';
  const hasBike = !!profile.bike;
  const bike = profile.bike
    ? { ...demoBike, brand: profile.bike.brand, model: profile.bike.model, year: profile.bike.year, km: profile.bike.km }
    : demoBike;
  const bikePhotoSrc = profile.bike ? (profile.bike.photoUrl ? { uri: profile.bike.photoUrl, page: '', credit: '' } : null) : bikePhoto;
  // Estatísticas reais (começam a zero): voltas gravadas, selos e nível.
  const progress = useRiderProgress();
  const { mine, level } = progress;
  const stats = { km: progress.stats.km, routes: progress.stats.rides, countries: progress.stats.countries, level: level.level, title: level.title };
  const isAdmin = useIsAdmin(userId);
  // Na faixa do perfil: primeiro os conquistados, depois os mais perto de ficar completos.
  const shelf = useMemo(
    () => [...progress.badges].sort((x, y) => Number(y.earned) - Number(x.earned) || y.progress - x.progress).slice(0, 8),
    [progress.badges],
  );
  const riddenLines = useMemo(
    () => mine.filter((r) => r.geometry.length > 1).map((r) => ({ id: r.id, coords: r.geometry, color: colors.primary, width: 4 })),
    [mine],
  );
  const nextBadge = progress.next;

  const save = async () => {
    if (!userId) return;
    setSaving(true);
    try {
      await saveSafetyContact(userId, contact);
      setSaved('Contacto guardado.');
      setSavedOnce(true);
    } catch (e) {
      setSaved(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen brand={{ right: <HeaderActions /> }} title="O Meu Perfil & Garagem" subtitle="Painel do motard">
      <Card>
        <View style={styles.rider}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              {profile.avatarUrl ? (
                <Image source={{ uri: profile.avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
              ) : (
                <AppText style={styles.avatarText}>{riderName.slice(0, 1).toUpperCase()}</AppText>
              )}
            </View>
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <AppText variant="h2" numberOfLines={1}>
              {riderName}
            </AppText>
            <View style={styles.rank}>
              <Ionicons name="star" size={14} color={colors.primary} />
              <AppText variant="label" style={{ color: colors.primary, fontWeight: '800' }}>
                {stats.title}
              </AppText>
              {isAdmin ? <Tag label="Admin" color={colors.route} filled icon="shield-checkmark" /> : null}
            </View>
            <AppText variant="caption" color="textSecondary">
              Nível {stats.level} · {stats.km.toLocaleString('pt-PT')} km · {progress.earned} {progress.earned === 1 ? 'selo' : 'selos'}
            </AppText>
          </View>
        </View>
        {level.nextTitle ? (
          <View style={{ gap: spacing.xs }}>
            <ProgressBar value={level.progress} color={colors.primary} />
            <AppText variant="caption" color="textSecondary">
              Faltam {(level.nextTitleAtPoints! - level.points).toLocaleString('pt-PT')} pontos para {level.nextTitle} (1 km = 1 ponto, cada selo = 150)
            </AppText>
          </View>
        ) : null}
        {isAdmin ? (
          <GloveButton label="Painel de administração" icon="stats-chart" variant="secondary" onPress={() => router.push('/admin')} />
        ) : null}
        <GloveButton
          label={profile.displayName || hasBike ? 'Editar perfil e mota' : 'Criar o meu perfil'}
          icon="create-outline"
          variant={profile.displayName || hasBike ? 'secondary' : 'primary'}
          onPress={() => router.push('/perfil-editar')}
        />
        <AppText variant="h3" style={{ marginTop: spacing.sm }}>
          O meu mapa de rotas
        </AppText>
        <ApexMap
          lines={riddenLines}
          height={210}
          fitTo={riddenLines.length ? riddenLines.flatMap((l) => l.coords) : undefined}
          hint={riddenLines.length ? undefined : 'As tuas voltas gravadas aparecem aqui'}
        />
        <View style={styles.statsRow}>
          <StatPill icon="flag" value={String(stats.routes)} label="Voltas feitas" />
          <StatPill icon="earth" value={String(stats.countries)} label="Países" />
          <StatPill icon="speedometer" value={stats.km.toLocaleString('pt-PT')} label="Km percorridos" />
        </View>
      </Card>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <Photo
          photo={bikePhotoSrc}
          height={180}
          shade
          fallback={
            <View style={styles.bikeFallback}>
              <MaterialCommunityIcons name="motorbike" size={96} color={colors.textMuted} />
            </View>
          }
        >
          <View style={styles.bikeOverlay}>
            <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.85)', fontWeight: '700' }}>
              A MINHA MOTA
            </AppText>
            <AppText style={styles.bikeName}>
              {bike.brand} {bike.model}
            </AppText>
            <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.85)' }}>
              {[bike.year, bike.km != null ? `${bike.km.toLocaleString('pt-PT')} km` : null, hasBike ? null : 'exemplo'].filter(Boolean).join(' · ')}
            </AppText>
          </View>
        </Photo>
        <View style={{ padding: spacing.lg, gap: spacing.sm }}>
          <View style={styles.consent}>
            <MaterialCommunityIcons name="wrench" size={22} color={colors.textSecondary} />
            <AppText variant="bodyStrong" style={{ flex: 1 }}>
              Mostrar oficinas {bike.brand} na rota
            </AppText>
            <Switch
              value={showDealers}
              onValueChange={setShowDealers}
              trackColor={{ true: colors.success, false: colors.surfaceRaised }}
              thumbColor="#FFFFFF"
              style={{ transform: [{ scale: 1.3 }] }}
              accessibilityLabel={`Mostrar oficinas ${bike.brand} na rota`}
            />
          </View>
          {showDealers ? (
            <AppText variant="caption" color="textMuted">
              As oficinas oficiais ao longo da rota chegam numa próxima versão.
            </AppText>
          ) : null}
          {/* Manutenção: só no exemplo, até haver registo de revisões. */}
          {hasBike ? null : (
            <>
          <View style={styles.divider} />
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <AppText color="textSecondary" style={{ flex: 1 }}>
              Próxima revisão
            </AppText>
            <AppText variant="bodyStrong" color="success">
              em {bike.nextServiceInKm.toLocaleString('pt-PT')} km
            </AppText>
          </View>
          <ProgressBar value={1 - bike.nextServiceInKm / bike.serviceEveryKm} />
          <View style={styles.okRow}>
            <Ionicons name="checkmark-circle" size={20} color={colors.success} />
            <AppText variant="label">
              Lubrificação de corrente: <AppText variant="label" color="success" style={{ fontWeight: '800' }}>OK</AppText>
            </AppText>
          </View>
            </>
          )}
        </View>
      </Card>

      <SectionHeader title="Viagens que quero fazer" hint="Prepara com tempo: manutenção, equipamento pelo tempo e regras" />
      <TripWishesCard />

      <SectionHeader
        title="Conquistas e selos"
        hint={`${progress.earned} de ${progress.badges.length} na caderneta`}
        action={{ label: 'Ver caderneta', onPress: () => router.push('/selos') }}
      />
      <HScroll>
        {shelf.map((b) => (
          <View key={b.id} style={[styles.badge, !b.earned && { opacity: 0.6 }]} accessibilityLabel={`${b.name}${b.earned ? '' : ', por conquistar'}`}>
            <BadgeMedal icon={b.icon} earned={b.earned} />
            <AppText variant="label" style={{ textAlign: 'center' }} numberOfLines={2}>
              {b.name}
            </AppText>
            <AppText variant="caption" color="textSecondary" style={{ textAlign: 'center' }} numberOfLines={2}>
              {b.earned ? 'Conquistado' : b.how}
            </AppText>
          </View>
        ))}
      </HScroll>
      {nextBadge ? (
        <View style={{ gap: spacing.xs }}>
          <AppText color="textSecondary">
            Próximo selo: <AppText variant="bodyStrong">{nextBadge.name} ({Math.round(nextBadge.progress * 100)}%)</AppText>
          </AppText>
          <ProgressBar value={nextBadge.progress} color={colors.primary} />
        </View>
      ) : null}
      <GloveButton label="Ver a caderneta de selos" icon="ribbon-outline" variant="secondary" onPress={() => router.push('/selos')} />

      <SectionHeader title="Mapas offline" hint="Guardados no telemóvel para rodar sem rede" />
      <OfflineMapsCard />

      <SectionHeader title="Segurança" hint="Quem recebe um aviso quando terminas cada etapa" />
      <Collapsible
        title="Contacto de confiança"
        icon="person-circle-outline"
        accent={contact.consentGiven ? colors.success : colors.border}
        summary={
          contact.name || contact.phone
            ? `${contact.name || contact.phone}${contact.consentGiven ? ' · avisos autorizados' : ' · avisos desligados'}`
            : 'Ainda sem contacto'
        }
      >
        <Field label="Nome" value={contact.name} onChange={(v) => set({ name: v })} placeholder="Ex.: Rita" />
        <Field label="Telemóvel" value={contact.phone} onChange={(v) => set({ phone: v })} keyboard="phone-pad" placeholder="+351 9xx xxx xxx" />
        <Field label="Mensagem" value={contact.template} onChange={(v) => set({ template: v })} multiline placeholder={DEFAULT_ARRIVAL_TEMPLATE} />
        <AppText variant="caption" color="textSecondary">
          Pré-visualização: “{arrivalMessage(contact, placeById('braganca'))}”
        </AppText>
        <View style={styles.consent}>
          <AppText variant="bodyStrong" style={{ flex: 1 }}>
            Autorizo o envio automático destes avisos
          </AppText>
          <Switch
            value={contact.consentGiven}
            onValueChange={(v) => set({ consentGiven: v })}
            trackColor={{ true: colors.success, false: colors.surfaceRaised }}
            thumbColor="#FFFFFF"
            style={{ transform: [{ scale: 1.3 }] }}
            accessibilityLabel="Autorizar avisos automáticos"
          />
        </View>
        {userId ? (
          <GloveButton label="Guardar contacto" icon="save" variant="success" loading={saving} onPress={save} />
        ) : null}
        {saved ? (
          <AppText variant="caption" color={saved === 'Contacto guardado.' ? 'success' : 'warning'}>
            {saved}
          </AppText>
        ) : null}
        {contact.consentGiven && !contact.phone ? <Banner tone="warning" title="Falta o número do contacto" /> : null}
      </Collapsible>
      {userId ? (
        <Collapsible
          title="Avisos pela app"
          icon="notifications-outline"
          accent={contact.linkedName ? colors.success : colors.route}
          summary={contact.linkedName ? `Ligado à app de ${contact.linkedName}` : 'Notificação grátis se o contacto tiver a APEXRide'}
        >
          <AppLinkCard
            linkedName={contact.linkedName}
            contactSaved={savedOnce}
            onLinked={(name) => dispatch({ type: 'setContact', contact: { ...contact, linkedName: name } })}
          />
        </Collapsible>
      ) : null}

      <Collapsible title="Deteção de queda" icon="pulse-outline" accent={colors.warning} summary="Contagem de 30 s e aviso ao contacto">
        <CrashSettings />
      </Collapsible>

      <SectionHeader title="Conta" action={{ label: 'Privacidade', onPress: () => router.push('/privacidade') }} />
      <AccountCard />
    </Screen>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean; keyboard?: 'phone-pad' }) {
  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label" color="textSecondary">
        {props.label}
      </AppText>
      <TextInput
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={props.multiline}
        keyboardType={props.keyboard}
        accessibilityLabel={props.label}
        style={[styles.input, props.multiline && { minHeight: 88, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

function StatPill({ icon, value, label }: { icon: ComponentProps<typeof Ionicons>['name']; value: string; label: string }) {
  return (
    <View style={styles.statPill}>
      <Ionicons name={icon} size={18} color={colors.primary} />
      <AppText variant="h3">{value}</AppText>
      <AppText variant="caption" color="textSecondary" numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  rider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatarRing: { width: 80, height: 80, borderRadius: 40, padding: 3, backgroundImage: gradients.primary, backgroundColor: colors.primary, boxShadow: shadows.glowPrimary },
  avatar: { flex: 1, borderRadius: 40, overflow: 'hidden', backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.surface },
  avatarText: { fontSize: 30, lineHeight: 34, fontWeight: '800', color: colors.text },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statsRow: { flexDirection: 'row', gap: spacing.sm },
  statPill: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 1,
    borderColor: colors.border,
  },
  bikeFallback: { flex: 1, alignItems: 'flex-end', justifyContent: 'flex-start', padding: spacing.lg },
  bikeOverlay: { position: 'absolute', left: spacing.lg, bottom: spacing.md, right: spacing.xxxl },
  bikeName: { fontSize: 26, lineHeight: 30, fontWeight: '800', color: '#fff' },
  okRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.xs },
  badge: { width: 124, alignItems: 'center', gap: spacing.xs },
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
  consent: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.glove },
});
