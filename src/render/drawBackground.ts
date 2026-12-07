import { PALETTE } from './palette.ts';

interface Star {
  x: number;
  y: number;
  r: number;
  color: string;
  baseAlpha: number;
  phase: number;
  speed: number;
  parallax: number;
}

interface SparkleStar {
  x: number;
  y: number;
  size: number;
  color: string;
  phase: number;
  parallax: number;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  color: string;
}

// Gerador pseudo-aleatório determinístico para composição visual limpa e estável
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(4219);
const STAR_COLORS = ['#FFFFFF', '#FFFFFF', '#BAE6FD', '#FDE68A', '#C4B5FD'];

const STARS: Star[] = Array.from({ length: 115 }, () => ({
  x: (rng() - 0.5) * 3000,
  y: (rng() - 0.5) * 1900,
  r: 1.1 + rng() * 1.9,
  color: STAR_COLORS[Math.floor(rng() * STAR_COLORS.length)],
  baseAlpha: 0.35 + rng() * 0.55,
  phase: rng() * Math.PI * 2,
  speed: 0.7 + rng() * 1.4,
  parallax: 0.18 + rng() * 0.25,
}));

const SPARKLES: SparkleStar[] = [
  { x: -120, y: -470, size: 14, color: '#E0F2FE', phase: 0.2, parallax: 0.28 },
  { x: 640, y: -330, size: 12, color: '#FDE68A', phase: 1.7, parallax: 0.25 },
  { x: -690, y: 210, size: 12, color: '#C4B5FD', phase: 3.1, parallax: 0.26 },
  { x: 520, y: 290, size: 11, color: '#BAE6FD', phase: 2.3, parallax: 0.24 },
  { x: -410, y: -390, size: 10, color: '#E0F2FE', phase: 4.4, parallax: 0.22 },
  { x: 240, y: -180, size: 10, color: '#FDE68A', phase: 0.9, parallax: 0.3 },
];

const PARTICLES: DustParticle[] = Array.from({ length: 28 }, () => ({
  x: (rng() - 0.5) * 2200,
  y: (rng() - 0.5) * 1300,
  vx: (rng() - 0.5) * 6,
  vy: (rng() - 0.5) * 4,
  r: 1.2 + rng() * 1.6,
  alpha: 0.14 + rng() * 0.22,
  color: rng() > 0.5 ? '#BAE6FD' : '#C4B5FD',
}));

/**
 * Desenha o espaço profundo fiel à referência:
 * - Gradiente #090D22 -> #12193A -> #0C142B
 * - Formas orgânicas suaves de nebulosa em baixa opacidade
 * - Estrelas discretas cintilando levemente e brilhos flat de 4 pontas
 */
export function drawSpaceBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  camY: number,
  timeSec: number,
): void {
  // 1. Gradiente principal do espaço
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, PALETTE.bgStart);
  grad.addColorStop(0.55, PALETTE.bgMid);
  grad.addColorStop(1, PALETTE.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.46;

  // 2. Nebulosas suaves em Flat Design com movimento sutil
  const driftX = Math.sin(timeSec * 0.08) * 18;
  const driftY = Math.cos(timeSec * 0.06) * 12;

  drawNebulaEllipse(
    ctx,
    cx - 520 - camX * 0.12 + driftX,
    cy - 140 - camY * 0.12 + driftY,
    430,
    260,
    PALETTE.nebulaViolet,
    0.34,
  );
  drawNebulaEllipse(
    ctx,
    cx + 420 - camX * 0.14 - driftX * 0.8,
    cy - 100 - camY * 0.14 + driftY * 0.6,
    490,
    295,
    PALETTE.nebulaTeal,
    0.34,
  );
  drawNebulaEllipse(
    ctx,
    cx - camX * 0.1,
    cy + 190 - camY * 0.1 - driftY * 0.7,
    530,
    220,
    PALETTE.nebulaIndigo,
    0.28,
  );

  // 3. Estrelas discretas com cintilação sutil
  for (const s of STARS) {
    const sx = cx + s.x - camX * s.parallax;
    const sy = cy + s.y - camY * s.parallax;
    if (sx < -20 || sx > width + 20 || sy < -20 || sy > height + 20) continue;

    const twinkle = 0.72 + 0.28 * Math.sin(timeSec * s.speed + s.phase);
    ctx.globalAlpha = s.baseAlpha * twinkle;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Estrelas de 4 pontas (destaque flat)
  for (const sp of SPARKLES) {
    const sx = cx + sp.x - camX * sp.parallax;
    const sy = cy + sp.y - camY * sp.parallax;
    if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

    const scale = 0.88 + 0.14 * Math.sin(timeSec * 1.1 + sp.phase);
    const sz = sp.size * scale;
    const inner = sz * 0.24;

    ctx.globalAlpha = 0.78 + 0.18 * Math.sin(timeSec * 1.4 + sp.phase);
    ctx.fillStyle = sp.color;
    ctx.beginPath();
    ctx.moveTo(sx, sy - sz);
    ctx.lineTo(sx + inner, sy - inner);
    ctx.lineTo(sx + sz, sy);
    ctx.lineTo(sx + inner, sy + inner);
    ctx.lineTo(sx, sy + sz);
    ctx.lineTo(sx - inner, sy + inner);
    ctx.lineTo(sx - sz, sy);
    ctx.lineTo(sx - inner, sy - inner);
    ctx.closePath();
    ctx.fill();
  }

  // 5. Partículas flutuantes discretas
  for (const p of PARTICLES) {
    const px = ((cx + p.x + timeSec * p.vx - camX * 0.35 + 3000) % (width + 120)) - 60;
    const py = ((cy + p.y + timeSec * p.vy - camY * 0.35 + 2000) % (height + 120)) - 60;
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.globalAlpha = 1;
}

function drawNebulaEllipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
