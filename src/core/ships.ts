import type { ShipSpec } from './types.ts';

/**
 * Três naves selecionáveis no HUD central, mantendo exatamente a paleta da referência
 * (#0284C7/#38BDF8, #7C3AED/#A78BFA e #059669/#34D399) e oferecendo perfis estratégicos reais.
 */
export const SHIPS: ShipSpec[] = [
  {
    id: 'vetor-01',
    name: 'VETOR-01 PIONEIRA',
    classLabel: 'Exploradora Equilibrada',
    baseSpeedLyPerYear: 0.88,
    slingshotMultiplier: 1.05,
    timeShieldFactor: 1.0,
    primaryColor: '#0284C7',
    secondaryColor: '#38BDF8',
    wingColor: '#0369A1',
    description:
      'Nave padrão da Frota Terrestre. Equilibra velocidade de cruzeiro e aproveitamento de estilingue gravitacional.',
  },
  {
    id: 'eter-07',
    name: 'ÉTER-07 VELOCISTA',
    classLabel: 'Interceptadora de Estilingue',
    baseSpeedLyPerYear: 0.98,
    slingshotMultiplier: 1.28,
    timeShieldFactor: 0.84,
    primaryColor: '#7C3AED',
    secondaryColor: '#A78BFA',
    wingColor: '#5B21B6',
    description:
      'Propulsores leves com ganho superior em assistências gravitacionais, porém mais sensível à dilatação temporal.',
  },
  {
    id: 'bastiao-04',
    name: 'BASTIÃO-04 CRONOS',
    classLabel: 'Nave de Blindagem Temporal',
    baseSpeedLyPerYear: 0.78,
    slingshotMultiplier: 0.95,
    timeShieldFactor: 1.42,
    primaryColor: '#059669',
    secondaryColor: '#34D399',
    wingColor: '#047857',
    description:
      'Casco com estabilizador relativístico que reduz em até 30% a dilatação temporal próxima a massas extremas.',
  },
];

export function getShipById(id: string): ShipSpec {
  return SHIPS.find((s) => s.id === id) ?? SHIPS[0];
}
