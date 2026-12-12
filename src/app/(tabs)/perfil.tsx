import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ComponentProps, useEffect, useMemo, useState } from 'react';
import { useMythicRoutes } from '@/api/mythicRoutes';
import { ApexMap } from '@/components/map/ApexMap';
import { mythicPlanned } from '@/services/mythic';
import { useSession } from '@/api/auth';
import { loadSafetyContact, saveSafetyContact } from '@/api/safetyContacts';
import { AccountCard } from '@/components/profile/AccountCard';
import { AppLinkCard } from '@/components/profile/AppLinkCard';
import { OfflineMapsCard } from '@/components/profile/OfflineMapsCard';
import { StyleSheet, Switch, TextInput, View } from 'react-native';
import { AppText, Banner, Card, GloveButton, HScroll, ProgressBar, Screen, SectionHeader } from '@/components/ui';
import { arrivalMessage, DEFAULT_ARRIVAL_TEMPLATE, TrustedContact } from '@/services/safety/stageArrival';
import { useAppState } from '@/state/AppState';
import { placeById } from '@/data/mock/places';
import { colors, radius, spacing, touch, typography } from '@/theme';

/** Dados mock do perfil (substituídos pelo Supabase). */
const stats = { km: 18420, countries: 4, routes: 37, octanas: 1260, level: 'Road Captain', levelNumber: 12 };
const bike = { brand: 'BMW', model: 'R 1300 GS', year: 2024, km: 21350, serviceEveryKm: 10000, nextServiceInKm: 1200 };
/** Rotas míticas já feitas (desenhadas no "Meu mapa de rotas"). */
const riddenMythic = ['n2', 'n222', 'rota-norte'];
type Badge = { id: string; name: string; detail: string; icon: ComponentProps<typeof MaterialCommunityIcons>['name']; earned: boolean; progress?: number };
const badges: Badge[] = [
  { id: 'conquistador-n2', name: 'Conquistador N2', detail: '739 km', icon: 'road-variant', earned: true },
  { id: 'senhor-do-douro', name: 'Senhor do Douro', detail: 'N222', icon: 'fruit-grapes', earned: true },
  { id: 'cruzador-fronteiras', name: 'Cruzador de Fronteiras', detail: '3 países', icon: 'passport', earned: true },
  { id: 'rei-dos-picos', name: 'Rei dos Picos', detail: 'Espanha', icon: 'image-filter-hdr', earned: false, progress: 0.35 },
];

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
  const riderName = session?.user.email?.split('@')[0] ?? 'Motard';
  const mythic = useMythicRoutes();
  const riddenLines = useMemo(
    () =>
      mythic
        .filter((r) => riddenMythic.includes(r.id))
        .map((r) => ({ id: r.id, coords: mythicPlanned(r).geometry, color: colors.primary, width: 4 })),
    [mythic],
  );
  const nextBadge = badges.find((b) => !b.earned);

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
    <Screen brand title="O Meu Perfil & Garagem" subtitle="Painel do motard">
      <Card>
        <View style={styles.rider}>
          <View style={styles.avatar}>
            <AppText variant="h2" style={{ color: colors.onPrimary }}>
              {riderName.slice(0, 1).toUpperCase()}
            </AppText>
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="h2" numberOfLines={1}>
              {riderName}
            </AppText>
            <AppText variant="bodyStrong" color="primary">
              {stats.level} ★
            </AppText>
            <AppText variant="caption" color="textSecondary">
              Nível {stats.levelNumber} · {stats.km.toLocaleString('pt-PT')} km · {stats.octanas} octanas
            </AppText>
          </View>
        </View>
        <AppText variant="h3">O meu mapa de rotas</AppText>
        <ApexMap
          lines={riddenLines}
          height={200}
          fitTo={riddenLines.flatMap((l) => l.coords)}
          hint={`${stats.routes} rotas concluídas · ${stats.countries} países`}
        />
      </Card>

      <Card>
        <AppText variant="h3">A minha mota</AppText>
        <View style={styles.rider}>
          <View style={styles.bikeIcon}>
            <MaterialCommunityIcons name="motorbike" size={48} color={colors.text} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="h2">
              {bike.brand} {bike.model}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {bike.year} · {bike.km.toLocaleString('pt-PT')} km
            </AppText>
          </View>
        </View>
        <View style={styles.consent}>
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
        <View style={styles.divider} />
        <AppText color="textSecondary">
          Próxima revisão:{' '}
          <AppText variant="bodyStrong">em {bike.nextServiceInKm.toLocaleString('pt-PT')} km</AppText>
        </AppText>
        <ProgressBar value={1 - bike.nextServiceInKm / bike.serviceEveryKm} />
      </Card>

      <SectionHeader title="Conquistas e selos" hint="Passaporte de viagem" />
      <HScroll>
        {badges.map((b) => (
          <View key={b.id} style={[styles.badge, !b.earned && { opacity: 0.5 }]} accessibilityLabel={`${b.name}${b.earned ? '' : ', por conquistar'}`}>
            <View style={[styles.medal, { borderColor: b.earned ? colors.primary : colors.border }]}>
              <MaterialCommunityIcons name={b.icon} size={44} color={b.earned ? colors.primary : colors.textMuted} />
            </View>
            <AppText variant="label" style={{ textAlign: 'center' }} numberOfLines={2}>
              {b.name}
            </AppText>
            <AppText variant="caption" color="textSecondary">
              {b.detail}
            </AppText>
          </View>
        ))}
      </HScroll>
      {nextBadge ? (
        <View style={{ gap: spacing.xs }}>
          <AppText color="textSecondary">
            Próximo selo: <AppText variant="bodyStrong">{nextBadge.name} ({Math.round((nextBadge.progress ?? 0) * 100)}%)</AppText>
          </AppText>
          <ProgressBar value={nextBadge.progress ?? 0} color={colors.primary} />
        </View>
      ) : null}

      <SectionHeader title="Conta" />
      <AccountCard />

      <SectionHeader title="Mapas offline" hint="Guardados no telemóvel para rodar sem rede" />
      <OfflineMapsCard />

      <SectionHeader title="Contacto de confiança" hint="Recebe um aviso quando terminas cada etapa" />
      <Card accent={contact.consentGiven ? colors.success : colors.border}>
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
      </Card>
      {userId ? (
        <GloveButton label="Guardar contacto" icon="save" variant="success" loading={saving} onPress={save} />
      ) : null}
      {saved ? (
        <AppText variant="caption" color={saved === 'Contacto guardado.' ? 'success' : 'warning'}>
          {saved}
        </AppText>
      ) : null}
      {userId ? (
        <AppLinkCard
          linkedName={contact.linkedName}
          contactSaved={savedOnce}
          onLinked={(name) => dispatch({ type: 'setContact', contact: { ...contact, linkedName: name } })}
        />
      ) : null}
      {contact.consentGiven && !contact.phone ? (
        <Banner tone="warning" title="Falta o número do contacto" />
      ) : null}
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

const styles = StyleSheet.create({
  rider: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  avatar: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  bikeIcon: { width: 72, height: 64, borderRadius: radius.md, backgroundColor: colors.surfaceRaised, alignItems: 'center', justifyContent: 'center' },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: spacing.xs },
  badge: { width: 120, alignItems: 'center', gap: spacing.xs },
  medal: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
