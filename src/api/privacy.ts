import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { PRIVACY_VERSION } from '@/data/privacy';
import { useSession } from './auth';
import { resetMyProfile } from './profile';
import { supabase } from './supabase';

const KEY = 'apex.privacidade';
let accepted: string | null | undefined;
const listeners = new Set<(v: string | null) => void>();

async function read(): Promise<string | null> {
  if (accepted === undefined) accepted = await AsyncStorage.getItem(KEY).catch(() => null);
  return accepted ?? null;
}

/** Guarda a aceitação no telemóvel (antes do registo) e, com sessão, no servidor. */
export async function acceptPrivacy(): Promise<void> {
  accepted = PRIVACY_VERSION;
  listeners.forEach((l) => l(PRIVACY_VERSION));
  await AsyncStorage.setItem(KEY, PRIVACY_VERSION);
  await syncConsent();
}

async function syncConsent() {
  if (!supabase) return;
  const { data } = await supabase.auth.getSession();
  if (!data.session) return;
  const { error } = await supabase.rpc('accept_privacy', { p_version: PRIVACY_VERSION });
  if (error) console.warn('[privacidade] não foi possível registar a aceitação no servidor', error.message);
}

/**
 * Estado da aceitação da versão atual. Ao iniciar sessão envia para o servidor
 * a aceitação dada antes do registo.
 */
export function usePrivacyConsent(): { ready: boolean; accepted: boolean } {
  const { session } = useSession();
  const [value, setValue] = useState<string | null | undefined>(accepted);
  useEffect(() => {
    listeners.add(setValue);
    read().then(setValue);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  const ok = value === PRIVACY_VERSION;
  useEffect(() => {
    if (session && ok) syncConsent();
  }, [session, ok]);
  return { ready: value !== undefined, accepted: ok };
}

/** Apaga fotos, conta e todos os dados no servidor, e limpa o telemóvel. */
export async function deleteMyAccount(): Promise<void> {
  if (!supabase) throw new Error('Sem ligação ao servidor.');
  const { data } = await supabase.auth.getSession();
  const uid = data.session?.user.id;
  if (!uid) throw new Error('Entra na conta primeiro.');
  const { data: files } = await supabase.storage.from('perfil').list(uid);
  if (files?.length) {
    const { error } = await supabase.storage.from('perfil').remove(files.map((f) => `${uid}/${f.name}`));
    if (error) throw error;
  }
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
  await supabase.auth.signOut().catch(() => undefined);
  const keys = (await AsyncStorage.getAllKeys()).filter((k) => k.startsWith('apex.'));
  await AsyncStorage.multiRemove(keys);
  resetMyProfile();
  await AsyncStorage.removeItem('apex.perfil');
  accepted = null;
  listeners.forEach((l) => l(null));
}
