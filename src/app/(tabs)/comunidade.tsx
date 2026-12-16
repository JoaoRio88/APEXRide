import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ComponentProps, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { CommunityRouteCard } from '@/components/community/CommunityRouteCard';
import { AppText, Banner, ChipGroup, GloveButton, IconButton, Screen, SectionHeader } from '@/components/ui';
import { useMythicRoutes } from '@/api/mythicRoutes';
import { ClassicRouteCard } from '@/components/community/ClassicRouteCard';
import { MythicCard } from '@/components/explore/MythicCard';
import { ClassicRoute, classicRoutes } from '@/data/classicRoutes';
import { COUNTRY_NAMES, regionOf, ROUTE_THEMES } from '@/data/themes';
import type { CountryCode, MythicRoute, RouteTheme } from '@/domain/types';
import { useRecording } from '@/state/useRecording';
import { colors, radius, spacing, touch } from '@/theme';
import { formatKm } from '@/utils/format';

type ThemeFilter = 'todos' | RouteTheme;
const PAGE = 6;
const LATEST = 4;

export default function ComunidadeScreen() {
  const { source, routes } = useCommunityRoutes();
  const mythic = useMythicRoutes();
  const { recording } = useRecording();
  // Nada escolhido ao abrir: só os temas à vista; as listas aparecem depois de escolher.
  const [theme, setTheme] = useState<ThemeFilter | null>(null);
  const [country, setCountry] = useState<'todos' | CountryCode>('todos');
  const [region, setRegion] = useState('todas');
  const [shown, setShown] = useState(PAGE);
  const [shownFeatured, setShownFeatured] = useState(PAGE);
  const [allMine, setAllMine] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const mine = routes.filter((r) => r.mine);
  const pendingTotal = mine.reduce((a, r) => a + (r.pendingQuestions ?? 0), 0);

  // Sem servidor não mostramos voltas inventadas: só as reais da comunidade.
  const others = useMemo(
    () => (source === 'supabase' ? routes.filter((r) => !r.mine) : []).map((r) => ({ route: r, region: regionOf(r.coord, r.country) })),
    [routes, source],
  );
  // Rotas míticas e voltas clássicas: sempre visíveis, arrumadas pelo tema e pela região do início.
  const featured = useMemo(
    () => [
      ...mythic.map((r) => ({
        key: `m-${r.id}`,
        theme: r.theme ?? ('rotas' as RouteTheme),
        country: r.stops[0].country,
        region: regionOf(r.stops[0].coord, r.stops[0].country),
        mythic: r as MythicRoute | undefined,
        classic: undefined as ClassicRoute | undefined,
      })),
      ...classicRoutes.map((r) => ({ key: `c-${r.id}`, theme: r.theme, country: 'PT' as CountryCode, region: regionOf(r.stops[0].coord, 'PT'), mythic: undefined, classic: r })),
    ],
    [mythic],
  );

  const inPlace = (c: CountryCode, reg: string) => (country === 'todos' || c === country) && (region === 'todas' || reg === region);
  const countFor = (t: ThemeFilter) =>
    others.filter((o) => (t === 'todos' || o.route.theme === t) && inPlace(o.route.country, o.region)).length +
    featured.filter((f) => (t === 'todos' || f.theme === t) && inPlace(f.country, f.region)).length;

  const countries = useMemo(
    () => [...new Set<CountryCode>([...others.map((o) => o.route.country), ...featured.map((f) => f.country)])],
    [others, featured],
  );
  const regions = useMemo(
    () =>
      [
        ...new Set([
          ...others.filter((o) => country === 'todos' || o.route.country === country).map((o) => o.region),
          ...featured.filter((f) => country === 'todos' || f.country === country).map((f) => f.region),
        ]),
      ].sort((a, b) => a.localeCompare(b, 'pt')),
    [others, featured, country],
  );

  const anyTheme = theme ?? 'todos';
  const list = others.filter((o) => (anyTheme === 'todos' || o.route.theme === anyTheme) && inPlace(o.route.country, o.region));
  const featuredList = featured.filter((f) => (anyTheme === 'todos' || f.theme === anyTheme) && inPlace(f.country, f.region));
  // As listas só aparecem quando o motard escolhe um tema, um país ou uma região.
  const chosen = theme !== null || country !== 'todos' || region !== 'todas';
  // Sem nada escolhido: as 4 voltas mais recentes da comunidade. Enquanto houver
  // menos de 4, completa com rotas míticas de exemplo (só para ver).
  const latest = useMemo(
    () => [...others].sort((a, b) => (b.route.publishedAt ?? '').localeCompare(a.route.publishedAt ?? '')).slice(0, LATEST),
    [others],
  );
  const examples = useMemo(() => featured.filter((f) => f.mythic).slice(0, LATEST - latest.length), [featured, latest.length]);
  const placeFilter = [country !== 'todos' ? COUNTRY_NAMES[country] : null, region !== 'todas' ? region : null].filter(Boolean).join(' · ');

  // Tocar outra vez no tema escolhido fecha a lista.
  const pickTheme = (t: ThemeFilter) => {
    setTheme(theme === t ? null : t);
    setShown(PAGE);
    setShownFeatured(PAGE);
  };
  const clearFilters = () => {
    setTheme(null);
    setCountry('todos');
    setRegion('todas');
  };

  return (
    <Screen brand title="Comunidade" subtitle="Grava as tuas voltas e descobre as dos outros motards">
      {recording?.status === 'a-gravar' ? (
        <GloveButton
          label={`A gravar · ${formatKm(recording.distanceKm)} — abrir`}
          icon="radio-button-on"
          size="hero"
          variant="success"
          onPress={() => router.push('/gravar')}
        />
      ) : recording?.status === 'pausada' ? (
        <GloveButton label={`Em pausa · ${formatKm(recording.distanceKm)} — retomar`} icon="pause" size="hero" variant="secondary" onPress={() => router.push('/gravar')} />
      ) : recording?.status === 'parada' ? (
        <GloveButton label="Guardar a volta gravada" icon="save" size="hero" onPress={() => router.push('/gravar')} />
      ) : (
        <GloveButton label="Gravar uma volta" icon="radio-button-on" size="hero" onPress={() => router.push('/gravar')} />
      )}

      {pendingTotal ? (
        <Banner tone="warning" title={`${pendingTotal} ${pendingTotal === 1 ? 'pergunta nova' : 'perguntas novas'} nas tuas voltas`}>
          <AppText color="textSecondary">Abre a volta para responder e decidir se a pergunta fica pública.</AppText>
        </Banner>
      ) : null}

      {mine.length ? (
        <>
          <SectionHeader
            title="As minhas voltas"
            action={mine.length > 2 ? { label: allMine ? 'Mostrar menos' : `Ver todas (${mine.length})`, onPress: () => setAllMine(!allMine) } : undefined}
          />
          {(allMine ? mine : mine.slice(0, 2)).map((r) => (
            <CommunityRouteCard key={r.id} route={r} />
          ))}
        </>
      ) : null}

      <SectionHeader
        title="Explorar por tema"
        hint={placeFilter ? `Filtro: ${placeFilter}` : 'Escolhe um tema para ver as voltas'}
        action={chosen ? { label: 'Limpar', onPress: clearFilters } : undefined}
        right={
          countries.length > 1 || regions.length > 1 ? (
            <IconButton
              icon={placeFilter ? 'funnel' : 'funnel-outline'}
              label="Filtrar por país ou região"
              framed
              color={placeFilter ? colors.primary : colors.text}
              onPress={() => setFilterOpen(true)}
            />
          ) : null
        }
      />
      <View style={styles.grid}>
        <ThemeTile icon="view-grid-outline" label="Todos" count={countFor('todos')} active={theme === 'todos'} onPress={() => pickTheme('todos')} />
        {ROUTE_THEMES.map((t) => (
          <ThemeTile
            key={t.id}
            icon={t.icon}
            label={t.label}
            count={countFor(t.id)}
            active={theme === t.id}
            onPress={() => pickTheme(t.id)}
          />
        ))}
      </View>

      <Modal visible={filterOpen} transparent animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setFilterOpen(false)} accessibilityLabel="Fechar filtros">
          <Pressable style={styles.sheet} onPress={() => {}}>
            <AppText variant="h3">Filtrar voltas</AppText>
            <AppText variant="caption" color="textSecondary">
              Os países e as regiões vão aparecendo à medida que a comunidade partilha voltas.
            </AppText>
            {countries.length > 1 ? (
              <ChipGroup<'todos' | CountryCode>
                accessibilityLabel="Filtrar por país"
                value={country}
                onChange={(c) => {
                  setCountry(c);
                  setRegion('todas');
                  setShown(PAGE);
                  setShownFeatured(PAGE);
                }}
                options={[{ value: 'todos', label: 'Todos os países' }, ...countries.map((c) => ({ value: c, label: COUNTRY_NAMES[c] }))]}
              />
            ) : null}
            {regions.length > 1 ? (
              <ChipGroup<string>
                accessibilityLabel="Filtrar por região"
                value={region}
                onChange={(r) => {
                  setRegion(r);
                  setShown(PAGE);
                  setShownFeatured(PAGE);
                }}
                activeColor={colors.route}
                options={[{ value: 'todas', label: 'Todas as regiões' }, ...regions.map((r) => ({ value: r, label: r }))]}
              />
            ) : null}
            <GloveButton label="Ver voltas" icon="checkmark" onPress={() => setFilterOpen(false)} />
            {placeFilter ? (
              <GloveButton
                label="Limpar filtro"
                icon="close"
                variant="secondary"
                onPress={() => {
                  setCountry('todos');
                  setRegion('todas');
                }}
              />
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {!chosen && latest.length + examples.length ? (
        <>
          <SectionHeader
            title="Voltas mais recentes"
            hint={
              latest.length
                ? 'As últimas partilhadas na comunidade. Escolhe um tema para ver mais.'
                : 'Ainda não há voltas partilhadas: ficam aqui algumas rotas míticas para veres.'
            }
          />
          {latest.map((o) => (
            <CommunityRouteCard key={o.route.id} route={o.route} />
          ))}
          {examples.map((f) => (f.mythic ? <MythicCard key={f.key} route={f.mythic} /> : null))}
        </>
      ) : null}

      {chosen ? (
        <>
          {list.slice(0, shown).map((o) => (
            <CommunityRouteCard key={o.route.id} route={o.route} />
          ))}
          {list.length > shown ? (
            <GloveButton label={`Mostrar mais (${list.length - shown})`} icon="chevron-down" variant="secondary" onPress={() => setShown(shown + PAGE)} />
          ) : null}
          {!list.length ? (
            <Banner tone="info" title={others.length ? 'Nenhuma volta da comunidade com estes filtros' : 'Ainda não há voltas partilhadas'}>
              <AppText color="textSecondary">
                {others.length ? 'Experimenta outro tema ou região.' : 'Grava a tua próxima volta e sê o primeiro a partilhar.'}
              </AppText>
            </Banner>
          ) : null}

          {featuredList.length ? (
            <>
              <SectionHeader title="Rotas míticas e voltas clássicas" hint="Partem de onde estás. Toca para ver a rota ou planear com o traçado real." />
              {featuredList.slice(0, shownFeatured).map((f) =>
                f.mythic ? <MythicCard key={f.key} route={f.mythic} /> : f.classic ? <ClassicRouteCard key={f.key} route={f.classic} /> : null,
              )}
              {featuredList.length > shownFeatured ? (
                <GloveButton
                  label={`Mostrar mais (${featuredList.length - shownFeatured})`}
                  icon="chevron-down"
                  variant="secondary"
                  onPress={() => setShownFeatured(shownFeatured + PAGE)}
                />
              ) : null}
            </>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function ThemeTile(props: { icon: string; label: string; count: number; active: boolean; onPress: () => void }) {
  const { icon, label, count, active, onPress } = props;
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected: active }}
      accessibilityLabel={`${label}, ${count} ${count === 1 ? 'volta' : 'voltas'}`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, active && styles.tileOn, { opacity: pressed ? 0.85 : 1 }]}
    >
      <MaterialCommunityIcons
        name={icon as ComponentProps<typeof MaterialCommunityIcons>['name']}
        size={28}
        color={active ? colors.primary : colors.textSecondary}
      />
      <View style={{ flex: 1 }}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {label}
        </AppText>
        <AppText variant="caption" color="textSecondary">
          {count} {count === 1 ? 'volta' : 'voltas'}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '48.5%',
    minHeight: touch.glove + 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  tileOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
});
