import React, { useEffect, useRef } from 'react';
import type {
  CameraState,
  CelestialBody,
  GameMode,
  RouteSimulation,
  ShipSpec,
  Vec2,
} from '../core/types.ts';
import { drawSpaceBackground } from './drawBackground.ts';
import { drawCelestialBody } from './drawBodies.ts';
import { drawPlannedRoutes } from './drawRoutes.ts';
import { drawPlayerShip } from './drawShip.ts';

export const VIRTUAL_WIDTH = 1920;
export const VIRTUAL_HEIGHT = 1080;

interface UniverseCanvasProps {
  bodies: CelestialBody[];
  ship: ShipSpec;
  shipPos: Vec2;
  shipAngle: number;
  shipThrusting: boolean;
  shipTrail: Vec2[];
  mode: GameMode;
  camera: CameraState;
  onCameraChange: (next: CameraState) => void;
  selectedBodyId: string | null;
  onSelectBody: (bodyId: string | null, screenPos?: Vec2) => void;
  onQuickAddBody?: (bodyId: string) => void;
  onFlyToPoint?: (worldPos: Vec2) => void;
  routeSimulation: RouteSimulation;
  activeLegIndex: number | null;
  showGravityZones: boolean;
  onSelectedScreenPosUpdate: (pos: Vec2 | null) => void;
}

/**
 * Converte coordenadas de mundo para coordenadas virtuais 1920x1080 na tela.
 * O centro útil do mapa fica levemente acima do centro geométrico para respeitar o HUD inferior.
 */
export function worldToVirtual(world: Vec2, camera: CameraState): Vec2 {
  const cx = VIRTUAL_WIDTH * 0.5;
  const cy = VIRTUAL_HEIGHT * 0.45;
  return {
    x: cx + (world.x - camera.x) * camera.zoom,
    y: cy + (world.y - camera.y) * camera.zoom,
  };
}

export function virtualToWorld(virt: Vec2, camera: CameraState): Vec2 {
  const cx = VIRTUAL_WIDTH * 0.5;
  const cy = VIRTUAL_HEIGHT * 0.45;
  return {
    x: (virt.x - cx) / camera.zoom + camera.x,
    y: (virt.y - cy) / camera.zoom + camera.y,
  };
}

export const UniverseCanvas: React.FC<UniverseCanvasProps> = ({
  bodies,
  ship,
  shipPos,
  shipAngle,
  shipThrusting,
  shipTrail,
  mode,
  camera,
  onCameraChange,
  selectedBodyId,
  onSelectBody,
  onQuickAddBody,
  onFlyToPoint,
  routeSimulation,
  activeLegIndex,
  showGravityZones,
  onSelectedScreenPosUpdate,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Refs para o loop de 60 FPS ler sempre os dados mais recentes sem recriar o rAF
  const stateRef = useRef({
    bodies,
    ship,
    shipPos,
    shipAngle,
    shipThrusting,
    shipTrail,
    mode,
    camera,
    selectedBodyId,
    routeSimulation,
    activeLegIndex,
    showGravityZones,
  });

  stateRef.current = {
    bodies,
    ship,
    shipPos,
    shipAngle,
    shipThrusting,
    shipTrail,
    mode,
    camera,
    selectedBodyId,
    routeSimulation,
    activeLegIndex,
    showGravityZones,
  };

  // Controle de ponteiros (mouse + touch pan + pinça de zoom)
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{
    x: number;
    y: number;
    camX: number;
    camY: number;
    moved: boolean;
  } | null>(null);
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);

  // Atualiza posição na tela do corpo selecionado sempre que a câmera ou seleção muda
  useEffect(() => {
    if (!selectedBodyId) {
      onSelectedScreenPosUpdate(null);
      return;
    }
    const body = bodies.find((b) => b.id === selectedBodyId);
    if (!body) {
      onSelectedScreenPosUpdate(null);
      return;
    }
    onSelectedScreenPosUpdate(worldToVirtual(body.position, camera));
  }, [selectedBodyId, camera, bodies, onSelectedScreenPosUpdate]);

  // Loop de renderização 60 FPS em Canvas 2D de alta definição
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      const timeSec = (now - startTime) / 1000;
      const st = stateRef.current;

      // Ajusta resolução física conforme tamanho do elemento + DPR
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      // Escala uniforme do sistema virtual 1920x1080 para a dimensão real do canvas
      const scaleX = canvas.width / VIRTUAL_WIDTH;
      const scaleY = canvas.height / VIRTUAL_HEIGHT;
      ctx.scale(scaleX, scaleY);

      // 1. Fundo espacial + nebulosas + estrelas cintilantes
      drawSpaceBackground(ctx, VIRTUAL_WIDTH, VIRTUAL_HEIGHT, st.camera.x, st.camera.y, timeSec);

      // 2. Transformação da câmera (pan & zoom)
      ctx.save();
      ctx.translate(VIRTUAL_WIDTH * 0.5, VIRTUAL_HEIGHT * 0.45);
      ctx.scale(st.camera.zoom, st.camera.zoom);
      ctx.translate(-st.camera.x, -st.camera.y);

      // 3. Trajetórias planejadas (no modo Missão)
      if (st.mode === 'missao' && st.routeSimulation.legs.length > 0) {
        drawPlannedRoutes(ctx, st.routeSimulation, st.bodies, timeSec, st.activeLegIndex);
      }

      // 4. Corpos celestes
      for (const body of st.bodies) {
        const stepNums: number[] = [];
        if (st.mode === 'missao') {
          st.routeSimulation.waypoints.forEach((wp, idx) => {
            if (wp === body.id && idx > 0) {
              stepNums.push(idx);
            }
          });
        }
        const isInRoute = st.mode === 'missao' && st.routeSimulation.waypoints.includes(body.id);

        drawCelestialBody(ctx, body, timeSec, {
          isSelected: st.selectedBodyId === body.id,
          isInRoute,
          routeStepNumbers: stepNums,
          showGravityZones: st.showGravityZones || st.mode === 'missao',
          mode: st.mode,
        });
      }

      // 5. Nave do jogador no universo
      drawPlayerShip(
        ctx,
        st.shipPos,
        st.shipAngle,
        st.ship,
        st.shipThrusting,
        timeSec,
        st.shipTrail,
      );

      ctx.restore();
      ctx.restore();

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  function clientToVirtual(clientX: number, clientY: number): Vec2 {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * VIRTUAL_WIDTH,
      y: ((clientY - rect.top) / rect.height) * VIRTUAL_HEIGHT,
    };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = clientToVirtual(e.clientX, e.clientY);
    pointersRef.current.set(e.pointerId, pt);

    if (pointersRef.current.size === 1) {
      dragStartRef.current = {
        x: pt.x,
        y: pt.y,
        camX: camera.x,
        camY: camera.y,
        moved: false,
      };
      pinchStartRef.current = null;
    } else if (pointersRef.current.size === 2) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      pinchStartRef.current = { dist, zoom: camera.zoom };
      dragStartRef.current = null;
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!pointersRef.current.has(e.pointerId)) return;
    const pt = clientToVirtual(e.clientX, e.clientY);
    pointersRef.current.set(e.pointerId, pt);

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const [p1, p2] = Array.from(pointersRef.current.values());
      const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
      const ratio = dist / Math.max(10, pinchStartRef.current.dist);
      const nextZoom = clampZoom(pinchStartRef.current.zoom * ratio);
      onCameraChange({ ...camera, zoom: nextZoom });
      return;
    }

    if (pointersRef.current.size === 1 && dragStartRef.current) {
      const dx = pt.x - dragStartRef.current.x;
      const dy = pt.y - dragStartRef.current.y;
      if (Math.hypot(dx, dy) > 8) {
        dragStartRef.current.moved = true;
      }
      if (dragStartRef.current.moved) {
        onCameraChange({
          ...camera,
          x: clampPan(dragStartRef.current.camX - dx / camera.zoom, -950, 950),
          y: clampPan(dragStartRef.current.camY - dy / camera.zoom, -650, 580),
        });
      }
    }
  }

  function handlePointerUp(e: React.PointerEvent<HTMLCanvasElement>) {
    const pt = clientToVirtual(e.clientX, e.clientY);
    const wasSingleTap =
      pointersRef.current.size === 1 && dragStartRef.current && !dragStartRef.current.moved;

    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
    }

    if (wasSingleTap) {
      const worldPt = virtualToWorld(pt, camera);
      // Hit-test em todos os corpos celestes (área confortável para toque)
      let hitBody: CelestialBody | null = null;
      let bestDist = Infinity;
      for (const body of bodies) {
        const hitR = Math.max(44, body.visualRadius + 18);
        const d = Math.hypot(worldPt.x - body.position.x, worldPt.y - body.position.y);
        if (d <= hitR && d < bestDist) {
          bestDist = d;
          hitBody = body;
        }
      }

      if (hitBody) {
        // Se já estava selecionado no modo Missão e o jogador tocar novamente, adiciona salto direto!
        if (selectedBodyId === hitBody.id && mode === 'missao' && onQuickAddBody) {
          onQuickAddBody(hitBody.id);
        } else {
          onSelectBody(hitBody.id, worldToVirtual(hitBody.position, camera));
        }
      } else {
        if (selectedBodyId) {
          onSelectBody(null);
        } else if (mode === 'observavel' && onFlyToPoint) {
          onFlyToPoint(worldPt);
        }
      }
    }
  }

  function handleWheel(e: React.WheelEvent<HTMLCanvasElement>) {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.91;
    const nextZoom = clampZoom(camera.zoom * zoomFactor);
    onCameraChange({ ...camera, zoom: nextZoom });
  }

  return (
    <canvas
      ref={canvasRef}
      className="universe-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
    />
  );
};

export function clampZoom(z: number): number {
  return Math.max(0.55, Math.min(2.15, Number(z.toFixed(3))));
}

function clampPan(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
