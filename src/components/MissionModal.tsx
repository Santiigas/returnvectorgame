import React from 'react';
import type { MissionConfig, RouteSimulation, ShipSpec } from '../core/types.ts';

export type ModalState =
  | { kind: 'briefing' }
  | { kind: 'result'; won: boolean; headline: string; detail: string }
  | null;

interface MissionModalProps {
  modal: ModalState;
  mission: MissionConfig;
  ship: ShipSpec;
  simulation: RouteSimulation;
  onCloseBriefing: () => void;
  onRetryMission: () => void;
  onSwitchToObservable: () => void;
}

export const MissionModal: React.FC<MissionModalProps> = ({
  modal,
  mission,
  ship,
  simulation,
  onCloseBriefing,
  onRetryMission,
  onSwitchToObservable,
}) => {
  if (!modal) return null;

  if (modal.kind === 'briefing') {
    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Briefing da Missão">
        <div className="mission-modal">
          <div className="mission-modal__header">
            <span className="mission-modal__badge">{mission.code}</span>
            <h2>{mission.title}</h2>
          </div>
          <div className="mission-modal__body">
            <p className="mission-modal__brief">{mission.briefing}</p>

            <div className="mission-modal__rules">
              <div className="rule-tile">
                <span className="rule-tile__label">ORIGEM & RETORNO</span>
                <span className="rule-tile__val">TERRA</span>
              </div>
              <div className="rule-tile">
                <span className="rule-tile__label">OBJETIVO</span>
                <span className="rule-tile__val is-gold">AETHELGARD</span>
              </div>
              <div className="rule-tile">
                <span className="rule-tile__label">LIMITE DE SALTOS</span>
                <span className="rule-tile__val">{mission.maxJumps} SALTOS</span>
              </div>
              <div className="rule-tile">
                <span className="rule-tile__label">PRAZO NA TERRA</span>
                <span className="rule-tile__val is-amber">{mission.maxEarthYears} ANOS</span>
              </div>
            </div>

            <div className="mission-modal__tip">
              <strong>Dica Tática:</strong> A rota reta atravessa o campo de{' '}
              <span className="is-magenta">Gargantua-S</span> e causa dilatação temporal severa.
              Explore o flanco leste (<strong>Vespera-4</strong> + <strong>Rigel-VII</strong>) para
              ganhar impulso gravitacional!
            </div>

            <div className="mission-modal__actions">
              <button type="button" className="cc-btn cc-btn--ghost" onClick={onSwitchToObservable}>
                EXPLORAR LIVREMENTE
              </button>
              <button type="button" className="cc-btn cc-btn--execute" onClick={onCloseBriefing}>
                PLANEJAR ROTA
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Resultado da Missão">
      <div className={`mission-modal ${modal.won ? 'is-win' : 'is-loss'}`}>
        <div className="mission-modal__header">
          <span className="mission-modal__badge">
            {modal.won ? 'MISSÃO CONCLUÍDA' : 'FALHA NA MISSÃO'}
          </span>
          <h2>{modal.headline}</h2>
        </div>

        <div className="mission-modal__body">
          <p className="mission-modal__brief">{modal.detail}</p>

          <div className="mission-modal__rules">
            <div className="rule-tile">
              <span className="rule-tile__label">NAVE UTILIZADA</span>
              <span className="rule-tile__val">{ship.name}</span>
            </div>
            <div className="rule-tile">
              <span className="rule-tile__label">DISTÂNCIA TOTAL</span>
              <span className="rule-tile__val">{simulation.totalDistanceLy.toFixed(1)} al</span>
            </div>
            <div className="rule-tile">
              <span className="rule-tile__label">TEMPO DA NAVE</span>
              <span className="rule-tile__val is-cyan">
                {simulation.totalShipTimeYears.toFixed(1)} anos
              </span>
            </div>
            <div className="rule-tile">
              <span className="rule-tile__label">TEMPO NA TERRA</span>
              <span className={`rule-tile__val ${modal.won ? 'is-green' : 'is-red'}`}>
                {simulation.capturedByBlackHole
                  ? '∞ (CAPTURA)'
                  : `${simulation.totalEarthTimeYears.toFixed(1)} anos`}
              </span>
            </div>
          </div>

          <div className="mission-modal__actions">
            <button type="button" className="cc-btn cc-btn--ghost" onClick={onSwitchToObservable}>
              MODO OBSERVÁVEL
            </button>
            <button type="button" className="cc-btn cc-btn--execute" onClick={onRetryMission}>
              REPLANEJAR ROTA
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
