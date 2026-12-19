import { type ArchetypeId, normalizeLegacySkillId } from './classData';
import type { HeroBuildState, SkillSupportSocketState, SupportRuneId } from '../types/game';

export interface SupportRuneDef {
  id: SupportRuneId;
  name: string;
  shortTag: string;
  accentHex: string;
  rarityLabel: 'Rare' | 'Mythic' | 'Stygian';
  summary: string;
  combatDetail: string;
  resourceCostMult?: number;
  currentHpCostPct?: number;
  echoPowerPct?: number;
  doublesBleed?: boolean;
  parryBlockBonusPct?: number;
  grantsCounterStrike?: boolean;
  petRedirectPct?: number;
  petCritBonusPct?: number;
  armorResistPenPct?: number;
  trueDmgConvertPct?: number;
  reactiveTriggerCooldown?: number;
}

export const SUPPORT_RUNE_CATALOG: SupportRuneDef[] = [
  {
    id: 'echoing_cascade',
    name: 'Echoing Cascade',
    shortTag: 'Echo 60%',
    accentHex: '#38BDF8',
    rarityLabel: 'Mythic',
    summary: 'Repeats linked skill at 60% power for +25% resource cost.',
    combatDetail: '+25% resource cost; automatically fires a 60% power Echo follow-up.',
    resourceCostMult: 1.25,
    echoPowerPct: 60,
  },
  {
    id: 'sanguine_overload',
    name: 'Sanguine Overload',
    shortTag: '2× Bleed · -8% HP',
    accentHex: '#FB7185',
    rarityLabel: 'Mythic',
    summary: 'Doubles Bleed stacks applied; costs 8% current HP on cast (feeds Reave).',
    combatDetail: 'Costs 8% current HP (feeds Reaver Mage Reave charge) & doubles Bleed applied.',
    currentHpCostPct: 8,
    doublesBleed: true,
  },
  {
    id: 'vanguard_retaliation',
    name: 'Vanguard Retaliation',
    shortTag: '+20% Parry+Counter',
    accentHex: '#FBBF24',
    rarityLabel: 'Rare',
    summary: 'Grants +20% Parry/Block for 1 turn + counter-strike when hit.',
    combatDetail: 'Casting grants +20% Parry/Block for 1 turn and triggers an 85% counter-strike on hit.',
    parryBlockBonusPct: 20,
    grantsCounterStrike: true,
  },
  {
    id: 'soul_tether_link',
    name: 'Soul-Tether Link',
    shortTag: '35% Tether',
    accentHex: '#34D399',
    rarityLabel: 'Rare',
    summary: 'Redirects 35% incoming damage to summons/Spirit Pet & +25% summon crit.',
    combatDetail: 'Links you to active summons or Spirit Pet for 2 turns (+25% summon crit).',
    petRedirectPct: 35,
    petCritBonusPct: 25,
  },
  {
    id: 'rift_piercing',
    name: 'Rift-Piercing',
    shortTag: '35% Pen / 20% True',
    accentHex: '#C084FC',
    rarityLabel: 'Stygian',
    summary: 'Ignores 35% enemy Armor/Resist & converts 20% damage to True Damage.',
    combatDetail: 'Bypasses 35% DEF/Resist and splits 20% of total damage into unmitigated True Damage.',
    armorResistPenPct: 35,
    trueDmgConvertPct: 20,
  },
  {
    id: 'reactive_trigger',
    name: 'Reactive Trigger',
    shortTag: 'Crit/Dodge Cast',
    accentHex: '#F472B6',
    rarityLabel: 'Stygian',
    summary: 'Auto-casts linked skill on Crit or Dodge (1-turn cooldown).',
    combatDetail: 'Triggers a free auto-cast whenever you land a Crit or Dodge an attack (1t CD).',
    reactiveTriggerCooldown: 1,
  },
];

export const SUPPORT_RUNE_BY_ID: Record<SupportRuneId, SupportRuneDef> = SUPPORT_RUNE_CATALOG.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<SupportRuneId, SupportRuneDef>
);

export const ALL_SUPPORT_RUNE_IDS: SupportRuneId[] = SUPPORT_RUNE_CATALOG.map((r) => r.id);

export const MAX_SKILL_SUPPORT_SOCKETS = 3;

export function getSupportSocketUnlockCost(currentUnlocked: number): {
  nextSocket: 2 | 3;
  stygianShards: number;
  reapedSouls: number;
} | null {
  if (currentUnlocked >= MAX_SKILL_SUPPORT_SOCKETS) return null;
  if (currentUnlocked <= 1) {
    return { nextSocket: 2, stygianShards: 4, reapedSouls: 80 };
  }
  return { nextSocket: 3, stygianShards: 8, reapedSouls: 160 };
}

export function createDefaultSkillSupportSocketState(): SkillSupportSocketState {
  return {
    unlockedSockets: 1,
    runes: [null, null, null],
  };
}

export function sanitizeSkillSupportSocketState(
  raw?: Partial<SkillSupportSocketState> | null
): SkillSupportSocketState {
  const unlocked = Math.max(
    1,
    Math.min(MAX_SKILL_SUPPORT_SOCKETS, Math.floor(raw?.unlockedSockets ?? 1))
  );
  const rawRunes = Array.isArray(raw?.runes) ? raw.runes : [];
  const seen = new Set<SupportRuneId>();
  const runes: (SupportRuneId | null)[] = [null, null, null];
  for (let i = 0; i < MAX_SKILL_SUPPORT_SOCKETS; i++) {
    if (i >= unlocked) {
      runes[i] = null;
      continue;
    }
    const candidate = rawRunes[i];
    if (candidate && candidate in SUPPORT_RUNE_BY_ID && !seen.has(candidate)) {
      seen.add(candidate);
      runes[i] = candidate;
    }
  }
  return { unlockedSockets: unlocked, runes };
}

export function sanitizeSkillSupportSocketMap(
  rawMap?: Record<string, Partial<SkillSupportSocketState>> | null
): Record<string, SkillSupportSocketState> {
  const clean: Record<string, SkillSupportSocketState> = {};
  if (!rawMap || typeof rawMap !== 'object') return clean;
  for (const [rawSkillId, state] of Object.entries(rawMap)) {
    if (!rawSkillId || !state) continue;
    const skillId = normalizeLegacySkillId(rawSkillId);
    if (!skillId) continue;
    const sanitized = sanitizeSkillSupportSocketState(state);
    const existing = clean[skillId];
    if (!existing) {
      clean[skillId] = sanitized;
    } else if (rawSkillId === skillId) {
      // Canonical entry takes priority when both legacy & canonical keys exist
      clean[skillId] = {
        unlockedSockets: Math.max(existing.unlockedSockets, sanitized.unlockedSockets),
        runes: sanitized.runes.some(Boolean) ? sanitized.runes : existing.runes,
      };
    } else {
      clean[skillId] = {
        unlockedSockets: Math.max(existing.unlockedSockets, sanitized.unlockedSockets),
        runes: existing.runes.some(Boolean) ? existing.runes : sanitized.runes,
      };
    }
  }
  return clean;
}

export function getSkillSupportState(
  hero: Pick<HeroBuildState, 'skillSupportSockets'>,
  skillId: string
): SkillSupportSocketState {
  return sanitizeSkillSupportSocketState(hero.skillSupportSockets?.[skillId]);
}

export function getLinkedSupportRunesForSkill(
  hero: Pick<HeroBuildState, 'skillSupportSockets'>,
  skillId: string
): SupportRuneDef[] {
  const state = getSkillSupportState(hero, skillId);
  const out: SupportRuneDef[] = [];
  for (let i = 0; i < state.unlockedSockets; i++) {
    const rId = state.runes[i];
    if (rId && SUPPORT_RUNE_BY_ID[rId]) {
      out.push(SUPPORT_RUNE_BY_ID[rId]);
    }
  }
  return out;
}

export function getSkillSupportResourceMultiplier(
  hero: Pick<HeroBuildState, 'skillSupportSockets'>,
  skillId: string
): number {
  const runes = getLinkedSupportRunesForSkill(hero, skillId);
  let mult = 1;
  for (const r of runes) {
    if (r.resourceCostMult) mult *= r.resourceCostMult;
  }
  return mult;
}

export function rollSupportRuneDrop(source: 'raid' | 'gauntlet' | 'stygian_rift' | 'boss'): SupportRuneId | null {
  const chance =
    source === 'stygian_rift'
      ? 0.62
      : source === 'raid'
        ? 0.48
        : source === 'gauntlet'
          ? 0.36
          : 0.22;
  if (Math.random() > chance) return null;
  return ALL_SUPPORT_RUNE_IDS[Math.floor(Math.random() * ALL_SUPPORT_RUNE_IDS.length)];
}

export function saveSupportSocketsForArchetype(
  currentMap: Partial<Record<ArchetypeId, Record<string, SkillSupportSocketState>>> | undefined,
  archetype: ArchetypeId,
  activeSockets: Record<string, SkillSupportSocketState> | undefined
): Partial<Record<ArchetypeId, Record<string, SkillSupportSocketState>>> {
  return {
    ...(currentMap ?? {}),
    [archetype]: sanitizeSkillSupportSocketMap(activeSockets),
  };
}
