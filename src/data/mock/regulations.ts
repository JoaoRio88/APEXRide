import type { CountryRegulation } from '../../domain/types';

/**
 * Regulamentação e equipamento para motociclistas por país.
 *
 * ATENÇÃO: conteúdo de rascunho para o MVP. Antes de publicar, cada item tem de ser
 * validado contra a fonte oficial (sourceUrl) e a data lastVerified atualizada.
 * Em produção estes dados vivem na tabela `country_regulations` do Supabase e são
 * sincronizados para uso offline.
 */
export const regulations: CountryRegulation[] = [
  {
    country: 'PT',
    name: 'Portugal',
    flag: '🇵🇹',
    emergencyNumber: '112',
    lastVerified: 'rascunho — validar',
    sourceUrl: 'https://www.ansr.pt',
    items: [
      { id: 'pt-helmet', kind: 'equipamento', level: 'obrigatorio', title: 'Capacete homologado', detail: 'Condutor e passageiro, devidamente apertado.' },
      { id: 'pt-lights', kind: 'regra', level: 'obrigatorio', title: 'Médios sempre ligados', detail: 'Motociclos circulam com luz de cruzamento acesa, de dia e de noite.' },
      { id: 'pt-alcohol', kind: 'regra', level: 'obrigatorio', title: 'Álcool: 0,5 g/l', detail: '0,2 g/l para carta com menos de 3 anos e condutores profissionais.' },
      { id: 'pt-tolls', kind: 'regra', level: 'recomendado', title: 'Portagens eletrónicas', detail: 'Algumas autoestradas só têm cobrança eletrónica: matrículas estrangeiras devem registar-se antes de entrar.' },
      { id: 'pt-gloves', kind: 'equipamento', level: 'recomendado', title: 'Luvas certificadas CE', detail: 'Não exigidas por lei, mas fortemente recomendadas.' },
      { id: 'pt-vest', kind: 'equipamento', level: 'recomendado', title: 'Colete refletor', detail: 'Útil numa paragem na berma.' },
    ],
  },
  {
    country: 'ES',
    name: 'Espanha',
    flag: '🇪🇸',
    emergencyNumber: '112',
    lastVerified: 'rascunho — validar',
    sourceUrl: 'https://www.dgt.es',
    items: [
      { id: 'es-helmet', kind: 'equipamento', level: 'obrigatorio', title: 'Capacete homologado', detail: 'Condutor e passageiro.' },
      { id: 'es-lights', kind: 'regra', level: 'obrigatorio', title: 'Luz de cruzamento acesa', detail: 'Obrigatória para motociclos em qualquer via, de dia e de noite.' },
      { id: 'es-alcohol', kind: 'regra', level: 'obrigatorio', title: 'Álcool: 0,5 g/l (0,25 mg/l ar)', detail: '0,3 g/l para condutores noveis e profissionais.' },
      { id: 'es-vest', kind: 'equipamento', level: 'recomendado', title: 'Colete refletor', detail: 'Usar ao sair da mota numa via interurbana com pouca visibilidade.' },
      { id: 'es-v16', kind: 'equipamento', level: 'recomendado', title: 'Luz V16', detail: 'Obrigatória para automóveis; nas motas é recomendada para sinalizar uma avaria.' },
      { id: 'es-gloves', kind: 'equipamento', level: 'recomendado', title: 'Luvas certificadas CE', detail: 'Recomendadas; não exigidas por lei.' },
    ],
  },
  {
    country: 'FR',
    name: 'França',
    flag: '🇫🇷',
    emergencyNumber: '112',
    lastVerified: 'rascunho — validar',
    sourceUrl: 'https://www.securite-routiere.gouv.fr',
    items: [
      { id: 'fr-gloves', kind: 'equipamento', level: 'obrigatorio', title: 'Luvas certificadas CE', detail: 'Obrigatórias para condutor e passageiro.' },
      { id: 'fr-helmet-stickers', kind: 'equipamento', level: 'obrigatorio', title: 'Autocolantes refletores no capacete', detail: 'Quatro autocolantes retrorrefletores (frente, trás e lados).' },
      { id: 'fr-vest', kind: 'equipamento', level: 'obrigatorio', title: 'Colete refletor a bordo', detail: 'Tem de ir na mota e ser vestido em caso de paragem de emergência.' },
      { id: 'fr-radar', kind: 'regra', level: 'obrigatorio', title: 'Detetores de radar proibidos', detail: 'Inclui avisos de radares fixos no GPS: desativar antes de entrar.' },
      { id: 'fr-earphones', kind: 'regra', level: 'obrigatorio', title: 'Sem auriculares', detail: 'Proibidos auriculares e headsets; intercomunicadores integrados no capacete são tolerados.' },
      { id: 'fr-critair', kind: 'regra', level: 'obrigatorio', title: 'Vinheta Crit’Air nas ZFE', detail: 'Necessária para circular em zonas de baixas emissões de várias cidades.' },
      { id: 'fr-alcohol', kind: 'regra', level: 'obrigatorio', title: 'Álcool: 0,5 g/l', detail: '0,2 g/l para carta probatória.' },
    ],
  },
  {
    country: 'AD',
    name: 'Andorra',
    flag: '🇦🇩',
    emergencyNumber: '112',
    lastVerified: 'rascunho — validar',
    sourceUrl: 'https://www.govern.ad',
    items: [
      { id: 'ad-helmet', kind: 'equipamento', level: 'obrigatorio', title: 'Capacete homologado', detail: 'Condutor e passageiro.' },
      { id: 'ad-customs', kind: 'regra', level: 'obrigatorio', title: 'Alfândega à saída', detail: 'Andorra está fora da UE: limites de tabaco, álcool e combustível extra no regresso.' },
      { id: 'ad-vest', kind: 'equipamento', level: 'recomendado', title: 'Colete refletor', detail: 'Recomendado nas estradas de montanha.' },
    ],
  },
];

export const regulationFor = (country: CountryRegulation['country']) =>
  regulations.find((r) => r.country === country);
