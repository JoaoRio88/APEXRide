import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ComponentProps } from 'react';
import { LayoutAnimation, Pressable, StyleSheet, View } from 'react-native';
import { colors, radius, spacing, touch } from '@/theme';
import { AppText } from './AppText';

type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export type DropdownOption<T extends string> = {
  value: T;
  label: string;
  icon?: string;
  /** Texto pequeno à direita (ex.: "12 voltas"). */
  meta?: string;
  /** Opção recuada, debaixo da anterior (ex.: uma região dentro do país). */
  indent?: boolean;
};

/** Anima a abertura e o fecho das listas (deslizar suave em vez de saltar). */
export const animateDropdown = () => LayoutAnimation.configureNext(LayoutAnimation.create(180, 'easeInEaseOut', 'opacity'));

type ButtonProps = {
  /** Nome do filtro, em pequeno (ex.: "Tema"). */
  label: string;
  /** O que está escolhido, ou o convite a escolher. */
  value: string;
  icon?: string;
  open: boolean;
  /** Há alguma coisa escolhida (fica laranja). */
  active?: boolean;
  onPress: () => void;
};

/** Botão compacto de um menu suspenso: mostra só o que está escolhido. */
export function DropdownButton({ label, value, icon, open, active, onPress }: ButtonProps) {
  const tint = active || open ? colors.primary : colors.textSecondary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      accessibilityLabel={`${label}: ${value}. ${open ? 'Fechar' : 'Abrir'} a lista`}
      onPress={() => {
        animateDropdown();
        onPress();
      }}
      style={({ pressed }) => [styles.button, (active || open) && styles.buttonOn, { opacity: pressed ? 0.85 : 1 }]}
    >
      {icon ? <MaterialCommunityIcons name={icon as IconName} size={22} color={tint} /> : null}
      <View style={{ flex: 1 }}>
        <AppText variant="caption" color="textSecondary" numberOfLines={1}>
          {label}
        </AppText>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {value}
        </AppText>
      </View>
      <MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={24} color={tint} />
    </Pressable>
  );
}

type ListProps<T extends string> = {
  options: DropdownOption<T>[];
  value: T | null;
  onChange: (value: T) => void;
  accessibilityLabel?: string;
};

/** A lista que abre por baixo dos botões; cada linha tem 56px para tocar com luvas. */
export function DropdownList<T extends string>({ options, value, onChange, accessibilityLabel }: ListProps<T>) {
  return (
    <View style={styles.list} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((o, i) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.meta ? `${o.label}, ${o.meta}` : o.label}
            onPress={() => {
              animateDropdown();
              onChange(o.value);
            }}
            style={({ pressed }) => [
              styles.row,
              i > 0 && styles.rowLine,
              o.indent && styles.rowIndent,
              selected && styles.rowOn,
              pressed && { backgroundColor: colors.surfaceRaised },
            ]}
          >
            {o.icon ? <MaterialCommunityIcons name={o.icon as IconName} size={22} color={selected ? colors.primary : colors.textSecondary} /> : null}
            <AppText variant={o.indent ? 'body' : 'bodyStrong'} style={{ flex: 1, color: selected ? colors.primary : colors.text }} numberOfLines={1}>
              {o.label}
            </AppText>
            {o.meta ? (
              <AppText variant="caption" color="textSecondary">
                {o.meta}
              </AppText>
            ) : null}
            <View style={styles.check}>{selected ? <MaterialCommunityIcons name="check" size={22} color={colors.primary} /> : null}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    minHeight: touch.glove,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  buttonOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  list: {
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: { minHeight: touch.glove, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.md },
  rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  rowIndent: { paddingLeft: spacing.xl + spacing.md },
  rowOn: { backgroundColor: colors.primarySoft },
  check: { width: 22, alignItems: 'center' },
});
