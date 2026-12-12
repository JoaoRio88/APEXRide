/** Lê os parâmetros do fragmento (#…) e da query (?…) de um URL. */
export function authParamsFromUrl(url: string): Record<string, string> {
  const out: Record<string, string> = {};
  const parts = [url.split('#')[1], url.split('#')[0].split('?')[1]].filter(Boolean) as string[];
  for (const part of parts) {
    for (const kv of part.split('&')) {
      const [k, v = ''] = kv.split('=');
      if (k) out[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
    }
  }
  return out;
}
