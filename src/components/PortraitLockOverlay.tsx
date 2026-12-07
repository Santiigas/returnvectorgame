import React from 'react';

interface PortraitLockOverlayProps {
  visible: boolean;
}

/**
 * Overlay obrigatório para dispositivos móveis/tablets em orientação retrato (portrait).
 * Bloqueia toda interação até o jogador girar o dispositivo para paisagem (16:9 horizontal).
 */
export const PortraitLockOverlay: React.FC<PortraitLockOverlayProps> = ({ visible }) => {
  if (!visible) return null;

  return (
    <div className="portrait-lock" role="dialog" aria-modal="true" aria-label="Aviso de orientação">
      <div className="portrait-lock__card">
        <div className="portrait-lock__icon" aria-hidden="true">
          <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
            <rect
              x="22"
              y="10"
              width="28"
              height="52"
              rx="6"
              stroke="#38BDF8"
              strokeWidth="3"
              fill="#111936"
            />
            <circle cx="36" cy="54" r="2.2" fill="#38BDF8" />
            <path
              d="M57 26C60 32 59 40 54 45"
              stroke="#FACC15"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <polyline
              points="53,39 54,46 61,44"
              stroke="#FACC15"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h2 className="portrait-lock__title">RETURN VECTOR</h2>
        <p className="portrait-lock__text">Gire o dispositivo para o modo paisagem para jogar</p>
        <span className="portrait-lock__hint">Formato panorâmico 16:9 necessário</span>
      </div>
    </div>
  );
};
