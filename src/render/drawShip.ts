import type { ShipSpec, Vec2 } from '../core/types.ts';

/**
 * Desenha a nave do jogador no mapa em estilo Flat Design fiel ao HUD central,
 * com rotação suave na direção do vetor de movimento e chama animada no propulsor.
 */
export function drawPlayerShip(
  ctx: CanvasRenderingContext2D,
  pos: Vec2,
  angleRad: number,
  ship: ShipSpec,
  thrusting: boolean,
  timeSec: number,
  trail: Vec2[],
): void {
  // Rastro sutil da nave
  if (trail.length > 1) {
    ctx.save();
    for (let i = 1; i < trail.length; i++) {
      const alpha = (i / trail.length) * 0.45;
      ctx.strokeStyle = ship.secondaryColor;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.5 * (i / trail.length);
      ctx.beginPath();
      ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
      ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(pos.x, pos.y);
  // A nave na arte aponta para cima (-Y), então somamos +PI/2 ao ângulo matemático (+X)
  ctx.rotate(angleRad + Math.PI / 2);
  const scale = 0.56;
  ctx.scale(scale, scale);

  // Halo discreto para manter identificação fácil sem poluir a tela
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = ship.secondaryColor;
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Chama do propulsor
  const flameScale = thrusting ? 1.15 + 0.25 * Math.sin(timeSec * 24) : 0.72 + 0.12 * Math.sin(timeSec * 10);
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(-9, 34);
  ctx.lineTo(9, 34);
  ctx.lineTo(0, 34 + 26 * flameScale);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(-4.5, 34);
  ctx.lineTo(4.5, 34);
  ctx.lineTo(0, 34 + 16 * flameScale);
  ctx.closePath();
  ctx.fill();

  // Asas laterais
  ctx.fillStyle = ship.wingColor;
  ctx.beginPath();
  ctx.moveTo(-30, 32);
  ctx.lineTo(-15, -2);
  ctx.lineTo(-15, 32);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(30, 32);
  ctx.lineTo(15, -2);
  ctx.lineTo(15, 32);
  ctx.closePath();
  ctx.fill();

  // Corpo principal
  ctx.fillStyle = ship.primaryColor;
  ctx.beginPath();
  ctx.roundRect(-16, -10, 32, 44, 6);
  ctx.fill();

  // Nariz
  ctx.fillStyle = ship.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(-7, -44);
  ctx.quadraticCurveTo(0, -56, 7, -44);
  ctx.lineTo(10, -10);
  ctx.closePath();
  ctx.fill();

  // Janela / Cockpit
  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.arc(0, -21, 5, 0, Math.PI * 2);
  ctx.fill();

  // Detalhe central
  ctx.globalAlpha = 0.85;
  ctx.fillRect(-5.5, 4, 11, 20);

  ctx.restore();
}
