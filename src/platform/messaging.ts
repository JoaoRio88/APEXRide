import { Linking } from 'react-native';
import type { TrustedContact } from '@/services/safety/stageArrival';

/**
 * Aviso gratuito: abre o WhatsApp com a mensagem já escrita para o contacto.
 * O motard só tem de tocar em "Enviar".
 */
export async function openManualNotice(contact: TrustedContact, message: string): Promise<void> {
  const digits = contact.phone.replace(/[^\d]/g, '');
  const text = encodeURIComponent(message);
  const app = `whatsapp://send?phone=${digits}&text=${text}`;
  if (await Linking.canOpenURL(app)) return Linking.openURL(app);
  return Linking.openURL(`https://wa.me/${digits}?text=${text}`);
}
