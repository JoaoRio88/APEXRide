/** Regras e textos das mensagens privadas (sem React Native: corre nos testes em Node). */

export const MESSAGE_MAX = 1000;

/** Limpa o texto antes de enviar: tira espaços nas pontas e linhas vazias a mais. Devolve null se ficar vazio. */
export function cleanMessage(body: string): string | null {
  const t = body.replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  if (!t) return null;
  return t.slice(0, MESSAGE_MAX);
}

/** Hora curta para a lista de conversas: "14:05", "ontem", "seg.", "3/12". */
export function messageTime(iso: string, now: Date = new Date()): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diffDays = Math.round((day(now) - day(d)) / 86_400_000);
  if (diffDays <= 0) return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (diffDays === 1) return 'ontem';
  if (diffDays < 7) return ['dom.', 'seg.', 'ter.', 'qua.', 'qui.', 'sex.', 'sáb.'][d.getDay()];
  return d.getFullYear() === now.getFullYear() ? `${d.getDate()}/${d.getMonth() + 1}` : `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

/** Número para o sino: até 9, depois "9+". Zero não mostra nada. */
export function badgeText(n: number): string | null {
  if (!n || n < 0) return null;
  return n > 9 ? '9+' : String(n);
}

/** Traduz os erros do servidor para frases claras. */
export function messageErrorText(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('não aceita mensagens')) return 'Este motard não aceita mensagens privadas.';
  if (m.includes('muitas mensagens')) return 'Estás a enviar muitas mensagens seguidas. Espera um pouco.';
  if (m.includes('muitas conversas')) return 'Já começaste muitas conversas hoje. Tenta amanhã.';
  if (m.includes('demasiado longa')) return `A mensagem é demasiado longa (máx. ${MESSAGE_MAX} caracteres).`;
  if (m.includes('sessão')) return 'Entra na tua conta para enviar mensagens.';
  if (m.includes('could not find the function') || m.includes('does not exist')) return 'O servidor ainda não tem as mensagens ativas.';
  return message;
}

/** Normaliza um @utilizador escrito à mão ("@Rui.GS " → "rui.gs"). */
export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').toLowerCase();
}
