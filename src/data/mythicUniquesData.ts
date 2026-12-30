import type {
  ArchetypeId,
  EquipmentSlot,
  HeroBuildState,
  LootItemTemplate,
  LootStatTemplate,
  MythicUniqueId,
  WeaponHandedness,
} from '../types/game';
import type { SpriteKey } from '../utils/pixelSprites';

export type MythicUniqueJsonSlot = 'offhand' | 'amulet' | 'twoHand' | 'helm';
export type MythicUniqueJsonSubtype = 'grimoire' | 'relic' | 'instrument' | 'beardedAxe';

export interface MythicUniqueJsonDefinition {
  id: MythicUniqueId;
  name: string;
  slot: MythicUniqueJsonSlot;
  subtype: MythicUniqueJsonSubtype;
  rarity: 'mythic_unique';
  allowedArchetype: ArchetypeId;
  flavorText: string;
  affixName: string;
  params: Record<string, number | boolean | string>;
}

export const MYTHIC_UNIQUE_ITEM_DEFS: MythicUniqueJsonDefinition[] = [
  {
    id: 'the_phlebotomists_ledger',
    name: "The Phlebotomist's Ledger",
    slot: 'offhand',
    subtype: 'grimoire',
    rarity: 'mythic_unique',
    allowedArchetype: 'blood_mage',
    flavorText: 'Every cut is counted. The tally is always paid.',
    affixName: 'Compound Hemorrhage',
    params: {
      removesTargetBleedStackCap: true,
      bleedTickBonusPerStackPct: 8,
      convertsHpCostToSelfBleedTurns: 3,
      persistsSelfBleedAfterVictory: true,
      persistsRemainingHpAfterVictory: true,
    },
  },
  {
    id: 'heart_of_the_weeping_martyr',
    name: 'Heart of the Weeping Martyr',
    slot: 'amulet',
    subtype: 'relic',
    rarity: 'mythic_unique',
    allowedArchetype: 'blood_mage',
    flavorText: 'If they want to spill it, let them choke on it.',
    affixName: 'Shared Vein',
    params: {
      retaliateRequiresSelfBleed: true,
      retaliateMeleeBleedStacks: 2,
      retaliateMeleeBurstDamagePct: 20,
      maxHpCapPct: 70,
      incomingHealingPenaltyWhileSelfBleedPct: 30,
    },
  },
  {
    id: 'gjallars_broken_reed',
    name: "Gjallar's Broken Reed",
    slot: 'offhand',
    subtype: 'instrument',
    rarity: 'mythic_unique',
    allowedArchetype: 'skald',
    flavorText: "It doesn't hit the right note anymore. It hits all of them.",
    affixName: 'Dissonant Chord',
    params: {
      bypassesEchoedLock: true,
      shatteredVerseIdenticalNotes: 3,
      shatteredVerseHeavyStagger: true,
      shatteredVerseBuffsStripped: 1,
      standardSongDamageAndHealingPenaltyPct: 25,
      crescendoExtraNotesRequired: 1,
    },
  },
  {
    id: 'banner_of_the_mute_jarl',
    name: 'Banner of the Mute Jarl',
    slot: 'twoHand',
    subtype: 'beardedAxe',
    rarity: 'mythic_unique',
    allowedArchetype: 'skald',
    flavorText: 'No song survives the clang of iron on iron. Only the beat remains.',
    affixName: 'Borrowed Rhythm',
    params: {
      triggersOnEnemyEchoCounterChant: true,
      triggersOnHeavyMeleeCrit: true,
      freeReplayNextTurn: true,
      replayCompletedSongFullCrescendoPotency: true,
      replayCompletedSongConsumesResonance: false,
    },
  },
  {
    id: 'skofnungs_tuning_peg',
    name: "Skofnung's Tuning Peg",
    slot: 'helm',
    subtype: 'relic',
    rarity: 'mythic_unique',
    allowedArchetype: 'skald',
    flavorText: 'Hold the final note until the shield-wall breaks.',
    affixName: 'Sustained Cadence',
    params: {
      anchorSlot1TurnsOnSongComplete: 2,
      echoedDurationIncreaseWhileAnchoredTurns: 1,
      baseMeleeDamagePenaltyWhileAnchoredPct: 15,
    },
  },
];

export const MYTHIC_UNIQUE_DEF_MAP: Record<MythicUniqueId, MythicUniqueJsonDefinition> =
  Object.fromEntries(MYTHIC_UNIQUE_ITEM_DEFS.map((d) => [d.id, d])) as Record<
    MythicUniqueId,
    MythicUniqueJsonDefinition
  >;

const TEMPLATE_META: Record<
  MythicUniqueId,
  {
    slot: EquipmentSlot;
    weaponHandedness?: WeaponHandedness;
    icon: SpriteKey;
    baseStats: LootStatTemplate;
    abilityDescription: string;
  }
> = {
  the_phlebotomists_ledger: {
    slot: 'Off-Hand',
    icon: 'item_leg_feathered_encyclopaedia',
    baseStats: {
      atk: 14,
      mag: 72,
      def: 28,
      spd: 22,
      crit: 14,
      hpBonus: 260,
      wardBonus: 120,
      resBonus: 14,
    },
    abilityDescription:
      'Removes your Bleed stack cap on targets and boosts all Bleed tick damage on a target by +8% per active Bleed stack. Trade-off: Blood Mage skill HP costs convert into a 3-turn self-Bleed split across 3 ticks; self-Bleed and remaining HP persist after victory.',
  },
  heart_of_the_weeping_martyr: {
    slot: 'Amulet',
    icon: 'item_orn_obsidian_heart_vessel',
    baseStats: {
      atk: 18,
      mag: 64,
      def: 44,
      spd: 18,
      crit: 12,
      hpBonus: 320,
      wardBonus: 140,
      resBonus: 18,
    },
    abilityDescription:
      'While self-Bleed is active, enemy melee hits immediately inflict 2 stacks of Bleed on the attacker and reflect 20% of damage taken as immediate Bleed burst damage. Trade-off: Caps Blood Mage Max HP at 70% while equipped and reduces incoming healing by 30% while self-Bleeding.',
  },
  gjallars_broken_reed: {
    slot: 'Off-Hand',
    icon: 'item_gjallars_broken_reed',
    baseStats: {
      atk: 54,
      mag: 48,
      def: 28,
      spd: 26,
      crit: 15,
      hpBonus: 220,
      wardBonus: 135,
      resBonus: 14,
    },
    abilityDescription:
      'Bypasses the Echoed anti-spam lock so identical notes/Songs can repeat back-to-back. Queuing 3 identical notes consecutively triggers Shattered Verse: heavy Stagger, strips 1 random enemy buff, and sounds a distorted chord. Trade-off: Standard Songs deal 25% less damage/healing and Crescendo requires +1 extra note/Resonance (4).',
  },
  banner_of_the_mute_jarl: {
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    icon: 'item_orn_crimson_labrys',
    baseStats: {
      atk: 118,
      mag: 58,
      def: 42,
      spd: 24,
      crit: 18,
      hpBonus: 340,
      wardBonus: 150,
      resBonus: 14,
    },
    abilityDescription:
      'Triggering an Iron-Horn Enemy Echo Counter-Chant or landing a heavy melee critical hit freezes the latest FIFO buffer note for replay next turn. At turn start, automatically replays that note free of action/cost with a low-brass drone; any Song completed by this replay fires at full Crescendo potency without consuming Resonance.',
  },
  skofnungs_tuning_peg: {
    slot: 'Helmet',
    icon: 'item_raid_chancton_crown',
    baseStats: {
      atk: 46,
      mag: 42,
      def: 52,
      spd: 24,
      crit: 14,
      hpBonus: 290,
      wardBonus: 165,
      resBonus: 16,
    },
    abilityDescription:
      'When a Song completes, instead of popping Slot 1, locks that oldest note in Slot 1 for 2 turns so overlapping 2-note and 3-note Songs can chain off it. Trade-off: While anchored, Echoed duration increases by +1 turn on all other notes/Songs and Skald base melee damage is reduced by 15%.',
  },
};

export const MYTHIC_UNIQUE_LOOT_TEMPLATES: LootItemTemplate[] = MYTHIC_UNIQUE_ITEM_DEFS.map(
  (def) => {
    const meta = TEMPLATE_META[def.id];
    return {
      templateId: def.id,
      name: def.name,
      slot: meta.slot,
      weaponHandedness: meta.weaponHandedness,
      rarity: 'Mythic',
      isMythicUnique: true,
      mythicUniqueId: def.id,
      minTier: 7,
      allowedClasses: [def.allowedArchetype],
      icon: meta.icon,
      lore: def.flavorText,
      baseStats: meta.baseStats,
      mythicAbility: {
        type: 'skill_altering',
        title: def.affixName,
        description: meta.abilityDescription,
      },
      mythicMod: {
        mythicUniqueId: def.id,
      },
    };
  }
);

export function hasMythicUniqueEquipped(
  hero: Pick<HeroBuildState, 'equippedSlots' | 'lootInventory'>,
  uniqueId: MythicUniqueId
): boolean {
  const invById = new Map((hero.lootInventory ?? []).map((i) => [i.instanceId, i]));
  for (const instId of Object.values(hero.equippedSlots ?? {})) {
    if (!instId) continue;
    const inst = invById.get(instId);
    if (inst?.templateId === uniqueId) return true;
  }
  return false;
}

export interface EquippedMythicUniqueFlags {
  hasPhlebotomistsLedger: boolean;
  hasWeepingMartyr: boolean;
  hasBrokenReed: boolean;
  hasMuteJarlBanner: boolean;
  hasTuningPeg: boolean;
  equippedIds: MythicUniqueId[];
}

export function getEquippedMythicUniqueFlags(
  hero: Pick<HeroBuildState, 'archetype' | 'equippedSlots' | 'lootInventory'>
): EquippedMythicUniqueFlags {
  const isBloodMage = hero.archetype === 'blood_mage';
  const isSkald = hero.archetype === 'skald';
  const hasPhlebotomistsLedger =
    isBloodMage && hasMythicUniqueEquipped(hero, 'the_phlebotomists_ledger');
  const hasWeepingMartyr =
    isBloodMage && hasMythicUniqueEquipped(hero, 'heart_of_the_weeping_martyr');
  const hasBrokenReed = isSkald && hasMythicUniqueEquipped(hero, 'gjallars_broken_reed');
  const hasMuteJarlBanner = isSkald && hasMythicUniqueEquipped(hero, 'banner_of_the_mute_jarl');
  const hasTuningPeg = isSkald && hasMythicUniqueEquipped(hero, 'skofnungs_tuning_peg');

  const equippedIds: MythicUniqueId[] = [];
  if (hasPhlebotomistsLedger) equippedIds.push('the_phlebotomists_ledger');
  if (hasWeepingMartyr) equippedIds.push('heart_of_the_weeping_martyr');
  if (hasBrokenReed) equippedIds.push('gjallars_broken_reed');
  if (hasMuteJarlBanner) equippedIds.push('banner_of_the_mute_jarl');
  if (hasTuningPeg) equippedIds.push('skofnungs_tuning_peg');

  return {
    hasPhlebotomistsLedger,
    hasWeepingMartyr,
    hasBrokenReed,
    hasMuteJarlBanner,
    hasTuningPeg,
    equippedIds,
  };
}
