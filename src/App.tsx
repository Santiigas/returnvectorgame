import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CockpitHUD } from './components/CockpitHUD.tsx';
import { ContextualCard } from './components/ContextualCard.tsx';
import { type ModalState, MissionModal } from './components/MissionModal.tsx';
import { PortraitLockOverlay } from './components/PortraitLockOverlay.tsx';
import { RoutePlannerPanel } from './components/RoutePlannerPanel.tsx';
import { TopNavBar } from './components/TopNavBar.tsx';
import { MISSION_01 } from './core/mission.ts';
import {
  WORLD_UNITS_TO_LY,
  distanceBetween,
  sampleSpaceFieldAt,
  simulateRoute,
} from './core/physics.ts';
import { SHIPS } from './core/ships.ts';
import type { CameraState, CelestialBody, GameMode, Vec2 } from './core/types.ts';
import { CELESTIAL_BODIES, getBodyById } from './core/universe.ts';
import { UniverseCanvas, VIRTUAL_WIDTH, clampZoom } from './render/UniverseCanvas.tsx';
import { evalQuadBezier, evalQuadBezierAngle } from './render/drawRoutes.ts';

const DEFAULT_CAMERA: CameraState = { x: -35, y: 15, zoom: 0.82 };

export function App() {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageScale, setStageScale] = useState(1);
  const [isPortrait, setIsPortrait] = useState(
    () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth,
  );

  // Estado principal do jogo
  const [mode, setMode] = useState<GameMode>('missao');
  const [selectedShipIndex, setSelectedShipIndex] = useState(0);
  const ship = SHIPS[selectedShipIndex];

  const [camera, setCamera] = useState<CameraState>(DEFAULT_CAMERA);
  const [showGravityZones, setShowGravityZones] = useState(true);
  const [selectedBodyId, setSelectedBodyId] = useState<string | null>(null);
  const [selectedScreenPos, setSelectedScreenPos] = useState<Vec2 | null>(null);

  // Planejamento da Missão 01
  const [waypoints, setWaypoints] = useState<string[]>([MISSION_01.originId]);
  const [modal, setModal] = useState<ModalState>({ kind: 'briefing' });

  // Estado cinemático da nave (compartilhado entre voo animado da missão e pilotagem livre)
  const earthBody = getBodyById(MISSION_01.originId)!;
  const [shipPos, setShipPos] = useState<Vec2>({ ...earthBody.position });
  const [shipAngle, setShipAngle] = useState(-Math.PI / 2);
  const [shipThrusting, setShipThrusting] = useState(false);
  const [shipTrail, setShipTrail] = useState<Vec2[]>([]);

  // Execução de rota no modo Missão
  const [isSimulatingFlight, setIsSimulatingFlight] = useState(false);
  const [activeLegIndex, setActiveLegIndex] = useState<number | null>(null);
  const [flightStats, setFlightStats] = useState({
    distanceLy: 0,
    shipYears: 0,
    earthYears: 0,
  });

  // Modo Observável: destino clicado + contadores em tempo real + teclado WASD/setas
  const [obsStats, setObsStats] = useState({
    distanceLy: 0,
    shipYears: 0,
    earthYears: 0,
  });
  const obsTargetRef = useRef<Vec2 | null>(null);
  const keysPressedRef = useRef<Set<string>>(new Set());
  const shipPosRef = useRef<Vec2>({ ...earthBody.position });
  const shipVelRef = useRef<Vec2>({ x: 0, y: 0 });
  const shipAngleRef = useRef(-Math.PI / 2);
  const lastAutoOpenedBodyRef = useRef<string | null>('terra');

  const routeSimulation = useMemo(
    () => simulateRoute(waypoints, ship, MISSION_01, CELESTIAL_BODIES),
    [waypoints, ship],
  );

  const spaceField = useMemo(
    () => sampleSpaceFieldAt(shipPos, ship, CELESTIAL_BODIES),
    [shipPos, ship],
  );

  // Detecta orientação portrait e escala proporcional 16:9
  useEffect(() => {
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    checkOrientation();
    window.addEventListener('resize', checkOrientation);
    window.addEventListener('orientationchange', checkOrientation);
    return () => {
      window.removeEventListener('resize', checkOrientation);
      window.removeEventListener('orientationchange', checkOrientation);
    };
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setStageScale(rect.width / VIRTUAL_WIDTH);
      }
    };
    updateScale();
    const ro = new ResizeObserver(updateScale);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Teclado para pilotagem suave no Modo Observável (WASD / Setas)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysPressedRef.current.add(key);
        if (mode === 'observavel') {
          obsTargetRef.current = null;
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressedRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [mode]);

  // Loop de pilotagem livre (Modo Observável)
  useEffect(() => {
    if (mode !== 'observavel') return;
    let rafId = 0;
    let last = performance.now();
    let trailAcc = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const keys = keysPressedRef.current;
      let ax = 0;
      let ay = 0;
      if (keys.has('a') || keys.has('arrowleft')) ax -= 1;
      if (keys.has('d') || keys.has('arrowright')) ax += 1;
      if (keys.has('w') || keys.has('arrowup')) ay -= 1;
      if (keys.has('s') || keys.has('arrowdown')) ay += 1;

      const pos = shipPosRef.current;
      const vel = shipVelRef.current;
      let thrusting = false;

      if (ax !== 0 || ay !== 0) {
        const len = Math.hypot(ax, ay);
        const accel = 420 * ship.baseSpeedLyPerYear;
        vel.x += (ax / len) * accel * dt;
        vel.y += (ay / len) * accel * dt;
        thrusting = true;
      } else if (obsTargetRef.current) {
        const dx = obsTargetRef.current.x - pos.x;
        const dy = obsTargetRef.current.y - pos.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 14) {
          obsTargetRef.current = null;
        } else {
          const desiredSpeed = Math.min(260 * ship.baseSpeedLyPerYear, dist * 2.2);
          const tx = (dx / dist) * desiredSpeed;
          const ty = (dy / dist) * desiredSpeed;
          vel.x += (tx - vel.x) * Math.min(1, dt * 4.5);
          vel.y += (ty - vel.y) * Math.min(1, dt * 4.5);
          thrusting = true;
        }
      }

      // Arrasto espacial suave para controle confortável
      const damping = Math.pow(0.08, dt);
      if (!thrusting) {
        vel.x *= damping;
        vel.y *= damping;
      } else {
        const maxSpeed = 290 * ship.baseSpeedLyPerYear;
        const spd = Math.hypot(vel.x, vel.y);
        if (spd > maxSpeed) {
          vel.x = (vel.x / spd) * maxSpeed;
          vel.y = (vel.y / spd) * maxSpeed;
        }
      }

      const speed = Math.hypot(vel.x, vel.y);
      if (speed > 4) {
        const nextPos = {
          x: Math.max(-900, Math.min(900, pos.x + vel.x * dt)),
          y: Math.max(-560, Math.min(480, pos.y + vel.y * dt)),
        };
        const movedUnits = distanceBetween(pos, nextPos);
        const movedLy = movedUnits * WORLD_UNITS_TO_LY;
        shipPosRef.current = nextPos;
        shipAngleRef.current = Math.atan2(vel.y, vel.x);

        const field = sampleSpaceFieldAt(nextPos, ship, CELESTIAL_BODIES);
        const deltaShipYrs = movedLy / ship.baseSpeedLyPerYear;
        const deltaEarthYrs = deltaShipYrs * field.localDilationFactor;

        setShipPos(nextPos);
        setShipAngle(shipAngleRef.current);
        setShipThrusting(true);
        setObsStats((prev) => ({
          distanceLy: prev.distanceLy + movedLy,
          shipYears: prev.shipYears + deltaShipYrs,
          earthYears: prev.earthYears + deltaEarthYrs,
        }));

        trailAcc += dt;
        if (trailAcc > 0.045) {
          trailAcc = 0;
          setShipTrail((prev) => [...prev.slice(-22), nextPos]);
        }

        // Descoberta contextual ao se aproximar de um corpo celeste no Modo Observável
        const near = field.nearestBody;
        const pxDist = distanceBetween(nextPos, near.position);
        if (pxDist <= Math.max(85, near.visualRadius + 46)) {
          if (lastAutoOpenedBodyRef.current !== near.id) {
            lastAutoOpenedBodyRef.current = near.id;
            setSelectedBodyId(near.id);
          }
        } else if (lastAutoOpenedBodyRef.current === near.id && pxDist > 135) {
          lastAutoOpenedBodyRef.current = null;
        }
      } else {
        setShipThrusting(false);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [mode, ship]);

  // Animação da execução da rota planejada na Missão 01
  useEffect(() => {
    if (!isSimulatingFlight || mode !== 'missao') return;
    const legs = routeSimulation.legs;
    if (legs.length === 0) {
      setIsSimulatingFlight(false);
      return;
    }

    let rafId = 0;
    let legIdx = 0;
    let legT = 0;
    let lastTime = performance.now();
    let accDist = 0;
    let accShipYrs = 0;
    let accEarthYrs = 0;

    setActiveLegIndex(0);
    setShipTrail([]);

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const leg = legs[legIdx];
      const from = getBodyById(leg.fromId)!;
      const to = getBodyById(leg.toId)!;

      // Duração visual proporcional à distância, mantendo ritmo ágil (~1,3s por salto)
      const durationSec = Math.max(0.95, leg.distanceLy * 0.075);
      legT = Math.min(1, legT + dt / durationSec);

      // Se o trecho termina em captura pelo buraco negro, para ao atingir ~58% do caminho
      const maxT = leg.isCaptured ? 0.56 : 1;
      const clampedT = Math.min(maxT, legT);

      const pos = evalQuadBezier(from.position, leg.controlPoint, to.position, clampedT);
      const angle = evalQuadBezierAngle(from.position, leg.controlPoint, to.position, clampedT);

      shipPosRef.current = pos;
      shipAngleRef.current = angle;
      setShipPos(pos);
      setShipAngle(angle);
      setShipThrusting(true);
      setShipTrail((prev) => [...prev.slice(-24), pos]);

      const frac = clampedT / maxT;
      setFlightStats({
        distanceLy: accDist + leg.distanceLy * frac,
        shipYears: accShipYrs + leg.shipTimeYears * frac,
        earthYears: accEarthYrs + (leg.isCaptured ? 150 * frac : leg.earthTimeYears * frac),
      });

      if (leg.isCaptured && legT >= maxT) {
        setShipThrusting(false);
        setIsSimulatingFlight(false);
        setActiveLegIndex(null);
        setModal({
          kind: 'result',
          won: false,
          headline: `Nave capturada por ${routeSimulation.capturedByBlackHole}`,
          detail:
            'A trajetória cruzou o horizonte de eventos e a nave não possui empuxo para escapar da gravidade extrema. Replaneje contornando o buraco negro.',
        });
        return;
      }

      if (legT >= 1) {
        accDist += leg.distanceLy;
        accShipYrs += leg.shipTimeYears;
        accEarthYrs += leg.earthTimeYears;
        legIdx += 1;

        if (legIdx >= legs.length) {
          setShipThrusting(false);
          setIsSimulatingFlight(false);
          setActiveLegIndex(null);

          // Verifica condição final da Missão 01
          const won = routeSimulation.status === 'ready_win';
          if (won) {
            setModal({
              kind: 'result',
              won: true,
              headline: 'Vetor de Retorno Concluído!',
              detail: `A ${ship.name} atingiu o Sistema Aethelgard, impediu os Devoradores de Estrelas e retornou à Terra em ${routeSimulation.jumpsUsed} saltos com ${routeSimulation.totalEarthTimeYears.toFixed(1)} anos terrestres (dentro do prazo de ${MISSION_01.maxEarthYears} anos).`,
            });
          } else {
            let headline = 'Retorno Incompleto';
            if (routeSimulation.status === 'over_time') {
              headline = 'Prazo Terrestre Excedido';
            } else if (routeSimulation.status === 'over_jumps') {
              headline = 'Limite de Saltos Excedido';
            }
            setModal({
              kind: 'result',
              won: false,
              headline,
              detail: routeSimulation.summaryReason,
            });
          }
          return;
        }

        legT = 0;
        setActiveLegIndex(legIdx);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isSimulatingFlight, mode, routeSimulation, ship]);

  const handleModeChange = useCallback(
    (nextMode: GameMode) => {
      if (nextMode === mode) return;
      setIsSimulatingFlight(false);
      setActiveLegIndex(null);
      obsTargetRef.current = null;
      shipVelRef.current = { x: 0, y: 0 };
      setShipThrusting(false);
      setSelectedBodyId(null);
      setMode(nextMode);

      if (nextMode === 'missao') {
        shipPosRef.current = { ...earthBody.position };
        setShipPos({ ...earthBody.position });
        setShipAngle(-Math.PI / 2);
        setShipTrail([]);
        setFlightStats({ distanceLy: 0, shipYears: 0, earthYears: 0 });
      }
    },
    [mode, earthBody.position],
  );

  const handleAddToRoute = useCallback(
    (bodyId: string) => {
      if (mode !== 'missao' || isSimulatingFlight) return;
      setWaypoints((prev) => {
        if (prev[prev.length - 1] === bodyId) return prev;
        if (prev.length - 1 >= MISSION_01.maxJumps) return prev;
        return [...prev, bodyId];
      });
    },
    [mode, isSimulatingFlight],
  );

  const handleUndoWaypoint = useCallback(() => {
    setWaypoints((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const handleClearRoute = useCallback(() => {
    setWaypoints([MISSION_01.originId]);
    shipPosRef.current = { ...earthBody.position };
    setShipPos({ ...earthBody.position });
    setShipAngle(-Math.PI / 2);
    setShipTrail([]);
    setFlightStats({ distanceLy: 0, shipYears: 0, earthYears: 0 });
  }, [earthBody.position]);

  const handleExecuteRoute = useCallback(() => {
    if (routeSimulation.legs.length === 0 || isSimulatingFlight) return;
    setSelectedBodyId(null);
    shipPosRef.current = { ...earthBody.position };
    setShipPos({ ...earthBody.position });
    setFlightStats({ distanceLy: 0, shipYears: 0, earthYears: 0 });
    setIsSimulatingFlight(true);
  }, [routeSimulation.legs.length, isSimulatingFlight, earthBody.position]);

  const handleRetryMission = useCallback(() => {
    setModal(null);
    shipPosRef.current = { ...earthBody.position };
    setShipPos({ ...earthBody.position });
    setShipAngle(-Math.PI / 2);
    setShipTrail([]);
    setFlightStats({ distanceLy: 0, shipYears: 0, earthYears: 0 });
  }, [earthBody.position]);

  const handleFlyToBody = useCallback((body: CelestialBody) => {
    obsTargetRef.current = { ...body.position };
    setSelectedBodyId(null);
  }, []);

  const handleFlyToPoint = useCallback((worldPt: Vec2) => {
    obsTargetRef.current = worldPt;
  }, []);

  const selectedBody = useMemo(
    () => (selectedBodyId ? getBodyById(selectedBodyId) ?? null : null),
    [selectedBodyId],
  );

  const hudShipYears =
    mode === 'missao'
      ? isSimulatingFlight || flightStats.shipYears > 0
        ? flightStats.shipYears
        : routeSimulation.totalShipTimeYears
      : obsStats.shipYears;

  const hudEarthYears =
    mode === 'missao'
      ? isSimulatingFlight || flightStats.earthYears > 0
        ? flightStats.earthYears
        : routeSimulation.totalEarthTimeYears
      : obsStats.earthYears;

  const hudDistanceLy =
    mode === 'missao'
      ? isSimulatingFlight || flightStats.distanceLy > 0
        ? flightStats.distanceLy
        : routeSimulation.totalDistanceLy
      : obsStats.distanceLy;

  const canAddSelected =
    Boolean(selectedBody) &&
    waypoints[waypoints.length - 1] !== selectedBody?.id &&
    waypoints.length - 1 < MISSION_01.maxJumps;

  return (
    <main className="viewport-root">
      <div className="stage-16-9" ref={stageRef}>
        <UniverseCanvas
          bodies={CELESTIAL_BODIES}
          ship={ship}
          shipPos={shipPos}
          shipAngle={shipAngle}
          shipThrusting={shipThrusting}
          shipTrail={shipTrail}
          mode={mode}
          camera={camera}
          onCameraChange={setCamera}
          selectedBodyId={selectedBodyId}
          onSelectBody={(id) => setSelectedBodyId(id)}
          onQuickAddBody={handleAddToRoute}
          onFlyToPoint={handleFlyToPoint}
          routeSimulation={routeSimulation}
          activeLegIndex={activeLegIndex}
          showGravityZones={showGravityZones}
          onSelectedScreenPosUpdate={setSelectedScreenPos}
        />

        {/* Camada UI em escala proporcional fixa 1920x1080 */}
        <div
          className="ui-stage"
          style={{ transform: `scale(${stageScale})` }}
        >
          <TopNavBar
            mode={mode}
            mission={MISSION_01}
            ship={ship}
            zoom={camera.zoom}
            distanceLy={hudDistanceLy}
            localDilationFactor={spaceField.localDilationFactor}
            activeZoneLabel={spaceField.activeZoneLabel}
            showGravityZones={showGravityZones}
            onToggleGravityZones={() => setShowGravityZones((v) => !v)}
            onZoomIn={() => setCamera((c) => ({ ...c, zoom: clampZoom(c.zoom * 1.15) }))}
            onZoomOut={() => setCamera((c) => ({ ...c, zoom: clampZoom(c.zoom * 0.87) }))}
            onCenterShip={() => setCamera((c) => ({ ...c, x: shipPos.x, y: shipPos.y - 40 }))}
            onCenterEarth={() =>
              setCamera(() => ({ x: earthBody.position.x - 35, y: earthBody.position.y - 250, zoom: 0.82 }))
            }
            onOpenBriefing={() => setModal({ kind: 'briefing' })}
          />

          {mode === 'missao' && (
            <RoutePlannerPanel
              mission={MISSION_01}
              simulation={routeSimulation}
              isSimulatingFlight={isSimulatingFlight}
              onUndoWaypoint={handleUndoWaypoint}
              onClearRoute={handleClearRoute}
              onExecuteRoute={handleExecuteRoute}
            />
          )}

          {mode === 'observavel' && (
            <div className="observable-hint">
              Use <strong>WASD / Setas</strong> ou <strong>clique/toque</strong> no espaço para pilotar · Arraste para mover a câmera
            </div>
          )}

          {selectedBody && selectedScreenPos && (
            <ContextualCard
              key={selectedBody.id}
              body={selectedBody}
              anchorScreenPos={selectedScreenPos}
              mode={mode}
              canAddToRoute={canAddSelected}
              isSimulatingFlight={isSimulatingFlight}
              onAddToRoute={handleAddToRoute}
              onFlyToBody={handleFlyToBody}
              onClose={() => setSelectedBodyId(null)}
            />
          )}

          <CockpitHUD
            mode={mode}
            onModeChange={handleModeChange}
            ships={SHIPS}
            selectedShipIndex={selectedShipIndex}
            onPrevShip={() =>
              setSelectedShipIndex((i) => (i - 1 + SHIPS.length) % SHIPS.length)
            }
            onNextShip={() => setSelectedShipIndex((i) => (i + 1) % SHIPS.length)}
            shipTimeYears={hudShipYears}
            earthTimeYears={hudEarthYears}
            maxEarthYears={MISSION_01.maxEarthYears}
            isSimulatingFlight={isSimulatingFlight}
          />

          <MissionModal
            modal={modal}
            mission={MISSION_01}
            ship={ship}
            simulation={routeSimulation}
            onCloseBriefing={() => setModal(null)}
            onRetryMission={handleRetryMission}
            onSwitchToObservable={() => {
              setModal(null);
              handleModeChange('observavel');
            }}
          />
        </div>
      </div>

      <PortraitLockOverlay visible={isPortrait} />
    </main>
  );
}

export default App;
