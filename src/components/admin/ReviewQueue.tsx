import { useState } from 'react';
import { Alert, View } from 'react-native';
import { decideReview, reportReasonLabel, useReviewQueue, type ReviewItem } from '@/api/moderation';
import { RouteThumb } from '@/components/map/RouteThumb';
import { AppText, Card, GloveButton, Tag } from '@/components/ui';
import { themeLabel } from '@/data/themes';
import type { RouteReportReason } from '@/domain/types';
import { colors, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

/** Voltas que o filtro automático não conseguiu decidir (nota intermédia) ou que foram denunciadas. */
export function ReviewQueue() {
  const { items, error, loading, reload } = useReviewQueue();
  return (
    <Card>
      <AppText variant="h3">Fila de revisão{items?.length ? ` (${items.length})` : ''}</AppText>
      <AppText variant="caption" color="textSecondary">
        Só chegam aqui as voltas com nota intermédia, as mal avaliadas e as denunciadas. As restantes são decididas sozinhas.
      </AppText>
      {error ? (
        <AppText color="textSecondary">Não foi possível ler a fila ({error}). Confirma que correste o SQL da qualidade das rotas.</AppText>
      ) : items == null ? (
        <AppText color="textSecondary">A carregar…</AppText>
      ) : items.length === 0 ? (
        <AppText color="textSecondary">Nada para rever. 👌</AppText>
      ) : (
        items.map((it) => <ReviewRow key={it.id} item={it} onDone={reload} />)
      )}
      <GloveButton label="Atualizar fila" icon="refresh" variant="ghost" loading={loading} onPress={reload} />
    </Card>
  );
}

function ReviewRow({ item, onDone }: { item: ReviewItem; onDone: () => void }) {
  const [busy, setBusy] = useState<'sim' | 'nao' | null>(null);
  const decide = async (approve: boolean) => {
    setBusy(approve ? 'sim' : 'nao');
    try {
      await decideReview(item.id, approve);
      onDone();
    } catch (e) {
      Alert.alert('Não foi possível decidir', e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  };
  const reasons = (Object.entries(item.reportReasons) as [RouteReportReason, number][]).map(([r, n]) => `${n}× ${reportReasonLabel[r]}`).join(', ');
  return (
    <View style={{ gap: spacing.sm, paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border }}>
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <RouteThumb coords={item.coords} width={84} height={84} />
        <View style={{ flex: 1, gap: spacing.xs }}>
          <AppText variant="bodyStrong" numberOfLines={2}>
            {item.title}
          </AppText>
          <AppText variant="caption" color="textSecondary">
            {[item.author ? `@${item.author}` : null, formatKm(item.distanceKm), item.durationMin ? formatDuration(item.durationMin) : null, themeLabel(item.theme)]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {item.status === 'denunciada' ? (
              <Tag icon="flag" label={`${item.reports} denúncias`} color={colors.danger} />
            ) : (
              <Tag icon="hourglass" label="nota intermédia" color={colors.warning} />
            )}
            {item.score != null ? <Tag label={`interesse ${item.score}/100`} /> : null}
            {item.avgStars != null ? <Tag icon="star" label={`${item.avgStars.toFixed(1).replace('.', ',')} (${item.ratings})`} color={colors.warning} /> : null}
          </View>
        </View>
      </View>
      {reasons ? <AppText variant="caption" color="textSecondary">Motivos: {reasons}</AppText> : null}
      {item.note ? <AppText variant="caption" color="textSecondary">{item.note}</AppText> : null}
      {item.qualityNotes.length ? <AppText variant="caption" color="textSecondary">{item.qualityNotes.join(' · ')}</AppText> : null}
      {item.description ? (
        <AppText variant="caption" color="textMuted" numberOfLines={3}>
          “{item.description}”
        </AppText>
      ) : null}
      <View style={{ flexDirection: 'row', gap: spacing.md }}>
        <GloveButton label="Rejeitar" icon="close" variant="warning" loading={busy === 'nao'} disabled={busy != null} onPress={() => decide(false)} style={{ flex: 1 }} />
        <GloveButton label="Aprovar" icon="checkmark" variant="success" loading={busy === 'sim'} disabled={busy != null} onPress={() => decide(true)} style={{ flex: 1 }} />
      </View>
    </View>
  );
}
