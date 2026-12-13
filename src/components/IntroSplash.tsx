import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors } from '@/theme';

/** Fundo igual ao do ecrã de arranque nativo (splash-icon), para não haver salto. */
const BG = '#13171A';
const W = 168;
const H = Math.round((W * 541) / 402);
/** Linha onde o logótipo foi cortado em "pino" (cima) e "estrada" (baixo). */
const CUT = Math.round(H * 0.47);
const native = Platform.OS !== 'web';

/**
 * Animação de entrada: a estrada desenha-se de baixo para cima, o pino com a
 * capacete cai no lugar, um brilho laranja pulsa e aparece o nome. ~2,3 s; um toque salta.
 * Com "reduzir movimento" ativo mostra só o logótipo e desvanece.
 */
export function IntroSplash() {
  const [done, setDone] = useState(false);
  const road = useRef(new Animated.Value(0)).current; // 0 → 1: revela a estrada
  const pin = useRef(new Animated.Value(0)).current; // 0 → 1: queda do pino
  const glow = useRef(new Animated.Value(0)).current; // 0 → 1: pulso
  const word = useRef(new Animated.Value(0)).current; // 0 → 1: nome
  const out = useRef(new Animated.Value(1)).current; // 1 → 0: sai
  const anim = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        const t = (v: Animated.Value, toValue: number, duration: number, easing = Easing.out(Easing.cubic)) =>
          Animated.timing(v, { toValue, duration, easing, useNativeDriver: native });
        if (reduce) {
          road.setValue(1);
          pin.setValue(1);
          word.setValue(1);
          anim.current = Animated.sequence([Animated.delay(700), t(out, 0, 250)]);
        } else {
          anim.current = Animated.sequence([
            t(road, 1, 850, Easing.inOut(Easing.cubic)),
            Animated.parallel([
              Animated.spring(pin, { toValue: 1, friction: 5, tension: 70, useNativeDriver: native }),
              Animated.sequence([Animated.delay(180), t(glow, 1, 700)]),
              Animated.sequence([Animated.delay(250), t(word, 1, 450)]),
            ]),
            Animated.delay(550),
            t(out, 0, 320, Easing.in(Easing.quad)),
          ]);
        }
        anim.current.start(({ finished }) => finished && setDone(true));
      });
    return () => {
      cancelled = true;
      anim.current?.stop();
    };
  }, [road, pin, glow, word, out]);

  const skip = () => {
    anim.current?.stop();
    Animated.timing(out, { toValue: 0, duration: 180, useNativeDriver: native }).start(() => setDone(true));
  };

  if (done) return null;

  return (
    <Animated.View style={[styles.root, { opacity: out }]} accessibilityLabel="APEXRide" accessibilityRole="image">
      <Pressable style={styles.center} onPress={skip} accessibilityLabel="Saltar animação de entrada">
        <View style={{ width: W, height: H }}>
          {/* brilho laranja que pulsa quando o pino assenta */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.glow,
              {
                opacity: glow.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.75, 0.35] }),
                transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.25] }) }],
              },
            ]}
          />

          {/* estrada: revelada por uma "cortina" que sobe */}
          <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
            <Image source={require('../../assets/intro-road.png')} style={StyleSheet.absoluteFill} contentFit="contain" />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.curtain,
                { transform: [{ translateY: road.interpolate({ inputRange: [0, 1], outputRange: [0, -(H * 1.4)] }) }] },
              ]}
            />
          </View>

          {/* pino com o capacete: cai e ressalta */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                opacity: pin.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
                transform: [
                  { translateY: pin.interpolate({ inputRange: [0, 1], outputRange: [-CUT * 0.9, 0] }) },
                  { scale: pin.interpolate({ inputRange: [0, 1], outputRange: [1.15, 1] }) },
                ],
              },
            ]}
          >
            <Image source={require('../../assets/intro-pin.png')} style={StyleSheet.absoluteFill} contentFit="contain" />
          </Animated.View>
        </View>

        <Animated.View
          style={{
            alignItems: 'center',
            opacity: word,
            transform: [{ translateY: word.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
          }}
        >
          <AppText style={styles.word}>
            <AppText style={[styles.word, { color: colors.primary }]}>APEX</AppText>Ride
          </AppText>
          <AppText variant="label" color="textSecondary" style={styles.tagline}>
            Rotas, etapas e chegada em segurança
          </AppText>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: BG, zIndex: 100 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 28 },
  glow: {
    position: 'absolute',
    left: -W * 0.35,
    top: -W * 0.25,
    width: W * 1.7,
    height: W * 1.7,
    borderRadius: W,
    backgroundImage: 'radial-gradient(circle, rgba(255,94,26,0.55) 0%, rgba(255,94,26,0.12) 45%, rgba(255,94,26,0) 70%)',
  },
  curtain: {
    position: 'absolute',
    left: -4,
    right: -4,
    top: 0,
    height: H * 1.4,
    // parte de baixo esbatida: a estrada "acende" em vez de aparecer cortada
    backgroundImage: `linear-gradient(180deg, ${BG} 0%, ${BG} 72%, rgba(19,23,26,0) 100%)`,
  },
  word: { fontSize: 40, lineHeight: 46, fontWeight: '800', color: colors.text, letterSpacing: -0.5 },
  tagline: { marginTop: 4 },
});
