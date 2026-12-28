/**
 * Deteção de queda a partir do acelerómetro (em g), do giroscópio (em rad/s) e
 * da velocidade do GPS (em km/h).
 *
 * Só se decide quando o telemóvel fica parado STILL_MS seguidos depois de uma
 * pancada. Nessa altura há dois caminhos para ser queda:
 *
 * A. Impacto forte (IMPACT_G) com rotação, vindo em andamento.
 * B. Queda lenta: pancada mais fraca (SOFT_IMPACT_G), mas o telemóvel rodou
 *    depressa e ficou deitado em relação à posição em que vinha.
 *
 * A velocidade serve para excluir o telemóvel que cai ao chão com a mota parada
 * e para não contar como "parado" quem ainda vai a andar. Quando falta um sensor
 * ou o GPS, essa condição não se aplica: mais vale um alarme a mais, que se
 * cancela, do que uma queda por detetar.
 *
 * Os limiares são pontos de partida, a afinar com voltas reais. Quem usa mostra
 * uma contagem decrescente antes de avisar alguém.
 */
export type Sample = { t: number; x: number; y: number; z: number };
export type CrashState = 'vigia' | 'impacto' | 'queda';

export const IMPACT_G = 4;
export const SOFT_IMPACT_G = 2.5;
export const SETTLE_MS = 2000;
export const STILL_MS = 6000;
export const WINDOW_MS = 20000;
/** Rotação rápida à volta do impacto (cerca de 115 graus por segundo). */
export const ROTATION_RAD_S = 2;
/** Ângulo entre a posição antes do impacto e a final para contar como "deitado". */
export const TILT_DEG = 45;
/** Caminho A: velocidade mínima e quanto tempo antes do impacto conta. */
export const MOVING_KMH = 20;
export const MOVING_WINDOW_MS = 20000;
/** Caminho B: mais devagar, mas tem de ser mesmo antes (exclui tirar o telemóvel do suporte já parado). */
export const SLOW_MOVING_KMH = 10;
export const SLOW_MOVING_WINDOW_MS = 8000;

const STILL_TOLERANCE_G = 0.12;
/** Uma leitura solta fora da tolerância não recomeça a contagem. */
const STILL_RATIO = 0.9;
/** Acima disto, segundo o GPS, ninguém está parado. */
const STILL_MAX_KMH = 15;
const SPEED_FRESH_MS = 3000;
/** Sem leituras de velocidade neste período antes do impacto, a velocidade é desconhecida. */
const SPEED_KNOWN_MS = 10000;
/** Pancadas seguidas (mota e motard a rebolar) contam como um só impacto. */
const TUMBLE_MS = 5000;
const ROTATION_WINDOW_MS = 1500;
/** A posição "antes" é lida um pouco antes da primeira pancada. */
const BEFORE_MS = 1000;
const GRAVITY_STEP_MS = 500;
const GRAVITY_TAU_MS = 500;
const HISTORY_MS = WINDOW_MS + TUMBLE_MS + MOVING_WINDOW_MS;

type Vec = Pick<Sample, 'x' | 'y' | 'z'>;

export type CrashDetector = {
  push(s: Sample): CrashState;
  pushRotation(s: Sample): void;
  pushSpeed(t: number, kmh: number): void;
  reset(): void;
  readonly state: CrashState;
};

export const magnitude = (s: Vec) => Math.sqrt(s.x * s.x + s.y * s.y + s.z * s.z);

function angleDeg(a: Vec, b: Vec): number {
  const m = magnitude(a) * magnitude(b);
  if (!m) return 0;
  return (Math.acos(Math.max(-1, Math.min(1, (a.x * b.x + a.y * b.y + a.z * b.z) / m))) * 180) / Math.PI;
}

/** Tira do início o que já é mais antigo do que `from`. */
function dropBefore<T extends { t: number }>(list: T[], from: number) {
  let n = 0;
  while (n < list.length && list[n].t < from) n += 1;
  if (n) list.splice(0, n);
}

export function createCrashDetector(): CrashDetector {
  let state: CrashState = 'vigia';
  let hits: { t: number; g: number }[] = [];
  let rotations: { t: number; rate: number }[] = [];
  let speeds: { t: number; kmh: number }[] = [];
  let gravities: Sample[] = [];
  let stills: { t: number; still: boolean }[] = [];
  let gravity: Sample | null = null;
  let hasGyro = false;

  const clearImpact = () => {
    hits = [];
    stills = [];
    state = 'vigia';
  };

  const reset = () => {
    clearImpact();
    rotations = [];
    speeds = [];
    gravities = [];
    gravity = null;
  };

  /** A última pancada com pelo menos `minG` e o início do trambolhão a que pertence. */
  const impact = (minG: number) => {
    const strong = hits.filter((h) => h.g >= minG);
    const last = strong[strong.length - 1];
    if (!last) return null;
    const first = hits.find((h) => h.t >= last.t - TUMBLE_MS)!;
    return { first: first.t, last: last.t };
  };

  const maxSpeed = (from: number, to: number) =>
    speeds.reduce((max, s) => (s.t >= from && s.t <= to ? Math.max(max, s.kmh) : max), 0);

  const isCrash = (): boolean => {
    const evidence = (minG: number) => {
      const hit = impact(minG);
      if (!hit) return null;
      const before = gravities.filter((g) => g.t <= hit.first - BEFORE_MS).pop();
      return {
        ...hit,
        speedKnown: speeds.some((s) => s.t >= hit.first - SPEED_KNOWN_MS && s.t <= hit.last),
        rotated: rotations.some(
          (r) => r.rate >= ROTATION_RAD_S && r.t >= hit.first - ROTATION_WINDOW_MS && r.t <= hit.last + ROTATION_WINDOW_MS,
        ),
        tilted: !!before && !!gravity && angleDeg(before, gravity) >= TILT_DEG,
      };
    };

    const a = evidence(IMPACT_G);
    if (a) {
      const moving = !a.speedKnown || maxSpeed(a.first - MOVING_WINDOW_MS, a.last) >= MOVING_KMH;
      if (moving && (!hasGyro || a.rotated || a.tilted)) return true;
    }
    const b = evidence(SOFT_IMPACT_G);
    return !!b && b.rotated && b.tilted && maxSpeed(b.first - SLOW_MOVING_WINDOW_MS, b.last) >= SLOW_MOVING_KMH;
  };

  return {
    get state() {
      return state;
    },
    reset,
    pushRotation(s) {
      hasGyro = true;
      const rate = magnitude(s);
      // Só interessam as rotações rápidas: evita guardar dezenas de leituras por segundo.
      if (rate < ROTATION_RAD_S) return;
      rotations.push({ t: s.t, rate });
      dropBefore(rotations, s.t - HISTORY_MS);
    },
    pushSpeed(t, kmh) {
      speeds.push({ t, kmh });
      dropBefore(speeds, t - HISTORY_MS);
    },
    push(s) {
      if (state === 'queda') return state;
      const g = magnitude(s);

      // Gravidade: média móvel curta, para saber como o telemóvel está orientado.
      if (!gravity) gravity = { ...s };
      else {
        const k = Math.min(1, Math.max(0, s.t - gravity.t) / GRAVITY_TAU_MS);
        gravity = {
          t: s.t,
          x: gravity.x + (s.x - gravity.x) * k,
          y: gravity.y + (s.y - gravity.y) * k,
          z: gravity.z + (s.z - gravity.z) * k,
        };
      }
      if (!gravities.length || s.t - gravities[gravities.length - 1].t >= GRAVITY_STEP_MS) {
        gravities.push(gravity);
        dropBefore(gravities, s.t - HISTORY_MS);
      }

      dropBefore(hits, s.t - WINDOW_MS - TUMBLE_MS);
      if (g >= SOFT_IMPACT_G) {
        hits.push({ t: s.t, g });
        stills = [];
        state = 'impacto';
        return state;
      }
      if (state !== 'impacto') return state;

      const lastHit = hits[hits.length - 1];
      if (!lastHit || s.t - lastHit.t > WINDOW_MS) {
        clearImpact();
        return state;
      }
      if (s.t - lastHit.t < SETTLE_MS) return state;

      const speed = speeds[speeds.length - 1];
      const riding = !!speed && s.t - speed.t <= SPEED_FRESH_MS && speed.kmh >= STILL_MAX_KMH;
      if (riding) {
        stills = [];
        return state;
      }
      stills.push({ t: s.t, still: Math.abs(g - 1) <= STILL_TOLERANCE_G });
      if (s.t - stills[0].t < STILL_MS) return state;
      dropBefore(stills, s.t - STILL_MS);
      const quiet = stills.filter((x) => x.still).length / stills.length;
      if (quiet >= STILL_RATIO && isCrash()) state = 'queda';
      return state;
    },
  };
}
