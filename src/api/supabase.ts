import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Valores públicos por defeito (URL e chave "publishable"), para que o APK e as
// atualizações automáticas funcionem sem ficheiros .env. A segurança está nas RLS.
const url = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://qmlnexjpxggicfurvhcq.supabase.co';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'sb_publishable_WusOoSipm2ulco0VVWxX7w_LF2EOfDi';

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
