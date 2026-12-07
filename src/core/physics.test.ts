import assert from 'node:assert/strict';
import { MISSION_01 } from './mission.ts';
import { simulateRoute } from './physics.ts';
import { SHIPS } from './ships.ts';
import { CELESTIAL_BODIES } from './universe.ts';

const vetor01 = SHIPS[0];
const eter07 = SHIPS[1];
const bastiao04 = SHIPS[2];

// 1. Rota direta: Terra -> Aethelgard -> Terra (deve falhar por captura ou dilatação em Gargantua-S)
const directRoute = simulateRoute(
  ['terra', 'aethelgard', 'terra'],
  vetor01,
  MISSION_01,
  CELESTIAL_BODIES,
);
console.log('Rota Direta (Vetor-01):', {
  status: directRoute.status,
  jumps: directRoute.jumpsUsed,
  dist: directRoute.totalDistanceLy,
  shipYears: directRoute.totalShipTimeYears,
  earthYears: directRoute.totalEarthTimeYears,
  reason: directRoute.summaryReason,
});
assert.notEqual(directRoute.status, 'ready_win', 'Rota direta NÃO pode vencer');

// 2. Rota Leste estratégica com assistência gravitacional: Terra -> Vespera-4 -> Rigel-VII -> Aethelgard -> Vespera-4 -> Terra
const eastAssisted = simulateRoute(
  ['terra', 'vespera-4', 'rigel-vii', 'aethelgard', 'vespera-4', 'terra'],
  vetor01,
  MISSION_01,
  CELESTIAL_BODIES,
);
console.log('Rota Leste Assistida (Vetor-01):', {
  status: eastAssisted.status,
  jumps: eastAssisted.jumpsUsed,
  dist: eastAssisted.totalDistanceLy,
  shipYears: eastAssisted.totalShipTimeYears,
  earthYears: eastAssisted.totalEarthTimeYears,
});

// 3. Rota Leste enxuta (4 saltos): Terra -> Vespera-4 -> Aethelgard -> Rigel-VII -> Terra
const east4Jumps = simulateRoute(
  ['terra', 'vespera-4', 'aethelgard', 'rigel-vii', 'terra'],
  vetor01,
  MISSION_01,
  CELESTIAL_BODIES,
);
console.log('Rota Leste 4 Saltos (Vetor-01):', {
  status: east4Jumps.status,
  jumps: east4Jumps.jumpsUsed,
  dist: east4Jumps.totalDistanceLy,
  shipYears: east4Jumps.totalShipTimeYears,
  earthYears: east4Jumps.totalEarthTimeYears,
});

// 4. Rota Oeste: Terra -> Cometa Halley -> Crio-9 -> Aethelgard -> Vespera-4 -> Terra
const westMixed = simulateRoute(
  ['terra', 'cometa-halley', 'crio-9', 'aethelgard', 'vespera-4', 'terra'],
  vetor01,
  MISSION_01,
  CELESTIAL_BODIES,
);
console.log('Rota Oeste+Leste (Vetor-01):', {
  status: westMixed.status,
  jumps: westMixed.jumpsUsed,
  dist: westMixed.totalDistanceLy,
  shipYears: westMixed.totalShipTimeYears,
  earthYears: westMixed.totalEarthTimeYears,
});

// 5. Rota longa oeste via Kepler-186f (deve falhar por prazo ou saltos)
const westLong = simulateRoute(
  ['terra', 'kepler-186f', 'crio-9', 'aethelgard', 'crio-9', 'terra'],
  vetor01,
  MISSION_01,
  CELESTIAL_BODIES,
);
console.log('Rota Oeste Longa (Vetor-01):', {
  status: westLong.status,
  jumps: westLong.jumpsUsed,
  dist: westLong.totalDistanceLy,
  shipYears: westLong.totalShipTimeYears,
  earthYears: westLong.totalEarthTimeYears,
});

// 6. Comparação entre as 3 naves na rota leste 4 saltos e 5 saltos
for (const ship of [eter07, bastiao04]) {
  const r = simulateRoute(
    ['terra', 'vespera-4', 'aethelgard', 'rigel-vii', 'terra'],
    ship,
    MISSION_01,
    CELESTIAL_BODIES,
  );
  console.log(`Rota Leste 4 Saltos (${ship.name}):`, {
    status: r.status,
    shipYears: r.totalShipTimeYears,
    earthYears: r.totalEarthTimeYears,
  });
}
