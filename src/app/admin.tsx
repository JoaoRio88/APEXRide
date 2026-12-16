import { View } from 'react-native';
import { useAdminStats } from '@/api/stats';
import { ReviewQueue } from '@/components/admin/ReviewQueue';
import { RiderReports } from '@/components/admin/RiderReports';
import { WeeklyBars } from '@/components/admin/WeeklyBars';
import { AppText, Banner, Card, GloveButton, Metric, Screen } from '@/components/ui';
import { colors, spacing } from '@/theme';

const n = (v: number) => v.toLocaleString('pt-PT');

/** Painel de administração: fila de revisão das voltas e números agregados (sem dados pessoais). */
export default function AdminScreen() {
  const { data, error, loading, reload } = useAdminStats();

  if (!data) {
    return (
      <Screen>
        {loading ? (
          <AppText color="textSecondary">A carregar os números…</AppText>
        ) : (
          <Banner tone="warning" title="Sem acesso ao painel">
            <AppText color="textSecondary">
              {error?.includes('Sem acesso')
                ? 'Esta conta não é de administração.'
                : `Não foi possível ler os números (${error ?? 'erro'}). Confirma que correste o SQL do painel no Supabase.`}
            </AppText>
          </Banner>
        )}
        {!loading ? <GloveButton label="Tentar de novo" icon="refresh" variant="secondary" onPress={reload} /> : null}
      </Screen>
    );
  }

  const answeredPct = data.questions ? Math.round((data.answers / data.questions) * 100) : 0;
  return (
    <Screen>
      <AppText color="textSecondary">Popularidade da APEXRide. Só totais: o painel não mostra quem é quem.</AppText>

      <ReviewQueue />

      <RiderReports />

      <Card>
        <AppText variant="h3">Motards</AppText>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Metric value={n(data.users)} label="Registados" color={colors.primary} />
          <Metric value={`+${n(data.users7d)}`} label="Últimos 7 dias" />
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Metric value={`+${n(data.users30d)}`} label="Últimos 30 dias" />
          <Metric value={n(data.active30d)} label="Ativos (30 dias)" />
        </View>
        <WeeklyBars title="Novos registos por semana" unit="novos" color={colors.primary} points={data.weekly.map((w) => ({ week: w.week, value: w.users }))} />
      </Card>

      <Card>
        <AppText variant="h3">Voltas</AppText>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Metric value={n(data.rides)} label="Gravadas" color={colors.route} />
          <Metric value={n(data.ridesPublic)} label="Públicas" />
          <Metric value={n(data.km)} label="Km no total" />
        </View>
        <WeeklyBars title="Voltas gravadas por semana" unit="voltas" color={colors.route} points={data.weekly.map((w) => ({ week: w.week, value: w.rides }))} />
      </Card>

      <Card>
        <AppText variant="h3">Comunidade e viagens</AppText>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Metric value={n(data.questions)} label="Perguntas" />
          <Metric value={`${answeredPct}%`} label="Respondidas" />
          <Metric value={n(data.ratings)} label="Avaliações" />
        </View>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Metric value={n(data.trips)} label="Viagens planeadas" />
          <Metric value={n(data.tripsDone)} label="Terminadas" />
          <Metric value={n(data.bikes)} label="Motas na garagem" />
        </View>
      </Card>

      <Card>
        <AppText variant="h3">Voltas mais avaliadas</AppText>
        {data.topRoutes.length ? (
          data.topRoutes.map((r, i) => (
            <View key={`${r.title}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 }}>
              <AppText variant="h3" style={{ width: 24, color: colors.textMuted }}>
                {i + 1}
              </AppText>
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {r.title}
                </AppText>
                <AppText variant="caption" color="textSecondary">
                  {[r.km != null ? `${n(r.km)} km` : null, `${r.ratings} ${r.ratings === 1 ? 'avaliação' : 'avaliações'}`, r.stars != null ? `★ ${r.stars.toLocaleString('pt-PT')}` : null]
                    .filter(Boolean)
                    .join(' · ')}
                </AppText>
              </View>
            </View>
          ))
        ) : (
          <AppText color="textSecondary">Ainda nenhuma volta pública foi avaliada.</AppText>
        )}
      </Card>

      <GloveButton label="Atualizar números" icon="refresh" variant="secondary" loading={loading} onPress={reload} />
      <AppText variant="caption" color="textMuted">
        Atualizado às {new Date(data.generatedAt).toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' })}.
      </AppText>
    </Screen>
  );
}
