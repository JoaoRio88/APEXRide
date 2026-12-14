import type { CountryCode, LngLat, Place } from '../../domain/types';

/**
 * Pesquisa de moradas, ruas e locais com o Photon (OpenStreetMap, gratuito e sem chave).
 * Feito para pesquisa enquanto se escreve. Ref.: https://photon.komoot.io
 */
export const PHOTON_URL = 'https://photon.komoot.io/api/';

/** Península Ibérica, França e Andorra (os países que a app conhece). */
const BBOX = '-10.0,35.9,8.3,51.2';
const COUNTRIES: CountryCode[] = ['PT', 'ES', 'FR', 'AD'];

export type PlaceKind = 'morada' | 'rua' | 'local' | 'localidade' | 'regiao';
export type FoundPlace = Place & { kind: PlaceKind };

export function buildPhotonUrl(query: string, near?: LngLat, limit = 8): string {
  const p = new URLSearchParams({ q: query.trim(), limit: String(limit), bbox: BBOX });
  if (near) {
    p.set('lon', near[0].toFixed(4));
    p.set('lat', near[1].toFixed(4));
  }
  return `${PHOTON_URL}?${p.toString()}`;
}

type PhotonProps = {
  osm_id?: number;
  osm_type?: string;
  osm_key?: string;
  osm_value?: string;
  type?: string;
  name?: string;
  street?: string;
  housenumber?: string;
  postcode?: string;
  city?: string;
  district?: string;
  locality?: string;
  county?: string;
  state?: string;
  countrycode?: string;
};
type PhotonFeature = { geometry?: { type?: string; coordinates?: number[] }; properties?: PhotonProps };

function kindOf(p: PhotonProps): PlaceKind {
  if (p.type === 'house' && !p.name) return 'morada';
  if (p.type === 'street' || p.osm_key === 'highway') return 'rua';
  if (p.type === 'city' || p.type === 'district' || p.type === 'locality' || p.osm_key === 'place') return 'localidade';
  if (p.type === 'county' || p.type === 'state' || p.type === 'country') return 'regiao';
  return 'local';
}

const uniq = (xs: (string | undefined)[]) => {
  const out: string[] = [];
  for (const x of xs) if (x && !out.some((o) => o.toLowerCase() === x.toLowerCase())) out.push(x);
  return out;
};

/** Converte a resposta GeoJSON do Photon em lugares para o planeador. */
export function parsePhoton(json: unknown): FoundPlace[] {
  const features = ((json as { features?: PhotonFeature[] })?.features ?? []) as PhotonFeature[];
  const out: FoundPlace[] = [];
  for (const f of features) {
    const p = f.properties ?? {};
    const c = f.geometry?.coordinates;
    const country = (p.countrycode ?? '').toUpperCase() as CountryCode;
    if (!c || c.length < 2 || !COUNTRIES.includes(country)) continue;
    const kind = kindOf(p);
    const streetLine = uniq([p.street, p.housenumber]).join(' ');
    const name = p.name || streetLine || p.city || '';
    if (!name) continue;
    const town = p.city || p.locality || p.district;
    const region = uniq([
      p.name && streetLine && kind !== 'rua' ? streetLine : undefined,
      p.postcode && town ? `${p.postcode} ${town}` : town,
      p.state && p.state.toLowerCase() !== (town ?? '').toLowerCase() ? p.state : undefined,
    ])
      .filter((x) => x.toLowerCase() !== name.toLowerCase())
      .join(', ');
    const id = `osm:${p.osm_type ?? ''}${p.osm_id ?? `${c[0]},${c[1]}`}`;
    if (out.some((o) => o.id === id || (o.name === name && o.region === region))) continue;
    out.push({ id, name, region, country, coord: [c[0], c[1]], kind });
  }
  return out;
}

/** Pede ao Photon. Lança erro sem rede; quem chama mostra só os resultados locais. */
export async function searchPhoton(query: string, opts: { near?: LngLat; signal?: AbortSignal } = {}): Promise<FoundPlace[]> {
  const res = await fetch(buildPhotonUrl(query, opts.near), {
    signal: opts.signal,
    headers: { Accept: 'application/json', 'User-Agent': 'APEXRide/1.0 (app de rotas de mota)' },
  });
  if (!res.ok) throw new Error(`Photon ${res.status}`);
  return parsePhoton(await res.json());
}

export const PHOTON_REVERSE_URL = 'https://photon.komoot.io/reverse';

export function buildPhotonReverseUrl(p: LngLat): string {
  return `${PHOTON_REVERSE_URL}?lon=${p[0].toFixed(5)}&lat=${p[1].toFixed(5)}&limit=1`;
}

/** Ponto tocado no mapa sem morada conhecida (sem rede ou no meio do monte). */
export function pointPlace(p: LngLat, country: CountryCode, name = 'Ponto no mapa'): Place {
  return { id: `ponto:${p[0].toFixed(5)},${p[1].toFixed(5)}`, name, region: `${p[1].toFixed(4)}, ${p[0].toFixed(4)}`, country, coord: p };
}

/**
 * Nome do sítio onde o motard tocou no mapa (rua, local ou localidade). O ponto
 * fica sempre onde tocou: o nome é só para a lista de paragens.
 */
export async function reversePhoton(p: LngLat, country: CountryCode, signal?: AbortSignal): Promise<Place> {
  try {
    const res = await fetch(buildPhotonReverseUrl(p), {
      signal,
      headers: { Accept: 'application/json', 'User-Agent': 'APEXRide/1.0 (app de rotas de mota)' },
    });
    if (!res.ok) throw new Error(`Photon ${res.status}`);
    const found = parsePhoton(await res.json())[0];
    if (!found) return pointPlace(p, country);
    return { ...pointPlace(p, found.country, found.name), region: found.region || pointPlace(p, country).region };
  } catch {
    return pointPlace(p, country);
  }
}
