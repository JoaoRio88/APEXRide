import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export const isBackendConfigured = !!supabase;

/** Sessão atual (null sem login ou sem Supabase configurado). */
export function useSession(): { session: Session | null; ready: boolean } {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!supabase);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  return { session, ready };
}

/**
 * Login sem palavra-passe: envia um código de 6 dígitos por email.
 * Requer que o template "Magic Link" do Supabase inclua {{ .Token }}.
 */
export async function sendLoginCode(email: string): Promise<void> {
  if (!supabase) throw new Error('Backend não configurado');
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } });
  if (error) throw error;
}

export async function verifyLoginCode(email: string, token: string): Promise<void> {
  if (!supabase) throw new Error('Backend não configurado');
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: token.trim(), type: 'email' });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  await supabase?.auth.signOut();
}
