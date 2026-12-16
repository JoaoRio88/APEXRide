import { useCallback, useEffect, useState } from 'react';
import { cleanMessage, messageErrorText } from '@/utils/messages';
import { useSession } from './auth';
import { supabase } from './supabase';

/** Uma conversa na lista: a última mensagem trocada com essa pessoa. */
export type Conversation = {
  otherId: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  lastBody: string;
  lastAt: string;
  lastFromMe: boolean;
  unread: number;
};

export type DirectMessage = { id: string; fromMe: boolean; body: string; createdAt: string; readAt: string | null };

type Raw = Record<string, unknown>;

// ---------------------------------------------------------------------
// Estado partilhado: conversas e total por ler (o sino e a lista usam o mesmo).
// Sem servidor fica vazio: não há mensagens de exemplo.
// ---------------------------------------------------------------------
type Inbox = { conversations: Conversation[]; unread: number; loaded: boolean };
let inbox: Inbox = { conversations: [], unread: 0, loaded: false };
const inboxListeners = new Set<(i: Inbox) => void>();
const threadListeners = new Set<(fromId: string) => void>();
let loading: Promise<void> | null = null;

function emit(next: Inbox) {
  inbox = next;
  inboxListeners.forEach((l) => l(next));
}

async function loadInbox(): Promise<void> {
  if (!supabase) return;
  const { data: s } = await supabase.auth.getSession();
  if (!s.session) {
    emit({ conversations: [], unread: 0, loaded: true });
    return;
  }
  const { data, error } = await supabase.rpc('my_conversations');
  if (error) {
    // Sem o SQL das mensagens no servidor: fica tudo a zero, sem erro para o motard.
    console.warn('[mensagens] não foi possível ler as conversas', error.message);
    emit({ ...inbox, loaded: true });
    return;
  }
  const conversations = ((data as Raw[] | null) ?? []).map((r) => ({
    otherId: String(r.other_id),
    username: String(r.username),
    displayName: (r.display_name as string | null) ?? null,
    avatarUrl: (r.avatar_url as string | null) ?? null,
    lastBody: String(r.last_body ?? ''),
    lastAt: String(r.last_at ?? ''),
    lastFromMe: !!r.last_from_me,
    unread: Number(r.unread ?? 0),
  }));
  emit({ conversations, unread: conversations.reduce((a, c) => a + c.unread, 0), loaded: true });
}

/** Volta a pedir as conversas (depois de enviar, ler, bloquear…). */
export function refreshConversations(): Promise<void> {
  if (!loading) loading = loadInbox().finally(() => (loading = null));
  return loading;
}

const POLL_MS = 60_000;

/**
 * Conversas e total por ler. Atualiza em tempo real (Supabase Realtime) quando
 * chega uma mensagem, e de minuto a minuto como reserva.
 */
export function useInbox(): Inbox {
  const { session } = useSession();
  const uid = session?.user.id;
  const [value, setValue] = useState(inbox);
  useEffect(() => {
    inboxListeners.add(setValue);
    return () => {
      inboxListeners.delete(setValue);
    };
  }, []);
  useEffect(() => {
    if (!supabase) return;
    if (!uid) {
      emit({ conversations: [], unread: 0, loaded: true });
      return;
    }
    refreshConversations();
    const timer = setInterval(refreshConversations, POLL_MS);
    return () => clearInterval(timer);
  }, [uid]);
  return value;
}

// Um só canal de tempo real para a app inteira. O sino aparece em várias abas
// (Início e Perfil); abrir o mesmo canal duas vezes faz o Supabase lançar
// "cannot add postgres_changes callbacks after subscribe()" e a app ia abaixo.
let realtime: { uid: string; users: number; stop: () => void } | null = null;

function startRealtime(uid: string): () => void {
  if (!supabase) return () => undefined;
  if (realtime && realtime.uid !== uid) {
    realtime.stop();
    realtime = null;
  }
  if (!realtime) {
    const client = supabase;
    try {
      const channel = client
        .channel(`mensagens:${uid}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'direct_messages', filter: `recipient_id=eq.${uid}` }, (payload) => {
          const from = String((payload.new as Raw).sender_id ?? '');
          refreshConversations();
          threadListeners.forEach((l) => l(from));
        })
        .subscribe();
      realtime = { uid, users: 0, stop: () => void client.removeChannel(channel) };
    } catch (e) {
      // Sem tempo real fica a atualização de minuto a minuto; nunca deixa a app ir abaixo.
      console.warn('[mensagens] tempo real indisponível', e);
      return () => undefined;
    }
  }
  const mine = realtime;
  mine.users += 1;
  return () => {
    mine.users -= 1;
    if (mine.users <= 0 && realtime === mine) {
      mine.stop();
      realtime = null;
    }
  };
}

/** Escuta as mensagens novas em tempo real (pode estar em vários ecrãs: partilham o canal). */
export function useMessageRealtime() {
  const { session } = useSession();
  const uid = session?.user.id;
  useEffect(() => {
    if (!uid) return;
    return startRealtime(uid);
  }, [uid]);
}

// ---------------------------------------------------------------------
// Uma conversa
// ---------------------------------------------------------------------
type ThreadState = { messages: DirectMessage[]; loading: boolean; error: string | null };

/** Mensagens trocadas com uma pessoa (as mais antigas primeiro). Marca como lidas ao abrir. */
export function useThread(otherId: string | undefined): ThreadState & { reload: () => void } {
  const { session } = useSession();
  const uid = session?.user.id;
  const [state, setState] = useState<ThreadState>({ messages: [], loading: true, error: null });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (!otherId) return;
    const l = (from: string) => from === otherId && reload();
    threadListeners.add(l);
    return () => {
      threadListeners.delete(l);
    };
  }, [otherId, reload]);

  useEffect(() => {
    let alive = true;
    if (!supabase || !uid || !otherId) {
      setState({ messages: [], loading: false, error: null });
      return;
    }
    const client = supabase;
    client
      .from('direct_messages')
      .select('id, sender_id, body, created_at, read_at')
      .or(`and(sender_id.eq.${uid},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${uid})`)
      .order('created_at', { ascending: true })
      .limit(300)
      .then(async ({ data, error }) => {
        if (!alive) return;
        if (error) {
          setState({ messages: [], loading: false, error: messageErrorText(error.message) });
          return;
        }
        const messages = ((data as Raw[] | null) ?? []).map((r) => ({
          id: String(r.id),
          fromMe: r.sender_id === uid,
          body: String(r.body),
          createdAt: String(r.created_at),
          readAt: (r.read_at as string | null) ?? null,
        }));
        setState({ messages, loading: false, error: null });
        if (messages.some((m) => !m.fromMe && !m.readAt)) {
          await client.rpc('mark_messages_read', { p_from: otherId });
          refreshConversations();
        }
      });
    return () => {
      alive = false;
    };
  }, [uid, otherId, tick]);

  return { ...state, reload };
}

/** Envia uma mensagem. O servidor confirma se a pessoa aceita e se não há bloqueio. */
export async function sendMessage(toId: string, body: string): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const text = cleanMessage(body);
  if (!text) throw new Error('Escreve a mensagem primeiro.');
  const { error } = await supabase.rpc('send_message', { p_to: toId, p_body: text });
  if (error) throw new Error(messageErrorText(error.message));
  await refreshConversations();
}

// ---------------------------------------------------------------------
// Opção do perfil: aceitar mensagens de quem não conheço
// ---------------------------------------------------------------------
export function useAllowMessages(userId: string | undefined): { value: boolean | null; set: (v: boolean) => Promise<void> } {
  const [value, setValue] = useState<boolean | null>(null);
  useEffect(() => {
    if (!supabase || !userId) {
      setValue(null);
      return;
    }
    let alive = true;
    supabase
      .from('profiles')
      .select('allow_messages')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (alive && !error) setValue(!!(data as { allow_messages?: boolean } | null)?.allow_messages);
      });
    return () => {
      alive = false;
    };
  }, [userId]);

  const set = async (v: boolean) => {
    if (!supabase) throw new Error('Sem ligação ao servidor.');
    const before = value;
    setValue(v);
    const { error } = await supabase.rpc('set_allow_messages', { p_allow: v });
    if (error) {
      setValue(before);
      throw new Error(messageErrorText(error.message));
    }
  };
  return { value, set };
}
