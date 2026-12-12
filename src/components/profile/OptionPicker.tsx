import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui';
import { searchOptions } from '@/data/motorcycles';
import { colors, radius, spacing, touch, typography } from '@/theme';

type Props = {
  label: string;
  value: string | null;
  placeholder: string;
  options: string[];
  onChange: (v: string) => void;
  /** Permite escrever um valor que não está na lista ("Outro modelo"). */
  allowCustom?: boolean;
  disabled?: boolean;
};

/** Campo que abre uma lista com pesquisa em ecrã inteiro (linhas de 56px, boas com luvas). */
export function OptionPicker({ label, value, placeholder, options, onChange, allowCustom, disabled }: Props) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const list = useMemo(() => searchOptions(options, q), [options, q]);
  const custom = allowCustom && q.trim() && !options.some((o) => o.toLowerCase() === q.trim().toLowerCase()) ? q.trim() : null;

  const pick = (v: string) => {
    onChange(v);
    setOpen(false);
    setQ('');
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <AppText variant="label" color="textSecondary">
        {label}
      </AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? placeholder}`}
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.field, { opacity: disabled ? 0.45 : pressed ? 0.8 : 1 }]}
      >
        <AppText style={{ flex: 1, color: value ? colors.text : colors.textMuted }} numberOfLines={1}>
          {value ?? placeholder}
        </AppText>
        <Ionicons name="chevron-down" size={22} color={colors.textSecondary} />
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={styles.sheet}>
          <View style={styles.head}>
            <AppText variant="h2" style={{ flex: 1 }}>
              {label}
            </AppText>
            <Pressable accessibilityRole="button" accessibilityLabel="Fechar" onPress={() => setOpen(false)} style={styles.close}>
              <Ionicons name="close" size={28} color={colors.text} />
            </Pressable>
          </View>
          <View style={styles.search}>
            <Ionicons name="search" size={22} color={colors.textSecondary} />
            <TextInput
              value={q}
              onChangeText={setQ}
              placeholder={allowCustom ? 'Pesquisar ou escrever…' : 'Pesquisar…'}
              placeholderTextColor={colors.textMuted}
              style={styles.input}
              autoFocus
              autoCorrect={false}
              accessibilityLabel={`Pesquisar ${label.toLowerCase()}`}
            />
          </View>
          <FlatList
            data={list}
            keyExtractor={(o) => o}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: spacing.xxxl }}
            ListHeaderComponent={
              custom ? (
                <Row label={`Usar “${custom}”`} icon="create-outline" onPress={() => pick(custom)} />
              ) : undefined
            }
            ListEmptyComponent={
              custom ? undefined : (
                <AppText color="textSecondary" style={{ padding: spacing.lg }}>
                  Nada encontrado.
                </AppText>
              )
            }
            renderItem={({ item }) => <Row label={item} selected={item === value} onPress={() => pick(item)} />}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

function Row({ label, selected, onPress, icon }: { label: string; selected?: boolean; onPress: () => void; icon?: 'create-outline' }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.surfaceRaised : 'transparent' }]}
    >
      {icon ? <Ionicons name={icon} size={22} color={colors.primary} /> : null}
      <AppText variant="bodyStrong" style={{ flex: 1, color: selected ? colors.primary : colors.text }}>
        {label}
      </AppText>
      {selected ? <Ionicons name="checkmark" size={24} color={colors.primary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: touch.glove,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sheet: { flex: 1, backgroundColor: colors.background },
  head: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  close: { width: touch.glove, height: touch.glove, alignItems: 'center', justifyContent: 'center' },
  search: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    minHeight: touch.glove,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceRaised,
    borderWidth: 2,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  input: { flex: 1, color: colors.text, ...typography.body, minHeight: touch.glove },
  row: {
    minHeight: touch.glove,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});
