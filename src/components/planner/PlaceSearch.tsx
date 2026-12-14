import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from '@/components/ui';
import { places } from '@/data/mock/places';
import { countryFlags } from '@/data/mock/countries';
import type { Place } from '@/domain/types';
import { FoundPlace, PlaceKind, searchPhoton } from '@/services/geocoding/photon';
import { useCurrentLocation } from '@/state/useCurrentLocation';
import { colors, radius, spacing, touch, typography } from '@/theme';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const kindIcon: Record<PlaceKind | 'conhecida', ComponentProps<typeof Ionicons>['name']> = {
  conhecida: 'star-outline',
  localidade: 'business-outline',
  rua: 'trail-sign-outline',
  morada: 'home-outline',
  local: 'location-outline',
  regiao: 'map-outline',
};

type Result = Place & { kind: PlaceKind | 'conhecida' };

/**
 * Pesquisa de destinos: primeiro as localidades que a app já conhece (funciona sem rede),
 * depois ruas, moradas e locais (cafés, miradouros, bombas…) do OpenStreetMap via Photon.
 */
export function PlaceSearch({ onPick, placeholder }: { onPick: (p: Place) => void; placeholder: string }) {
  const [q, setQ] = useState('');
  const { coord } = useCurrentLocation();
  const [remote, setRemote] = useState<{ q: string; items: FoundPlace[]; error: boolean } | null>(null);
  const [loading, setLoading] = useState(false);
  const term = q.trim();

  const local = useMemo<Result[]>(() => {
    const t = norm(term);
    if (t.length < 2) return [];
    return places
      .filter((p) => norm(p.name).includes(t) || norm(p.region).includes(t))
      .slice(0, 3)
      .map((p) => ({ ...p, kind: 'conhecida' as const }));
  }, [term]);

  // Pesquisa online com uma pequena pausa enquanto se escreve.
  useEffect(() => {
    if (term.length < 3) {
      setRemote(null);
      setLoading(false);
      return;
    }
    const ctrl = new AbortController();
    setLoading(true);
    const timer = setTimeout(() => {
      searchPhoton(term, { near: coord, signal: ctrl.signal })
        .then((items) => setRemote({ q: term, items, error: false }))
        .catch((e) => {
          if (ctrl.signal.aborted) return;
          console.warn('[pesquisa] sem resultados online', e);
          setRemote({ q: term, items: [], error: true });
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setLoading(false);
        });
    }, 350);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
    // coord fica de fora: mudar de posição não deve repetir a pesquisa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);

  const results = useMemo<Result[]>(() => {
    const online = remote?.q === term ? remote.items : [];
    // Uma localidade conhecida e a mesma vinda do OSM aparecem só uma vez.
    const extra = online.filter((r) => !local.some((l) => norm(l.name) === norm(r.name) && r.kind === 'localidade'));
    return [...local, ...extra].slice(0, 8);
  }, [local, remote, term]);

  const offline = remote?.q === term && remote.error;
  const nothing = term.length >= 3 && !loading && remote?.q === term && !results.length;

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.inputRow}>
        <Ionicons name="search" size={24} color={colors.textSecondary} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          style={styles.input}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel={placeholder}
        />
        {loading ? <ActivityIndicator color={colors.textSecondary} accessibilityLabel="A procurar" /> : null}
        {q ? (
          <Pressable onPress={() => setQ('')} hitSlop={touch.hitSlop} accessibilityLabel="Limpar pesquisa">
            <Ionicons name="close-circle" size={26} color={colors.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      {results.map((p) => (
        <Pressable
          key={p.id}
          onPress={() => {
            onPick(p);
            setQ('');
          }}
          style={({ pressed }) => [styles.result, { opacity: pressed ? 0.8 : 1 }]}
          accessibilityRole="button"
          accessibilityLabel={`Ir para ${p.name}${p.region ? `, ${p.region}` : ''}`}
        >
          <Ionicons name={kindIcon[p.kind]} size={22} color={p.kind === 'conhecida' ? colors.primary : colors.textSecondary} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" numberOfLines={1}>
              {p.name}
            </AppText>
            {p.region ? (
              <AppText variant="caption" color="textSecondary" numberOfLines={1}>
                {countryFlags[p.country]} {p.region}
              </AppText>
            ) : null}
          </View>
        </Pressable>
      ))}
      {offline ? (
        <AppText variant="caption" color="textMuted">
          Sem rede: só aparecem as localidades guardadas na app.
        </AppText>
      ) : null}
      {nothing ? (
        <AppText variant="caption" color="textMuted">
          Nada encontrado. Experimenta juntar a localidade, por exemplo “Rua de Santa Catarina, Porto”.
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: touch.glove,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
  },
  input: { flex: 1, color: colors.text, ...typography.body, paddingVertical: spacing.sm },
  result: {
    minHeight: touch.glove,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
