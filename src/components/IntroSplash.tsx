import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors } from '@/theme';

/** Fundo igual ao do ecrã de arranque nativo (splash-icon), para não haver salto. */
const BG = '#13171A';
const W = 168;
const H = Math.round((W * 590) / 438);
/** Distância de onde o capacete começa a cair (acima do lugar dele no pino). */
const DROP = Math.round(H * 0.55);
const native = Platform.OS !== 'web';

/**
 * Animação de entrada: o logótipo sem o capacete (pino e estrada) desenha-se de
 * baixo para cima, depois o capacete cai, encaixa no lugar dele dentro do pino,
 * um brilho laranja pulsa e aparece o nome. ~2,4 s; um toque salta.
 * As duas imagens (intro-base e intro-helmet) têm o mesmo enquadramento, por isso
 * sobrepostas dão o logótipo completo.
 * Com "reduzir movimento" ativo mostra só o logótipo e desvanece.
 */
export function IntroSplash() {
  const [done, setDone] = useState(false);
  const road = useRef(new Animated.Value(0)).current; // 0 → 1: revela o logótipo sem capacete
  const helmet = useRef(new Animated.Value(0)).current; // 0 → 1: queda do capacete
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
          helmet.setValue(1);
          word.setValue(1);
          anim.current = Animated.sequence([Animated.delay(700), t(out, 0, 250)]);
        } else {
          anim.current = Animated.sequence([
            t(road, 1, 850, Easing.inOut(Easing.cubic)),
            Animated.delay(120),
            Animated.parallel([
              Animated.spring(helmet, { toValue: 1, friction: 6, tension: 60, useNativeDriver: native }),
              Animated.sequence([Animated.delay(260), t(glow, 1, 700)]),
              Animated.sequence([Animated.delay(330), t(word, 1, 450)]),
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
  }, [road, helmet, glow, word, out]);

  const skip = () => {
    anim.current?.stop();
    Animated.timing(out, { toValue: 0, duration: 180, useNativeDriver: native }).start(() => setDone(true));
  };

  if (done) return null;

  return (
    <Animated.View style={[styles.root, { opacity: out }]} accessibilityLabel="APEXRide" accessibilityRole="image">
      <Pressable style={styles.center} onPress={skip} accessibilityLabel="Saltar animação de entrada">
        <View style={{ width: W, height: H }}>
          {/* brilho laranja que pulsa quando o capacete encaixa */}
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

          {/* pino e estrada, sem o capacete: revelados por uma "cortina" que sobe */}
          <View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
            <Image source={require('../../assets/intro-base.png')} style={StyleSheet.absoluteFill} contentFit="contain" />
            <Animated.View
              pointerEvents="none"
              style={[
                styles.curtain,
                { transform: [{ translateY: road.interpolate({ inputRange: [0, 1], outputRange: [0, -(H * 1.4)] }) }] },
              ]}
            />
          </View>

          {/* capacete: cai de cima, ressalta e fica no lugar dele dentro do pino */}
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              {
                // roda à volta do próprio capacete (não do centro da imagem)
                transformOrigin: '52% 28%',
                opacity: helmet.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 1], extrapolate: 'clamp' }),
                transform: [
                  { translateY: helmet.interpolate({ inputRange: [0, 1], outputRange: [-DROP, 0] }) },
                  { rotate: helmet.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '0deg'] }) },
                ],
              },
            ]}
          >
            <Image source={require('../../assets/intro-helmet.png')} style={StyleSheet.absoluteFill} contentFit="contain" />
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
