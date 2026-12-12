import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Cliente Supabase (null enquanto o projeto não estiver configurado: a app usa dados mock).
 * Só a chave pública "anon" vai para a app; a segurança assenta nas políticas RLS.
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          // Magic link: os tokens chegam no fragmento do deep link (ver api/auth.ts).
          flowType: 'implicit',
        },
      })
    : null;
