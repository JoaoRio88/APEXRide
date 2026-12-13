import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CrashAlertStatus, sendCrashAlert } from '@/api/crash';
import { AppText, GloveButton } from '@/components/ui';
import { openManualNotice } from '@/platform/messaging';
import { dismissCrash, markCrashSent, useCrashPhase } from '@/state/crashWatch';
import { useAppState } from '@/state/AppState';
import { colors, spacing } from '@/theme';

const statusText: Record<CrashAlertStatus, string> = {
  enviado: 'O teu contacto de confiança recebeu um alerta na app com a tua localização.',
  sem_app: 'O teu contacto não tem a APEXRide ligada: envia a localização pelo WhatsApp ou liga para o 112.',
  sem_contacto: 'Não tens contacto de confiança com avisos autorizados. Liga para o 112 se precisares.',
  sem_rede: 'Sem rede para enviar o alerta. Tenta o WhatsApp ou liga para o 112.',
};

async function hereNow(): Promise<{ lon: number; lat: number } | null> {
  try {
    const last = await Location.getLastKnownPositionAsync();
    const pos = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
    return { lon: pos.coords.longitude, lat: pos.coords.latitude };
  } catch {
    return null;
  }
}

/**
 * Ecrã de possível queda: 30 s para dizer "Estou bem"; depois avisa o contacto
 * de confiança com a localização. Fica por cima de tudo.
 */
export function CrashAlert() {
  const phase = useCrashPhase();
  const { state } = useAppState();
  const [left, setLeft] = useState(30);
  const [status, setStatus] = useState<CrashAlertStatus | null>(null);
  const [where, setWhere] = useState<{ lon: number; lat: number } | null>(null);
  const sending = useRef(false);

  const send = async () => {
    if (sending.current) return;
    sending.current = true;
    Vibration.cancel();
    const test = phase.kind === 'contagem' && !!phase.test;
    const pos = await hereNow();
    setWhere(pos);
    if (test) setStatus(null);
    else setStatus(pos ? await sendCrashAlert(pos.lon, pos.lat) : 'sem_rede');
    markCrashSent(test);
    sending.current = false;
  };

  useEffect(() => {
    if (phase.kind !== 'contagem') return;
    setStatus(null);
    Vibration.vibrate([0, 700, 300], true);
    const tick = () => {
      const s = Math.max(0, Math.ceil((phase.deadline - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) send();
    };
    tick();
    const id = setInterval(tick, 250);
    return () => {
      clearInterval(id);
      Vibration.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (phase.kind !== 'contagem' && phase.kind !== 'enviado') return null;

  const contact = state.contact;
  const mapUrl = where ? `https://www.google.com/maps?q=${where.lat.toFixed(5)},${where.lon.toFixed(5)}` : null;

  return (
    <View style={[styles.root, phase.kind === 'contagem' ? styles.alarm : null]} accessibilityViewIsModal>
      <SafeAreaView style={styles.inner}>
        {phase.kind === 'contagem' ? (
          <>
            <AppText style={styles.title}>{phase.test ? 'Teste: caíste?' : 'Caíste?'}</AppText>
            <AppText style={styles.sub}>Detetámos um impacto e o telemóvel ficou parado.</AppText>
            <AppText style={styles.count} accessibilityLiveRegion="assertive">
              {left}
            </AppText>
            <AppText style={styles.sub}>Se não responderes, avisamos o teu contacto de confiança com a tua localização.</AppText>
            <View style={{ gap: spacing.md, alignSelf: 'stretch' }}>
              <GloveButton label="Estou bem" icon="checkmark-circle" variant="success" size="hero" onPress={dismissCrash} />
              <GloveButton label="Pedir ajuda já" icon="alert-circle" variant="danger" onPress={send} />
            </View>
          </>
        ) : (
          <>
            <AppText variant="h1">Alerta de queda</AppText>
            <AppText color="textSecondary" style={{ textAlign: 'center' }}>
              {phase.kind === 'enviado' && phase.test
                ? 'Era só um teste: não foi enviado nada. Numa queda a sério, o teu contacto recebia agora a tua localização.'
                : status
                  ? statusText[status]
                  : 'A enviar…'}
            </AppText>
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
