import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import { useEffect, useState } from 'react';
import { authParamsFromUrl } from '@/utils/authUrl';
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

/** Para onde o link do email volta: apexride://auth/callback (ou exp://… no Expo Go). */
export const AUTH_REDIRECT_URL = Linking.createURL('auth/callback');

/**
 * Login sem palavra-passe com "magic link": funciona com o template de email por defeito
 * do Supabase (sem SMTP próprio). O URL de retorno tem de estar em
 * Authentication → URL Configuration → Redirect URLs.
 */
export async function sendLoginLink(email: string): Promise<void> {
  if (!supabase) throw new Error('Backend não configurado');
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: { shouldCreateUser: true, emailRedirectTo: AUTH_REDIRECT_URL },
  });
  if (error) throw error;
}

/** Conclui o login a partir do deep link do email. Devolve true se iniciou sessão. */
export async function completeSignInFromUrl(url: string): Promise<boolean> {
  if (!supabase) return false;
  const p = authParamsFromUrl(url);
  if (p.error || p.error_description) throw new Error(p.error_description || p.error);
  if (p.access_token && p.refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token });
    if (error) throw error;
    return true;
  }
  if (p.code) {
    const { error } = await supabase.auth.exchangeCodeForSession(p.code);
    if (error) throw error;
    return true;
  }
  if (p.token_hash && p.type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: p.token_hash, type: p.type as 'email' | 'magiclink' | 'signup' });
    if (error) throw error;
    return true;
  }
  return false;
}

/** O URL traz dados de login (do link do email)? */
export function isAuthUrl(url: string): boolean {
  const p = authParamsFromUrl(url);
  return !!(p.access_token || p.code || p.token_hash || p.error_description);
}

/**
 * Entrar com o código de 6 dígitos do email (alternativa ao link: funciona
 * mesmo que o email seja aberto noutro aparelho ou que o link não abra a app).
 */
export async function signInWithCode(email: string, code: string): Promise<void> {
  if (!supabase) throw new Error('Backend não configurado');
  const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
  if (error) throw new Error(/expired|invalid/i.test(error.message) ? 'Código errado ou expirado. Pede um novo.' : error.message);
}

export async function signOut(): Promise<void> {
  await supabase?.auth.signOut();
}
