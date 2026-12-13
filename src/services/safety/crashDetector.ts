/**
 * Deteção de queda a partir do acelerómetro (valores em g).
 *
 * 1. Impacto: a aceleração total passa de IMPACT_G (pancada forte, não um buraco).
 * 2. Depois, o telemóvel tem de ficar parado: durante STILL_MS seguidos a aceleração
 *    fica perto de 1 g (só a gravidade) e quase sem variação.
 * 3. Se voltar a haver movimento normal (a mota continua a andar) dentro de
 *    WINDOW_MS, foi um falso alarme e o detetor volta ao início.
 *
 * Quem usa mostra uma contagem decrescente antes de avisar alguém: há sempre
 * hipótese de cancelar.
 */
export type Sample = { t: number; x: number; y: number; z: number };
export type CrashState = 'vigia' | 'impacto' | 'queda';

export const IMPACT_G = 4;
export const SETTLE_MS = 2000;
export const STILL_MS = 6000;
export const WINDOW_MS = 20000;
const STILL_TOLERANCE_G = 0.12;

export type CrashDetector = {
  push(s: Sample): CrashState;
  reset(): void;
  readonly state: CrashState;
};

export const magnitude = (s: Pick<Sample, 'x' | 'y' | 'z'>) => Math.sqrt(s.x * s.x + s.y * s.y + s.z * s.z);

export function createCrashDetector(opts: { impactG?: number } = {}): CrashDetector {
  const impactG = opts.impactG ?? IMPACT_G;
  let state: CrashState = 'vigia';
  let impactAt = 0;
  let stillSince: number | null = null;

  const reset = () => {
    state = 'vigia';
    impactAt = 0;
    stillSince = null;
  };

  return {
    get state() {
      return state;
    },
    reset,
    push(s) {
      const g = magnitude(s);
      if (state === 'queda') return state;
      if (g >= impactG) {
        // Um novo impacto (ou a continuação do mesmo) recomeça a contagem.
        state = 'impacto';
        impactAt = s.t;
        stillSince = null;
        return state;
      }
      if (state !== 'impacto') return state;
      if (s.t - impactAt > WINDOW_MS) {
        reset();
        return state;
      }
      if (s.t - impactAt < SETTLE_MS) return state;
      const still = Math.abs(g - 1) <= STILL_TOLERANCE_G;
      if (!still) {
        stillSince = null;
        return state;
      }
      if (stillSince === null) stillSince = s.t;
      if (s.t - stillSince >= STILL_MS) state = 'queda';
      return state;
    },
  };
}
