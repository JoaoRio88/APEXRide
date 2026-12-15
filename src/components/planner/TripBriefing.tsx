import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRegulations } from '@/api/regulations';
import { useTripWeather } from '@/api/weather';
import { AppText, Banner, ChipGroup, Collapsible, GloveButton, Tag } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import type { PlannedRoute } from '@/domain/types';
import { bikeChecklist, countryLawsFor, dayStart, splitIntoDays, summarizeDays } from '@/services/trip/longTrip';
import { gearAdvice } from '@/services/weather/gearAdvice';
import { colors, radius, spacing, touch } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

/** Dia de partida: 0 = hoje (agora), 1 = amanhã às 9h, … */
type DepartureDay = '0' | '1' | '2' | '3' | '4' | '5' | '6';
const DEPARTURE_DAYS: DepartureDay[] = ['0', '1', '2', '3', '4', '5', '6'];

const dayLabel = (ms: number) => new Date(ms).toLocaleDateString('pt-PT', { weekday: 'short', day: 'numeric', month: 'numeric' });
const temp = (t?: number) => (t === undefined ? '' : `${Math.round(t)}`);

type Props = {
  route: PlannedRoute;
  /** Itens da verificação da mota já confirmados. */
  checked: string[];
  onToggle: (id: string) => void;
};

/**
 * Aviso "Antes de partir" nas viagens grandes: verificação da mota, equipamento
 * conforme o tempo previsto para os dias da viagem e leis dos países fora de Portugal.
 */
export function TripBriefing({ route, checked, onToggle }: Props) {
  const regulations = useRegulations();
  const [dep, setDep] = useState<DepartureDay>('1');
  const departure = useMemo(() => (dep === '0' ? Date.now() : dayStart(Date.now(), Number(dep))), [dep]);
  const days = useMemo(() => splitIntoDays(route.stages), [route]);
  const weather = useTripWeather(days, departure);
  const checklist = useMemo(() => bikeChecklist(route), [route]);
  const laws = useMemo(() => countryLawsFor(route, regulations), [route, regulations]);

  const done = checklist.filter((c) => checked.includes(c.id)).length;
  const summaries = weather.status === 'ok' ? summarizeDays(weather.points, days.length) : [];
  const advice = weather.status === 'ok' ? gearAdvice(weather.points) : [];
  const now = Date.now();

  return (
    <View style={{ gap: spacing.md }}>
      <Banner tone="warning" title="Antes de partir · viagem grande">
        <AppText color="textSecondary">
          {formatKm(route.distanceKm)} e cerca de {formatDuration(route.durationMin)} de condução
          {days.length > 1 ? `, em ${days.length} dias (até ~6 h por dia)` : ''}. Verifica a mota, o equipamento para o tempo previsto
          {laws.length ? ' e as regras dos países por onde vais passar' : ''}.
        </AppText>
      </Banner>

      <Collapsible
        title="Verificação da mota"
        summary={done === checklist.length ? 'Tudo verificado' : `${done} de ${checklist.length} verificados`}
        icon="construct"
        accent={done === checklist.length ? colors.success : colors.warning}
        initiallyOpen
      >
        {checklist.map((c) => {
          const on = checked.includes(c.id);
          return (
            <Pressable
              key={c.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={c.title}
              accessibilityHint={c.detail}
              onPress={() => onToggle(c.id)}
              style={({ pressed }) => [styles.check, on && styles.checkOn, { opacity: pressed ? 0.85 : 1 }]}
            >
              <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={28} color={on ? colors.success : colors.textSecondary} />
              <View style={{ flex: 1 }}>
                <AppText variant="bodyStrong">{c.title}</AppText>
                <AppText variant="caption" color="textSecondary">
                  {c.detail}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </Collapsible>

      <Collapsible
        title="Equipamento para o tempo previsto"
        summary={advice.length ? advice.map((a) => a.title).join(' · ') : 'Escolhe o dia de partida'}
        icon="shirt"
        accent={advice.some((a) => a.level === 'aviso') ? colors.warning : colors.route}
      >
        <AppText variant="label" color="textSecondary">
          Quando partes?
        </AppText>
        <ChipGroup<DepartureDay>
          accessibilityLabel="Dia de partida"
          value={dep}
          onChange={setDep}
          options={DEPARTURE_DAYS.map((d) => ({
            value: d,
            label: d === '0' ? 'Hoje' : d === '1' ? 'Amanhã' : dayLabel(dayStart(now, Number(d))),
          }))}
        />

        {weather.status === 'a-carregar' ? <AppText color="textSecondary">A obter a previsão…</AppText> : null}
        {weather.status === 'indisponivel' ? <AppText color="textSecondary">{weather.reason}</AppText> : null}
        {weather.status === 'fora-de-alcance' ? <AppText color="textSecondary">A previsão só cobre os próximos 9 dias.</AppText> : null}

        {weather.status === 'ok' ? (
          <>
            {days.map((d, i) => {
              const s = summaries[i];
              const start = i === 0 ? departure : dayStart(departure, i);
              const first = d.stages[0];
              const last = d.stages[d.stages.length - 1];
              return (
                <View key={d.index} style={styles.day}>
                  <AppText variant="caption" color="textSecondary">
                    Dia {i + 1} · {dayLabel(start)} · {formatKm(d.distanceKm)}
                  </AppText>
                  <AppText variant="bodyStrong">
                    {countryFlags[first.from.country]} {first.from.name} → {countryFlags[last.to.country]} {last.to.name}
                  </AppText>
                  {s && !s.unknown ? (
                    <AppText variant="caption" color={s.advice.some((a) => a.level === 'aviso') ? 'warning' : 'textSecondary'}>
                      {[
                        `${temp(s.minT)}–${temp(s.maxT)} °C`,
                        s.rain ? 'chuva' : 'sem chuva',
                        `vento até ${s.maxWindKmh} km/h`,
                        s.advice.length ? s.advice.map((a) => a.title).join(', ') : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </AppText>
                  ) : (
                    <AppText variant="caption" color="textMuted">
                      Ainda sem previsão para este dia
                    </AppText>
                  )}
                </View>
              );
            })}
            {advice.length ? (
              <View style={{ gap: spacing.sm }}>
                <AppText variant="label" color="textSecondary">
                  Leva para a viagem
                </AppText>
                {advice.map((a) => (
                  <View key={a.id}>
                    <AppText variant="bodyStrong" color={a.level === 'aviso' ? 'warning' : 'text'}>
                      {a.title}
                    </AppText>
                    <AppText variant="caption" color="textSecondary">
                      {a.detail}
                    </AppText>
                  </View>
                ))}
              </View>
            ) : summaries.some((s) => !s.unknown) ? (
              <AppText color="textSecondary">Tempo bom previsto: o equipamento habitual chega.</AppText>
            ) : null}
          </>
        ) : null}
        <AppText variant="caption" color="textMuted">
          Dados meteorológicos: MET Norway (CC BY 4.0). Dias divididos nas paragens, com até cerca de 6 h de condução cada.
        </AppText>
      </Collapsible>

      {laws.length ? (
        <Collapsible
          title={`Regras fora de Portugal`}
          summary={laws.map((l) => `${l.flag} ${l.name}`).join(' · ')}
          icon="shield-checkmark"
          accent={colors.warning}
        >
          {laws.map((l) => (
            <View key={l.country} style={{ gap: spacing.sm }}>
              <AppText variant="h3">
                {l.flag} {l.name} · SOS {l.emergencyNumber}
              </AppText>
              {l.mandatory.map((i) => (
                <View key={i.id} style={styles.law}>
                  <Tag label={i.kind === 'equipamento' ? 'OBRIGATÓRIO' : 'LEI'} color={colors.warning} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="bodyStrong">{i.title}</AppText>
                    <AppText variant="caption" color="textSecondary">
                      {i.detail}
                    </AppText>
                  </View>
                </View>
              ))}
              {l.recommended.length ? (
                <AppText variant="caption" color="textSecondary">
                  Recomendado: {l.recommended.map((i) => i.title).join(' · ')}
                </AppText>
              ) : null}
            </View>
          ))}
          <GloveButton label="Ver todas as regras" icon="shield-checkmark" variant="secondary" onPress={() => router.push('/regras')} />
          <AppText variant="caption" color="textMuted">
            Informação indicativa. Confirma nas fontes oficiais antes de partir.
          </AppText>
        </Collapsible>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  check: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: touch.glove,
    padding: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  checkOn: { borderColor: colors.success, backgroundColor: colors.successSoft },
  day: { gap: 2, paddingVertical: spacing.xs, borderBottomWidth: 1, borderBottomColor: colors.border },
  law: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
});
