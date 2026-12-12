import { Linking, Platform } from 'react-native';
import type { TrustedContact } from '@/services/safety/stageArrival';

/**
 * Plano B quando o envio automático não está disponível: abre o WhatsApp ou as
 * Mensagens com o texto pronto. O motard só tem de tocar em "Enviar".
 */
export async function openManualNotice(contact: TrustedContact, message: string): Promise<void> {
  const digits = contact.phone.replace(/[^\d]/g, '');
  const text = encodeURIComponent(message);
  if (contact.channel === 'whatsapp') {
    const url = `whatsapp://send?phone=${digits}&text=${text}`;
    if (await Linking.canOpenURL(url)) return Linking.openURL(url);
    return Linking.openURL(`https://wa.me/${digits}?text=${text}`);
  }
  const sep = Platform.OS === 'ios' ? '&' : '?';
  return Linking.openURL(`sms:${contact.phone}${sep}body=${text}`);
}
