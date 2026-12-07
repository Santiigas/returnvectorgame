import React, { useState } from 'react';
import { WORLD_UNITS_TO_LY, distanceBetween } from '../core/physics.ts';
import type { CelestialBody, GameMode, Vec2 } from '../core/types.ts';
import { getBodyById } from '../core/universe.ts';

interface ContextualCardProps {
  body: CelestialBody;
  anchorScreenPos: Vec2;
  mode: GameMode;
  canAddToRoute: boolean;
  isSimulatingFlight: boolean;
  onAddToRoute: (bodyId: string) => void;
  onFlyToBody: (body: CelestialBody) => void;
  onClose: () => void;
}

const CARD_WIDTH = 385;
const CARD_HEIGHT = 278;

/**
 * Card contextual fiel à referência visual:
 * - Borda colorida conforme tipo do corpo celeste
 * - Cabeçalho preenchido com nome e selo REAL / FICTÍCIO
 * - Linha conectora pontilhada entre o corpo celeste e o card
 * - Medidor visual de influência gravitacional (● ● ● ○ ○) conforme GDD
 * - Botão [DETALHES] e ação direta do modo ativo ([+ ADICIONAR À ROTA] ou [EXPLORAR])
 */
export const ContextualCard: React.FC<ContextualCardProps> = ({
  body,
  anchorScreenPos,
  mode,
  canAddToRoute,
  isSimulatingFlight,
  onAddToRoute,
  onFlyToBody,
  onClose,
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const earth = getBodyById('terra');
  const distFromEarthLy = earth
    ? (distanceBetween(earth.position, body.position) * WORLD_UNITS_TO_LY).toFixed(1)
    : '0.0';

  // Posiciona o card dentro da área segura (acima do cockpit e abaixo da barra superior)
  const preferRight = anchorScreenPos.x < 1260;
  const rawLeft = preferRight ? anchorScreenPos.x + 88 : anchorScreenPos.x - CARD_WIDTH - 88;
  const rawTop = anchorScreenPos.y - CARD_HEIGHT * 0.55;

  const cardLeft = Math.max(410, Math.min(1920 - CARD_WIDTH - 36, rawLeft));
  const cardTop = Math.max(84, Math.min(770 - CARD_HEIGHT, rawTop));

  const lineStartX = anchorScreenPos.x;
  const lineStartY = anchorScreenPos.y;
  const lineEndX = preferRight ? cardLeft : cardLeft + CARD_WIDTH;
  const lineEndY = cardTop + 34;

  return (
    <div className="contextual-layer">
      {/* Linha conectora pontilhada entre corpo celeste e card */}
      <svg className="contextual-connector" viewBox="0 0 1920 1080" aria-hidden="true">
        <line
          x1={lineStartX}
          y1={lineStartY}
          x2={lineEndX}
          y2={lineEndY}
          stroke={body.accentColor}
          strokeWidth="2.6"
          strokeDasharray="6,6"
        />
        <circle cx={lineEndX} cy={lineEndY} r="4.5" fill={body.accentColor} />
      </svg>

      <aside
        className="contextual-card"
        style={{
          left: `${cardLeft}px`,
          top: `${cardTop}px`,
          borderColor: body.accentColor,
        }}
        aria-label={`Informações de ${body.name}`}
      >
        <div className="contextual-card__header" style={{ backgroundColor: body.headerColor }}>
          <div className="contextual-card__title-wrap">
            <span className="contextual-card__title">{body.name}</span>
            <span className="contextual-card__origin-badge">
              {body.origin === 'real' ? 'REAL' : 'FICTÍCIO'}
            </span>
          </div>
          <button
            type="button"
            className="contextual-card__close"
            onClick={onClose}
            aria-label="Fechar card"
          >
            ✕
          </button>
        </div>

        <div className="contextual-card__body">
          <div className="contextual-card__grid">
            <div>
              <span className="cc-label">TIPO:</span>{' '}
              <span className="cc-value">{body.subtitle}</span>
            </div>
            <div>
              <span className="cc-label">GRAVIDADE:</span>{' '}
              <span className="cc-value">{body.gravityG.toFixed(2)} G</span>
            </div>
            <div>
              <span className="cc-label">HABITÁVEL:</span>{' '}
              <span className={`cc-value ${body.habitable ? 'is-green' : 'is-red'}`}>
                {body.habitable ? 'SIM' : 'NÃO'}
              </span>
            </div>
            <div>
              <span className="cc-label">DIST. TERRA:</span>{' '}
              <span className="cc-value">{distFromEarthLy} al</span>
            </div>
          </div>

          <div className="contextual-card__rating-row">
            <span className="cc-label">INFLUÊNCIA GRAVITACIONAL:</span>
            <span className="rating-dots" aria-label={`${body.gravityRating} de 5`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <span
                  key={n}
                  className={`rating-dot ${n <= body.gravityRating ? 'is-filled' : ''}`}
                  style={n <= body.gravityRating ? { backgroundColor: body.accentColor } : undefined}
                />
              ))}
            </span>
            {body.slingshotBonus > 0 && body.kind !== 'black_hole' && (
              <span className="slingshot-tag">
                +{Math.round(body.slingshotBonus * 100)}% ESTILINGUE
              </span>
            )}
          </div>

          <p className="contextual-card__desc">{showDetails ? body.details : body.description}</p>

          <div className="contextual-card__actions">
            {mode === 'missao' ? (
              <button
                type="button"
                className="cc-btn cc-btn--primary"
                disabled={!canAddToRoute || isSimulatingFlight}
                onClick={() => onAddToRoute(body.id)}
              >
                + ADICIONAR À ROTA
              </button>
            ) : (
              <button
                type="button"
                className="cc-btn cc-btn--primary"
                onClick={() => onFlyToBody(body)}
              >
                EXPLORAR / VOAR
              </button>
            )}
            <button
              type="button"
              className="cc-btn cc-btn--ghost"
              onClick={() => setShowDetails((v) => !v)}
            >
              {showDetails ? 'RESUMO' : 'DETALHES'}
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
