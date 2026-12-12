import type { TrustedContact } from '@/services/safety/stageArrival';
import { toE164 } from '@/utils/phone';
import { supabase } from './supabase';

type Row = {
  id: string;
  name: string;
  phone_e164: string;
  contact_user_id: string | null;
  message_template: string;
  consent_given_at: string | null;
};

export async function loadSafetyContact(userId: string): Promise<TrustedContact | null> {
  if (!supabase) return null;
  // O nome e o telemóvel estão encriptados na base de dados: só esta função os devolve, ao dono.
  const res = await supabase.rpc('my_safety_contact');
  let data: Row | null;
  if (!res.error) {
    data = ((res.data as Row[] | null) ?? [])[0] ?? null;
  } else {
    // Base de dados ainda sem a migração de privacidade: leitura direta, como antes.
    const old = await supabase
      .from('safety_contacts')
      .select('id, name, phone_e164, contact_user_id, message_template, consent_given_at')
      .eq('user_id', userId)
      .eq('active', true)
      .maybeSingle<Row>();
    if (old.error) throw old.error;
    data = old.data;
  }
  if (!data) return null;
  let linkedName: string | null = null;
  if (data.contact_user_id) {
    const { data: p } = await supabase
      .from('profiles')
      .select('display_name, username')
      .eq('id', data.contact_user_id)
      .maybeSingle<{ display_name: string | null; username: string }>();
    linkedName = p?.display_name ?? p?.username ?? 'conta ligada';
  }
  return {
    name: data.name,
    phone: data.phone_e164,
    linkedName,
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
    channel: 'whatsapp' as const,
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

/** Código pessoal para outra pessoa me adicionar como contacto (avisos pela app). */
export async function myLinkCode(): Promise<string> {
  if (!supabase) throw new Error('Backend não configurado');
  const { data, error } = await supabase.rpc('my_link_code');
  if (error) throw error;
  return data as string;
}

/** Liga o meu contacto ativo à conta APEXRide de quem me deu o código. Devolve o nome dessa conta. */
export async function linkContactByCode(code: string): Promise<string> {
  if (!supabase) throw new Error('Backend não configurado');
  const { data, error } = await supabase.rpc('link_contact_by_code', { p_code: code });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function unlinkContact(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('unlink_contact');
  if (error) throw error;
}
