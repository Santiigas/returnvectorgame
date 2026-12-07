import type {
  CelestialBody,
  GravityEffect,
  LegRiskLevel,
  MissionConfig,
  RouteLeg,
  RouteSimulation,
  RouteStatus,
  ShipSpec,
  Vec2,
} from './types.ts';
import { getBodyById } from './universe.ts';

/** 100 unidades de distância no mapa = 3,0 anos-luz */
export const WORLD_UNITS_TO_LY = 0.03;

export function distanceBetween(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * Calcula a menor distância do ponto P até o segmento AB e o parâmetro t em [0, 1]
 * da projeção ortogonal, além do vetor unitário perpendicular apontando para fora.
 */
export function pointToSegmentInfo(
  p: Vec2,
  a: Vec2,
  b: Vec2,
): { distance: number; t: number; closest: Vec2 } {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const lenSq = vx * vx + vy * vy;
  if (lenSq === 0) {
    return { distance: distanceBetween(p, a), t: 0, closest: a };
  }
  const rawT = ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq;
  const t = Math.max(0, Math.min(1, rawT));
  const closest = { x: a.x + t * vx, y: a.y + t * vy };
  return {
    distance: distanceBetween(p, closest),
    t,
    closest,
  };
}

/**
 * Avalia um único salto entre dois corpos celestes levando em conta:
 * - Distância geométrica (em anos-luz)
 * - Corredores de assistência gravitacional (ao partir/chegar ou tangenciar corpos intermediários)
 * - Influência gravitacional negativa e captura fatal por buracos negros
 * - Dilatação temporal (diferença entre tempo da nave e tempo transcorrido na Terra)
 */
export function simulateLeg(
  index: number,
  from: CelestialBody,
  to: CelestialBody,
  ship: ShipSpec,
  allBodies: CelestialBody[],
): RouteLeg {
  const rawDist = distanceBetween(from.position, to.position);
  const distanceLy = rawDist * WORLD_UNITS_TO_LY;

  const effects: GravityEffect[] = [];
  let speedMultiplier = 1.0;
  let extraDilation = 0;
  let isCaptured = false;

  // Ponto de controle para curvar levemente a linha conforme o corpo de maior influência no trajeto
  let controlPoint: Vec2 = {
    x: (from.position.x + to.position.x) / 2,
    y: (from.position.y + to.position.y) / 2,
  };
  let strongestCurveWeight = 0;

  // 1. Bônus de impulso orbital ao usar o corpo de partida como estilingue (exceto Terra)
  if (from.slingshotBonus > 0 && from.kind !== 'black_hole') {
    const bonus = from.slingshotBonus * 0.55 * ship.slingshotMultiplier;
    speedMultiplier += bonus;
    effects.push({
      bodyId: from.id,
      bodyName: from.name,
      type: 'slingshot',
      speedDeltaPct: Math.round(bonus * 100),
      dilationAdded: 0,
      description: `Impulso orbital de saída em ${from.name} (+${Math.round(bonus * 100)}% vel.)`,
    });
  }

  // 2. Dilatação basal do destino (órbitas próximas a massas altas)
  if (to.timeDilationBase > 0) {
    const destDilation = to.timeDilationBase * 0.55 / ship.timeShieldFactor;
    extraDilation += destDilation;
    if (destDilation >= 0.25) {
      effects.push({
        bodyId: to.id,
        bodyName: to.name,
        type: 'dilation',
        speedDeltaPct: 0,
        dilationAdded: Number(destDilation.toFixed(2)),
        description: `Campo gravitacional de ${to.name} dilata o tempo terrestre (+${destDilation.toFixed(2)}x)`,
      });
    }
  }

  // 3. Se o destino for um buraco negro, aproximação terminal ativa dilatação extrema e risco
  if (to.kind === 'black_hole') {
    const bhDilation = to.timeDilationBase * 1.15 / ship.timeShieldFactor;
    extraDilation += bhDilation;
    speedMultiplier -= 0.15;
    effects.push({
      bodyId: to.id,
      bodyName: to.name,
      type: 'negative',
      speedDeltaPct: -15,
      dilationAdded: Number(bhDilation.toFixed(2)),
      description: `Órbita crítica em ${to.name}: arrasto de fuga (-15% vel.) e forte dilatação temporal`,
    });
  }

  // 4. Interação com corpos intermediários ao longo da linha de voo
  for (const body of allBodies) {
    if (body.id === from.id || body.id === to.id) continue;

    const info = pointToSegmentInfo(body.position, from.position, to.position);
    // Só considera corpos entre a origem e o destino (evita pontas atrás dos extremos)
    if (info.t <= 0.04 || info.t >= 0.96) continue;

    if (body.captureRadius > 0 && info.distance <= body.captureRadius) {
      isCaptured = true;
      effects.push({
        bodyId: body.id,
        bodyName: body.name,
        type: 'capture',
        speedDeltaPct: -100,
        dilationAdded: 9.99,
        description: `CAPTURA GRAVITACIONAL: trajetória cruza o horizonte de eventos de ${body.name}!`,
      });
      strongestCurveWeight = 999;
      controlPoint = { ...body.position };
      continue;
    }

    if (body.dangerRadius > 0 && info.distance <= body.dangerRadius) {
      // Zona de influência negativa (arrasto + dilatação severa)
      const proximity = 1 - info.distance / body.dangerRadius;
      const penalty = body.kind === 'black_hole' ? 0.28 + proximity * 0.14 : 0.16 + proximity * 0.08;
      const dilation = (body.timeDilationBase * (1.2 + proximity * 0.95)) / ship.timeShieldFactor;
      speedMultiplier -= penalty;
      extraDilation += dilation;

      effects.push({
        bodyId: body.id,
        bodyName: body.name,
        type: 'negative',
        speedDeltaPct: -Math.round(penalty * 100),
        dilationAdded: Number(dilation.toFixed(2)),
        description: `Influência negativa de ${body.name}: arrasto (-${Math.round(penalty * 100)}% vel.) e dilatação (+${dilation.toFixed(2)}x)`,
      });

      if (100 - info.distance > strongestCurveWeight) {
        strongestCurveWeight = 100 - info.distance;
        controlPoint = pullControlPointToward(from.position, to.position, body.position, 0.34);
      }
      continue;
    }

    if (info.distance <= body.influenceRadius) {
      // Corredor ideal de assistência gravitacional!
      const corridorRatio =
        1 -
        Math.abs(info.distance - (body.dangerRadius + body.influenceRadius) * 0.5) /
          Math.max(1, (body.influenceRadius - body.dangerRadius) * 0.65);
      const efficiency = Math.max(0.45, Math.min(1, corridorRatio));
      const boost = body.slingshotBonus * efficiency * ship.slingshotMultiplier;
      speedMultiplier += boost;

      // Buracos negros ainda impõem dilatação mesmo na borda externa do estilingue
      const edgeDilation =
        body.kind === 'black_hole'
          ? (body.timeDilationBase * 0.52) / ship.timeShieldFactor
          : (body.timeDilationBase * 0.18) / ship.timeShieldFactor;
      extraDilation += edgeDilation;

      effects.push({
        bodyId: body.id,
        bodyName: body.name,
        type: 'slingshot',
        speedDeltaPct: Math.round(boost * 100),
        dilationAdded: Number(edgeDilation.toFixed(2)),
        description: `Assistência gravitacional em ${body.name}: +${Math.round(boost * 100)}% velocidade${edgeDilation >= 0.25 ? ` (dilatação +${edgeDilation.toFixed(2)}x)` : ''}`,
      });

      const weight = boost * 50;
      if (weight > strongestCurveWeight) {
        strongestCurveWeight = weight;
        controlPoint = pullControlPointToward(from.position, to.position, body.position, 0.24);
      }
    }
  }

  // Limite mínimo de segurança para não gerar divisão por zero em rotas não capturadas
  const clampedMultiplier = Math.max(0.35, Math.min(2.15, speedMultiplier));
  const effectiveSpeedLyPerYear = Number((ship.baseSpeedLyPerYear * clampedMultiplier).toFixed(2));

  const shipTimeYears = isCaptured ? 0 : distanceLy / effectiveSpeedLyPerYear;

  // Dilatação relativística base da velocidade (~1.06) + dilatação gravitacional acumulada
  const baseVelocityDilation = 1.05 + (ship.baseSpeedLyPerYear - 0.75) * 0.22;
  const dilationFactor = Math.max(1.02, baseVelocityDilation + extraDilation);
  const earthTimeYears = isCaptured ? 999 : shipTimeYears * dilationFactor;

  let riskLevel: LegRiskLevel = 'safe';
  if (isCaptured) {
    riskLevel = 'fatal';
  } else if (effects.some((e) => e.type === 'negative') || dilationFactor >= 1.75) {
    riskLevel = 'warning';
  } else if (effects.some((e) => e.type === 'slingshot')) {
    riskLevel = 'assisted';
  }

  return {
    index,
    fromId: from.id,
    toId: to.id,
    distanceLy: Number(distanceLy.toFixed(1)),
    effectiveSpeedLyPerYear,
    shipTimeYears: Number(shipTimeYears.toFixed(1)),
    earthTimeYears: Number(earthTimeYears.toFixed(1)),
    dilationFactor: Number(dilationFactor.toFixed(2)),
    effects,
    controlPoint,
    isCaptured,
    riskLevel,
  };
}

function pullControlPointToward(a: Vec2, b: Vec2, target: Vec2, strength: number): Vec2 {
  const midX = (a.x + b.x) / 2;
  const midY = (a.y + b.y) / 2;
  return {
    x: midX + (target.x - midX) * strength,
    y: midY + (target.y - midY) * strength,
  };
}

/**
 * Simula uma rota completa (lista de IDs começando pela origem, ex: ['terra', 'vespera-4', ...])
 * e verifica todas as condições da missão.
 */
export function simulateRoute(
  waypoints: string[],
  ship: ShipSpec,
  mission: MissionConfig,
  allBodies: CelestialBody[],
): RouteSimulation {
  const legs: RouteLeg[] = [];
  let totalDistanceLy = 0;
  let totalShipTimeYears = 0;
  let totalEarthTimeYears = 0;
  let capturedByBlackHole: string | null = null;

  for (let i = 0; i < waypoints.length - 1; i++) {
    const from = getBodyById(waypoints[i]);
    const to = getBodyById(waypoints[i + 1]);
    if (!from || !to) continue;

    const leg = simulateLeg(i, from, to, ship, allBodies);
    legs.push(leg);
    totalDistanceLy += leg.distanceLy;
    totalShipTimeYears += leg.shipTimeYears;
    totalEarthTimeYears += leg.earthTimeYears;

    if (leg.isCaptured && !capturedByBlackHole) {
      const capEffect = leg.effects.find((e) => e.type === 'capture');
      capturedByBlackHole = capEffect?.bodyName ?? 'Buraco Negro';
    }
  }

  const jumpsUsed = legs.length;
  const reachedObjective = waypoints.includes(mission.objectiveId);
  const returnedToEarth =
    waypoints.length >= 3 &&
    reachedObjective &&
    waypoints[waypoints.length - 1] === mission.originId;

  let status: RouteStatus = 'incomplete';
  let summaryReason =
    'Selecione o destino objetivo e trace o retorno até a Terra dentro do limite de saltos.';

  if (capturedByBlackHole) {
    status = 'captured';
    summaryReason = `Rota inviável: a trajetória cruza o horizonte de eventos de ${capturedByBlackHole}.`;
  } else if (jumpsUsed > mission.maxJumps) {
    status = 'over_jumps';
    summaryReason = `Limite de combustível excedido (${jumpsUsed}/${mission.maxJumps} saltos).`;
  } else if (!reachedObjective) {
    status = 'planning';
    summaryReason = 'A rota ainda não alcança o Sistema Aethelgard (objetivo da missão).';
  } else if (!returnedToEarth) {
    status = 'incomplete';
    summaryReason = 'Objetivo incluído! Agora adicione o vetor de retorno até a Terra.';
  } else if (totalEarthTimeYears > mission.maxEarthYears) {
    status = 'over_time';
    summaryReason = `Prazo terrestre excedido (${totalEarthTimeYears.toFixed(1)} anos na Terra > ${mission.maxEarthYears} anos). Use assistências gravitacionais e evite dilatação extrema.`;
  } else {
    status = 'ready_win';
    summaryReason = `Vetor validado! Missão viável em ${jumpsUsed} saltos e ${totalEarthTimeYears.toFixed(1)} anos terrestres.`;
  }

  return {
    waypoints,
    legs,
    jumpsUsed,
    totalDistanceLy: Number(totalDistanceLy.toFixed(1)),
    totalShipTimeYears: Number(totalShipTimeYears.toFixed(1)),
    totalEarthTimeYears: Number(totalEarthTimeYears.toFixed(1)),
    reachedObjective,
    returnedToEarth,
    capturedByBlackHole,
    status,
    summaryReason,
  };
}

/**
 * Calcula a dilatação instantânea e influência gravitacional na posição livre da nave (Modo Observável).
 */
export function sampleSpaceFieldAt(
  pos: Vec2,
  ship: ShipSpec,
  allBodies: CelestialBody[],
): {
  nearestBody: CelestialBody;
  nearestDistanceLy: number;
  localDilationFactor: number;
  activeZoneLabel: string;
  activeZoneType: 'neutral' | 'slingshot' | 'danger' | 'capture';
} {
  let nearestBody = allBodies[0];
  let nearestDist = Infinity;
  let extraDilation = 0;
  let activeZoneType: 'neutral' | 'slingshot' | 'danger' | 'capture' = 'neutral';
  let activeZoneLabel = 'Espaço Profundo (1,00x)';

  for (const body of allBodies) {
    const d = distanceBetween(pos, body.position);
    if (d < nearestDist) {
      nearestDist = d;
      nearestBody = body;
    }

    if (body.captureRadius > 0 && d <= body.captureRadius) {
      activeZoneType = 'capture';
      activeZoneLabel = `Horizonte de Eventos — ${body.name}`;
      extraDilation += 4.5 / ship.timeShieldFactor;
    } else if (body.dangerRadius > 0 && d <= body.dangerRadius) {
      if (activeZoneType !== 'capture') {
        activeZoneType = 'danger';
        activeZoneLabel = `Zona de Alta Dilatação — ${body.name}`;
      }
      extraDilation += (body.timeDilationBase * 1.35) / ship.timeShieldFactor;
    } else if (d <= body.influenceRadius && body.slingshotBonus > 0) {
      if (activeZoneType === 'neutral') {
        activeZoneType = 'slingshot';
        activeZoneLabel = `Corredor Gravitacional — ${body.name}`;
      }
      extraDilation += (body.timeDilationBase * 0.25) / ship.timeShieldFactor;
    }
  }

  return {
    nearestBody,
    nearestDistanceLy: Number((nearestDist * WORLD_UNITS_TO_LY).toFixed(2)),
    localDilationFactor: Number((1.0 + extraDilation).toFixed(2)),
    activeZoneLabel,
    activeZoneType,
  };
}
