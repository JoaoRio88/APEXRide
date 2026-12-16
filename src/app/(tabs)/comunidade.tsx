import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ComponentProps, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { RiderSummary, searchRiders } from '@/api/riders';
import { CommunityRouteCard } from '@/components/community/CommunityRouteCard';
import { AppText, Banner, DropdownButton, DropdownList, GloveButton, IconButton, Screen, SectionHeader } from '@/components/ui';
import { useMythicRoutes } from '@/api/mythicRoutes';
import { ClassicRouteCard } from '@/components/community/ClassicRouteCard';
import { MythicCard } from '@/components/explore/MythicCard';
import { ClassicRoute, classicRoutes } from '@/data/classicRoutes';
import { COUNTRY_NAMES, regionOf, ROUTE_THEMES } from '@/data/themes';
import type { CountryCode, MythicRoute, RouteTheme } from '@/domain/types';
import { useRecording } from '@/state/useRecording';
import { colors, radius, spacing, touch, typography } from '@/theme';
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
  // Dentro do filtro: só um menu (país ou localidade) aberto de cada vez.
  const [openList, setOpenList] = useState<'pais' | 'local' | null>(null);
  // Motard escolhido na pesquisa: mostra só as voltas dele.
  const [author, setAuthor] = useState<string | null>(null);
  const [authorQuery, setAuthorQuery] = useState('');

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
  const byAuthor = (r: { author: string }) => !author || r.author === author;
  const countFor = (t: ThemeFilter) =>
    others.filter((o) => (t === 'todos' || o.route.theme === t) && inPlace(o.route.country, o.region) && byAuthor(o.route)).length +
    (author ? 0 : featured.filter((f) => (t === 'todos' || f.theme === t) && inPlace(f.country, f.region)).length);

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
  const list = others.filter((o) => (anyTheme === 'todos' || o.route.theme === anyTheme) && inPlace(o.route.country, o.region) && byAuthor(o.route));
  // Com um motard escolhido, as rotas míticas e clássicas saem (não são dele).
  const featuredList = author ? [] : featured.filter((f) => (anyTheme === 'todos' || f.theme === anyTheme) && inPlace(f.country, f.region));
  // As listas só aparecem quando o motard escolhe um tema, um país ou uma região.
  const chosen = theme !== null || country !== 'todos' || region !== 'todas' || author !== null;
  // Sem nada escolhido: as 4 voltas mais recentes da comunidade. Enquanto houver
  // menos de 4, completa com rotas míticas de exemplo (só para ver).
  const latest = useMemo(
    () => [...others].sort((a, b) => (b.route.publishedAt ?? '').localeCompare(a.route.publishedAt ?? '')).slice(0, LATEST),
    [others],
  );
  const examples = useMemo(() => featured.filter((f) => f.mythic).slice(0, LATEST - latest.length), [featured, latest.length]);
  const placeFilter = [author, country !== 'todos' ? COUNTRY_NAMES[country] : null, region !== 'todas' ? region : null].filter(Boolean).join(' · ');

  // Motards da comunidade com voltas partilhadas, para a pesquisa (sem ligar a acentos nem maiúsculas).
  const authors = useMemo(() => {
    const n = new Map<string, number>();
    for (const o of others) n.set(o.route.author, (n.get(o.route.author) ?? 0) + 1);
    return [...n.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name, 'pt'));
  }, [others]);
  const q = fold(authorQuery.trim());
  const authorHits = q ? authors.filter((a) => fold(a.name).includes(q)).slice(0, 5) : [];
  // Pesquisa no servidor: motards que ainda não aparecem nas voltas carregadas (abre o perfil deles).
  const [remoteHits, setRemoteHits] = useState<RiderSummary[]>([]);
  useEffect(() => {
    if (source !== 'supabase' || q.length < 2 || author) {
      setRemoteHits([]);
      return;
    }
    let alive = true;
    const t = setTimeout(() => {
      searchRiders(q)
        .then((r) => alive && setRemoteHits(r))
        .catch(() => alive && setRemoteHits([]));
    }, 300);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [q, source, author]);
  const localNames = new Set(authorHits.map((h) => h.name));
  const otherRiders = remoteHits.filter((r) => !localNames.has(r.username)).slice(0, 5);
  const openProfile = (username: string) => {
    setFilterOpen(false);
    router.push({ pathname: '/motard/[username]', params: { username } });
  };
  const canSearchRiders = authors.length > 0 || source === 'supabase';
  const resetPages = () => {
    setShown(PAGE);
    setShownFeatured(PAGE);
  };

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
    setAuthor(null);
    setAuthorQuery('');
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
          countries.length > 1 || regions.length > 1 || canSearchRiders ? (
            <IconButton
              icon={placeFilter ? 'funnel' : 'funnel-outline'}
              label="Filtrar por país, região ou motard"
              framed
              color={placeFilter ? colors.primary : colors.text}
              onPress={() => {
                setOpenList(null);
                setFilterOpen(true);
              }}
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
      {author ? (
        <GloveButton
          label={`Perfil e mensagens de ${author}`}
          icon="person-circle"
          variant="secondary"
          onPress={() => openProfile(author)}
          accessibilityHint="Abre o perfil público deste motard"
        />
      ) : null}

      <Modal visible={filterOpen} transparent animationType="slide" onRequestClose={() => setFilterOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setFilterOpen(false)} accessibilityLabel="Fechar filtros">
          <Pressable style={styles.sheet} onPress={() => {}}>
            <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
              <AppText variant="h3">Filtrar voltas</AppText>

              {canSearchRiders ? (
                <>
                  <AppText variant="bodyStrong">Motard</AppText>
                  {author ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`A ver as voltas de ${author}. Tirar`}
                      onPress={() => {
                        setAuthor(null);
                        resetPages();
                      }}
                      style={({ pressed }) => [styles.picked, { opacity: pressed ? 0.85 : 1 }]}
                    >
                      <Ionicons name="person-circle" size={26} color={colors.primary} />
                      <AppText variant="bodyStrong" style={{ flex: 1 }} numberOfLines={1}>
                        Voltas de {author}
                      </AppText>
                      <Ionicons name="close-circle" size={26} color={colors.textSecondary} />
                    </Pressable>
                  ) : (
                    <View style={styles.searchRow}>
                      <Ionicons name="search" size={22} color={colors.textSecondary} />
                      <TextInput
                        value={authorQuery}
                        onChangeText={setAuthorQuery}
                        placeholder="Procurar motard pelo nome"
                        placeholderTextColor={colors.textMuted}
                        style={styles.searchInput}
                        autoCorrect={false}
                        autoCapitalize="none"
                        returnKeyType="search"
                        accessibilityLabel="Procurar motard pelo nome"
                      />
                      {authorQuery ? (
                        <Pressable onPress={() => setAuthorQuery('')} hitSlop={touch.hitSlop} accessibilityLabel="Limpar pesquisa">
                          <Ionicons name="close-circle" size={24} color={colors.textSecondary} />
                        </Pressable>
                      ) : null}
                    </View>
                  )}
                  {!author && authorHits.length ? (
                    <DropdownList<string>
                      accessibilityLabel="Motards encontrados"
                      value={null}
                      onChange={(name) => {
                        setAuthor(name);
                        setAuthorQuery('');
                        resetPages();
                      }}
                      options={authorHits.map((h) => ({ value: h.name, label: h.name, icon: 'account-circle-outline', meta: voltas(h.count) }))}
                    />
                  ) : null}
                  {!author && otherRiders.length ? (
                    <>
                      <AppText variant="caption" color="textSecondary">
                        Outros motards (abre o perfil)
                      </AppText>
                      <DropdownList<string>
                        accessibilityLabel="Outros motards encontrados"
                        value={null}
                        onChange={openProfile}
                        options={otherRiders.map((r) => ({
                          value: r.username,
                          label: r.displayName ? `${r.displayName} · @${r.username}` : `@${r.username}`,
                          icon: 'account-arrow-right-outline',
                          meta: voltas(r.publicRides),
                        }))}
                      />
                    </>
                  ) : null}
                  {author ? (
                    <GloveButton label={`Ver o perfil de ${author}`} icon="person-circle" variant="secondary" onPress={() => openProfile(author)} />
                  ) : null}
                  {!author && q && !authorHits.length && !otherRiders.length ? (
                    <AppText variant="caption" color="textSecondary">
                      Nenhum motard tem esse nome.
                    </AppText>
                  ) : null}
                </>
              ) : null}

              {countries.length > 1 || regions.length > 1 ? (
                <>
                  <AppText variant="bodyStrong">Onde</AppText>
                  <View style={styles.dropRow}>
                    {countries.length > 1 ? (
                      <DropdownButton
                        label="País"
                        value={country === 'todos' ? 'Todos' : COUNTRY_NAMES[country]}
                        icon="flag-outline"
                        active={country !== 'todos'}
                        open={openList === 'pais'}
                        onPress={() => setOpenList(openList === 'pais' ? null : 'pais')}
                      />
                    ) : null}
                    {regions.length > 1 ? (
                      <DropdownButton
                        label="Região"
                        value={region === 'todas' ? 'Todas' : region}
                        icon="map-marker-outline"
                        active={region !== 'todas'}
                        open={openList === 'local'}
                        onPress={() => setOpenList(openList === 'local' ? null : 'local')}
                      />
                    ) : null}
                  </View>
                  {openList === 'pais' ? (
                    <DropdownList<'todos' | CountryCode>
                      accessibilityLabel="Escolher país"
                      value={country}
                      onChange={(c) => {
                        setCountry(c);
                        setRegion('todas');
                        setOpenList(null);
                        resetPages();
                      }}
                      options={[
                        { value: 'todos', label: 'Todos os países', icon: 'earth' },
                        ...countries.map((c) => ({ value: c, label: COUNTRY_NAMES[c] })),
                      ]}
                    />
                  ) : null}
                  {openList === 'local' ? (
                    <DropdownList<string>
                      accessibilityLabel="Escolher região"
                      value={region}
                      onChange={(r) => {
                        setRegion(r);
                        setOpenList(null);
                        resetPages();
                      }}
                      options={[{ value: 'todas', label: 'Todas as regiões', icon: 'map-outline' }, ...regions.map((r) => ({ value: r, label: r }))]}
                    />
                  ) : null}
                  <AppText variant="caption" color="textSecondary">
                    Os países e as regiões vão aparecendo à medida que a comunidade partilha voltas.
                  </AppText>
                </>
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
                    setAuthor(null);
                    setAuthorQuery('');
                    setOpenList(null);
                  }}
                />
              ) : null}
            </ScrollView>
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

/** Para comparar nomes sem ligar a acentos nem maiúsculas. */
const fold = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const voltas = (n: number) => `${n} ${n === 1 ? 'volta' : 'voltas'}`;

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: '88%',
  },
  sheetBody: { gap: spacing.md },
  dropRow: { flexDirection: 'row', gap: spacing.sm },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.glove,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, color: colors.text, ...typography.body, paddingVertical: spacing.sm },
  picked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.glove,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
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
