import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { readImageBytes } from '@/platform/imagePicker';
import { supabase } from './supabase';

export type MyBike = { brand: string; model: string; year: number | null; km: number | null; photoUrl: string | null };
export type MyProfile = { displayName: string; avatarUrl: string | null; bike: MyBike | null };

const KEY = 'apex.perfil';
const EMPTY: MyProfile = { displayName: '', avatarUrl: null, bike: null };

let current: MyProfile = EMPTY;
let loadedFor: string | null | undefined;
const listeners = new Set<(p: MyProfile) => void>();

function emit(p: MyProfile) {
  current = p;
  listeners.forEach((l) => l(p));
  AsyncStorage.setItem(KEY, JSON.stringify(p)).catch(() => undefined);
}

/** Esquece o perfil em memória (ex.: depois de apagar a conta). */
export function resetMyProfile() {
  loadedFor = undefined;
  emit(EMPTY);
}

/** Perfil guardado no telemóvel e, com sessão, no servidor (o servidor ganha). */
export function useMyProfile(userId: string | undefined): MyProfile {
  const [p, setP] = useState(current);
  useEffect(() => {
    listeners.add(setP);
    if (loadedFor !== (userId ?? null)) {
      loadedFor = userId ?? null;
      load(userId).catch((e) => console.warn('[perfil] a usar o perfil guardado no telemóvel', e));
    }
    return () => {
      listeners.delete(setP);
    };
  }, [userId]);
  return p;
}

async function load(userId: string | undefined) {
  const local = await AsyncStorage.getItem(KEY);
  if (local) emit({ ...EMPTY, ...JSON.parse(local) });
  if (!supabase || !userId) return;
  const [{ data: prof, error: e1 }, { data: bike, error: e2 }] = await Promise.all([
    supabase.from('profiles').select('display_name, avatar_url').eq('id', userId).maybeSingle(),
    supabase.from('v_my_bike').select('brand, model, year, odometer_km, photo_url').maybeSingle(),
  ]);
  if (e1) throw e1;
  if (e2) throw e2;
  emit({
    displayName: prof?.display_name ?? current.displayName,
    avatarUrl: prof?.avatar_url ?? current.avatarUrl,
    bike: bike
      ? { brand: bike.brand, model: bike.model, year: bike.year, km: bike.odometer_km, photoUrl: bike.photo_url }
      : current.bike,
  });
}

/** Envia uma foto local para perfil/<utilizador>/<nome>.jpg e devolve o URL público. */
async function uploadPhoto(userId: string, localUri: string, mimeType: string, name: 'avatar' | 'mota'): Promise<string> {
  if (!supabase) throw new Error('Sem ligação ao servidor');
  const ext = mimeType.includes('png') ? 'png' : mimeType.includes('webp') ? 'webp' : 'jpg';
  const path = `${userId}/${name}.${ext}`;
  const bytes = await readImageBytes(localUri);
  const { error } = await supabase.storage.from('perfil').upload(path, bytes, { contentType: mimeType, upsert: true });
  if (error) throw error;
  const { data } = supabase.storage.from('perfil').getPublicUrl(path);
  // O "?v=" força o telemóvel a mostrar a foto nova em vez da antiga em cache.
  return `${data.publicUrl}?v=${Date.now()}`;
}

export type ProfileDraft = MyProfile & {
  /** Fotos escolhidas agora (ainda no telemóvel). */
  newAvatar?: { uri: string; mimeType: string } | null;
  newBikePhoto?: { uri: string; mimeType: string } | null;
};

/**
 * Guarda o perfil. Sem sessão fica só no telemóvel (com as fotos locais);
 * com sessão envia as fotos e grava no Supabase.
 */
export async function saveMyProfile(userId: string | undefined, d: ProfileDraft): Promise<'servidor' | 'telemovel'> {
  if (!supabase || !userId) {
    emit({
      displayName: d.displayName.trim(),
      avatarUrl: d.newAvatar?.uri ?? d.avatarUrl,
      bike: d.bike ? { ...d.bike, photoUrl: d.newBikePhoto?.uri ?? d.bike.photoUrl } : null,
    });
    return 'telemovel';
  }
  const avatarUrl = d.newAvatar ? await uploadPhoto(userId, d.newAvatar.uri, d.newAvatar.mimeType, 'avatar') : d.avatarUrl;
  const { error } = await supabase
    .from('profiles')
    .update({ display_name: d.displayName.trim() || null, avatar_url: avatarUrl })
    .eq('id', userId);
  if (error) throw error;

  let bike = d.bike;
  if (bike) {
    const photoUrl = d.newBikePhoto ? await uploadPhoto(userId, d.newBikePhoto.uri, d.newBikePhoto.mimeType, 'mota') : bike.photoUrl;
    const { error: e2 } = await supabase.rpc('save_my_bike', {
      p_brand: bike.brand,
      p_model: bike.model,
      p_year: bike.year,
      p_km: bike.km,
      p_photo_url: photoUrl,
    });
    if (e2) throw e2;
    bike = { ...bike, photoUrl };
  }
  emit({ displayName: d.displayName.trim(), avatarUrl, bike });
  return 'servidor';
}
