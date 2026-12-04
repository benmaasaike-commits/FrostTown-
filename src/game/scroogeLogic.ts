export type ScroogePhase = 1 | 2 | 3;

export const SCROOGE_PHASES: Record<ScroogePhase, {
  hpFloorRatio: number;
  rallyInterval: number;
  rallyCap: number;
  invoiceCount: number;
  rallyKinds: string[];
}> = {
  1: { hpFloorRatio: 2 / 3, rallyInterval: 10, rallyCap: 3, invoiceCount: 1, rallyKinds: ['snowman_basic'] },
  2: { hpFloorRatio: 1 / 3, rallyInterval: 8, rallyCap: 4, invoiceCount: 2, rallyKinds: ['snowman_fast', 'snowman_ranged'] },
  3: { hpFloorRatio: 0, rallyInterval: 6.5, rallyCap: 6, invoiceCount: 3, rallyKinds: ['snowman_shield', 'snowman_captain'] },
};

export function getScroogePhase(health: number, maxHealth: number): ScroogePhase {
  const ratio = health / Math.max(1, maxHealth);
  return ratio > 2 / 3 ? 1 : ratio > 1 / 3 ? 2 : 3;
}

export function getScroogeRallyInterval(phase: ScroogePhase): number {
  return SCROOGE_PHASES[phase].rallyInterval;
}

export function getScroogeRallyCap(phase: ScroogePhase): number {
  return SCROOGE_PHASES[phase].rallyCap;
}

export function getScroogeInvoiceVolleyCount(phase: ScroogePhase): number {
  return SCROOGE_PHASES[phase].invoiceCount;
}

export function getScroogeRallyKinds(phase: ScroogePhase): string[] {
  return [...SCROOGE_PHASES[phase].rallyKinds];
}

export function getScroogeDamageMultiplier(commandedSoldiersAlive: number): number {
  return commandedSoldiersAlive > 0 ? 0.25 : 1;
}

export function getScroogeTollSlamRadius(phase: ScroogePhase): number {
  return 6.5 + phase * 0.9;
}

export function getScroogeInvoiceDamage(phase: ScroogePhase): number {
  return 9 + phase * 3;
}

export function getScroogeSoldierSpeedMultiplier(commandedByScrooge: boolean): number {
  return commandedByScrooge ? 1.2 : 1;
}
