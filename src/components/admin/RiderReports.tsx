import { router } from 'expo-router';
import { riderReportLabel, useRiderReports } from '@/api/riders';
import { AppText, Card } from '@/components/ui';
import { colors } from '@/theme';

/** Denúncias de motards (mensagens ofensivas, spam, assédio). Tocar abre o perfil. */
export function RiderReports() {
  const { items, error } = useRiderReports();
  if (error || !items) return null; // sem o SQL das mensagens, simplesmente não aparece
  return (
    <Card>
      <AppText variant="h3">Denúncias de motards</AppText>
      {items.length ? (
        items.map((r, i) => (
          <Card
            key={`${r.username}-${r.createdAt}-${i}`}
            accent={r.total >= 3 ? colors.danger : colors.warning}
            onPress={() => router.push({ pathname: '/motard/[username]', params: { username: r.username } })}
            accessibilityLabel={`Abrir o perfil de @${r.username}`}
          >
            <AppText variant="bodyStrong">
              @{r.username} · {riderReportLabel[r.reason] ?? r.reason}
              {r.total > 1 ? ` · ${r.total} denúncias` : ''}
            </AppText>
            {r.note ? <AppText color="textSecondary">{r.note}</AppText> : null}
            <AppText variant="caption" color="textMuted">
              {new Date(r.createdAt).toLocaleDateString('pt-PT')}
            </AppText>
          </Card>
        ))
      ) : (
        <AppText color="textSecondary">Sem denúncias.</AppText>
      )}
    </Card>
  );
}
