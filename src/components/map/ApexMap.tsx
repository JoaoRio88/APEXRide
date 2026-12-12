import Constants, { ExecutionEnvironment } from 'expo-constants';
import { ComponentType, useState } from 'react';
import { Modal, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import { SchematicMap } from './SchematicMap';
import type { ApexMapProps, NativeMapProps } from './types';

/**
 * O MapLibre é um módulo nativo: no Expo Go e na web usamos o mapa esquemático,
 * para que a equipa consiga iterar na UI sem development build.
 */
const canUseNative = Platform.OS !== 'web' && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;

let NativeMap: ComponentType<NativeMapProps> | null = null;
if (canUseNative) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    NativeMap = require('./NativeMap').default;
  } catch (e) {
    console.warn('[mapa] MapLibre indisponível, a usar o mapa esquemático', e);
    NativeMap = null;
  }
}

/** Indica se o mapa real (com zoom) está ativo nesta instalação. */
export const nativeMapAvailable = !!NativeMap;

export function ApexMap(props: ApexMapProps) {
  const [expanded, setExpanded] = useState(false);
  if (!NativeMap) return <SchematicMap {...props} />;
  const Native = NativeMap;
  return (
    <>
      <Native {...props} onExpand={() => setExpanded(true)} />
      {expanded ? (
        <Modal visible animationType="slide" onRequestClose={() => setExpanded(false)} statusBarTranslucent>
          <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }} edges={['bottom']}>
            <Native {...props} fullscreen onClose={() => setExpanded(false)} />
          </SafeAreaView>
        </Modal>
      ) : null}
    </>
  );
}

export type { ApexMapProps, MapLine, MapPoint } from './types';
