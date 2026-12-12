import Constants, { ExecutionEnvironment } from 'expo-constants';
import { ComponentType } from 'react';
import { Platform } from 'react-native';
import { SchematicMap } from './SchematicMap';
import type { ApexMapProps } from './types';

/**
 * O MapLibre é um módulo nativo: no Expo Go e na web usamos o mapa esquemático,
 * para que a equipa consiga iterar na UI sem development build.
 */
const canUseNative = Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

let NativeMap: ComponentType<ApexMapProps> | null = null;
if (canUseNative) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    NativeMap = require('./NativeMap').default;
  } catch {
    NativeMap = null;
  }
}

export function ApexMap(props: ApexMapProps) {
  return NativeMap ? <NativeMap {...props} /> : <SchematicMap {...props} />;
}

export type { ApexMapProps, MapLine, MapPoint } from './types';
