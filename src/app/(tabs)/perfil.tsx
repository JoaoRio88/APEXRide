import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { useSession } from '@/api/auth';
import { loadSafetyContact, saveSafetyContact } from '@/api/safetyContacts';
import { AccountCard } from '@/components/profile/AccountCard';
import { AppLinkCard } from '@/components/profile/AppLinkCard';
import { OfflineMapsCard } from '@/components/profile/OfflineMapsCard';
import { StyleSheet, Switch, TextInput, View } from 'react-native';
import { AppText, Banner, Card, GloveButton, Metric, Screen, SectionHeader, Tag } from '@/components/ui';
import { arrivalMessage, DEFAULT_ARRIVAL_TEMPLATE, TrustedContact } from '@/services/safety/stageArrival';
import { useAppState } from '@/state/AppState';
import { placeById } from '@/data/mock/places';
import { colors, radius, spacing, touch, typography } from '@/theme';

/** Dados mock do perfil (substituídos pelo Supabase). */
const stats = { km: 18420, countries: 4, routes: 37, octanas: 1260, level: 'Road Captain' };
const bike = { brand: 'BMW', model: 'R 1300 GS', year: 2024, km: 21350 };
const badges = [
  { id: 'conquistador-n2', name: 'Conquistador N2', earned: true },
  { id: 'senhor-do-douro', name: 'Senhor do Douro', earned: true },
  { id: 'cruzador-fronteiras', name: 'Cruzador de Fronteiras', earned: true },
  { id: 'rei-dos-picos', name: 'Rei dos Picos', earned: false },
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
    <Screen title="Perfil & Garagem" subtitle={`Nível: ${stats.level}`}>
      <AccountCard />
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        <Metric value={(stats.km / 1000).toFixed(1).replace('.', ',')} label="mil km percorridos" color={colors.route} />
        <Metric value={String(stats.countries)} label="países" />
        <Metric value={String(stats.octanas)} label="octanas" color={colors.primary} />
      </View>

      <SectionHeader title="Passaporte" hint="Crachás ganhos ao completar rotas míticas" />
      <View style={styles.badges}>
        {badges.map((b) => (
          <View key={b.id} style={[styles.badge, !b.earned && { opacity: 0.35 }]}>
            <Ionicons name="ribbon" size={32} color={b.earned ? colors.primary : colors.textMuted} />
            <AppText variant="caption" style={{ textAlign: 'center' }}>
              {b.name}
            </AppText>
          </View>
        ))}
      </View>

      <SectionHeader title="Garagem" />
      <Card accent={colors.route}>
        <AppText variant="h3">
          {bike.brand} {bike.model}
        </AppText>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Tag label={String(bike.year)} color={colors.text} />
          <Tag label={`${bike.km.toLocaleString('pt-PT')} km`} color={colors.text} />
        </View>
        <AppText variant="caption" color="textSecondary">
          Fase 2: destacar oficinas oficiais {bike.brand} ao longo das rotas planeadas.
        </AppText>
      </Card>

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
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  badge: {
    width: '47%',
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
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
