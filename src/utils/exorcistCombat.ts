export const UNHOLY_ENEMY_REGEX =
  /undead|unholy|fiend|demon|devil|ghost|wraith|specter|spectre|vampire|zombie|skeleton|lich|imp|hell|abyss|cursed/i;

export const EXORCIST_SIGIL_CAPS = {
  base: 3,
  exorcist_grace: 4,
  exorcist_damnation: 5,
} as const;

export type ExorcistAscensionId = 'exorcist_grace' | 'exorcist_damnation';

export interface ExorcistTargetLike {
  id?: string;
  archetype?: string;
  category?: string;
  tags?: string[];
  statuses?: Record<string, unknown> | string[];
}

export function getExorcistSigilCap(ascensionId?: string | null): number {
  if (ascensionId === 'exorcist_grace') return EXORCIST_SIGIL_CAPS.exorcist_grace;
  if (ascensionId === 'exorcist_damnation') return EXORCIST_SIGIL_CAPS.exorcist_damnation;
  return EXORCIST_SIGIL_CAPS.base;
}

export function isExorcistAnathemaTarget(target: ExorcistTargetLike): boolean {
  const haystack = [
    target.id ?? '',
    target.archetype ?? '',
    target.category ?? '',
    ...(target.tags ?? []),
  ].join(' ');

  if (UNHOLY_ENEMY_REGEX.test(haystack)) return true;

  if (Array.isArray(target.statuses)) {
    return target.statuses.includes('cursed') || target.statuses.includes('hexed');
  }
  if (target.statuses && typeof target.statuses === 'object') {
    return Boolean(target.statuses.cursed || target.statuses.hexed);
  }
  return false;
}

/** Flat +25% non-stacking multiplier when attacking an Anathema target. */
export function getAnathemaMultiplier(
  isExorcist: boolean,
  target: ExorcistTargetLike
): number {
  return isExorcist && isExorcistAnathemaTarget(target) ? 1.25 : 1.0;
}
