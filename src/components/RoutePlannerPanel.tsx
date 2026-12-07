import React, { useState } from 'react';
import type { MissionConfig, RouteSimulation } from '../core/types.ts';
import { getBodyById } from '../core/universe.ts';

interface RoutePlannerPanelProps {
  mission: MissionConfig;
  simulation: RouteSimulation;
  isSimulatingFlight: boolean;
  onUndoWaypoint: () => void;
  onClearRoute: () => void;
  onExecuteRoute: () => void;
}

/**
 * Painel estratégico de Planejamento de Rota para a Missão 01.
 * Mostra claramente: sequência de saltos, limite de saltos, distância,
 * assistência gravitacional, riscos/dilatação e tempo na nave vs tempo na Terra.
 */
export const RoutePlannerPanel: React.FC<RoutePlannerPanelProps> = ({
  mission,
  simulation,
  isSimulatingFlight,
  onUndoWaypoint,
  onClearRoute,
  onExecuteRoute,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  const canExecute =
    !isSimulatingFlight &&
    simulation.legs.length > 0 &&
    simulation.jumpsUsed <= mission.maxJumps;

  return (
    <section
      className={`planner-panel ${collapsed ? 'is-collapsed' : ''}`}
      aria-label="Planejador de rota da missão"
    >
      <div className="planner-panel__header">
        <div>
          <div className="planner-panel__eyebrow">PLANEJADOR DE VETOR</div>
          <h3 className="planner-panel__title">Ida e Retorno — {mission.code}</h3>
        </div>
        <button
          type="button"
          className="planner-toggle-btn"
          onClick={() => setCollapsed((c) => !c)}
          aria-label={collapsed ? 'Expandir planejador' : 'Recolher planejador'}
        >
          {collapsed ? '▾' : '▴'}
        </button>
      </div>

      {!collapsed && (
        <div className="planner-panel__content">
          {/* Barra de restrições */}
          <div className="planner-constraints">
            <div className={`constraint-box ${simulation.jumpsUsed > mission.maxJumps ? 'is-bad' : ''}`}>
              <span className="constraint-box__label">SALTOS</span>
              <span className="constraint-box__val">
                {simulation.jumpsUsed} / {mission.maxJumps}
              </span>
            </div>
            <div
              className={`constraint-box ${
                simulation.totalEarthTimeYears > mission.maxEarthYears ? 'is-bad' : ''
              }`}
            >
              <span className="constraint-box__label">PRAZO TERRA</span>
              <span className="constraint-box__val">
                {simulation.totalEarthTimeYears.toFixed(1)} / {mission.maxEarthYears}a
              </span>
            </div>
            <div className="constraint-box">
              <span className="constraint-box__label">DISTÂNCIA</span>
              <span className="constraint-box__val">{simulation.totalDistanceLy.toFixed(1)} al</span>
            </div>
          </div>

          {/* Checklist de objetivos */}
          <div className="planner-checklist">
            <span className={`check-pill ${simulation.reachedObjective ? 'is-ok' : ''}`}>
              {simulation.reachedObjective ? '✓' : '○'} Sistema Aethelgard
            </span>
            <span className={`check-pill ${simulation.returnedToEarth ? 'is-ok' : ''}`}>
              {simulation.returnedToEarth ? '✓' : '○'} Retorno à Terra
            </span>
          </div>

          {/* Lista de saltos planejados */}
          <div className="planner-legs">
            {simulation.legs.length === 0 ? (
              <div className="planner-empty">
                Toque em um corpo celeste no mapa e clique em <strong>+ ADICIONAR À ROTA</strong>{' '}
                (ou toque 2x) para traçar seu vetor a partir da Terra.
              </div>
            ) : (
              simulation.legs.map((leg) => {
                const fromName = getBodyById(leg.fromId)?.name ?? leg.fromId;
                const toName = getBodyById(leg.toId)?.name ?? leg.toId;
                return (
                  <div key={leg.index} className={`leg-item leg-item--${leg.riskLevel}`}>
                    <div className="leg-item__top">
                      <span className="leg-item__route">
                        {leg.index + 1}. {fromName} → {toName}
                      </span>
                      <span className="leg-item__time">
                        {leg.isCaptured ? 'CAPTURA' : `${leg.earthTimeYears.toFixed(1)}a Terra`}
                      </span>
                    </div>
                    <div className="leg-item__meta">
                      <span>{leg.distanceLy.toFixed(1)} al</span>
                      <span>Nave: {leg.shipTimeYears.toFixed(1)}a</span>
                      <span>Dilatação: {leg.dilationFactor.toFixed(2)}x</span>
                    </div>
                    {leg.effects.length > 0 && (
                      <div className="leg-item__effects">
                        {leg.effects.slice(0, 2).map((eff, idx) => (
                          <div key={idx} className={`effect-line effect-line--${eff.type}`}>
                            {eff.type === 'slingshot' ? '⚡ ' : eff.type === 'capture' ? '✕ ' : '⚠ '}
                            {eff.description}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Diagnóstico da viabilidade */}
          <div className={`planner-status planner-status--${simulation.status}`}>
            {simulation.summaryReason}
          </div>

          {/* Controles de ação */}
          <div className="planner-actions">
            <button
              type="button"
              className="cc-btn cc-btn--ghost"
              disabled={simulation.legs.length === 0 || isSimulatingFlight}
              onClick={onUndoWaypoint}
            >
              DESFAZER
            </button>
            <button
              type="button"
              className="cc-btn cc-btn--ghost"
              disabled={simulation.legs.length === 0 || isSimulatingFlight}
              onClick={onClearRoute}
            >
              LIMPAR
            </button>
            <button
              type="button"
              className="cc-btn cc-btn--execute"
              disabled={!canExecute}
              onClick={onExecuteRoute}
            >
              {isSimulatingFlight ? 'EM VOO...' : 'EXECUTAR ROTA'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
