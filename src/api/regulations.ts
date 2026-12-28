import { countryFlags } from '@/data/mock/countries';
import { regulations as mockRegulations } from '@/data/mock/regulations';
import type { CountryCode, CountryRegulation } from '@/domain/types';
import { supabase } from './supabase';
import { useRemoteData } from './useRemoteData';

type Row = {
  id: string;
  country_code: CountryCode;
  country_name: string;
  emergency_number: string;
  kind: 'equipamento' | 'regra';
  level: 'obrigatorio' | 'recomendado';
  title: string;
  detail: string;
  source_url: string;
  last_verified_at: string | null;
  sort_order: number;
};

export async function fetchRegulations(): Promise<CountryRegulation[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('v_country_regulations').select('*').order('sort_order');
  if (error) throw error;
  const rows = (data ?? []) as Row[];
  // Tabela vazia ou ainda com o rascunho antigo (nada verificado): ficam os textos da app.
  if (!rows.some((r) => r.last_verified_at)) return null;
  const byCountry = new Map<CountryCode, CountryRegulation>();
  for (const r of rows) {
    let c = byCountry.get(r.country_code);
    if (!c) {
      c = {
        country: r.country_code,
        name: r.country_name,
        flag: countryFlags[r.country_code] ?? '🏳️',
        emergencyNumber: r.emergency_number,
        items: [],
      };
      byCountry.set(r.country_code, c);
    }
    c.items.push({ id: r.id, kind: r.kind, level: r.level, title: r.title, detail: r.detail, sourceUrl: r.source_url, lastVerified: r.last_verified_at });
  }
  return [...byCountry.values()];
}

export function useRegulations(): CountryRegulation[] {
  return useRemoteData('regulations', mockRegulations, fetchRegulations);
}
