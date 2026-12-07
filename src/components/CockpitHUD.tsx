import React from 'react';
import type { GameMode, ShipSpec } from '../core/types.ts';

interface CockpitHUDProps {
  mode: GameMode;
  onModeChange: (mode: GameMode) => void;
  ships: ShipSpec[];
  selectedShipIndex: number;
  onPrevShip: () => void;
  onNextShip: () => void;
  shipTimeYears: number;
  earthTimeYears: number;
  maxEarthYears: number;
  isSimulatingFlight: boolean;
}

/**
 * Moldura / HUD inferior estilo cockpit fiel ao SVG de referência:
 * - Diagonais em ciano (#38BDF8) com abas escuras translúcidas
 * - Esquerda: seletor MODO DE JOGO (MISSÃO | OBSERVÁVEL)
 * - Centro: SELEÇÃO DE NAVES com setas < e > e silhueta flutuante
 * - Direita: TEMPO DE MISSÃO (Nave) e TEMPO PASSADO NA TERRA
 * - Base: faixa estilizada da TERRA / PONTO DE PARTIDA
 */
export const CockpitHUD: React.FC<CockpitHUDProps> = ({
  mode,
  onModeChange,
  ships,
  selectedShipIndex,
  onPrevShip,
  onNextShip,
  shipTimeYears,
  earthTimeYears,
  maxEarthYears,
  isSimulatingFlight,
}) => {
  const currentShip = ships[selectedShipIndex];
  const prevShip = ships[(selectedShipIndex - 1 + ships.length) % ships.length];
  const nextShip = ships[(selectedShipIndex + 1) % ships.length];
  const isOverTime = mode === 'missao' && earthTimeYears > maxEarthYears;

  return (
    <div className="cockpit-hud-layer" aria-label="Painel de controle da nave">
      <svg
        viewBox="0 0 1920 1080"
        className="cockpit-hud-svg"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id="earthHorizonClip">
            <rect x="0" y="985" width="1920" height="95" />
          </clipPath>
        </defs>

        {/* Áreas laterais translúcidas abaixo das linhas diagonais */}
        <polygon points="0,535 780,985 0,985" fill="#070B1A" fillOpacity="0.72" />
        <polygon points="1920,535 1140,985 1920,985" fill="#070B1A" fillOpacity="0.72" />

        {/* Linhas diagonais em ciano */}
        <line x1="0" y1="535" x2="780" y2="985" stroke="#38BDF8" strokeWidth="4" opacity="0.85" />
        <line x1="1920" y1="535" x2="1140" y2="985" stroke="#38BDF8" strokeWidth="4" opacity="0.85" />

        {/* FAIXA DA TERRA / PONTO DE PARTIDA (Base) */}
        <g clipPath="url(#earthHorizonClip)">
          <rect x="0" y="985" width="1920" height="95" fill="#0284C7" />
          <ellipse cx="960" cy="1160" rx="1150" ry="165" fill="#0EA5E9" />
          <path d="M180,1080 Q260,1010 420,1025 Q540,1040 590,1080 Z" fill="#22C55E" />
          <path d="M740,1080 Q850,1005 1040,1012 Q1190,1020 1260,1080 Z" fill="#22C55E" />
          <path d="M840,1080 Q920,1035 1060,1045 Q1130,1055 1160,1080 Z" fill="#4ADE80" />
          <path d="M1420,1080 Q1520,1015 1680,1028 Q1790,1040 1830,1080 Z" fill="#22C55E" />
          <rect x="310" y="1010" width="140" height="16" rx="8" fill="#FFFFFF" opacity="0.75" />
          <rect x="1290" y="1015" width="170" height="16" rx="8" fill="#FFFFFF" opacity="0.75" />
          <rect x="640" y="1028" width="90" height="12" rx="6" fill="#FFFFFF" opacity="0.6" />
          <rect x="890" y="996" width="140" height="18" rx="6" fill="#1E293B" />
          <rect x="920" y="992" width="80" height="8" rx="4" fill="#38BDF8" />
        </g>

        {/* Linha do horizonte da Terra */}
        <line x1="0" y1="985" x2="1920" y2="985" stroke="#7DD3FC" strokeWidth="5" />
        <text
          x="960"
          y="1055"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="16"
          fontWeight="800"
          letterSpacing="2"
          opacity="0.95"
        >
          PONTO DE PARTIDA: TERRA
        </text>

        {/* HUD ESQUERDO: MODO DE JOGO */}
        <g transform="translate(45, 845)">
          <text
            x="175"
            y="16"
            textAnchor="middle"
            fill="#38BDF8"
            fontSize="14"
            fontWeight="800"
            letterSpacing="1.5"
          >
            MODO DE JOGO
          </text>
          <rect x="0" y="28" width="350" height="82" rx="20" fill="#111936" stroke="#38BDF8" strokeWidth="3" />

          <g
            className="cockpit-interactive"
            onClick={() => onModeChange('missao')}
            role="button"
            tabIndex={0}
            aria-label="Ativar modo Missão"
          >
            <rect
              x="12"
              y="40"
              width="158"
              height="58"
              rx="14"
              fill={mode === 'missao' ? '#0EA5E9' : '#1E293B'}
            />
            <text
              x="91"
              y="75"
              textAnchor="middle"
              fill={mode === 'missao' ? '#FFFFFF' : '#94A3B8'}
              fontSize="17"
              fontWeight="800"
              letterSpacing="0.8"
            >
              MISSÃO
            </text>
          </g>

          <g
            className="cockpit-interactive"
            onClick={() => onModeChange('observavel')}
            role="button"
            tabIndex={0}
            aria-label="Ativar modo Observável"
          >
            <rect
              x="180"
              y="40"
              width="158"
              height="58"
              rx="14"
              fill={mode === 'observavel' ? '#0EA5E9' : '#1E293B'}
            />
            <text
              x="259"
              y="75"
              textAnchor="middle"
              fill={mode === 'observavel' ? '#FFFFFF' : '#94A3B8'}
              fontSize="17"
              fontWeight="800"
              letterSpacing="0.8"
            >
              OBSERVÁVEL
            </text>
          </g>
        </g>

        {/* HUD CENTRAL: SELEÇÃO DE NAVES */}
        <g transform="translate(760, 800)">
          <text
            x="200"
            y="16"
            textAnchor="middle"
            fill="#38BDF8"
            fontSize="14"
            fontWeight="800"
            letterSpacing="1.5"
          >
            SELEÇÃO DE NAVES
          </text>

          {/* Seta Esquerda */}
          <g
            className={`cockpit-interactive ${isSimulatingFlight ? 'is-disabled' : ''}`}
            onClick={() => !isSimulatingFlight && onPrevShip()}
            role="button"
            aria-label="Nave anterior"
          >
            <circle cx="30" cy="115" r="24" fill="#111936" stroke="#38BDF8" strokeWidth="2.5" />
            <polyline
              points="35,103 23,115 35,127"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Nave Esquerda (inativa) */}
          <g transform="translate(100, 108)" opacity="0.55">
            <rect x="-14" y="-12" width="28" height="36" rx="4" fill={prevShip.primaryColor} />
            <rect x="-7" y="-34" width="14" height="24" rx="5" fill={prevShip.secondaryColor} />
            <polygon points="-24,24 -14,2 -14,24" fill={prevShip.wingColor} />
            <polygon points="24,24 14,2 14,24" fill={prevShip.wingColor} />
          </g>

          {/* Nave Central (ativa e flutuante) */}
          <g className="ship-float" transform="translate(200, 96)">
            <polygon points="-10,38 10,38 0,64" fill="#F97316" />
            <polygon points="-5,38 5,38 0,54" fill="#FACC15" />
            <polygon points="-32,34 -16,0 -16,34" fill={currentShip.wingColor} />
            <polygon points="32,34 16,0 16,34" fill={currentShip.wingColor} />
            <rect x="-18" y="-10" width="36" height="46" rx="6" fill={currentShip.primaryColor} />
            <path d="M-11,-10 L-8,-46 Q0,-58 8,-46 L11,-10 Z" fill={currentShip.secondaryColor} />
            <circle cx="0" cy="-22" r="5" fill="#E0F2FE" />
            <rect x="-6" y="4" width="12" height="22" rx="3" fill="#E0F2FE" opacity="0.85" />
          </g>

          {/* Nave Direita (inativa) */}
          <g transform="translate(300, 108)" opacity="0.55">
            <rect x="-16" y="-12" width="32" height="36" rx="6" fill={nextShip.primaryColor} />
            <rect x="-8" y="-32" width="16" height="22" rx="4" fill={nextShip.secondaryColor} />
            <rect x="-24" y="6" width="8" height="18" rx="2" fill={nextShip.wingColor} />
            <rect x="16" y="6" width="8" height="18" rx="2" fill={nextShip.wingColor} />
          </g>

          {/* Seta Direita */}
          <g
            className={`cockpit-interactive ${isSimulatingFlight ? 'is-disabled' : ''}`}
            onClick={() => !isSimulatingFlight && onNextShip()}
            role="button"
            aria-label="Próxima nave"
          >
            <circle cx="370" cy="115" r="24" fill="#111936" stroke="#38BDF8" strokeWidth="2.5" />
            <polyline
              points="365,103 377,115 365,127"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Nome e atributo principal da nave ativa */}
          <text
            x="200"
            y="164"
            textAnchor="middle"
            fill="#F8FAFC"
            fontSize="12"
            fontWeight="800"
            letterSpacing="1"
          >
            {currentShip.name} · {currentShip.baseSpeedLyPerYear.toFixed(2)} al/ano
          </text>
        </g>

        {/* HUD DIREITO: TEMPO DE MISSÃO vs TEMPO NA TERRA */}
        <g transform="translate(1485, 845)">
          <text
            x="195"
            y="16"
            textAnchor="middle"
            fill="#38BDF8"
            fontSize="14"
            fontWeight="800"
            letterSpacing="1.5"
          >
            TEMPO DE MISSÃO
          </text>
          <rect
            x="0"
            y="28"
            width="390"
            height="82"
            rx="20"
            fill="#111936"
            stroke={isOverTime ? '#F87171' : '#38BDF8'}
            strokeWidth="3"
          />
          <text x="22" y="61" fill="#94A3B8" fontSize="14" fontWeight="700">
            TEMPO DE MISSÃO (NAVE):{' '}
            <tspan fill="#38BDF8" fontWeight="800">
              {shipTimeYears.toFixed(1)} ANOS
            </tspan>
          </text>
          <text x="22" y="90" fill="#94A3B8" fontSize="14" fontWeight="700">
            TEMPO PASSADO NA TERRA:{' '}
            <tspan fill={isOverTime ? '#F87171' : '#FBBF24'} fontWeight="800">
              {earthTimeYears.toFixed(1)} ANOS
            </tspan>
          </text>
        </g>
      </svg>
    </div>
  );
};
