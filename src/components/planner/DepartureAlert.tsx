import { Ionicons } from '@expo/vector-icons';
import { ComponentProps, ReactNode, useMemo } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useRegulations } from '@/api/regulations';
import { useRouteWeather } from '@/api/weather';
import { AppText, GloveButton } from '@/components/ui';
import { countryFlags } from '@/data/mock/countries';
import type { PlannedRoute } from '@/domain/types';
import { countryLawsFor } from '@/services/trip/longTrip';
import { gearAdvice } from '@/services/weather/gearAdvice';
import { colors, radius, spacing } from '@/theme';
import { formatDuration, formatKm } from '@/utils/format';

type Props = {
  route: PlannedRoute;
  visible: boolean;
  onGo: () => void;
  onCancel: () => void;
};

/**
 * Alerta curto antes de iniciar uma viagem grande (250 km ou mais): só o essencial
 * da mota, do equipamento para o tempo de hoje e das regras fora de Portugal.
 */
export function DepartureAlert({ route, visible, onGo, onCancel }: Props) {
  const regulations = useRegulations();
  // A partida é agora: fixa-se quando o alerta abre.
  const departure = useMemo(() => Date.now(), [visible]); // eslint-disable-line react-hooks/exhaustive-deps
  const weather = useRouteWeather(visible ? route : null, departure);
  const advice = weather.status === 'ok' ? gearAdvice(weather.points) : [];
  const laws = countryLawsFor(route, regulations);

  const weatherText =
    weather.status === 'a-carregar'
      ? 'A obter a previsão…'
      : weather.status !== 'ok'
        ? 'Sem previsão agora: vê o céu antes de sair e leva o fato de chuva.'
        : advice.length
          ? advice.slice(0, 3).map((a) => a.title).join(' · ')
          : 'Tempo bom previsto: o equipamento habitual chega.';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.backdrop} onPress={onCancel} accessibilityLabel="Fechar">
        <Pressable style={styles.sheet} onPress={() => {}} accessibilityViewIsModal>
          <View style={styles.head}>
            <View style={styles.icon}>
              <Ionicons name="warning" size={26} color={colors.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="h2">Antes de partir</AppText>
              <AppText variant="label" color="textSecondary">
                {[formatKm(route.distanceKm), formatDuration(route.durationMin), route.countries.map((c) => countryFlags[c]).join(' ')].join(' · ')}
              </AppText>
            </View>
          </View>

          <Line icon="construct" title="Mota">
            Pneus, travões, óleo, corrente e luzes verificados? Documentos e kit de furos contigo?
          </Line>
          <Line icon="shirt" title="Equipamento" warn={advice.some((a) => a.level === 'aviso')}>
            {weatherText}
          </Line>
          {laws.map((l) => (
            <Line key={l.country} icon="shield-checkmark" title={`${l.flag} ${l.name} · SOS ${l.emergencyNumber}`} warn>
              {l.mandatory.map((i) => i.title).join(' · ')}
            </Line>
          ))}

          <GloveButton label="Partir" icon="navigate" size="hero" variant="success" onPress={onGo} />
          <GloveButton label="Ainda não" icon="close" variant="ghost" onPress={onCancel} />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Line({ icon, title, warn, children }: { icon: ComponentProps<typeof Ionicons>['name']; title: string; warn?: boolean; children: ReactNode }) {
  return (
    <View style={styles.line}>
      <Ionicons name={icon} size={22} color={warn ? colors.warning : colors.textSecondary} style={{ marginTop: 2 }} />
      <View style={{ flex: 1 }}>
        <AppText variant="bodyStrong">{title}</AppText>
        <AppText variant="caption" color="textSecondary">
          {children}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: spacing.lg },
  sheet: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, gap: spacing.md, borderWidth: 1.5, borderColor: `${colors.warning}99` },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  icon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.warningSoft },
  line: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
});
