// Supabase Edge Function (Deno): avisa o contacto de confiança quando o motard termina uma etapa.
//
// Segredos necessários (supabase secrets set ...):
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_SMS_FROM, TWILIO_WHATSAPP_FROM
// WhatsApp: mensagens iniciadas pelo negócio exigem um template aprovado pela Meta;
// configurar TWILIO_WHATSAPP_CONTENT_SID com o template "chegada_etapa" (variável {{1}} = mensagem).
import { createClient } from 'npm:@supabase/supabase-js@2';

type Body = { trip_id: string; stage_index: number; message: string };

const json = (status: number, data: unknown) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });

  const authHeader = req.headers.get('Authorization') ?? '';
  // Cliente com o JWT do utilizador: as políticas RLS garantem que só vê as próprias viagens.
  const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: auth } = await userClient.auth.getUser();
  if (!auth?.user) return json(401, { error: 'unauthorized' });

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'invalid_json' });
  }
  if (!body.trip_id || !Number.isInteger(body.stage_index) || !body.message || body.message.length > 320) {
    return json(400, { error: 'invalid_body' });
  }

  const { data: trip } = await userClient
    .from('trips')
    .select('id, status, notify_contact_id, safety_contacts(name, phone_e164, channel, consent_given_at, contact_confirmed_at, active)')
    .eq('id', body.trip_id)
    .single();
  if (!trip || trip.status !== 'ativa') return json(404, { error: 'trip_not_active' });

  // deno-lint-ignore no-explicit-any
  const contact = (trip as any).safety_contacts;
  if (!contact?.active || !contact.consent_given_at) {
    return json(409, { error: 'contact_not_authorized' });
  }
  // WhatsApp: a Meta exige opt-in do destinatário para mensagens iniciadas pelo negócio.
  if (contact.channel === 'whatsapp' && !contact.contact_confirmed_at) {
    return json(409, { error: 'contact_not_confirmed' });
  }

  // Service role só para registar o evento (a tabela não tem política de escrita para utilizadores).
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { error: insertError } = await admin
    .from('trip_stage_events')
    .insert({ trip_id: trip.id, stage_idx: body.stage_index, channel: contact.channel, status: 'pendente' });
  if (insertError) {
    // unique(trip_id, stage_idx): esta etapa já foi avisada.
    return json(200, { status: 'already_notified' });
  }

  let status: 'enviado' | 'falhou' = 'enviado';
  let providerId: string | null = null;
  let error: string | null = null;
  try {
    if (contact.channel === 'push') throw new Error('push ainda não implementado');
    const sid = Deno.env.get('TWILIO_ACCOUNT_SID')!;
    const token = Deno.env.get('TWILIO_AUTH_TOKEN')!;
    const form = new URLSearchParams();
    if (contact.channel === 'whatsapp') {
      form.set('From', `whatsapp:${Deno.env.get('TWILIO_WHATSAPP_FROM')}`);
      form.set('To', `whatsapp:${contact.phone_e164}`);
      form.set('ContentSid', Deno.env.get('TWILIO_WHATSAPP_CONTENT_SID')!);
      form.set('ContentVariables', JSON.stringify({ 1: body.message }));
    } else {
      form.set('From', Deno.env.get('TWILIO_SMS_FROM')!);
      form.set('To', contact.phone_e164);
      form.set('Body', body.message);
    }
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${btoa(`${sid}:${token}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form,
    });
    const out = await res.json();
    if (!res.ok) throw new Error(out?.message ?? `twilio ${res.status}`);
    providerId = out.sid;
  } catch (e) {
    status = 'falhou';
    error = e instanceof Error ? e.message : String(e);
  }

  await admin
    .from('trip_stage_events')
    .update({ status, provider_message_id: providerId, error })
    .eq('trip_id', trip.id)
    .eq('stage_idx', body.stage_index);

  return json(status === 'enviado' ? 200 : 502, { status });
});
