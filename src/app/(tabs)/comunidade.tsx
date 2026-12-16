import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useCommunityRoutes } from '@/api/communityRoutes';
import { CommunityRouteCard } from '@/components/community/CommunityRouteCard';
import { AppText, Banner, GloveButton, Screen, SectionHeader } from '@/components/ui';
import { DropdownButton, DropdownList, type DropdownOption } from '@/components/ui/Dropdown';
import { useMythicRoutes } from '@/api/mythicRoutes';
import { ClassicRouteCard } from '@/components/community/ClassicRouteCard';
import { MythicCard } from '@/components/explore/MythicCard';
import { ClassicRoute, classicRoutes } from '@/data/classicRoutes';
import { COUNTRY_NAMES, regionOf, ROUTE_THEMES } from '@/data/themes';
import type { CountryCode, MythicRoute, RouteTheme } from '@/domain/types';
import { useRecording } from '@/state/useRecording';
import { spacing } from '@/theme';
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
  // Só um menu aberto de cada vez.
  const [openList, setOpenList] = useState<'tema' | 'onde' | null>(null);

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

  // País e região num só menu: cada país seguido das suas regiões.
  const places = useMemo(() => {
    const byCountry = new Map<CountryCode, Set<string>>();
    for (const p of [...others.map((o) => ({ c: o.route.country, r: o.region })), ...featured.map((f) => ({ c: f.country, r: f.region }))]) {
      if (!byCountry.has(p.c)) byCountry.set(p.c, new Set());
      byCountry.get(p.c)!.add(p.r);
    }
    return [...byCountry.entries()]
      .sort(([a], [b]) => COUNTRY_NAMES[a].localeCompare(COUNTRY_NAMES[b], 'pt'))
      .map(([c, regs]) => ({ country: c, regions: [...regs].sort((x, y) => x.localeCompare(y, 'pt')) }));
  }, [others, featured]);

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
  const placeValue = region !== 'todas' ? `r:${country}:${region}` : country !== 'todos' ? `c:${country}` : 'todos';
  const anyThemeCount = (c: CountryCode, reg?: string) =>
    others.filter((o) => (anyTheme === 'todos' || o.route.theme === anyTheme) && o.route.country === c && (!reg || o.region === reg)).length +
    featured.filter((f) => (anyTheme === 'todos' || f.theme === anyTheme) && f.country === c && (!reg || f.region === reg)).length;
  const placeOptions: DropdownOption<string>[] = [
    { value: 'todos', label: 'Em todo o lado', icon: 'earth' },
    ...places.flatMap((p) => [
      { value: `c:${p.country}`, label: COUNTRY_NAMES[p.country], icon: 'flag-outline', meta: voltas(anyThemeCount(p.country)) },
      ...(p.regions.length > 1
        ? p.regions.map((r) => ({ value: `r:${p.country}:${r}`, label: r, indent: true, meta: voltas(anyThemeCount(p.country, r)) }))
        : []),
    ]),
  ];

  // Escolher fecha o menu; voltar a escolher o mesmo tema tira o filtro.
  const pickTheme = (t: ThemeFilter) => {
    setTheme(theme === t ? null : t);
    setOpenList(null);
    setShown(PAGE);
    setShownFeatured(PAGE);
  };
  const pickPlace = (v: string) => {
    const [kind, c, ...rest] = v.split(':');
    setCountry(kind === 'todos' ? 'todos' : (c as CountryCode));
    setRegion(kind === 'r' ? rest.join(':') : 'todas');
    setOpenList(null);
    setShown(PAGE);
    setShownFeatured(PAGE);
  };
  const clearFilters = () => {
    setTheme(null);
    setCountry('todos');
    setRegion('todas');
    setOpenList(null);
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
        title="Explorar voltas"
        hint={chosen ? undefined : 'Escolhe um tema ou um sítio para ver mais'}
        action={chosen ? { label: 'Limpar', onPress: clearFilters } : undefined}
      />
      <View style={styles.filters}>
        <DropdownButton
          label="Tema"
          value={theme ? themeName(theme) : 'Escolher'}
          icon={theme ? themeIcon(theme) : 'shape-outline'}
          active={theme !== null}
          open={openList === 'tema'}
          onPress={() => setOpenList(openList === 'tema' ? null : 'tema')}
        />
        {placeOptions.length > 2 ? (
          <DropdownButton
            label="Onde"
            value={placeFilter || 'Todos'}
            icon="map-marker-outline"
            active={!!placeFilter}
            open={openList === 'onde'}
            onPress={() => setOpenList(openList === 'onde' ? null : 'onde')}
          />
        ) : null}
      </View>
      {openList === 'tema' ? (
        <DropdownList<ThemeFilter>
          accessibilityLabel="Escolher tema"
          value={theme}
          onChange={pickTheme}
          options={[
            { value: 'todos', label: 'Todos os temas', icon: 'view-grid-outline', meta: voltas(countFor('todos')) },
            ...ROUTE_THEMES.map((t) => ({ value: t.id as ThemeFilter, label: t.label, icon: t.icon, meta: voltas(countFor(t.id)) })),
          ]}
        />
      ) : null}
      {openList === 'onde' ? (
        <DropdownList<string> accessibilityLabel="Escolher país ou região" value={placeValue} onChange={pickPlace} options={placeOptions} />
      ) : null}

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

const themeName = (t: ThemeFilter) => (t === 'todos' ? 'Todos' : (ROUTE_THEMES.find((x) => x.id === t)?.label ?? 'Todos'));
const themeIcon = (t: ThemeFilter) => (t === 'todos' ? 'view-grid-outline' : (ROUTE_THEMES.find((x) => x.id === t)?.icon ?? 'shape-outline'));
const voltas = (n: number) => `${n} ${n === 1 ? 'volta' : 'voltas'}`;

const styles = StyleSheet.create({
  filters: { flexDirection: 'row', gap: spacing.sm },
});
