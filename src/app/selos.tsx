import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BadgeMedal } from '@/components/profile/BadgeMedal';
import { AppText, Card, ChipGroup, ProgressBar, Screen } from '@/components/ui';
import { BADGE_CATEGORIES, BadgeCategory, BadgeState } from '@/data/badges';
import { LEVEL_TIERS, POINTS_PER_BADGE } from '@/services/riderLevel';
import { useRiderProgress } from '@/state/useRiderProgress';
import { colors, radius, spacing } from '@/theme';

type Filter = 'todos' | BadgeCategory;

/** Caderneta: todos os selos que existem, os conquistados e o que falta para os outros. */
export default function SelosScreen() {
  const { badges, earned, level } = useRiderProgress();
  const [filter, setFilter] = useState<Filter>('todos');
  const cats = BADGE_CATEGORIES.filter((c) => filter === 'todos' || c.id === filter);

  return (
    <Screen>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
          <View style={{ flex: 1 }}>
            <AppText variant="h2">
              {earned} de {badges.length} selos
            </AppText>
            <AppText color="textSecondary">
              {level.title} · nível {level.level} · {level.points.toLocaleString('pt-PT')} pontos
            </AppText>
          </View>
        </View>
        <ProgressBar value={earned / badges.length} color={colors.primary} />
        <AppText variant="caption" color="textSecondary">
          Cada quilómetro gravado vale 1 ponto e cada selo vale {POINTS_PER_BADGE}. O título sobe nos patamares abaixo.
        </AppText>
        <View style={styles.tiers}>
          {LEVEL_TIERS.map((t) => {
            const reached = level.points >= t.points;
            return (
              <View key={t.title} style={[styles.tier, reached && styles.tierOn, t.title === level.title && styles.tierNow]}>
                <AppText variant="label" style={{ color: reached ? colors.text : colors.textMuted, fontWeight: t.title === level.title ? '800' : '600' }}>
                  {t.title}
                </AppText>
                <AppText variant="caption" color="textMuted">
                  {t.points.toLocaleString('pt-PT')} pts
                </AppText>
              </View>
            );
          })}
        </View>
      </Card>

      <ChipGroup<Filter>
        accessibilityLabel="Filtrar selos"
        value={filter}
        onChange={setFilter}
        options={[{ value: 'todos', label: 'Todos' }, ...BADGE_CATEGORIES.map((c) => ({ value: c.id, label: c.title }))]}
      />

      {cats.map((c) => {
        const list = badges.filter((b) => b.category === c.id);
        return (
          <View key={c.id} style={{ gap: spacing.sm }}>
            <View>
              <AppText variant="h2">
                {c.title}{' '}
                <AppText variant="label" color="textSecondary">
                  {list.filter((b) => b.earned).length}/{list.length}
                </AppText>
              </AppText>
              <AppText variant="caption" color="textSecondary">
                {c.hint}
              </AppText>
            </View>
            <View style={styles.grid}>
              {list.map((b) => (
                <BadgeTile key={b.id} b={b} />
              ))}
            </View>
          </View>
        );
      })}
    </Screen>
  );
}

function BadgeTile({ b }: { b: BadgeState }) {
  const shown = Math.min(b.value, b.goal);
  return (
    <View style={[styles.tile, b.earned && styles.tileEarned]} accessibilityLabel={`${b.name}: ${b.earned ? 'conquistado' : `${shown} de ${b.goal}`}. ${b.how}.`}>
      <BadgeMedal icon={b.icon} earned={b.earned} size={84} />
      <AppText variant="label" style={{ textAlign: 'center', fontWeight: '800' }} numberOfLines={2}>
        {b.name}
      </AppText>
      <AppText variant="caption" color="textSecondary" style={{ textAlign: 'center' }} numberOfLines={2}>
        {b.how}
      </AppText>
      {b.earned ? (
        <AppText variant="caption" color="success" style={{ fontWeight: '800' }}>
          Conquistado
        </AppText>
      ) : (
        <View style={{ alignSelf: 'stretch', gap: 2 }}>
          <ProgressBar value={b.progress} color={colors.primary} height={6} />
          <AppText variant="caption" color="textMuted" style={{ textAlign: 'center' }}>
            {shown.toLocaleString('pt-PT')} / {b.goal.toLocaleString('pt-PT')}
          </AppText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  tiers: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  tier: { paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  tierOn: { backgroundColor: colors.surfaceRaised },
  tierNow: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '48.5%',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileEarned: { borderColor: 'rgba(201,139,46,0.6)' },
});
