import { createContext, ReactNode, useContext, useMemo, useReducer } from 'react';
import type { Place, PlannedRoute, RoadPreferences, Waypoint } from '@/domain/types';
import { DEFAULT_ARRIVAL_TEMPLATE, TrustedContact } from '@/services/safety/stageArrival';

/**
 * Estado global leve do MVP (planeador + contacto de confiança).
 * Quando ligarmos o Supabase, a persistência passa para lá (com cache offline).
 */
type State = {
  waypoints: Waypoint[];
  prefs: RoadPreferences;
  route: PlannedRoute | null;
  contact: TrustedContact | null;
  notifyPerStage: boolean;
  /** Tempo que o motard disse ter (ida e volta incluídas), quando a volta veio do "Tomar café". */
  timeBudgetMin: number | null;
};

type Action =
  | { type: 'addWaypoint'; place: Place }
  | { type: 'removeWaypoint'; key: string }
  | { type: 'moveWaypoint'; key: string; dir: -1 | 1 }
  | { type: 'setWaypoints'; places: Place[]; budgetMin?: number }
  | { type: 'clear' }
  | { type: 'setPref'; key: keyof RoadPreferences; value: boolean }
  | { type: 'setRoute'; route: PlannedRoute | null }
  | { type: 'setContact'; contact: TrustedContact | null }
  | { type: 'setNotifyPerStage'; value: boolean };

let seq = 0;
const wp = (place: Place): Waypoint => ({ key: `${place.id}-${++seq}`, place });

const initial: State = {
  waypoints: [],
  prefs: { avoidMotorways: true, avoidTolls: true, preferCurvy: true },
  route: null,
  contact: {
    name: '',
    phone: '',
    template: DEFAULT_ARRIVAL_TEMPLATE,
    consentGiven: false,
  },
  notifyPerStage: true,
  timeBudgetMin: null,
};

function reducer(state: State, a: Action): State {
  switch (a.type) {
    case 'addWaypoint': {
      const last = state.waypoints[state.waypoints.length - 1];
      if (last?.place.id === a.place.id) return state;
      return { ...state, waypoints: [...state.waypoints, wp(a.place)], route: null };
    }
    case 'removeWaypoint':
      return { ...state, waypoints: state.waypoints.filter((w) => w.key !== a.key), route: null };
    case 'moveWaypoint': {
      const i = state.waypoints.findIndex((w) => w.key === a.key);
      const j = i + a.dir;
      if (i < 0 || j < 0 || j >= state.waypoints.length) return state;
      const next = [...state.waypoints];
      [next[i], next[j]] = [next[j], next[i]];
      return { ...state, waypoints: next, route: null };
    }
    case 'setWaypoints':
      return { ...state, waypoints: a.places.map(wp), route: null, timeBudgetMin: a.budgetMin ?? null };
    case 'clear':
      return { ...state, waypoints: [], route: null, timeBudgetMin: null };
    case 'setPref':
      return { ...state, prefs: { ...state.prefs, [a.key]: a.value }, route: null };
    case 'setRoute':
      return { ...state, route: a.route };
    case 'setContact':
      return { ...state, contact: a.contact };
    case 'setNotifyPerStage':
      return { ...state, notifyPerStage: a.value };
  }
}

const Ctx = createContext<{ state: State; dispatch: React.Dispatch<Action> } | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initial);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppState() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppState fora do AppStateProvider');
  return v;
}
