import type {
  AffixSlotKind,
  EquipmentSlot,
  HeroBuildState,
  ItemAffixRoll,
  ItemAffixStatKey,
  ItemAffixTradeoffKey,
  LootItemInstance,
  LootItemTemplate,
  LootRarity,
} from '../types/game';
import type { SalvageMaterialBag, SalvageMaterialId } from './forgeEndgameData';

export type AffixMechanicCategory = 'core' | 'tradeoff' | 'conditional' | 'penetration' | 'trigger';

export interface AffixDefinition {
  statKey: ItemAffixStatKey;
  kind: AffixSlotKind;
  category?: AffixMechanicCategory;
  label: string;
  unit: '' | '%';
  tierNames: [string, string, string, string, string];
  /** Base min/max at Affix T1..T5 */
  tierRanges: [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ];
  /** Optional trade-off drawback paired with high-ceiling prefixes */
  tradeoff?: {
    statKey: ItemAffixTradeoffKey;
    label: string;
    tierPenalties: [number, number, number, number, number];
  };
  mechanicHint?: string;
  allowedSlots?: EquipmentSlot[];
}

export const AFFIX_CATALOG: AffixDefinition[] = [
  // ── PREFIXES (7) ──────────────────────────────────────────────────────────
  {
    statKey: 'flatSpellDmg',
    kind: 'prefix',
    label: 'Flat Spell Damage',
    unit: '',
    tierNames: ['Arcane', 'Glyph-Etched', 'Astral', 'Starforged', 'Pantheon'],
    tierRanges: [
      [4, 9],
      [12, 24],
      [28, 48],
      [54, 86],
      [95, 145],
    ],
  },
  {
    statKey: 'flatWeaponDmg',
    kind: 'prefix',
    label: 'Flat Weapon Damage',
    unit: '',
    tierNames: ['Tempered', 'Honed', 'Merciless', 'Relentless', 'Deicide'],
    tierRanges: [
      [4, 9],
      [12, 24],
      [28, 48],
      [54, 86],
      [95, 145],
    ],
  },
  {
    statKey: 'maxHp',
    kind: 'prefix',
    label: 'Max HP',
    unit: '',
    tierNames: ['Stalwart', 'Vigorous', 'Resolute', 'Titanic', 'Immortal'],
    tierRanges: [
      [18, 36],
      [48, 92],
      [110, 195],
      [220, 360],
      [400, 650],
    ],
  },
  {
    statKey: 'maxWard',
    kind: 'prefix',
    label: 'Max Ward',
    unit: '',
    tierNames: ['Warded', 'Aegis', 'Bulwark', 'Sanctum', 'Celestial'],
    tierRanges: [
      [14, 28],
      [38, 74],
      [90, 160],
      [180, 295],
      [330, 540],
    ],
  },
  {
    statKey: 'elementalPct',
    kind: 'prefix',
    label: 'Elemental Damage',
    unit: '%',
    tierNames: ['Sparking', 'Prismatic', 'Elemental', 'Tempest', 'Cataclysmic'],
    tierRanges: [
      [4, 8],
      [9, 15],
      [16, 24],
      [25, 34],
      [36, 48],
    ],
  },
  {
    statKey: 'bleedDotPct',
    kind: 'prefix',
    label: 'Bleed & DoT Damage',
    unit: '%',
    tierNames: ['Serrated', 'Barbed', 'Rending', 'Hemorrhagic', 'Sanguine'],
    tierRanges: [
      [5, 9],
      [10, 17],
      [18, 27],
      [28, 38],
      [40, 54],
    ],
  },
  {
    statKey: 'minionPowerPct',
    kind: 'prefix',
    label: 'Minion & Spirit Power',
    unit: '%',
    tierNames: ['Bonded', 'Shepherd', 'Packlord', 'Sovereign', 'Swarm-Lord'],
    tierRanges: [
      [5, 10],
      [11, 18],
      [19, 28],
      [30, 42],
      [44, 60],
    ],
  },

  // ── SUFFIXES (7) ──────────────────────────────────────────────────────────
  {
    statKey: 'attackCastSpdPct',
    kind: 'suffix',
    label: 'Attack & Cast Speed',
    unit: '%',
    tierNames: ['of Swiftness', 'of Alacrity', 'of Momentum', 'of Haste', 'of the Gale'],
    tierRanges: [
      [3, 5],
      [6, 9],
      [10, 14],
      [15, 20],
      [21, 28],
    ],
  },
  {
    statKey: 'critChancePct',
    kind: 'suffix',
    label: 'Crit Chance',
    unit: '%',
    tierNames: ['of Keenness', 'of Precision', 'of Lethality', 'of Ambush', 'of True Sight'],
    tierRanges: [
      [2, 4],
      [5, 7],
      [8, 11],
      [12, 15],
      [16, 22],
    ],
  },
  {
    statKey: 'critMultPct',
    kind: 'suffix',
    label: 'Crit Multiplier',
    unit: '%',
    tierNames: ['of Severance', 'of Ruin', 'of Carnage', 'of Brutality', 'of Execution'],
    tierRanges: [
      [6, 12],
      [14, 22],
      [24, 34],
      [36, 48],
      [50, 68],
    ],
  },
  {
    statKey: 'cooldownRecoveryPct',
    kind: 'suffix',
    label: 'Resource & Cooldown Recovery',
    unit: '%',
    tierNames: ['of Rhythm', 'of Cadence', 'of Flow', 'of Resonance', 'of Eternity'],
    tierRanges: [
      [4, 7],
      [8, 12],
      [13, 18],
      [19, 25],
      [26, 35],
    ],
  },
  {
    statKey: 'dodgeParryPct',
    kind: 'suffix',
    label: 'Dodge & Parry',
    unit: '%',
    tierNames: ['of Grace', 'of Evasion', 'of Deflection', 'of Riposte', 'of the Mirage'],
    tierRanges: [
      [2, 4],
      [5, 7],
      [8, 11],
      [12, 16],
      [17, 22],
    ],
  },
  {
    statKey: 'onHitRecovery',
    kind: 'suffix',
    label: 'On-Hit Recovery',
    unit: '',
    tierNames: ['of Siphoning', 'of Leeching', 'of Vitality', 'of Blood-Tithe', 'of Reaping'],
    tierRanges: [
      [3, 6],
      [8, 15],
      [18, 32],
      [36, 58],
      [65, 105],
    ],
  },
  {
    statKey: 'statusResistPct',
    kind: 'suffix',
    label: 'Resistance (RES)',
    unit: '%',
    tierNames: ['of Steadiness', 'of Purity', 'of Stoicism', 'of Iron Will', 'of the Unbroken'],
    tierRanges: [
      [4, 7],
      [8, 12],
      [13, 18],
      [19, 25],
      [26, 34],
    ],
  },

  // ── EXPANDED PREFIXES: TRADE-OFFS, CONDITIONALS & PIERCE (7) ─────────────
  {
    statKey: 'overchargedMagTradeoff',
    kind: 'prefix',
    category: 'tradeoff',
    label: 'Magic Power (Overcharged)',
    unit: '%',
    tierNames: ['Volatile', 'Siphoning', 'Overcharged', 'Mana-Rift', 'Abyssal-Mind'],
    tierRanges: [
      [6, 9],
      [10, 14],
      [15, 20],
      [21, 27],
      [28, 36],
    ],
    tradeoff: {
      statKey: 'maxHpPct',
      label: 'Max HP',
      tierPenalties: [4, 6, 8, 10, 12],
    },
    mechanicHint: 'High Magic amplification at the cost of Max HP.',
  },
  {
    statKey: 'berserkAtkTradeoff',
    kind: 'prefix',
    category: 'tradeoff',
    label: 'Attack & Crit Mult (Reckless)',
    unit: '%',
    tierNames: ['Frenzied', 'Berserk', 'Bloodlust', 'Ravaging', 'Doom-Sworn'],
    tierRanges: [
      [5, 8],
      [9, 13],
      [14, 19],
      [20, 26],
      [27, 34],
    ],
    tradeoff: {
      statKey: 'defPct',
      label: 'Defense',
      tierPenalties: [4, 6, 8, 10, 12],
    },
    mechanicHint: 'Grants +ATK% and half that value as +Crit Mult%, lowering DEF%.',
  },
  {
    statKey: 'bastionWardTradeoff',
    kind: 'prefix',
    category: 'tradeoff',
    label: 'Max Ward & RES (Bastion)',
    unit: '%',
    tierNames: ['Anchored', 'Ironclad', 'Bastion', 'Juggernaut', 'Unmovable'],
    tierRanges: [
      [8, 12],
      [14, 20],
      [22, 30],
      [32, 42],
      [44, 56],
    ],
    tradeoff: {
      statKey: 'spdPct',
      label: 'Speed',
      tierPenalties: [3, 5, 7, 9, 11],
    },
    mechanicHint: 'Grants +Max Ward% and +RES% (1/3 value), trading away SPD%.',
  },
  {
    statKey: 'dmgVsBleedingPct',
    kind: 'prefix',
    category: 'conditional',
    label: 'Damage vs Bleeding',
    unit: '%',
    tierNames: ['Blood-Scented', 'Ravenous', 'Flaying', 'Carnifex', 'Crimson-Apex'],
    tierRanges: [
      [6, 10],
      [11, 16],
      [17, 23],
      [24, 32],
      [34, 44],
    ],
    mechanicHint: 'Multiplies hit damage whenever the target is Bleeding.',
  },
  {
    statKey: 'dmgVsBurningPct',
    kind: 'prefix',
    category: 'conditional',
    label: 'Damage vs Burning / Oiled',
    unit: '%',
    tierNames: ['Kindled', 'Cinderforged', 'Pyre-Stoked', 'Hellfire', 'Solar-Bane'],
    tierRanges: [
      [6, 10],
      [11, 16],
      [17, 23],
      [24, 32],
      [34, 44],
    ],
    mechanicHint: 'Multiplies hit damage against Burning or Oiled foes.',
  },
  {
    statKey: 'dmgVsCursedPct',
    kind: 'prefix',
    category: 'conditional',
    label: 'Damage vs Cursed / Hexed',
    unit: '%',
    tierNames: ['Omen-Carved', 'Bane-Bound', 'Hex-Rending', 'Anathema', 'Exorcist-Crown'],
    tierRanges: [
      [6, 10],
      [11, 16],
      [17, 23],
      [24, 32],
      [34, 44],
    ],
    mechanicHint: 'Multiplies hit damage against Cursed or Hexed foes.',
  },
  {
    statKey: 'armorResPiercePct',
    kind: 'prefix',
    category: 'penetration',
    label: 'Armor & Ward Pierce',
    unit: '%',
    tierNames: ['Bodkin', 'Shattering', 'Rift-Edge', 'Void-Piercing', 'Absolute-Breach'],
    tierRanges: [
      [4, 7],
      [8, 12],
      [13, 18],
      [19, 25],
      [26, 34],
    ],
    mechanicHint: 'Bypasses a portion of enemy DEF and enemy Ward on strikes & skills.',
  },

  // ── EXPANDED SUFFIXES: CONDITIONAL FINISHERS & TRIGGERS (5) ─────────────
  {
    statKey: 'executeLowHpPct',
    kind: 'suffix',
    category: 'conditional',
    label: 'Damage vs Low HP (<35%)',
    unit: '%',
    tierNames: ['of Mercy-End', 'of Finishing', 'of the Guillotine', 'of the Executioner', 'of Final Verdict'],
    tierRanges: [
      [7, 11],
      [12, 18],
      [19, 26],
      [27, 35],
      [36, 48],
    ],
    mechanicHint: 'Deals bonus damage to enemies below 35% HP.',
  },
  {
    statKey: 'dmgAtHighWardPct',
    kind: 'suffix',
    category: 'conditional',
    label: 'Damage at High Ward (>=60%)',
    unit: '%',
    tierNames: ['of Poise', 'of the Sentinel', 'of the Sanctum', 'of Radiance', 'of Seraphic Aegis'],
    tierRanges: [
      [5, 8],
      [9, 14],
      [15, 21],
      [22, 28],
      [30, 38],
    ],
    mechanicHint: 'Amplifies damage while your Ward holds at 60% or above.',
  },
  {
    statKey: 'resourceOnHit',
    kind: 'suffix',
    category: 'trigger',
    label: 'Resource on Hit',
    unit: '',
    tierNames: ['of Sparking', 'of Channeling', 'of Attunement', 'of the Conduit', 'of Infinite Well'],
    tierRanges: [
      [1, 2],
      [2, 4],
      [4, 6],
      [7, 10],
      [11, 16],
    ],
    mechanicHint: 'Restores Mana/Resource (or Charges/Blood-Ward) on Basic & Skill hits.',
  },
  {
    statKey: 'wardOnParryBlock',
    kind: 'suffix',
    category: 'trigger',
    label: 'Ward on Parry / Guard',
    unit: '',
    tierNames: ['of Bracing', 'of Guarding', 'of Aegis-Riposte', 'of the Phalanx', 'of Astral Counter'],
    tierRanges: [
      [8, 15],
      [18, 30],
      [34, 54],
      [60, 95],
      [105, 165],
    ],
    mechanicHint: 'Restores Ward whenever you Parry, Block, Dodge, or Defend.',
  },
  {
    statKey: 'siphonOnKillPct',
    kind: 'suffix',
    category: 'trigger',
    label: 'HP & Resource on Kill',
    unit: '%',
    tierNames: ['of Harvest', 'of Vigor', 'of Soul-Feast', 'of the Soul-Reaper', 'of Crimson Dawn'],
    tierRanges: [
      [4, 6],
      [7, 10],
      [11, 15],
      [16, 21],
      [22, 28],
    ],
    mechanicHint: 'Restores % Max HP & Resource whenever an enemy falls.',
  },
];

export const PREFIX_DEFS = AFFIX_CATALOG.filter((a) => a.kind === 'prefix');
export const SUFFIX_DEFS = AFFIX_CATALOG.filter((a) => a.kind === 'suffix');

export const AFFIX_SLOT_LIMITS: Record<
  LootRarity,
  { minCount: number; maxPrefixes: number; maxSuffixes: number }
> = {
  Basic: { minCount: 1, maxPrefixes: 1, maxSuffixes: 0 },
  Standard: { minCount: 2, maxPrefixes: 1, maxSuffixes: 1 }, // Magic
  Advanced: { minCount: 3, maxPrefixes: 2, maxSuffixes: 1 }, // Rare
  Legendary: { minCount: 4, maxPrefixes: 2, maxSuffixes: 2 },
  Ornate: { minCount: 4, maxPrefixes: 2, maxSuffixes: 2 },
  Mythic: { minCount: 4, maxPrefixes: 2, maxSuffixes: 2 },
};

function fnv1aHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeSeededRng(seedStr: string): () => number {
  let s = fnv1aHash(seedStr) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function getAffixTierForItemTier(itemTier: number, rng: () => number): number {
  const clampedTier = Math.max(1, Math.min(15, Math.floor(itemTier || 1)));
  // Tier 1..2 -> T1-T2; Tier 3..5 -> T2-T3; Tier 6..8 -> T3-T4; Tier 9+ -> T4-T5
  let maxAffixTier = 1;
  let minAffixTier = 1;
  if (clampedTier >= 9) {
    minAffixTier = 4;
    maxAffixTier = 5;
  } else if (clampedTier >= 7) {
    minAffixTier = 3;
    maxAffixTier = 5;
  } else if (clampedTier >= 5) {
    minAffixTier = 2;
    maxAffixTier = 4;
  } else if (clampedTier >= 3) {
    minAffixTier = 1;
    maxAffixTier = 3;
  } else {
    minAffixTier = 1;
    maxAffixTier = 2;
  }
  const span = maxAffixTier - minAffixTier + 1;
  const bias = Math.pow(rng(), 0.72);
  return Math.min(5, Math.max(1, minAffixTier + Math.floor(bias * span)));
}

type ArmourAffixSize = 'big' | 'small';

const AFFIX_SHIELD_ICONS = new Set([
  'item_basic_reed_buckler',
  'item_std_hoplon_rim',
  'item_adv_bullhorn_shield',
  'item_leg_phalanx_mirror',
  'item_orn_caldera_tower',
  'item_raid_iron_grate_bulwark',
  'item_rome_eagle_scutum',
]);

function detectArmourAffixSize(
  template: Partial<Pick<LootItemTemplate, 'templateId' | 'slot' | 'name' | 'weaponType' | 'icon'>>
): ArmourAffixSize | null {
  if (!template.slot) return null;
  if (template.slot === 'Armor' || template.slot === 'Legs') return 'big';
  if (template.slot === 'Helmet' || template.slot === 'Feet') return 'small';
  if (template.slot === 'Off-Hand') {
    if (template.weaponType === 'quiver') return null;
    const lower = (template.name ?? '').toLowerCase();
    if (/\b(knife|blade|katar|core|orb|focus|codex|grimoire|chalice|censer|beads|astrolabe|compass|key|idol)\b/.test(lower)) {
      return null;
    }
    if (
      (template.icon && AFFIX_SHIELD_ICONS.has(template.icon)) ||
      template.templateId === 'apep_mirror_ra_barge' ||
      lower === 'solar mirror' ||
      /\b(shield|buckler|hoplon|targe|tower|aegis|bulwark|scutum|bastion)\b/.test(lower)
    ) {
      return 'big';
    }
  }
  return null;
}

function getArmourAffixScaleMultiplier(
  statKey: ItemAffixStatKey,
  armourSize: ArmourAffixSize | null
): number {
  if (!armourSize) return 1;
  switch (statKey) {
    case 'maxHp':
    case 'maxWard':
      return armourSize === 'big' ? 1.15 : 0.78;
    case 'statusResistPct':
    case 'dodgeParryPct':
    case 'onHitRecovery':
    case 'wardOnParryBlock':
      return armourSize === 'big' ? 1.1 : 0.92;
    case 'flatWeaponDmg':
    case 'flatSpellDmg':
      return armourSize === 'big' ? 0.35 : 0.22;
    case 'elementalPct':
    case 'bleedDotPct':
    case 'dmgVsBleedingPct':
    case 'dmgVsBurningPct':
    case 'dmgVsCursedPct':
    case 'armorResPiercePct':
      return armourSize === 'big' ? 0.7 : 0.5;
    case 'overchargedMagTradeoff':
    case 'berserkAtkTradeoff':
      return armourSize === 'big' ? 0.75 : 0.65;
    case 'bastionWardTradeoff':
      return armourSize === 'big' ? 1.15 : 0.85;
    default:
      return armourSize === 'big' ? 1.0 : 0.9;
  }
}

function pickWeightedAffixDef(
  avail: AffixDefinition[],
  rng: () => number,
  armourSize: ArmourAffixSize | null
): AffixDefinition | null {
  if (avail.length === 0) return null;
  if (!armourSize) {
    return avail[Math.floor(rng() * avail.length)];
  }
  const weights = avail.map((def) => {
    if (def.statKey === 'maxHp' || def.statKey === 'maxWard' || def.statKey === 'bastionWardTradeoff') {
      return armourSize === 'big' ? 3.0 : 2.2;
    }
    if (
      def.statKey === 'statusResistPct' ||
      def.statKey === 'dodgeParryPct' ||
      def.statKey === 'onHitRecovery' ||
      def.statKey === 'wardOnParryBlock'
    ) {
      return 1.9;
    }
    if (def.statKey === 'flatWeaponDmg' || def.statKey === 'flatSpellDmg') {
      return 0.65;
    }
    return 1.0;
  });
  const total = weights.reduce((acc, w) => acc + w, 0);
  let cursor = rng() * total;
  for (let i = 0; i < avail.length; i++) {
    cursor -= weights[i];
    if (cursor <= 0) return avail[i];
  }
  return avail[avail.length - 1];
}

export function buildSingleAffixRoll(
  def: AffixDefinition,
  affixTier: number,
  rng: () => number,
  idSuffix: string,
  armourSize: ArmourAffixSize | null = null
): ItemAffixRoll {
  const tIdx = Math.max(0, Math.min(4, affixTier - 1));
  const [rawMin, rawMax] = def.tierRanges[tIdx];
  const mult = getArmourAffixScaleMultiplier(def.statKey, armourSize);
  const minRoll = Math.max(1, Math.round(rawMin * mult));
  const maxRoll = Math.max(minRoll, Math.round(rawMax * mult));
  const value = minRoll + Math.floor(rng() * (maxRoll - minRoll + 1));
  const tradeoffVal = def.tradeoff
    ? Math.max(1, Math.round(def.tradeoff.tierPenalties[tIdx] * (armourSize === 'small' ? 0.85 : 1)))
    : undefined;
  return {
    id: `${def.statKey}_${affixTier}_${idSuffix}`,
    kind: def.kind,
    statKey: def.statKey,
    name: def.tierNames[tIdx],
    tier: tIdx + 1,
    value,
    minRoll,
    maxRoll,
    unit: def.unit,
    locked: false,
    ...(def.tradeoff && tradeoffVal
      ? {
          tradeoffStatKey: def.tradeoff.statKey,
          tradeoffValue: tradeoffVal,
          tradeoffLabel: def.tradeoff.label,
        }
      : {}),
    ...(def.mechanicHint ? { mechanicHint: def.mechanicHint } : {}),
  };
}

type WeaponAffixIsolationKind = 'magic_only' | 'attack_only' | null;

function detectWeaponAffixIsolation(
  template: Pick<LootItemTemplate, 'rarity' | 'isUltraMythic'> &
    Partial<Pick<LootItemTemplate, 'slot' | 'name' | 'weaponType'>>,
  effectiveRarity?: LootRarity
): WeaponAffixIsolationKind {
  const rarity = effectiveRarity ?? template.rarity;
  if (rarity === 'Mythic' || template.isUltraMythic) return null;
  if (template.slot !== 'Weapon') return null;

  const lower = (template.name ?? '').toLowerCase();
  if (template.weaponType === 'quarterstaff' || /\b(quarterstaff|bo-staff|bostaff)\b/.test(lower)) {
    return null;
  }
  if (
    template.weaponType === 'wand' ||
    /\b(wand|spellwand|staff|greatstaff|stave|rod|scepter|cane|crook)\b/.test(lower)
  ) {
    return 'magic_only';
  }
  if (
    template.weaponType === 'bow' ||
    template.weaponType === 'crossbow' ||
    /\b(bow|longbow|recurve|warbow|war-bow|shortbow|runebow|hunter-bow|crossbow|arbalest|ballista|sword|shortsword|longsword|greatsword|scimitar|khopesh|kopis|sabre|saber|tulwar|shotel|shamshir|falchion|katana|rapier|claymore|estoc|blade|blades|runeblade|wraithblade|sunblade|starblade|astralblade|bloodblade|dagger|dirk|kris|kukri|athame|fang|fangs|stiletto|knife|lancet)\b/.test(
      lower
    )
  ) {
    return 'attack_only';
  }
  return null;
}

function isMainOneHandedWeaponForAffix(
  template: Partial<Pick<LootItemTemplate, 'slot' | 'weaponHandedness' | 'weaponType' | 'name'>>
): boolean {
  if (template.slot !== 'Weapon') return false;
  if (template.weaponType === 'wand' || template.weaponType === 'bow') return true;
  if (template.weaponType === 'quarterstaff' || template.weaponType === 'crossbow') return false;
  if (template.weaponHandedness) return template.weaponHandedness === 'one_handed';
  const lower = (template.name ?? '').toLowerCase();
  if (/\b(wand|spellwand)\b/.test(lower)) return true;
  if (
    /\b(quarterstaff|bo-staff|bostaff|crossbow|arbalest|ballista|greatsword|halberd|spear|broadspear|pike|firepike|lance|polearm|glaive|crook|staff|greatstaff|stave|scythe|kanabo|labrys|world cleaver|warclub)\b/.test(
      lower
    )
  ) {
    return false;
  }
  return true;
}

function isAffixAllowedForWeaponIsolation(
  statKey: ItemAffixStatKey,
  isolation: WeaponAffixIsolationKind,
  disallowWard = false
): boolean {
  if (
    disallowWard &&
    (statKey === 'maxWard' ||
      statKey === 'bastionWardTradeoff' ||
      statKey === 'dmgAtHighWardPct' ||
      statKey === 'wardOnParryBlock')
  ) {
    return false;
  }
  if (isolation === 'magic_only' && (statKey === 'flatWeaponDmg' || statKey === 'berserkAtkTradeoff')) {
    return false;
  }
  if (isolation === 'attack_only' && (statKey === 'flatSpellDmg' || statKey === 'overchargedMagTradeoff')) {
    return false;
  }
  return true;
}

function sanitizeAffixesForWeaponIsolation(
  affixes: ItemAffixRoll[],
  isolation: WeaponAffixIsolationKind,
  disallowWard = false
): ItemAffixRoll[] {
  if (!isolation && !disallowWard) return affixes;
  const forbidden: ItemAffixStatKey | null =
    isolation === 'magic_only'
      ? 'flatWeaponDmg'
      : isolation === 'attack_only'
        ? 'flatSpellDmg'
        : null;
  const replacementKey: ItemAffixStatKey | null =
    isolation === 'magic_only'
      ? 'flatSpellDmg'
      : isolation === 'attack_only'
        ? 'flatWeaponDmg'
        : null;
  const replacementDef = replacementKey
    ? AFFIX_CATALOG.find((d) => d.statKey === replacementKey)
    : undefined;
  const hpDef = AFFIX_CATALOG.find((d) => d.statKey === 'maxHp');

  const usedKeys = new Set<ItemAffixStatKey>(
    affixes
      .filter((a) => a.statKey !== forbidden && !(disallowWard && a.statKey === 'maxWard'))
      .map((a) => a.statKey)
  );
  const out: ItemAffixRoll[] = [];
  for (const a of affixes) {
    if (disallowWard && a.statKey === 'maxWard') {
      if (!usedKeys.has('maxHp') && hpDef) {
        const tIdx = Math.max(0, Math.min(4, a.tier - 1));
        usedKeys.add('maxHp');
        out.push({
          ...a,
          statKey: 'maxHp',
          name: hpDef.tierNames[tIdx],
          unit: hpDef.unit,
        });
      }
      continue;
    }
    if (forbidden && a.statKey === forbidden) {
      if (replacementKey && !usedKeys.has(replacementKey) && replacementDef) {
        const tIdx = Math.max(0, Math.min(4, a.tier - 1));
        usedKeys.add(replacementKey);
        out.push({
          ...a,
          statKey: replacementKey,
          name: replacementDef.tierNames[tIdx],
          unit: replacementDef.unit,
        });
      }
      continue;
    }
    out.push(a);
  }
  return out;
}

export function rollProceduralAffixesForItem(
  template: Pick<LootItemTemplate, 'templateId' | 'rarity' | 'minTier' | 'isUltraMythic'> &
    Partial<Pick<LootItemTemplate, 'slot' | 'name' | 'weaponHandedness' | 'weaponType' | 'icon'>>,
  effectiveRarity: LootRarity,
  heroOrDropTier: number,
  seedStr?: string
): ItemAffixRoll[] {
  // Preserve the 16 named Ultra-Mythics as fixed signature relics without random affixes
  if (template.isUltraMythic) {
    return [];
  }
  const limits = AFFIX_SLOT_LIMITS[effectiveRarity] ?? AFFIX_SLOT_LIMITS.Standard;
  const rng = seedStr ? makeSeededRng(seedStr) : Math.random;
  const effTier = Math.max(heroOrDropTier || 1, template.minTier ?? 1);
  const armourSize = detectArmourAffixSize(template);
  const weaponIsolation = detectWeaponAffixIsolation(template, effectiveRarity);
  const disallowWard = isMainOneHandedWeaponForAffix(template);

  const usedStats = new Set<ItemAffixStatKey>();
  const result: ItemAffixRoll[] = [];

  const pickUnique = (pool: AffixDefinition[]): AffixDefinition | null => {
    const avail = pool.filter(
      (d) =>
        !usedStats.has(d.statKey) &&
        isAffixAllowedForWeaponIsolation(d.statKey, weaponIsolation, disallowWard)
    );
    const picked = pickWeightedAffixDef(avail, rng, armourSize);
    if (!picked) return null;
    usedStats.add(picked.statKey);
    return picked;
  };

  for (let p = 0; p < limits.maxPrefixes; p++) {
    const def = pickUnique(PREFIX_DEFS);
    if (!def) break;
    const aTier = getAffixTierForItemTier(effTier, rng);
    result.push(buildSingleAffixRoll(def, aTier, rng, `p${p}_${Math.floor(rng() * 9999)}`, armourSize));
  }

  for (let s = 0; s < limits.maxSuffixes; s++) {
    const def = pickUnique(SUFFIX_DEFS);
    if (!def) break;
    const aTier = getAffixTierForItemTier(effTier, rng);
    result.push(buildSingleAffixRoll(def, aTier, rng, `s${s}_${Math.floor(rng() * 9999)}`, armourSize));
  }

  return result;
}

export function resolveItemAffixes(
  instance: LootItemInstance,
  template: Pick<LootItemTemplate, 'templateId' | 'rarity' | 'minTier' | 'isUltraMythic'> &
    Partial<Pick<LootItemTemplate, 'slot' | 'name' | 'weaponHandedness' | 'weaponType' | 'icon'>>,
  fallbackTier = 1
): ItemAffixRoll[] {
  if (template.isUltraMythic) return [];
  const effRarity = instance.rarity ?? template.rarity;
  const weaponIsolation = detectWeaponAffixIsolation(template, effRarity);
  const disallowWard = isMainOneHandedWeaponForAffix(template);
  if (Array.isArray(instance.affixes) && instance.affixes.length > 0) {
    return sanitizeAffixesForWeaponIsolation(instance.affixes, weaponIsolation, disallowWard);
  }
  return rollProceduralAffixesForItem(
    template,
    effRarity,
    Math.max(fallbackTier, template.minTier ?? 1),
    `${instance.instanceId}:${template.templateId}:${effRarity}`
  );
}

export function formatAffixLine(affix: ItemAffixRoll): string {
  const def = AFFIX_CATALOG.find((a) => a.statKey === affix.statKey);
  if (affix.statKey === 'berserkAtkTradeoff') {
    const critHalf = Math.max(1, Math.round(affix.value * 0.5));
    const pen = affix.tradeoffValue ? ` / -${affix.tradeoffValue}% DEF` : '';
    return `+${affix.value}% ATK & +${critHalf}% Crit Mult${pen}`;
  }
  if (affix.statKey === 'bastionWardTradeoff') {
    const resThird = Math.max(1, Math.round(affix.value / 3));
    const pen = affix.tradeoffValue ? ` / -${affix.tradeoffValue}% SPD` : '';
    return `+${affix.value}% Max Ward & +${resThird}% RES${pen}`;
  }
  if (affix.statKey === 'overchargedMagTradeoff') {
    const pen = affix.tradeoffValue ? ` / -${affix.tradeoffValue}% Max HP` : '';
    return `+${affix.value}% MAG${pen}`;
  }
  if (affix.statKey === 'siphonOnKillPct') {
    return `+${affix.value}% HP & Resource on Kill`;
  }
  const label = def?.label ?? affix.statKey;
  return `+${affix.value}${affix.unit} ${label}`;
}

export function getAffixCategoryBadgeLabel(statKey: ItemAffixStatKey): string {
  const def = AFFIX_CATALOG.find((a) => a.statKey === statKey);
  switch (def?.category) {
    case 'tradeoff':
      return 'Pact';
    case 'conditional':
      return 'Cond.';
    case 'penetration':
      return 'Pierce';
    case 'trigger':
      return 'Trigger';
    default:
      return '';
  }
}

// =============================================================================
// CRAFTING BENCH OPERATIONS (PALE BASTION STRONGHOLD)
// =============================================================================

export type CraftingActionKind = 'reroll_suffixes' | 'reforge_unlocked' | 'augment_affix';

export interface CraftingActionCost {
  gold: number;
  materials: Partial<Record<SalvageMaterialId, number>>;
}

export function getCraftingActionCost(
  action: CraftingActionKind,
  rarity: LootRarity,
  hasLockedAffix: boolean
): CraftingActionCost {
  const mult =
    rarity === 'Mythic'
      ? 3
      : rarity === 'Ornate'
        ? 2.2
        : rarity === 'Legendary'
          ? 1.6
          : 1;
  const lockTax = hasLockedAffix ? 1.5 : 1;

  if (action === 'reroll_suffixes') {
    return {
      gold: Math.round(180 * mult * lockTax),
      materials: {
        astral_dust: Math.max(1, Math.round(2 * mult * lockTax)),
        sea_salt_mist_dust: Math.max(1, Math.round(2 * mult)),
      },
    };
  }
  if (action === 'augment_affix') {
    return {
      gold: Math.round(260 * mult),
      materials: {
        astral_dust: Math.max(2, Math.round(3 * mult)),
        void_star_fragments: rarity === 'Mythic' || rarity === 'Ornate' ? 2 : 1,
      },
    };
  }
  // reforge_unlocked
  return {
    gold: Math.round(220 * mult * lockTax),
    materials: {
      frost_iron_ore: Math.max(1, Math.round(2 * mult * lockTax)),
      sun_scorched_orichalcum: Math.max(1, Math.round(2 * mult)),
      astral_dust: hasLockedAffix ? 2 : 1,
    },
  };
}

export function canAffordCraftingCost(
  gold: number,
  bag: SalvageMaterialBag,
  cost: CraftingActionCost
): boolean {
  if (gold < cost.gold) return false;
  for (const [mId, amt] of Object.entries(cost.materials)) {
    if ((bag[mId as SalvageMaterialId] ?? 0) < (amt ?? 0)) {
      return false;
    }
  }
  return true;
}

export function toggleAffixLockOnItem(
  affixes: ItemAffixRoll[],
  affixId: string
): ItemAffixRoll[] {
  const target = affixes.find((a) => a.id === affixId);
  if (!target) return affixes;
  const nextLocked = !target.locked;
  // Strictly allow locking at most 1 affix at a time
  return affixes.map((a) => ({
    ...a,
    locked: a.id === affixId ? nextLocked : false,
  }));
}

export function executeCraftingBenchAction(
  instance: LootItemInstance,
  template: LootItemTemplate,
  heroTier: number,
  action: CraftingActionKind
): { ok: boolean; affixes: ItemAffixRoll[]; reason?: string } {
  if (template.isUltraMythic) {
    return {
      ok: false,
      affixes: [],
      reason: 'Signature Ultra-Mythics have fixed relic properties and cannot be reforged.',
    };
  }
  const effRarity = instance.rarity ?? template.rarity;
  const limits = AFFIX_SLOT_LIMITS[effRarity] ?? AFFIX_SLOT_LIMITS.Standard;
  const current = resolveItemAffixes(instance, template, heroTier).map((a) => ({ ...a }));
  const effTier = Math.max(heroTier, template.minTier ?? 1);
  const armourSize = detectArmourAffixSize(template);
  const weaponIsolation = detectWeaponAffixIsolation(template, effRarity);
  const disallowWard = isMainOneHandedWeaponForAffix(template);
  const rng = Math.random;

  if (action === 'augment_affix') {
    const curPrefixes = current.filter((a) => a.kind === 'prefix');
    const curSuffixes = current.filter((a) => a.kind === 'suffix');
    const canAddPrefix = curPrefixes.length < limits.maxPrefixes;
    const canAddSuffix = curSuffixes.length < limits.maxSuffixes;
    if (!canAddPrefix && !canAddSuffix) {
      return {
        ok: false,
        affixes: current,
        reason: `All affix slots (${limits.maxPrefixes}P / ${limits.maxSuffixes}S) are already full on this ${effRarity} item.`,
      };
    }
    const used = new Set(current.map((a) => a.statKey));
    const pool = canAddPrefix && (!canAddSuffix || Math.random() < 0.5)
      ? PREFIX_DEFS.filter(
          (d) =>
            !used.has(d.statKey) &&
            isAffixAllowedForWeaponIsolation(d.statKey, weaponIsolation, disallowWard)
        )
      : SUFFIX_DEFS.filter(
          (d) =>
            !used.has(d.statKey) &&
            isAffixAllowedForWeaponIsolation(d.statKey, weaponIsolation, disallowWard)
        );
    const picked = pickWeightedAffixDef(pool, rng, armourSize);
    if (!picked) {
      return { ok: false, affixes: current, reason: 'No open affix families remain.' };
    }
    const aTier = getAffixTierForItemTier(effTier, rng);
    const rolled = buildSingleAffixRoll(picked, aTier, rng, `aug_${Date.now().toString(36)}`, armourSize);
    return { ok: true, affixes: [...current, rolled] };
  }

  if (action === 'reroll_suffixes') {
    const prefixes = current.filter((a) => a.kind === 'prefix');
    const lockedSuffixes = current.filter((a) => a.kind === 'suffix' && a.locked);
    const targetSuffixCount = Math.max(
      limits.maxSuffixes,
      current.filter((a) => a.kind === 'suffix').length
    );
    if (targetSuffixCount <= 0) {
      return {
        ok: false,
        affixes: current,
        reason: 'This item rarity has no Suffix slots to reroll.',
      };
    }
    if (lockedSuffixes.length >= targetSuffixCount) {
      return {
        ok: false,
        affixes: current,
        reason: 'Unlock the suffix before rerolling suffixes.',
      };
    }
    const used = new Set([...prefixes, ...lockedSuffixes].map((a) => a.statKey));
    const newSuffixes: ItemAffixRoll[] = [...lockedSuffixes];
    while (newSuffixes.length < targetSuffixCount) {
      const avail = SUFFIX_DEFS.filter(
        (d) =>
          !used.has(d.statKey) &&
          isAffixAllowedForWeaponIsolation(d.statKey, weaponIsolation, disallowWard)
      );
      const picked = pickWeightedAffixDef(avail, rng, armourSize);
      if (!picked) break;
      used.add(picked.statKey);
      const aTier = getAffixTierForItemTier(effTier, rng);
      newSuffixes.push(
        buildSingleAffixRoll(picked, aTier, rng, `rs_${newSuffixes.length}_${Date.now().toString(36)}`, armourSize)
      );
    }
    return { ok: true, affixes: [...prefixes, ...newSuffixes] };
  }

  // reforge_unlocked: preserves any 1 locked affix and rerolls the rest
  const locked = current.filter((a) => a.locked).slice(0, 1);
  const lockedPrefixes = locked.filter((a) => a.kind === 'prefix');
  const lockedSuffixes = locked.filter((a) => a.kind === 'suffix');
  const used = new Set(locked.map((a) => a.statKey));
  const nextPrefixes: ItemAffixRoll[] = [...lockedPrefixes];
  const nextSuffixes: ItemAffixRoll[] = [...lockedSuffixes];

  while (nextPrefixes.length < limits.maxPrefixes) {
    const avail = PREFIX_DEFS.filter(
      (d) =>
        !used.has(d.statKey) &&
        isAffixAllowedForWeaponIsolation(d.statKey, weaponIsolation, disallowWard)
    );
    const picked = pickWeightedAffixDef(avail, rng, armourSize);
    if (!picked) break;
    used.add(picked.statKey);
    const aTier = getAffixTierForItemTier(effTier, rng);
    nextPrefixes.push(
      buildSingleAffixRoll(picked, aTier, rng, `rp_${nextPrefixes.length}_${Date.now().toString(36)}`, armourSize)
    );
  }
  while (nextSuffixes.length < limits.maxSuffixes) {
    const avail = SUFFIX_DEFS.filter(
      (d) =>
        !used.has(d.statKey) &&
        isAffixAllowedForWeaponIsolation(d.statKey, weaponIsolation, disallowWard)
    );
    const picked = pickWeightedAffixDef(avail, rng, armourSize);
    if (!picked) break;
    used.add(picked.statKey);
    const aTier = getAffixTierForItemTier(effTier, rng);
    nextSuffixes.push(
      buildSingleAffixRoll(picked, aTier, rng, `rf_${nextSuffixes.length}_${Date.now().toString(36)}`, armourSize)
    );
  }

  return { ok: true, affixes: [...nextPrefixes, ...nextSuffixes] };
}

// =============================================================================
// EQUIPPED AFFIX STAT AGGREGATOR
// =============================================================================

export interface EquippedAffixBonuses {
  flatSpellDmg: number;
  flatWeaponDmg: number;
  maxHp: number;
  maxWard: number;
  elementalPct: number;
  bleedDotPct: number;
  minionPowerPct: number;
  attackCastSpdPct: number;
  critChancePct: number;
  critMultPct: number;
  cooldownRecoveryPct: number;
  dodgeParryPct: number;
  onHitRecovery: number;
  statusResistPct: number;
  // Expanded prefix & suffix rollups
  magPctBonus: number;
  atkPctBonus: number;
  wardPctBonus: number;
  maxHpPctPenalty: number;
  defPctPenalty: number;
  spdPctPenalty: number;
  dmgVsBleedingPct: number;
  dmgVsBurningPct: number;
  dmgVsCursedPct: number;
  armorResPiercePct: number;
  executeLowHpPct: number;
  dmgAtHighWardPct: number;
  resourceOnHit: number;
  wardOnParryBlock: number;
  siphonOnKillPct: number;
}

export function createEmptyAffixBonuses(): EquippedAffixBonuses {
  return {
    flatSpellDmg: 0,
    flatWeaponDmg: 0,
    maxHp: 0,
    maxWard: 0,
    elementalPct: 0,
    bleedDotPct: 0,
    minionPowerPct: 0,
    attackCastSpdPct: 0,
    critChancePct: 0,
    critMultPct: 0,
    cooldownRecoveryPct: 0,
    dodgeParryPct: 0,
    onHitRecovery: 0,
    statusResistPct: 0,
    magPctBonus: 0,
    atkPctBonus: 0,
    wardPctBonus: 0,
    maxHpPctPenalty: 0,
    defPctPenalty: 0,
    spdPctPenalty: 0,
    dmgVsBleedingPct: 0,
    dmgVsBurningPct: 0,
    dmgVsCursedPct: 0,
    armorResPiercePct: 0,
    executeLowHpPct: 0,
    dmgAtHighWardPct: 0,
    resourceOnHit: 0,
    wardOnParryBlock: 0,
    siphonOnKillPct: 0,
  };
}

export function computeEquippedAffixBonuses(
  hero: Pick<HeroBuildState, 'equippedSlots' | 'lootInventory' | 'tier'>,
  resolveTemplate: (inst: Pick<LootItemInstance, 'templateId' | 'rarity'>) => LootItemTemplate | undefined
): EquippedAffixBonuses {
  const out = createEmptyAffixBonuses();
  const equippedIds = new Set(
    Object.values(hero.equippedSlots ?? {}).filter((id): id is string => Boolean(id))
  );
  for (const inst of hero.lootInventory ?? []) {
    if (!equippedIds.has(inst.instanceId)) continue;
    const tpl = resolveTemplate(inst);
    if (!tpl || tpl.isUltraMythic) continue;
    const affixes = resolveItemAffixes(inst, tpl, hero.tier);
    const isMythicItem = tpl.rarity === 'Mythic' || inst.rarity === 'Mythic';
    const hasAffixAtk = affixes.some((a) => a.statKey === 'flatWeaponDmg');
    const hasAffixMag = affixes.some((a) => a.statKey === 'flatSpellDmg');
    const isMythicHybrid =
      isMythicItem &&
      (tpl.baseStats.atk > 0 || hasAffixAtk) &&
      (tpl.baseStats.mag > 0 || hasAffixMag);
    const isMain1HWeapon = isMainOneHandedWeaponForAffix(tpl);
    for (const a of affixes) {
      if (isMain1HWeapon && a.statKey === 'maxWard') continue;
      if (a.statKey === 'overchargedMagTradeoff') {
        out.magPctBonus += a.value;
        out.maxHpPctPenalty += a.tradeoffValue ?? Math.max(3, Math.round(a.tier * 2 + 2));
        continue;
      }
      if (a.statKey === 'berserkAtkTradeoff') {
        out.atkPctBonus += a.value;
        out.critMultPct += Math.max(1, Math.round(a.value * 0.5));
        out.defPctPenalty += a.tradeoffValue ?? Math.max(3, Math.round(a.tier * 2 + 2));
        continue;
      }
      if (a.statKey === 'bastionWardTradeoff') {
        if (isMain1HWeapon) continue;
        out.wardPctBonus += a.value;
        out.statusResistPct += Math.max(1, Math.round(a.value / 3));
        out.spdPctPenalty += a.tradeoffValue ?? Math.max(2, Math.round(a.tier * 2 + 1));
        continue;
      }
      if (isMythicHybrid && (a.statKey === 'flatWeaponDmg' || a.statKey === 'flatSpellDmg')) {
        out[a.statKey] += Math.max(1, Math.round(a.value * 0.8));
      } else if (a.statKey in out) {
        (out[a.statKey as keyof EquippedAffixBonuses] as number) += a.value;
      }
    }
  }
  return out;
}
