import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Platform } from 'react-native';
import type { OfflinePack } from '@maplibre/maplibre-react-native';
import type { PlannedRoute } from '@/domain/types';
import { OFFLINE_RULES, type RoutePack } from '@/services/offline/tilePlan';
import { MAP_STYLE_URL, MAP_USER_AGENT } from './style';

/** Os mapas offline usam o MapLibre nativo: não existem no Expo Go nem na web. */
export const offlineAvailable =
  Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

type MapLibreModule = typeof import('@maplibre/maplibre-react-native');

let configured = false;
async function maplibre(): Promise<MapLibreModule> {
  const mod = await import('@maplibre/maplibre-react-native');
  configureMapRequests(mod);
  return mod;
}

/**
 * O OpenFreeMap pede um User-Agent que identifique a app. Chamado uma vez,
 * antes do primeiro mapa ou descarga.
 */
export function configureMapRequests(mod: Pick<MapLibreModule, 'TransformRequestManager'>) {
  if (configured) return;
  configured = true;
  try {
    mod.TransformRequestManager.addHeader({
      id: 'apexride-user-agent',
      name: 'User-Agent',
      value: MAP_USER_AGENT,
      match: 'tiles\\.openfreemap\\.org',
    });
  } catch (e) {
    configured = false;
    console.warn('[mapa] não foi possível definir o User-Agent', e);
  }
}

/** Chave estável da rota (o id do Valhalla muda a cada cálculo). */
export function routeOfflineKey(route: PlannedRoute): string {
  const a = route.geometry[0];
  const b = route.geometry[route.geometry.length - 1];
  const r = (n: number) => n.toFixed(3);
  return `rota:${r(a[0])},${r(a[1])}:${r(b[0])},${r(b[1])}:${Math.round(route.distanceKm)}`;
}

export type PackMeta = {
  routeKey: string;
  routeName: string;
  part: number;
  total: number;
};

export type SavedPack = PackMeta & {
  id: string;
  percentage: number;
  complete: boolean;
  sizeMb: number;
};

function metaOf(pack: OfflinePack): PackMeta | null {
  const m = pack.metadata as Partial<PackMeta>;
  return typeof m?.routeKey === 'string' && typeof m.part === 'number' ? (m as PackMeta) : null;
}

async function describe(pack: OfflinePack): Promise<SavedPack | null> {
  const meta = metaOf(pack);
  if (!meta) return null;
  const st = await pack.status();
  return {
    ...meta,
    id: pack.id,
    percentage: st.percentage,
    complete: st.state === 'complete' || st.percentage >= 100,
    sizeMb: Math.round((st.completedResourceSize / (1024 * 1024)) * 10) / 10,
  };
}

/** Todas as partes guardadas no dispositivo (de todas as rotas). */
export async function listSavedPacks(): Promise<SavedPack[]> {
  if (!offlineAvailable) return [];
  const { OfflineManager } = await maplibre();
  const packs = await OfflineManager.getPacks();
  const out = await Promise.all(packs.map(describe));
  return out.filter((p): p is SavedPack => p !== null).sort((a, b) => a.routeName.localeCompare(b.routeName) || a.part - b.part);
}

export async function deleteSavedPack(id: string): Promise<void> {
  if (!offlineAvailable) return;
  const { OfflineManager } = await maplibre();
  await OfflineManager.deletePack(id);
}

export async function deleteRoutePacks(routeKey: string): Promise<void> {
  if (!offlineAvailable) return;
  const { OfflineManager } = await maplibre();
  const packs = await OfflineManager.getPacks();
  for (const p of packs) {
    if (metaOf(p)?.routeKey === routeKey) await OfflineManager.deletePack(p.id);
  }
}

export type DownloadEvents = {
  onProgress: (pct: number, sizeMb: number) => void;
  onDone: () => void;
  onError: (message: string) => void;
};

/**
 * Descarrega UMA parte do corredor da rota. Cada parte tem de ser iniciada pelo
 * utilizador (regra do OpenFreeMap) e fica dentro de 3000 tiles / 50 MB: se passar
 * dos 50 MB, a descarga é parada.
 */
export async function downloadRoutePack(
  meta: PackMeta,
  pack: RoutePack,
  minZoom: number,
  maxZoom: number,
  events: DownloadEvents,
): Promise<void> {
  if (!offlineAvailable) throw new Error('Mapas offline só na app instalada (development build).');
  if (pack.tileCount > OFFLINE_RULES.maxTilesPerPack) throw new Error('Esta parte excede o limite de tiles.');
  const { OfflineManager } = await maplibre();
  const maxBytes = OFFLINE_RULES.maxMbPerPack * 1024 * 1024;
  let finished = false;

  await OfflineManager.createPack(
    { mapStyle: MAP_STYLE_URL, bounds: pack.bounds, minZoom, maxZoom, metadata: meta },
    (created, status) => {
      if (finished) return;
      const sizeMb = status.completedResourceSize / (1024 * 1024);
      if (status.completedResourceSize > maxBytes && status.state !== 'complete') {
        finished = true;
        created.pause().catch(() => undefined);
        events.onError(`Parte acima de ${OFFLINE_RULES.maxMbPerPack} MB: descarga parada.`);
        return;
      }
      events.onProgress(status.percentage, Math.round(sizeMb * 10) / 10);
      if (status.state === 'complete' || status.percentage >= 100) {
        finished = true;
        events.onDone();
      }
    },
    (_p, err) => {
      if (finished) return;
      finished = true;
      events.onError(err.message);
    },
  );
}
