import { useEffect, useState } from 'react';
import { Switch, View } from 'react-native';
import { AppText, GloveButton } from '@/components/ui';
import { crashDetectionEnabled, setCrashDetectionEnabled, simulateCrash } from '@/state/crashWatch';
import { colors, spacing, touch } from '@/theme';

/** Preferências da deteção de queda (no Perfil, dentro de "Segurança"). */
export function CrashSettings() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    crashDetectionEnabled().then(setOn);
  }, []);
  return (
    <>
      <AppText color="textSecondary">
        Durante uma viagem ou a gravar uma volta, a app vigia o acelerómetro. Se houver um impacto forte e o telemóvel ficar
        parado, mostra 30 segundos para dizeres "Estou bem". Se não responderes, avisa o teu contacto de confiança com a
        localização.
      </AppText>
      <AppText variant="caption" color="warning">
        Só funciona com a app aberta no ecrã (por exemplo, no suporte do guiador). Com o ecrã bloqueado ou noutra app, o
        Android desliga o acelerómetro. O aviso automático só chega se o contacto tiver a APEXRide ligada; senão, o botão do
        WhatsApp e o 112 ficam à mão.
      </AppText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: touch.glove }}>
        <AppText variant="bodyStrong" style={{ flex: 1 }}>
          Deteção de queda
        </AppText>
        <Switch
          value={on}
          onValueChange={(v) => {
            setOn(v);
            setCrashDetectionEnabled(v);
          }}
          trackColor={{ true: colors.success, false: colors.surfaceRaised }}
          thumbColor="#FFFFFF"
          style={{ transform: [{ scale: 1.3 }] }}
          accessibilityLabel="Deteção de queda"
        />
      </View>
      <GloveButton label="Experimentar o alerta" icon="play-circle-outline" variant="secondary" onPress={simulateCrash} />
    </>
  );
}
