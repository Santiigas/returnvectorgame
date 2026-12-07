export type GameMode = 'missao' | 'observavel';

export type BodyKind =
  | 'earth'
  | 'ocean_planet'
  | 'rocky_planet'
  | 'ice_planet'
  | 'gas_giant'
  | 'comet'
  | 'massive_star'
  | 'black_hole'
  | 'binary_target';

export type RealityOrigin = 'real' | 'ficticio';

export interface Vec2 {
  x: number;
  y: number;
}

export interface CelestialBody {
  id: string;
  name: string;
  subtitle: string;
  kind: BodyKind;
  origin: RealityOrigin;
  position: Vec2;
  visualRadius: number;
  gravityG: number;
  gravityRating: 1 | 2 | 3 | 4 | 5;
  habitable: boolean;
  /** Fator de impulso gravitacional quando nave passa pelo corredor ideal ou usa como estilingue (ex: 0.32 = +32%) */
  slingshotBonus: number;
  /** Raio externo do campo de influência gravitacional (em unidades do mundo) */
  influenceRadius: number;
  /** Raio interno onde ocorre arrasto negativo e alta dilatação temporal */
  dangerRadius: number;
  /** Raio de captura fatal (horizonte de eventos em buracos negros) */
  captureRadius: number;
  /** Dilatação temporal base associada à órbita/proximidade do corpo */
  timeDilationBase: number;
  /** Cores fiéis ao Flat Design da referência */
  accentColor: string;
  headerColor: string;
  description: string;
  details: string;
  atmosphereLabel: string;
  isObjective?: boolean;
}

export interface ShipSpec {
  id: string;
  name: string;
  classLabel: string;
  /** Velocidade de cruzeiro interestelar em anos-luz por ano (al/ano) */
  baseSpeedLyPerYear: number;
  /** Multiplicador sobre bônus de assistência gravitacional */
  slingshotMultiplier: number;
  /** Fator de blindagem temporal (>=1 reduz dilatação gravitacional extra) */
  timeShieldFactor: number;
  primaryColor: string;
  secondaryColor: string;
  wingColor: string;
  description: string;
}

export interface GravityEffect {
  bodyId: string;
  bodyName: string;
  type: 'slingshot' | 'negative' | 'capture' | 'dilation';
  speedDeltaPct: number;
  dilationAdded: number;
  description: string;
}

export type LegRiskLevel = 'safe' | 'assisted' | 'warning' | 'fatal';

export interface RouteLeg {
  index: number;
  fromId: string;
  toId: string;
  distanceLy: number;
  effectiveSpeedLyPerYear: number;
  shipTimeYears: number;
  earthTimeYears: number;
  dilationFactor: number;
  effects: GravityEffect[];
  /** Ponto de controle quadrático para curvar visualmente a trajetória sob influência da gravidade */
  controlPoint: Vec2;
  isCaptured: boolean;
  riskLevel: LegRiskLevel;
}

export type RouteStatus =
  | 'planning'
  | 'ready_win'
  | 'over_jumps'
  | 'over_time'
  | 'captured'
  | 'incomplete';

export interface RouteSimulation {
  waypoints: string[];
  legs: RouteLeg[];
  jumpsUsed: number;
  totalDistanceLy: number;
  totalShipTimeYears: number;
  totalEarthTimeYears: number;
  reachedObjective: boolean;
  returnedToEarth: boolean;
  capturedByBlackHole: string | null;
  status: RouteStatus;
  summaryReason: string;
}

export interface MissionConfig {
  id: string;
  code: string;
  title: string;
  briefing: string;
  originId: string;
  objectiveId: string;
  maxJumps: number;
  maxEarthYears: number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
}
