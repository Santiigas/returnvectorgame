import type { CelestialBody, GameMode } from '../core/types.ts';

/**
 * Renderiza todos os corpos celestes em estilo 2D Flat Design fiel à referência visual:
 * - Zonas de influência gravitacional sutis quando relevante
 * - Buraco negro com anéis concêntricos de disco de acreção do roxo ao amarelo
 * - Planeta oceânico com faixas de atmosfera densa, halo externo e sombra crescente
 * - Cometa com cauda em camadas flat
 * - Rotação lenta e pulsação discreta para dar vida sem poluir
 */
export function drawCelestialBody(
  ctx: CanvasRenderingContext2D,
  body: CelestialBody,
  timeSec: number,
  options: {
    isSelected: boolean;
    isInRoute: boolean;
    routeStepNumbers: number[];
    showGravityZones: boolean;
    mode: GameMode;
  },
): void {
  const { x, y } = body.position;
  const r = body.visualRadius;

  ctx.save();
  ctx.translate(x, y);

  // 1. Campos de influência gravitacional (discretos, ficam mais nítidos quando selecionado ou no modo Missão)
  if (options.showGravityZones && body.influenceRadius > 0) {
    const zoneAlpha = options.isSelected ? 0.22 : 0.08;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, body.influenceRadius, 0, Math.PI * 2);
    ctx.strokeStyle = body.kind === 'black_hole' ? '#EC4899' : '#38BDF8';
    ctx.globalAlpha = zoneAlpha + 0.04 * Math.sin(timeSec * 1.4);
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (body.dangerRadius > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, body.dangerRadius, 0, Math.PI * 2);
      ctx.strokeStyle = body.kind === 'black_hole' ? '#F97316' : '#FBBF24';
      ctx.globalAlpha = options.isSelected ? 0.34 : 0.14;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (body.captureRadius > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, body.captureRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#EF4444';
      ctx.globalAlpha = options.isSelected ? 0.12 : 0.05;
      ctx.fill();
      ctx.strokeStyle = '#F87171';
      ctx.globalAlpha = options.isSelected ? 0.45 : 0.2;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  // 2. Desenho específico de cada corpo celeste (Flat Design)
  switch (body.kind) {
    case 'black_hole':
      drawBlackHole(ctx, r, timeSec, body.id === 'cygnus-x');
      break;
    case 'comet':
      drawComet(ctx, r, timeSec);
      break;
    case 'ocean_planet':
      drawOceanPlanet(ctx, r, timeSec);
      break;
    case 'earth':
      drawEarthBody(ctx, r, timeSec);
      break;
    case 'massive_star':
      drawMassiveStar(ctx, r, timeSec);
      break;
    case 'rocky_planet':
      drawRockyPlanet(ctx, r, timeSec);
      break;
    case 'ice_planet':
      drawIcePlanet(ctx, r, timeSec);
      break;
    case 'gas_giant':
      drawGasGiant(ctx, r, timeSec);
      break;
    case 'binary_target':
      drawBinaryTarget(ctx, r, timeSec, options.mode);
      break;
  }

  // 3. Anel de seleção ou presença na rota
  if (options.isSelected) {
    const pulse = 1 + 0.05 * Math.sin(timeSec * 3.2);
    ctx.save();
    ctx.strokeStyle = body.accentColor;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, (r + 14) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (options.isInRoute) {
    ctx.save();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Rótulo limpo abaixo do corpo celeste
  ctx.save();
  ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const labelY = r + (body.kind === 'black_hole' ? 28 : 16);

  // Fundo sutil atrás do texto para legibilidade perfeita
  const metrics = ctx.measureText(body.name);
  const padX = 8;
  const pillW = metrics.width + padX * 2;
  ctx.fillStyle = 'rgba(9, 13, 34, 0.72)';
  roundRect(ctx, -pillW / 2, labelY - 2, pillW, 20, 6);
  ctx.fill();

  ctx.fillStyle = body.isObjective ? '#FEF08A' : options.isSelected ? '#FFFFFF' : '#CBD5E1';
  ctx.fillText(body.name, 0, labelY + 1);

  if (body.isObjective && options.mode === 'missao') {
    ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#FACC15';
    ctx.fillText('OBJETIVO', 0, labelY + 21);
  }
  ctx.restore();

  // 5. Badges numerados de sequência na rota (ex: "1", "2")
  if (options.routeStepNumbers.length > 0) {
    const badgeText = options.routeStepNumbers.join('·');
    ctx.save();
    const bx = r * 0.78;
    const by = -r * 0.78;
    const bw = Math.max(22, badgeText.length * 9 + 10);
    ctx.fillStyle = '#0EA5E9';
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 2;
    roundRect(ctx, bx - bw / 2, by - 11, bw, 22, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, bx, by + 0.5);
    ctx.restore();
  }

  ctx.restore();
}

/** Buraco negro fiel ao SVG de referência (anéis roxo -> rosa -> laranja -> amarelo + horizonte preto) */
function drawBlackHole(
  ctx: CanvasRenderingContext2D,
  r: number,
  timeSec: number,
  isSecondary: boolean,
): void {
  const s = r / 46;
  const pulse = 1 + 0.025 * Math.sin(timeSec * 2.1);

  // Halo externo roxo
  ctx.save();
  ctx.scale(s * pulse, s * pulse);
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = isSecondary ? '#3B0764' : '#4C1D95';
  ctx.beginPath();
  ctx.arc(0, 0, 115, 0, Math.PI * 2);
  ctx.fill();

  // Anéis concêntricos
  ctx.globalAlpha = 0.6;
  ctx.strokeStyle = isSecondary ? '#A855F7' : '#9333EA';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 0, 98, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = '#EC4899';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(0, 0, 82, 0, Math.PI * 2);
  ctx.stroke();

  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#F97316';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(0, 0, 66, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, 53, 0, Math.PI * 2);
  ctx.stroke();

  // Arcos lentos girando para sensação de disco de acreção vivo
  ctx.save();
  ctx.rotate(timeSec * 0.35);
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 3;
  ctx.globalAlpha = 0.65;
  ctx.beginPath();
  ctx.arc(0, 0, 74, 0, Math.PI * 0.55);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 90, Math.PI, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();

  // Horizonte de eventos
  ctx.fillStyle = '#030308';
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.9;
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Cometa fiel ao SVG de referência: cauda em 3 camadas ciano + núcleo com crateras */
function drawComet(ctx: CanvasRenderingContext2D, r: number, timeSec: number): void {
  const s = r / 24;
  const wobble = Math.sin(timeSec * 2.6) * 2;
  ctx.save();
  ctx.scale(s, s);

  // Cauda em camadas flat
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.moveTo(-20, -11);
  ctx.lineTo(100 + wobble, -101);
  ctx.lineTo(20, 19);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 0.7;
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.moveTo(-15, -8);
  ctx.lineTo(80 + wobble * 0.7, -81);
  ctx.lineTo(13, 12);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 0.9;
  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.moveTo(-9, -6);
  ctx.lineTo(55 + wobble * 0.4, -56);
  ctx.lineTo(7, 6);
  ctx.closePath();
  ctx.fill();

  // Núcleo rochoso
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#64748B';
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#94A3B8';
  ctx.beginPath();
  ctx.arc(-3, -3, 19, 0, Math.PI * 2);
  ctx.fill();

  // Crateras flat
  ctx.fillStyle = '#475569';
  ctx.beginPath();
  ctx.arc(-9, -8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(6, 4, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#CBD5E1';
  ctx.beginPath();
  ctx.arc(4, -10, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Planeta oceânico fiel ao SVG de referência (halo verde-água, faixas de nuvens e sombra em crescente) */
function drawOceanPlanet(ctx: CanvasRenderingContext2D, r: number, timeSec: number): void {
  const s = r / 85;
  ctx.save();
  ctx.scale(s, s);

  // Halo atmosfera densa
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#2DD4BF';
  ctx.beginPath();
  ctx.arc(0, 0, 102, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = '#5EEAD4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 93, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Corpo recortado
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 85, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#0369A1';
  ctx.fillRect(-90, -90, 180, 180);

  ctx.globalAlpha = 0.65;
  ctx.fillStyle = '#0EA5E9';
  ctx.beginPath();
  ctx.arc(-25, -25, 65, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.ellipse(-30, 0, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Faixas de nuvens deslizando suavemente (rotação lenta do planeta)
  const drift = ((timeSec * 8) % 180) - 90;
  drawCloudBand(ctx, -100 + drift * 0.25, -55, 170, 16, '#6EE7B7', 0.7);
  drawCloudBand(ctx, -70 - drift * 0.2, -23, 160, 12, '#A7F3D0', 0.55);
  drawCloudBand(ctx, -95 + drift * 0.18, 10, 145, 18, '#34D399', 0.65);
  drawCloudBand(ctx, -50 - drift * 0.15, 43, 130, 14, '#6EE7B7', 0.55);

  // Sombra crescente
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = '#082F49';
  ctx.beginPath();
  ctx.arc(0, 0, 85, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.bezierCurveTo(55, 35, 55, -35, 22, -82);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
  ctx.restore();
}

/** Terra no mapa espacial (representação orbital com continentes verdes e nuvens) */
function drawEarthBody(ctx: CanvasRenderingContext2D, r: number, timeSec: number): void {
  // Halo atmosférico azul celeste
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(0, 0, r + 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = '#7DD3FC';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r + 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#0284C7';
  ctx.fillRect(-r, -r, r * 2, r * 2);

  const shift = Math.sin(timeSec * 0.25) * 4;
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(-r * 0.35 + shift, -r * 0.18, r * 0.42, r * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(r * 0.28 + shift, r * 0.25, r * 0.34, r * 0.24, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4ADE80';
  ctx.beginPath();
  ctx.ellipse(-r * 0.1 + shift, r * 0.45, r * 0.25, r * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  drawCloudBand(ctx, -r * 0.7, -r * 0.45, r * 0.9, 6, '#FFFFFF', 0.75);
  drawCloudBand(ctx, -r * 0.2, r * 0.05, r * 0.85, 5, '#FFFFFF', 0.68);
  ctx.restore();
}

/** Estrela supergigante azul com coroa dupla e pulsação */
function drawMassiveStar(ctx: CanvasRenderingContext2D, r: number, timeSec: number): void {
  const pulse = 1 + 0.04 * Math.sin(timeSec * 1.9);

  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.65 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.32;
  ctx.fillStyle = '#93C5FD';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.3 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 1;
  ctx.fillStyle = '#3B82F6';
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.arc(-r * 0.12, -r * 0.12, r * 0.74, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-r * 0.18, -r * 0.18, r * 0.42, 0, Math.PI * 2);
  ctx.fill();
}

/** Exoplaneta rochoso temperado (Kepler-186f) */
function drawRockyPlanet(ctx: CanvasRenderingContext2D, r: number, timeSec: number): void {
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = '#FB923C';
  ctx.beginPath();
  ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = '#C2410C';
  ctx.fillRect(-r, -r, r * 2, r * 2);

  const shift = Math.sin(timeSec * 0.18) * 3;
  ctx.fillStyle = '#EA580C';
  ctx.beginPath();
  ctx.arc(-r * 0.25 + shift, -r * 0.2, r * 0.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FDBA74';
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(r * 0.2, -r * 0.35, r * 0.4, r * 0.15, -0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = 0.4;
  ctx.fillStyle = '#431407';
  ctx.beginPath();
  ctx.arc(r * 0.55, 0, r * 0.9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Planeta gelado com anéis diagonais estilizados (Crio-9) */
function drawIcePlanet(ctx: CanvasRenderingContext2D, r: number, timeSec: number): void {
  // Parte traseira do anel
  ctx.save();
  ctx.rotate(-0.35 + Math.sin(timeSec * 0.2) * 0.03);
  ctx.strokeStyle = '#C4B5FD';
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.65, r * 0.42, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Corpo gelado
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#5B21B6';
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.fillStyle = '#8B5CF6';
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.25, r * 0.85, 0, Math.PI * 2);
  ctx.fill();
  drawCloudBand(ctx, -r, -r * 0.2, r * 2, 7, '#DDD6FE', 0.55);
  drawCloudBand(ctx, -r, r * 0.25, r * 2, 5, '#C4B5FD', 0.45);
  ctx.restore();

  // Parte frontal do anel
  ctx.save();
  ctx.rotate(-0.35 + Math.sin(timeSec * 0.2) * 0.03);
  ctx.strokeStyle = '#DDD6FE';
  ctx.globalAlpha = 0.85;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.65, r * 0.42, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** Gigante gasoso em faixas quentes + anel duplo (Kronos-V) */
function drawGasGiant(ctx: CanvasRenderingContext2D, r: number, timeSec: number): void {
  ctx.save();
  ctx.rotate(0.28);
  ctx.strokeStyle = '#FCD34D';
  ctx.globalAlpha = 0.45;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.75, r * 0.45, 0, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = '#B45309';
  ctx.fillRect(-r, -r, r * 2, r * 2);

  const drift = Math.sin(timeSec * 0.3) * 5;
  drawCloudBand(ctx, -r + drift, -r * 0.55, r * 2, 10, '#F59E0B', 0.85);
  drawCloudBand(ctx, -r - drift, -r * 0.15, r * 2, 12, '#FDE68A', 0.72);
  drawCloudBand(ctx, -r + drift, r * 0.25, r * 2, 10, '#D97706', 0.8);
  drawCloudBand(ctx, -r, r * 0.6, r * 2, 8, '#92400E', 0.65);
  ctx.restore();

  ctx.save();
  ctx.rotate(0.28);
  ctx.strokeStyle = '#FDE68A';
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 1.75, r * 0.45, 0, 0, Math.PI);
  ctx.stroke();
  ctx.restore();
}

/** Sistema objetivo da Missão 01 (Binário estilizado com marcador tático pulsante) */
function drawBinaryTarget(
  ctx: CanvasRenderingContext2D,
  r: number,
  timeSec: number,
  mode: GameMode,
): void {
  const angle = timeSec * 0.7;

  // Anel tático pulsante do objetivo
  if (mode === 'missao') {
    const pulse = 1 + 0.08 * Math.sin(timeSec * 2.5);
    ctx.save();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, (r + 18) * pulse, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Halo suave
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Estrela principal + companheira em órbita
  const x1 = Math.cos(angle) * 14;
  const y1 = Math.sin(angle) * 14;
  const x2 = Math.cos(angle + Math.PI) * 22;
  const y2 = Math.sin(angle + Math.PI) * 22;

  ctx.strokeStyle = 'rgba(254, 240, 138, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();

  // Estrela dourada
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(x1, y1, r * 0.56, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(x1 - 3, y1 - 3, r * 0.34, 0, Math.PI * 2);
  ctx.fill();

  // Estrela ciano companheira
  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.arc(x2, y2, r * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.arc(x2 - 2, y2 - 2, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawCloudBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.restore();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
