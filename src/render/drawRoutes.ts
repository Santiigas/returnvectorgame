import type { CelestialBody, RouteLeg, RouteSimulation, Vec2 } from '../core/types.ts';

/**
 * Avalia ponto em curva quadrática de Bézier (usada para trajetórias com curvatura gravitacional).
 */
export function evalQuadBezier(p0: Vec2, cp: Vec2, p1: Vec2, t: number): Vec2 {
  const mt = 1 - t;
  return {
    x: mt * mt * p0.x + 2 * mt * t * cp.x + t * t * p1.x,
    y: mt * mt * p0.y + 2 * mt * t * cp.y + t * t * p1.y,
  };
}

/**
 * Retorna ângulo tangente da curva quadrática em t.
 */
export function evalQuadBezierAngle(p0: Vec2, cp: Vec2, p1: Vec2, t: number): number {
  const dx = 2 * (1 - t) * (cp.x - p0.x) + 2 * t * (p1.x - cp.x);
  const dy = 2 * (1 - t) * (cp.y - p0.y) + 2 * t * (p1.y - cp.y);
  return Math.atan2(dy, dx);
}

/**
 * Renderiza todas as rotas planejadas (linhas vetoriais elegantes, cores semânticas,
 * setas direcionais, pulso de fluxo e etiquetas de tempo/bônus por salto).
 */
export function drawPlannedRoutes(
  ctx: CanvasRenderingContext2D,
  simulation: RouteSimulation,
  bodies: CelestialBody[],
  timeSec: number,
  activeLegIndex: number | null,
): void {
  const bodyMap = new Map(bodies.map((b) => [b.id, b]));

  for (const leg of simulation.legs) {
    const from = bodyMap.get(leg.fromId);
    const to = bodyMap.get(leg.toId);
    if (!from || !to) continue;

    const color = getLegColor(leg);
    const isCompleted = activeLegIndex !== null && leg.index < activeLegIndex;
    const isCurrent = activeLegIndex !== null && leg.index === activeLegIndex;

    ctx.save();
    // Brilho sutil por baixo
    ctx.strokeStyle = color;
    ctx.lineWidth = isCurrent ? 7 : 5;
    ctx.globalAlpha = isCompleted ? 0.35 : 0.16;
    ctx.beginPath();
    ctx.moveTo(from.position.x, from.position.y);
    ctx.quadraticCurveTo(leg.controlPoint.x, leg.controlPoint.y, to.position.x, to.position.y);
    ctx.stroke();

    // Linha principal animada (tracejada para planejamento, sólida para trecho percorrido)
    ctx.lineWidth = isCurrent ? 3.2 : 2.6;
    ctx.globalAlpha = isCompleted ? 0.95 : 0.88;
    if (!isCompleted) {
      ctx.setLineDash([10, 7]);
      ctx.lineDashOffset = -timeSec * 28;
    }
    ctx.beginPath();
    ctx.moveTo(from.position.x, from.position.y);
    ctx.quadraticCurveTo(leg.controlPoint.x, leg.controlPoint.y, to.position.x, to.position.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Seta direcional no meio da curva
    const mid = evalQuadBezier(from.position, leg.controlPoint, to.position, 0.52);
    const angle = evalQuadBezierAngle(from.position, leg.controlPoint, to.position, 0.52);
    drawArrowHead(ctx, mid.x, mid.y, angle, color);

    // Pílula compacta com o resumo do salto (ex: "+34% • 11,4a")
    const hasSlingshot = leg.effects.some((e) => e.type === 'slingshot');
    const tagText = leg.isCaptured
      ? 'CAPTURA'
      : `${hasSlingshot ? '⚡ ' : ''}${leg.earthTimeYears.toFixed(1)}a Terra`;
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    const w = ctx.measureText(tagText).width + 14;
    const tagY = mid.y - 20;

    ctx.fillStyle = 'rgba(17, 25, 54, 0.92)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(mid.x - w / 2, tagY - 10, w, 20, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, mid.x, tagY + 0.5);

    ctx.restore();
  }
}

function getLegColor(leg: RouteLeg): string {
  switch (leg.riskLevel) {
    case 'fatal':
      return '#F87171';
    case 'warning':
      return '#FBBF24';
    case 'assisted':
      return '#34D399';
    default:
      return '#38BDF8';
  }
}

function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  color: string,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-6, -5.5);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
