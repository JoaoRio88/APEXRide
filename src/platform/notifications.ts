import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Linking, Platform, Vibration } from 'react-native';
import { colors } from '@/theme';

/**
 * Notificações LOCAIS (geradas no próprio telemóvel): gratuitas, sem servidor.
 * Servem para avisar o motard de que chegou ao fim da etapa e falta enviar
 * a mensagem ao contacto (tocar na notificação abre o ecrã de viagem).
 */
const CHANNEL = 'viagem';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function prepareNotifications(): Promise<boolean> {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL, {
        name: 'Viagem',
        importance: Notifications.AndroidImportance.HIGH,
        lightColor: colors.primary,
      });
    }
    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function notifyStageArrival(placeName: string, contactName: string): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `Chegaste a ${placeName}`,
        body: `Toca para avisar ${contactName || 'o teu contacto'} de que está tudo bem.`,
        data: { url: '/viagem' },
      },
      trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
    });
  } catch (e) {
    console.warn('[notificações] falhou', e);
  }
}

/** Aviso de perigo na estrada (gravilha, óleo...) a poucos metros. Vibra também com a app aberta. */
export async function notifyHazard(title: string, body: string): Promise<void> {
  try {
    Vibration.vibrate([0, 400, 200, 400]);
    await Notifications.scheduleNotificationAsync({
      content: { title, body, data: { url: '/viagem' } },
      trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null,
    });
  } catch (e) {
    console.warn('[notificações] perigo falhou', e);
  }
}

/** Abre o ecrã indicado na notificação tocada (também com a app fechada). Chamar no arranque. */
export function listenNotificationTaps(): () => void {
  const open = (r: Notifications.NotificationResponse | null) => {
    const url = r?.notification.request.content.data?.url;
    if (typeof url !== 'string') return;
    // O alerta de queda traz um link do mapa com a localização de quem caiu.
    if (/^https?:\/\//.test(url)) Linking.openURL(url).catch(() => undefined);
    else router.push(url as '/viagem');
  };
  Notifications.getLastNotificationResponseAsync().then(open).catch(() => undefined);
  const sub = Notifications.addNotificationResponseReceivedListener(open);
  return () => sub.remove();
}
