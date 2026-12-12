import type { TrustedContact } from '@/services/safety/stageArrival';
import { toE164 } from '@/utils/phone';
import { supabase } from './supabase';

type Row = {
  id: string;
  name: string;
  phone_e164: string;
  channel: TrustedContact['channel'];
  message_template: string;
  consent_given_at: string | null;
};

export async function loadSafetyContact(userId: string): Promise<TrustedContact | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('safety_contacts')
    .select('id, name, phone_e164, channel, message_template, consent_given_at')
    .eq('user_id', userId)
    .eq('active', true)
    .maybeSingle<Row>();
  if (error) throw error;
  if (!data) return null;
  return {
    name: data.name,
    phone: data.phone_e164,
    channel: data.channel,
    template: data.message_template,
    consentGiven: !!data.consent_given_at,
  };
}

/** Grava (cria ou atualiza) o contacto ativo do utilizador. */
export async function saveSafetyContact(userId: string, c: TrustedContact): Promise<void> {
  if (!supabase) throw new Error('Backend não configurado');
  const phone = toE164(c.phone);
  if (!phone) throw new Error('Número de telemóvel inválido. Usa o formato +351 912 345 678.');
  if (!c.name.trim()) throw new Error('Indica o nome do contacto.');

  const payload = {
    user_id: userId,
    name: c.name.trim(),
    phone_e164: phone,
    channel: c.channel,
    message_template: c.template,
    consent_given_at: c.consentGiven ? new Date().toISOString() : null,
    active: true,
  };

  const { data: existing, error: selErr } = await supabase
    .from('safety_contacts')
    .select('id, consent_given_at')
    .eq('user_id', userId)
    .eq('active', true)
    .maybeSingle<{ id: string; consent_given_at: string | null }>();
  if (selErr) throw selErr;

  if (existing) {
    // Mantém a data original do consentimento se continuar dado.
    if (c.consentGiven && existing.consent_given_at) payload.consent_given_at = existing.consent_given_at;
    const { error } = await supabase.from('safety_contacts').update(payload).eq('id', existing.id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('safety_contacts').insert(payload);
    if (error) throw error;
  }
}
