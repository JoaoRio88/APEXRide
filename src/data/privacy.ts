/**
 * Política de privacidade (texto mostrado na app). Ao mudar o texto de forma
 * relevante, atualizar PRIVACY_VERSION: a app volta a pedir a aceitação.
 */
export const PRIVACY_VERSION = '2026-12-12';
export const PRIVACY_CONTACT = 'apexride.app2026@gmail.com';

export type PrivacySection = { title: string; body: string[] };

export const privacySections: PrivacySection[] = [
  {
    title: 'Quem somos',
    body: [
      `A APEXRide é uma app em fase de testes, de uso pessoal e gratuito. Responsável pelos dados: a equipa APEXRide (${PRIVACY_CONTACT}).`,
    ],
  },
  {
    title: 'Que dados guardamos',
    body: [
      'Conta: o teu email (para entrares com um link, sem palavra-passe).',
      'Perfil: nome, foto, mota (marca, modelo, ano, km) e foto da mota. As fotos ficam acessíveis a quem tiver o link.',
      'Voltas gravadas: o traçado GPS, distância e duração. Os primeiros e os últimos 500 m nunca são guardados no servidor.',
      'Viagens: rota planeada, etapas e a hora de chegada a cada etapa, para avisar o teu contacto.',
      'Contacto de confiança: nome e telemóvel de outra pessoa, que só tu vês. São guardados encriptados.',
      'Comunidade: classificações, perguntas e respostas que publicas.',
      'Notificações: o identificador do telemóvel para receberes avisos da app.',
    ],
  },
  {
    title: 'Para que os usamos',
    body: [
      'Só para a app funcionar: entrar, guardar o teu perfil e voltas, mostrar a comunidade e avisar o teu contacto quando chegas ao fim de uma etapa.',
      'Não vendemos dados, não há publicidade nem perfis de marketing.',
      'A localização só é usada enquanto gravas uma volta ou tens uma viagem ativa.',
    ],
  },
  {
    title: 'Quem vê o quê',
    body: [
      'As voltas são privadas por defeito. Só ficam visíveis à comunidade se escolheres "Comunidade".',
      'O teu nome, foto e as voltas públicas são visíveis aos outros motards da app.',
      'O contacto de confiança e as tuas viagens só são visíveis para ti.',
    ],
  },
  {
    title: 'Onde ficam e como os protegemos',
    body: [
      'Os dados ficam no Supabase (base de dados na nuvem), com ligações encriptadas (HTTPS) e discos encriptados.',
      'Regras de acesso na base de dados garantem que cada pessoa só altera o que é seu.',
      'O nome e o telemóvel do contacto de confiança têm uma camada extra de encriptação, com uma chave que a app nunca vê.',
      'Serviços usados: Supabase (dados e contas), Expo (envio das notificações e atualizações da app), MET Norway (meteorologia, sem dados pessoais), OpenFreeMap e OpenStreetMap (mapas e rotas: recebem as coordenadas dos pontos da rota).',
    ],
  },
  {
    title: 'Durante quanto tempo',
    body: [
      'Enquanto tiveres conta. Se apagares a conta, apagamos de imediato o perfil, fotos, motas, voltas (incluindo as públicas), viagens, contactos, perguntas e classificações.',
    ],
  },
  {
    title: 'Os teus direitos',
    body: [
      'Podes ver e corrigir os teus dados na app, apagar voltas, retirar o consentimento dos avisos e apagar a conta em Perfil → Conta → "Apagar a minha conta".',
      `Para outro pedido (por exemplo, uma cópia dos teus dados), escreve para ${PRIVACY_CONTACT}. Também podes apresentar queixa à CNPD (cnpd.pt).`,
    ],
  },
];
