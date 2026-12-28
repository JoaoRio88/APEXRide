import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { crashAlerts } from '@/api/crashRunner';
import { AppText, GloveButton } from '@/components/ui';
import { startAlarm, stopAlarm } from '@/platform/alarm';
import { crashPlace } from '@/platform/crashSensor';
import { openManualNotice } from '@/platform/messaging';
import type { AlertStatus, AlertView, Place } from '@/services/safety/alertQueue';
import { confirmCrash, dismissCrash, resumePendingCrash, useCrashPhase } from '@/state/crashWatch';
import { useAppState } from '@/state/AppState';
import { colors, spacing } from '@/theme';

const statusText: Record<AlertStatus, string> = {
  a_enviar: 'A enviar o alerta…',
  enviado: 'Alerta enviado ao teu contacto de confiança, com a tua localização.',
  sem_app: 'O teu contacto não tem a APEXRide ligada: envia a localização pelo WhatsApp ou liga para o 112.',
  sem_contacto: 'Não tens contacto de confiança com avisos autorizados. Liga para o 112 se precisares.',
  sem_rede: 'O alerta ainda não saiu. A app continua a tentar enquanto estiver aberta. Se precisares de ajuda, liga já para o 112.',
  sem_local: 'Ainda não há localização para enviar. A app continua a tentar enquanto estiver aberta. Se precisares de ajuda, liga já para o 112.',
  limite: 'Já enviaste vários alertas nos últimos minutos e este não saiu. Liga para o 112 ou usa o WhatsApp.',
  demo: 'Modo de demonstração: não foi enviado nada. Liga para o 112 se precisares.',
  caducado: 'Não foi possível enviar o alerta e a localização já é antiga. Liga para o 112 se precisares.',
};

/** Mantém o ecrã ligado: com ele apagado, o Android pode travar as novas tentativas. */
function KeepAwake() {
  useKeepAwake();
  return null;
}

/**
 * Ecrã de possível queda: 30 s, com som e vibração, para dizer "Estou bem";
 * depois avisa o contacto de confiança com a localização. Fica por cima de tudo.
 */
export function CrashAlert() {
  const phase = useCrashPhase();
  const { state } = useAppState();
  const [left, setLeft] = useState(30);
  const [alert, setAlert] = useState<AlertView | null>(crashAlerts.view);
  const [testPlace, setTestPlace] = useState<Place | null>(null);

  useEffect(() => {
    const off = crashAlerts.subscribe(setAlert);
    resumePendingCrash();
    // De volta à app: tenta logo, sem esperar pela próxima tentativa agendada.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') crashAlerts.flush();
    });
    return () => {
      off();
      sub.remove();
    };
  }, []);

  useEffect(() => {
    if (phase.kind !== 'contagem') return;
    Vibration.vibrate([0, 700, 300], true);
    startAlarm();
    const tick = () => {
      const s = Math.max(0, Math.ceil((phase.deadline - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) confirmCrash();
    };
    tick();
    const id = setInterval(tick, 250);
    return () => {
      clearInterval(id);
      Vibration.cancel();
      stopAlarm();
    };
  }, [phase]);

  const testing = phase.kind === 'enviado' && !!phase.test;
  useEffect(() => {
    if (testing) crashPlace().then(setTestPlace);
  }, [testing]);

  if (phase.kind !== 'contagem' && phase.kind !== 'enviado') return null;

  const contact = state.contact;
  const where = testing ? testPlace : (alert?.place ?? null);
  const mapUrl = where ? `https://www.google.com/maps?q=${where.lat.toFixed(5)},${where.lon.toFixed(5)}` : null;

  return (
    <View style={[styles.root, phase.kind === 'contagem' ? styles.alarm : null]} accessibilityViewIsModal>
      <KeepAwake />
      <SafeAreaView style={styles.inner}>
        {phase.kind === 'contagem' ? (
          <>
            <AppText style={styles.title}>{phase.test ? 'Teste: caíste?' : 'Caíste?'}</AppText>
            <AppText style={styles.sub}>Detetámos uma pancada e o telemóvel ficou parado.</AppText>
            <AppText style={styles.count} accessibilityLiveRegion="assertive">
              {left}
            </AppText>
            <AppText style={styles.sub}>Se não responderes, avisamos o teu contacto de confiança com a tua localização.</AppText>
            <View style={{ gap: spacing.md, alignSelf: 'stretch' }}>
              <GloveButton label="Estou bem" icon="checkmark-circle" variant="success" size="hero" onPress={dismissCrash} />
              <GloveButton label="Pedir ajuda já" icon="alert-circle" variant="danger" onPress={confirmCrash} />
            </View>
          </>
        ) : (
          <>
            <AppText variant="h1">Alerta de queda</AppText>
            <AppText color="textSecondary" style={{ textAlign: 'center' }}>
              {testing
                ? 'Era só um teste: não foi enviado nada. Numa queda a sério, o teu contacto recebia agora a tua localização.'
                : statusText[alert?.status ?? 'a_enviar']}
            </AppText>
            {!testing && alert && alert.attempts > 0 && (alert.status === 'sem_rede' || alert.status === 'sem_local') ? (
              <AppText variant="caption" color="warning" accessibilityLiveRegion="polite">
                Tentativas: {alert.attempts}
              </AppText>
            ) : null}
            <View style={{ gap: spacing.md, alignSelf: 'stretch' }}>
              {contact?.phone && mapUrl ? (
                <GloveButton
                  label={`Enviar por WhatsApp a ${contact.name || 'o contacto'}`}
                  icon="logo-whatsapp"
                  variant="success"
                  onPress={() =>
                    openManualNotice(contact, `Possível queda de mota. Preciso de ajuda. Estou aqui: ${mapUrl}`).catch(() => undefined)
                  }
                />
              ) : null}
              <GloveButton label="Ligar 112" icon="call" variant="danger" onPress={() => Linking.openURL('tel:112')} />
              <GloveButton label="Estou bem, fechar" icon="close" variant="secondary" onPress={dismissCrash} />
            </View>
          </>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.background, zIndex: 200 },
  alarm: { backgroundColor: '#3A0D0D' },
  inner: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.lg },
  title: { fontSize: 44, lineHeight: 50, fontWeight: '900', color: '#fff' },
  sub: { color: 'rgba(255,255,255,0.85)', textAlign: 'center', fontSize: 18, lineHeight: 24 },
  count: { fontSize: 120, lineHeight: 130, fontWeight: '900', color: colors.warning },
});
