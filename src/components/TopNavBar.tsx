import React from 'react';
import type { GameMode, MissionConfig, ShipSpec } from '../core/types.ts';

interface TopNavBarProps {
  mode: GameMode;
  mission: MissionConfig;
  ship: ShipSpec;
  zoom: number;
  distanceLy: number;
  localDilationFactor: number;
  activeZoneLabel: string;
  showGravityZones: boolean;
  onToggleGravityZones: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onCenterShip: () => void;
  onCenterEarth: () => void;
  onOpenBriefing: () => void;
}

/**
 * Barra superior minimalista de telemetria e câmera.
 * Separa claramente Distância (al), Velocidade (al/ano) e Dilatação Relativa (x).
 */
export const TopNavBar: React.FC<TopNavBarProps> = ({
  mode,
  mission,
  ship,
  zoom,
  distanceLy,
  localDilationFactor,
  activeZoneLabel,
  showGravityZones,
  onToggleGravityZones,
  onZoomIn,
  onZoomOut,
  onCenterShip,
  onCenterEarth,
  onOpenBriefing,
}) => {
  return (
    <header className="top-nav">
      <div className="top-nav__brand">
        <div className="top-nav__logo-dot" />
        <div>
          <div className="top-nav__title">RETURN VECTOR</div>
          <div className="top-nav__subtitle">
            {mode === 'missao'
              ? `${mission.code} — ${mission.title}`
              : 'MODO OBSERVÁVEL — EXPLORAÇÃO LIVRE'}
          </div>
        </div>
        {mode === 'missao' && (
          <button
            type="button"
            className="nav-chip-btn nav-chip-btn--accent"
            onClick={onOpenBriefing}
          >
            BRIEFING
          </button>
        )}
      </div>

      <div className="top-nav__telemetry">
        <div className="telemetry-pill">
          <span className="telemetry-pill__label">DISTÂNCIA</span>
          <span className="telemetry-pill__value">{distanceLy.toFixed(1)} al</span>
        </div>
        <div className="telemetry-pill">
          <span className="telemetry-pill__label">VELOCIDADE BASE</span>
          <span className="telemetry-pill__value">{ship.baseSpeedLyPerYear.toFixed(2)} al/ano</span>
        </div>
        <div className="telemetry-pill">
          <span className="telemetry-pill__label">DILATAÇÃO LOCAL</span>
          <span
            className={`telemetry-pill__value ${
              localDilationFactor >= 1.5 ? 'is-warning' : 'is-cyan'
            }`}
          >
            {localDilationFactor.toFixed(2)}x
          </span>
        </div>
        {mode === 'observavel' && (
          <div className="telemetry-pill telemetry-pill--wide">
            <span className="telemetry-pill__label">CAMPO ATUAL</span>
            <span className="telemetry-pill__value">{activeZoneLabel}</span>
          </div>
        )}
      </div>

      <div className="top-nav__camera">
        <button
          type="button"
          className={`nav-chip-btn ${showGravityZones ? 'is-active' : ''}`}
          onClick={onToggleGravityZones}
          title="Alternar campos gravitacionais"
        >
          GRAVIDADE
        </button>
        <button type="button" className="nav-chip-btn" onClick={onCenterShip}>
          NAVE
        </button>
        <button type="button" className="nav-chip-btn" onClick={onCenterEarth}>
          TERRA
        </button>
        <div className="zoom-group">
          <button type="button" className="zoom-btn" onClick={onZoomOut} aria-label="Diminuir zoom">
            −
          </button>
          <span className="zoom-label">{Math.round(zoom * 100)}%</span>
          <button type="button" className="zoom-btn" onClick={onZoomIn} aria-label="Aumentar zoom">
            +
          </button>
        </div>
      </div>
    </header>
  );
};
