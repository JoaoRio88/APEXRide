/** Coordenadas na ordem GeoJSON: [longitude, latitude]. */
export type LngLat = [number, number];

/** ISO 3166-1 alpha-2. */
export type CountryCode = 'PT' | 'ES' | 'FR' | 'AD';

export type Place = {
  id: string;
  name: string;
  region: string;
  country: CountryCode;
  coord: LngLat;
};

export type PoiCategory = 'miradouro' | 'cafe_motard' | 'combustivel' | 'turistico' | 'oficina';

export type Poi = {
  id: string;
  name: string;
  category: PoiCategory;
  coord: LngLat;
  country: CountryCode;
  description?: string;
  /** Para oficinas: marcas assistidas (Fase 2). */
  brands?: string[];
};

export type RoadPreferences = {
  avoidMotorways: boolean;
  avoidTolls: boolean;
  /** Preferir nacionais/secundárias com curvas. */
  preferCurvy: boolean;
};

export type Waypoint = {
  /** id local do waypoint na lista (não o id do local). */
  key: string;
  place: Place;
};

/** Tipo de manobra simplificado (para escolher o ícone e a frase). */
export type ManeuverKind =
  | 'partida'
  | 'chegada'
  | 'seguir'
  | 'ligeira-direita'
  | 'direita'
  | 'apertada-direita'
  | 'ligeira-esquerda'
  | 'esquerda'
  | 'apertada-esquerda'
  | 'inversao'
  | 'rotunda'
  | 'saida-direita'
  | 'saida-esquerda'
  | 'juntar'
  | 'ferry';

/** Instrução de navegação curva a curva. */
export type Maneuver = {
  kind: ManeuverKind;
  /** Frase pronta a mostrar (ex.: "Vire à direita para a N222."). */
  instruction: string;
  /** Índice do ponto da geometria da etapa onde a manobra começa. */
  beginIndex: number;
  /** Distância até à manobra seguinte, em km. */
  lengthKm: number;
  street?: string;
  /** Saída da rotunda (1.ª, 2.ª…). */
  exit?: number;
  /** Frase para dizer em voz alta no momento da manobra. */
  verbal?: string;
  /** Frase curta para o aviso antecipado ("Daqui a 400 metros, …"). */
  verbalAlert?: string;
};

export type Stage = {
  index: number;
  from: Place;
  to: Place;
  distanceKm: number;
  durationMin: number;
  geometry: LngLat[];
  /** Instruções curva a curva (Valhalla). Na estimativa local só há partida e chegada. */
  maneuvers?: Maneuver[];
};

export type BorderCrossing = {
  from: CountryCode;
  to: CountryCode;
  /** Ponto aproximado onde a rota cruza a fronteira. */
  at: LngLat;
  /** Índice da etapa onde acontece. */
  stageIndex: number;
};

export type PlannedRoute = {
  id: string;
  geometry: LngLat[];
  stages: Stage[];
  distanceKm: number;
  durationMin: number;
  countries: CountryCode[];
  crossings: BorderCrossing[];
  preferences: RoadPreferences;
  /** De onde veio o cálculo: motor real ou estimativa local. */
  engine: 'valhalla' | 'mock';
  /** Avisos do motor real (ex.: não foi possível evitar portagens). */
  hasTolls?: boolean;
  hasHighways?: boolean;
};

export type RoadSurface = 'excelente' | 'bom' | 'irregular' | 'mau';

export type MythicRoute = {
  id: string;
  name: string;
  tagline: string;
  countries: CountryCode[];
  distanceKm: number;
  days: number;
  difficulty: 'fácil' | 'média' | 'exigente';
  surface: RoadSurface;
  /** Paragens em ordem; cada par consecutivo é uma etapa. */
  stops: Place[];
  badgeId?: string;
  highlights: string[];
  /** Volta circular: entra-se no ponto mais próximo e termina-se nesse mesmo ponto. */
  circular?: boolean;
  /** Tema em que aparece na Comunidade (por omissão, Passeios). */
  theme?: RouteTheme;
};

/** Tema de uma volta da comunidade. */
export type RouteTheme = 'miradouros' | 'rotas' | 'marginais' | 'curvas' | 'montanha';

export type CommunityRoute = {
  id: string;
  title: string;
  description?: string;
  author: string;
  distanceKm: number;
  durationMin?: number;
  surface: RoadSurface | null;
  /** Média das estrelas (1–5); null sem classificações. */
  avgStars: number | null;
  ratings: number;
  photos: number;
  /** Ponto de partida. */
  coord: LngLat;
  country: CountryCode;
  /** Traçado (simplificado). */
  geometry: LngLat[];
  visibility: 'publica' | 'privada';
  /** Gravada pelo utilizador atual. */
  mine: boolean;
  publishedAt?: string;
  /** Perguntas publicadas. */
  questions?: number;
  /** Perguntas à espera da minha aprovação (só nas minhas voltas). */
  pendingQuestions?: number;
  theme: RouteTheme;
  /** Estado de revisão (filtro de qualidade e denúncias). */
  reviewStatus?: RouteReviewStatus | null;
  /** Nota de interesse 0–100 calculada ao gravar. */
  qualityScore?: number | null;
  /** Motivo do admin/sistema (só nas minhas voltas). */
  reviewNote?: string | null;
  /** Já denunciei esta volta. */
  reportedByMe?: boolean;
};

/**
 * por_validar: pública, à espera de avaliações · validada: confirmada ·
 * em_revisao: à espera do admin · denunciada: escondida por denúncias · rejeitada: só no perfil do autor.
 */
export type RouteReviewStatus = 'por_validar' | 'validada' | 'em_revisao' | 'denunciada' | 'rejeitada';
export type RouteReportReason = 'sem_interesse' | 'mal_gravada' | 'perigosa' | 'outro';

export type RequirementLevel = 'obrigatorio' | 'recomendado';

export type RegulationItem = {
  id: string;
  title: string;
  detail: string;
  level: RequirementLevel;
  kind: 'equipamento' | 'regra';
  /** Página oficial onde a regra foi confirmada. */
  sourceUrl: string;
  /** Dia da verificação (AAAA-MM-DD); null = por confirmar. */
  lastVerified: string | null;
};

export type CountryRegulation = {
  country: CountryCode;
  name: string;
  flag: string;
  emergencyNumber: string;
  items: RegulationItem[];
};

export type RoadType = 'curvas' | 'nacionais' | 'rapido';

export type TimeWindow = '30m' | '1h' | '1h30' | '2h' | '3h+';

export type RideHistoryEntry = {
  placeId: string;
  rodeOn: string; // ISO date
};

export type CafeSuggestion = {
  destination: Place | Poi;
  roundTripKm: number;
  roundTripMin: number;
  roadType: RoadType;
  /** Breve descrição do porquê da sugestão. */
  pitch: string;
};
