import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText } from '@/components/ui';
import { places } from '@/data/mock/places';
import { countryFlags } from '@/data/mock/countries';
import type { Place } from '@/domain/types';
import { colors, radius, spacing, touch, typography } from '@/theme';

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Pesquisa de localidade (mock). Em produção: geocoder offline (Photon/Pelias sobre OSM). */
export function PlaceSearch({ onPick, placeholder }: { onPick: (p: Place) => void; placeholder: string }) {
  const [q, setQ] = useState('');
  const results = useMemo(() => {
    const t = norm(q.trim());
    if (t.length < 2) return [];
    return places.filter((p) => norm(p.name).includes(t) || norm(p.region).includes(t)).slice(0, 5);
  }, [q]);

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
          accessibilityLabel={`Adicionar ${p.name}`}
        >
          <AppText variant="bodyStrong">
            {countryFlags[p.country]} {p.name}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {p.region}
          </AppText>
        </Pressable>
      ))}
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
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
