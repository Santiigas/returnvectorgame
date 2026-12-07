import type { MissionConfig } from './types.ts';

export const MISSION_01: MissionConfig = {
  id: 'mission-01',
  code: 'MISSÃO 01',
  title: 'Impedir os Devoradores de Estrelas',
  briefing:
    'Parta da Terra, alcance o Sistema Aethelgard para ativar o pulso estabilizador e retorne à Terra. O caminho direto atravessa o buraco negro Gargantua-S — planeje sua rota usando assistências gravitacionais sem estourar o limite de 5 saltos nem o prazo de 90 anos na Terra.',
  originId: 'terra',
  objectiveId: 'aethelgard',
  maxJumps: 5,
  maxEarthYears: 90,
};
