import { ElementType } from './classData';
import { ENEMY_BESTIARY } from './combatData';
import { PET_CATALOG, PET_ROLE_META, PET_TYPE_META } from './petData';
import { RAID_BOSS_LIST } from './raidData';
import { BIOMES, BiomeId } from './worldData';
import { SpriteKey } from '../utils/pixelSprites';
import {
  CrownAccessoryId,
  DuelistBuffStat,
  DuelistDeckPreset,
  DuelistTempBuff,
  HeroBuildState,
  HeroSpriteSkinId,
  LootRarity,
  PetDefinition,
  PetRole,
  PetType,
} from '../types/game';

export const DUELIST_DECK_SIZE = 42;
export const PRIZE_CARD_COUNT = 6;
export const MAX_BENCH_SIZE = 5;

export const CREATURE_DECK_LIMIT = 4;
export const BOSS_CARD_DECK_LIMIT = 3;
export const RAID_CARD_DECK_LIMIT = 1;
export const PET_CARD_DECK_LIMIT = 4;
export const TRAINER_CARD_DECK_LIMIT = 4;
export const BASIC_ENERGY_DECK_LIMIT = 16;
export const SPECIAL_ENERGY_DECK_LIMIT = 4;
export const MAX_DECK_PRESETS = 3;

export type DuelistCardKind = 'creature' | 'trainer' | 'energy';

export type DuelistCardCategory =
  | 'starter'
  | 'add'
  | 'boss'
  | 'raid'
  | 'pet'
  | 'trainer'
  | 'energy';

export type TcgEnergyType = ElementType | 'colorless';
export type TcgStatusCondition = 'burn' | 'poison' | 'paralyze' | 'sleep';

export interface TcgEnergyMeta {
  id: TcgEnergyType;
  label: string;
  shortLabel: string;
  hex: string;
  frameDarkHex: string;
  frameLightHex: string;
  artBgTop: string;
  artBgBottom: string;
  symbol: string;
}

export const TCG_ENERGY_META: Record<TcgEnergyType, TcgEnergyMeta> = {
  fire: {
    id: 'fire',
    label: 'Ember',
    shortLabel: 'FIR',
    hex: '#F97316',
    frameDarkHex: '#7C2D12',
    frameLightHex: '#FB923C',
    artBgTop: '#431407',
    artBgBottom: '#9A3412',
    symbol: '🔥',
  },
  water: {
    id: 'water',
    label: 'Tide',
    shortLabel: 'WTR',
    hex: '#38BDF8',
    frameDarkHex: '#0C4A6E',
    frameLightHex: '#7DD3FC',
    artBgTop: '#082F49',
    artBgBottom: '#0369A1',
    symbol: '💧',
  },
  earth: {
    id: 'earth',
    label: 'Verdant',
    shortLabel: 'ERT',
    hex: '#22C55E',
    frameDarkHex: '#14532D',
    frameLightHex: '#4ADE80',
    artBgTop: '#052E16',
    artBgBottom: '#166534',
    symbol: '🌿',
  },
  wind: {
    id: 'wind',
    label: 'Gale',
    shortLabel: 'WND',
    hex: '#2DD4BF',
    frameDarkHex: '#134E4A',
    frameLightHex: '#5EEAD4',
    artBgTop: '#042F2E',
    artBgBottom: '#115E59',
    symbol: '💨',
  },
  storm: {
    id: 'storm',
    label: 'Volt',
    shortLabel: 'STM',
    hex: '#FACC15',
    frameDarkHex: '#713F12',
    frameLightHex: '#FDE047',
    artBgTop: '#422006',
    artBgBottom: '#A16207',
    symbol: '⚡',
  },
  astral: {
    id: 'astral',
    label: 'Astral',
    shortLabel: 'AST',
    hex: '#C084FC',
    frameDarkHex: '#4C1D95',
    frameLightHex: '#D8B4FE',
    artBgTop: '#2E1065',
    artBgBottom: '#6D28D9',
    symbol: '✨',
  },
  curse: {
    id: 'curse',
    label: 'Shadow',
    shortLabel: 'SHD',
    hex: '#A855F7',
    frameDarkHex: '#3B0764',
    frameLightHex: '#C084FC',
    artBgTop: '#1E1B4B',
    artBgBottom: '#581C87',
    symbol: '🌙',
  },
  blood: {
    id: 'blood',
    label: 'Crimson',
    shortLabel: 'BLD',
    hex: '#FB7185',
    frameDarkHex: '#881337',
    frameLightHex: '#FDA4AF',
    artBgTop: '#4C0519',
    artBgBottom: '#9F1239',
    symbol: '🩸',
  },
  physical: {
    id: 'physical',
    label: 'Iron',
    shortLabel: 'PHY',
    hex: '#CBD5E1',
    frameDarkHex: '#334155',
    frameLightHex: '#E2E8F0',
    artBgTop: '#1E293B',
    artBgBottom: '#475569',
    symbol: '⚔',
  },
  colorless: {
    id: 'colorless',
    label: 'Colorless',
    shortLabel: 'CLR',
    hex: '#E2E8F0',
    frameDarkHex: '#3F3F46',
    frameLightHex: '#F4F4F5',
    artBgTop: '#27272A',
    artBgBottom: '#52525B',
    symbol: '✦',
  },
};

const ELEMENT_RESISTANCE_MAP: Record<ElementType, ElementType> = {
  fire: 'earth',
  water: 'fire',
  earth: 'storm',
  wind: 'earth',
  storm: 'wind',
  astral: 'blood',
  curse: 'physical',
  blood: 'curse',
  physical: 'wind',
};

const ELEMENT_WEAKNESS_MAP: Record<ElementType, ElementType> = {
  fire: 'water',
  water: 'storm',
  earth: 'fire',
  wind: 'storm',
  storm: 'earth',
  astral: 'curse',
  curse: 'astral',
  blood: 'astral',
  physical: 'blood',
};

export interface TcgAttackDef {
  name: string;
  energyCost: TcgEnergyType[];
  damage: number;
  effectText?: string;
  statusApply?: TcgStatusCondition;
  drawCards?: number;
  healSelf?: number;
  benchDamage?: number;
  discardSelfEnergy?: number;
}

export type TcgTrainerTargetMode =
  | 'none'
  | 'own_creature'
  | 'own_bench'
  | 'opp_bench'
  | 'deck_creature'
  | 'discard_energy';

export interface TcgTrainerEffect {
  kind:
    | 'heal'
    | 'draw'
    | 'switch'
    | 'gust'
    | 'search_creature'
    | 'energy_retrieval'
    | 'full_heal'
    | 'damage_boost'
    | 'discard_draw';
  amount: number;
  discardEnergyCost?: number;
  targetMode: TcgTrainerTargetMode;
  summary: string;
}

export interface DuelistCardDef {
  id: string;
  cardNumber: string;
  name: string;
  cardKind: DuelistCardKind;
  category: DuelistCardCategory;
  rarity: LootRarity;
  biome: BiomeId;
  tier: number;
  hp: number; // Pokémon-scaled HP (multiples of 10, 0 for Trainers/Energy)
  element: TcgEnergyType;
  weakness: ElementType;
  resistance: ElementType | null;
  retreatCost: 0 | 1 | 2 | 3;
  attacks: TcgAttackDef[];
  trainerSubType?: 'Item' | 'Supporter';
  trainerEffect?: TcgTrainerEffect;
  energyProvides?: TcgEnergyType;
  energyAmount?: 1 | 2;
  sprite: SpriteKey;
  skillName: string;
  traitLabel: string;
  lore: string;
  // Legacy numeric metrics kept cleanly for sorting/deck power estimation
  cost: number;
  power: number;
  health: number;
  petId?: string;
  petType?: PetType;
  petRole?: PetRole;
}

export interface NpcDuelistDef {
  id: string;
  name: string;
  title: string;
  biome: BiomeId;
  sprite: SpriteKey;
  accentHex: string;
  difficultyLabel: string;
  maxHp: number;
  quote: string;
  victoryLine: string;
  goldReward: number;
  soulsReward: number;
  cosmeticReward:
    | { kind: 'skin'; id: HeroSpriteSkinId; name: string; subtitle: string; previewSprite: SpriteKey }
    | { kind: 'crown'; id: CrownAccessoryId; name: string; subtitle: string; previewSprite: SpriteKey };
  buffReward: {
    id: string;
    title: string;
    stat: DuelistBuffStat;
    pct: number;
    durationSec: number;
  };
  deckCardIds: string[];
}

export function resolveDuelistCardRarity(category: DuelistCardCategory, tier: number): LootRarity {
  if (category === 'raid') return 'Mythic';
  if (category === 'boss') return 'Legendary';
  if (category === 'add') {
    if (tier >= 8) return 'Ornate';
    if (tier >= 5) return 'Advanced';
    return 'Standard';
  }
  return 'Basic';
}

function roundTo10(val: number, minHp = 50, maxHp = 260): number {
  const rounded = Math.round(val / 10) * 10;
  return Math.max(minHp, Math.min(maxHp, rounded));
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function statusForElement(el: ElementType): TcgStatusCondition | undefined {
  switch (el) {
    case 'fire':
      return 'burn';
    case 'curse':
    case 'blood':
      return 'poison';
    case 'storm':
      return 'paralyze';
    case 'astral':
    case 'water':
      return 'sleep';
    default:
      return undefined;
  }
}

function statusEffectLabel(status: TcgStatusCondition): string {
  switch (status) {
    case 'burn':
      return 'Burns the opponent Active (+20 DMG between turns).';
    case 'poison':
      return 'Poisons the opponent Active (+10 DMG between turns).';
    case 'paralyze':
      return 'Paralyzes the opponent Active (skips next attack).';
    case 'sleep':
      return 'Puts the opponent Active Asleep.';
  }
}

function buildCreatureAttacks(params: {
  element: ElementType;
  tier: number;
  baseSkillName: string;
  isBoss: boolean;
  isRaid: boolean;
  petRole?: PetRole;
  rarity: LootRarity;
}): TcgAttackDef[] {
  const { element, tier, baseSkillName, isBoss, isRaid, petRole, rarity } = params;
  const rarityBonus =
    rarity === 'Mythic'
      ? 30
      : rarity === 'Legendary'
        ? 20
        : rarity === 'Ornate'
          ? 15
          : rarity === 'Advanced'
            ? 10
            : 0;

  if (petRole === 'support') {
    const healAmt = roundTo10(20 + tier * 3 + rarityBonus * 0.6, 20, 70);
    return [
      {
        name: 'Soothing Ward',
        energyCost: ['colorless'],
        damage: 10,
        healSelf: healAmt,
        drawCards: 1,
        effectText: `Heal ${healAmt} HP from this Creature & draw 1 card.`,
      },
      {
        name: baseSkillName,
        energyCost: [element, 'colorless'],
        damage: roundTo10(30 + tier * 3 + rarityBonus * 0.5, 30, 80),
        healSelf: 20,
        effectText: 'Heals 20 HP from your Active Creature.',
      },
    ];
  }

  if (petRole === 'ward') {
    return [
      {
        name: 'Aegis Ram',
        energyCost: [element],
        damage: roundTo10(20 + tier * 2.5, 20, 60),
        healSelf: 10,
        effectText: 'Restores 10 HP after impact.',
      },
      {
        name: baseSkillName,
        energyCost: [element, 'colorless', 'colorless'],
        damage: roundTo10(50 + tier * 4 + rarityBonus, 50, 120),
        healSelf: 20,
        effectText: 'Reinforces armor (+20 HP healed).',
      },
    ];
  }

  if (petRole === 'buffer') {
    return [
      {
        name: 'Rally Spark',
        energyCost: ['colorless'],
        damage: 20,
        drawCards: 1,
        effectText: 'Draw 1 card.',
      },
      {
        name: baseSkillName,
        energyCost: [element, 'colorless'],
        damage: roundTo10(40 + tier * 4 + rarityBonus * 0.8, 40, 110),
        drawCards: 1,
        effectText: 'Draw 1 card after attacking.',
      },
    ];
  }

  if (petRole === 'debuffer') {
    const st = statusForElement(element) ?? 'poison';
    return [
      {
        name: 'Hex Dart',
        energyCost: [element],
        damage: roundTo10(20 + tier * 2, 20, 50),
        statusApply: st,
        effectText: statusEffectLabel(st),
      },
      {
        name: baseSkillName,
        energyCost: [element, 'colorless'],
        damage: roundTo10(40 + tier * 4 + rarityBonus, 40, 110),
        benchDamage: 10,
        effectText: 'Also deals 10 damage to 1 opponent Bench Creature.',
      },
    ];
  }

  // Standard Adds / Attacker Pets / Bosses / Raids
  const quickDmg = roundTo10(20 + tier * 2.5 + (isRaid ? 20 : isBoss ? 10 : 0), 20, 70);
  const heavyDmg = roundTo10(
    45 + tier * 6 + (isRaid ? 45 : isBoss ? 25 : 0) + rarityBonus * 0.6,
    50,
    160
  );
  const st = statusForElement(element);

  const quickName =
    tier >= 6
      ? baseSkillName === 'Quick Strike'
        ? 'Rapid Strike'
        : 'Quick Strike'
      : baseSkillName === 'Swift Strike'
        ? 'Darting Strike'
        : 'Swift Strike';

  const quickAttack: TcgAttackDef = {
    name: quickName,
    energyCost: tier >= 6 ? [element] : ['colorless'],
    damage: quickDmg,
    ...(element === 'wind' || element === 'astral'
      ? { drawCards: 1, effectText: 'Draw 1 card.' }
      : {}),
  };

  if (tier < 3 && !isBoss && !isRaid && !petRole) {
    return [
      {
        name: baseSkillName,
        energyCost: [element, 'colorless'],
        damage: roundTo10(30 + tier * 5, 30, 60),
        ...(st ? { statusApply: st, effectText: statusEffectLabel(st) } : {}),
      },
    ];
  }

  const heavyCost: TcgEnergyType[] = isRaid
    ? [element, element, 'colorless', 'colorless']
    : isBoss || tier >= 7
      ? [element, element, 'colorless']
      : [element, 'colorless'];

  const benchDmg = !st && (element === 'physical' || element === 'earth') ? (isRaid ? 20 : 10) : 0;
  const heavyEffects: string[] = [];
  if (st) heavyEffects.push(statusEffectLabel(st));
  if (benchDmg > 0) heavyEffects.push(`Also deals ${benchDmg} to 1 opponent Bench card.`);
  if (isRaid) heavyEffects.push('Discard 1 Energy.');

  const heavyAttack: TcgAttackDef = {
    name: baseSkillName,
    energyCost: heavyCost,
    damage: heavyDmg,
    ...(st ? { statusApply: st } : {}),
    ...(benchDmg > 0 ? { benchDamage: benchDmg } : {}),
    ...(isRaid ? { discardSelfEnergy: 1 } : {}),
    ...(heavyEffects.length > 0 ? { effectText: heavyEffects.join(' ') } : {}),
  };

  return [quickAttack, heavyAttack];
}

const STARTER_CARDS: DuelistCardDef[] = [
  {
    id: 'starter_avalon_militia',
    cardNumber: 'ST-01',
    name: 'Albion Hearth-Scout',
    cardKind: 'creature',
    category: 'starter',
    rarity: 'Basic',
    biome: 'uk',
    tier: 1,
    hp: 70,
    element: 'physical',
    weakness: 'blood',
    resistance: 'wind',
    retreatCost: 1,
    attacks: [
      { name: 'Shield Bash', energyCost: ['colorless'], damage: 20 },
      { name: 'Oaken Buckler', energyCost: ['physical', 'colorless'], damage: 40 },
    ],
    sprite: 'celtic_woad_raider',
    skillName: 'Oaken Buckler',
    traitLabel: 'Starter Card · 4 Free Copies',
    lore: 'Local hillfort patrol recruit included in every Chronicles of Aether: Soulbound starter deck.',
    cost: 1,
    power: 2,
    health: 7,
  },
  {
    id: 'starter_ogham_wisp',
    cardNumber: 'ST-02',
    name: 'Ogham Lantern Wisp',
    cardKind: 'creature',
    category: 'starter',
    rarity: 'Basic',
    biome: 'uk',
    tier: 1,
    hp: 60,
    element: 'astral',
    weakness: 'curse',
    resistance: 'blood',
    retreatCost: 0,
    attacks: [
      {
        name: 'Starlight Beckon',
        energyCost: ['colorless'],
        damage: 10,
        drawCards: 1,
        effectText: 'Draw 1 card.',
      },
      {
        name: 'Solstice Spark',
        energyCost: ['astral', 'colorless'],
        damage: 30,
        statusApply: 'sleep',
        effectText: 'Puts the opponent Active Asleep.',
      },
    ],
    sprite: 'ghost_lantern_wisp',
    skillName: 'Solstice Spark',
    traitLabel: 'Starter Card · 4 Free Copies',
    lore: 'Minor leyline mote gifted by Stonehenge collectors to new Duelists.',
    cost: 1,
    power: 2,
    health: 6,
  },
  {
    id: 'starter_cairn_hound',
    cardNumber: 'ST-03',
    name: 'Cairn Watch-Hound',
    cardKind: 'creature',
    category: 'starter',
    rarity: 'Basic',
    biome: 'uk',
    tier: 1,
    hp: 80,
    element: 'earth',
    weakness: 'fire',
    resistance: 'storm',
    retreatCost: 1,
    attacks: [
      { name: 'Snapping Bite', energyCost: ['colorless'], damage: 20 },
      { name: 'Stonefang Dash', energyCost: ['earth', 'colorless'], damage: 50 },
    ],
    sprite: 'uluru_dreamtime_dingo',
    skillName: 'Stonefang Dash',
    traitLabel: 'Starter Card · 4 Free Copies',
    lore: 'Loyal standing-stone guardian hound bred along Salisbury Downs.',
    cost: 2,
    power: 3,
    health: 8,
  },
  {
    id: 'starter_ember_cub',
    cardNumber: 'ST-04',
    name: 'Solstice Ember-Cub',
    cardKind: 'creature',
    category: 'starter',
    rarity: 'Basic',
    biome: 'uk',
    tier: 1,
    hp: 70,
    element: 'fire',
    weakness: 'water',
    resistance: 'earth',
    retreatCost: 1,
    attacks: [
      { name: 'Singe', energyCost: ['fire'], damage: 20, statusApply: 'burn', effectText: 'Burns the opponent Active.' },
      { name: 'Hearth Flare', energyCost: ['fire', 'colorless'], damage: 40 },
    ],
    sprite: 'garuda_solar_raptor',
    skillName: 'Hearth Flare',
    traitLabel: 'Starter Card · 4 Free Copies',
    lore: 'Playful hearth-spirit cub whose tail ignites when battle begins.',
    cost: 1,
    power: 2,
    health: 7,
  },
  {
    id: 'starter_tide_drake',
    cardNumber: 'ST-05',
    name: 'Avon River-Newt',
    cardKind: 'creature',
    category: 'starter',
    rarity: 'Basic',
    biome: 'uk',
    tier: 1,
    hp: 80,
    element: 'water',
    weakness: 'storm',
    resistance: 'fire',
    retreatCost: 1,
    attacks: [
      { name: 'Aqua Splash', energyCost: ['water'], damage: 20 },
      { name: 'Spring Tide', energyCost: ['water', 'colorless'], damage: 40, healSelf: 10, effectText: 'Heal 10 HP.' },
    ],
    sprite: 'kelpie_loch_kelpfiend',
    skillName: 'Spring Tide',
    traitLabel: 'Starter Card · 4 Free Copies',
    lore: 'Silver-scaled river guardian prized in beginner water decks.',
    cost: 2,
    power: 2,
    health: 8,
  },
];

export const TCG_ENERGY_CARDS: DuelistCardDef[] = [
  ...(
    [
      'fire',
      'water',
      'earth',
      'wind',
      'storm',
      'astral',
      'curse',
      'blood',
      'physical',
    ] as ElementType[]
  ).map((el, idx) => {
    const meta = TCG_ENERGY_META[el];
    return {
      id: `energy_${el}`,
      cardNumber: `EN-0${idx + 1}`,
      name: `${meta.label} Energy`,
      cardKind: 'energy' as const,
      category: 'energy' as const,
      rarity: 'Basic' as LootRarity,
      biome: 'uk' as BiomeId,
      tier: 1,
      hp: 0,
      element: el,
      weakness: 'physical' as ElementType,
      resistance: null,
      retreatCost: 0 as const,
      attacks: [],
      energyProvides: el,
      energyAmount: 1 as const,
      sprite: 'ghost_lantern_wisp' as SpriteKey,
      skillName: `+1 ${meta.label} Energy`,
      traitLabel: 'Basic Energy · Attach 1/Turn',
      lore: `Pure ${meta.label} essence card. Attach 1 Energy from hand per turn to power Creature attacks.`,
      cost: 1,
      power: 1,
      health: 1,
    };
  }),
  {
    id: 'energy_double_colorless',
    cardNumber: 'EN-10',
    name: 'Double Colorless Energy',
    cardKind: 'energy',
    category: 'energy',
    rarity: 'Advanced',
    biome: 'mediterranean',
    tier: 3,
    hp: 0,
    element: 'colorless',
    weakness: 'physical',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    energyProvides: 'colorless',
    energyAmount: 2,
    sprite: 'item_leg_jade_seal_haojing',
    skillName: '+2 Colorless Energy',
    traitLabel: 'Special Energy · Max 4/Deck',
    lore: 'Provides two Colorless Energy at once while attached to a Creature.',
    cost: 2,
    power: 3,
    health: 1,
  },
];

export const TCG_TRAINER_CARDS: DuelistCardDef[] = [
  {
    id: 'trainer_potion',
    cardNumber: 'TR-01',
    name: 'Guild Potion',
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Basic',
    biome: 'uk',
    tier: 1,
    hp: 0,
    element: 'earth',
    weakness: 'fire',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Item',
    trainerEffect: {
      kind: 'heal',
      amount: 40,
      targetMode: 'own_creature',
      summary: 'Heal 40 HP from 1 of your Creatures.',
    },
    sprite: 'item_leg_jade_seal_haojing',
    skillName: 'Heal 40 HP',
    traitLabel: 'Trainer · Item',
    lore: 'Standard field restorative brewed for tournament card duelists.',
    cost: 1,
    power: 2,
    health: 1,
  },
  {
    id: 'trainer_solstice_lantern',
    cardNumber: 'MW-01',
    name: 'Solstice Lantern',
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Ornate',
    biome: 'scandinavia',
    tier: 4,
    hp: 0,
    element: 'water',
    weakness: 'fire',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Item',
    trainerEffect: {
      kind: 'heal',
      amount: 70,
      targetMode: 'own_creature',
      summary: 'Midwinter Relic: Warm lantern light restores 70 HP to 1 of your Creatures.',
    },
    sprite: 'ghost_lantern_wisp',
    skillName: 'Warmth of the Solstice (+70 HP)',
    traitLabel: 'Midwinter · Trainer',
    lore: 'Collected from Midwinter Booster Card Packs; banishes glacial chill in Soulbound Chronicles duels.',
    cost: 1,
    power: 3,
    health: 1,
  },
  {
    id: 'trainer_super_potion',
    cardNumber: 'TR-02',
    name: 'Elixir of Vitality',
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Standard',
    biome: 'europe',
    tier: 2,
    hp: 0,
    element: 'water',
    weakness: 'storm',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Item',
    trainerEffect: {
      kind: 'heal',
      amount: 80,
      discardEnergyCost: 1,
      targetMode: 'own_creature',
      summary: 'Heal 80 HP from 1 of your Creatures. Discard 1 Energy attached to it.',
    },
    sprite: 'item_leg_jade_seal_haojing',
    skillName: 'Heal 80 HP (-1 Energy)',
    traitLabel: 'Trainer · Item',
    lore: 'Potent alchemical draught that repairs heavy battle damage.',
    cost: 2,
    power: 3,
    health: 1,
  },
  {
    id: 'trainer_codex_draw',
    cardNumber: 'TR-03',
    name: "Scholar's Codex",
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Standard',
    biome: 'mediterranean',
    tier: 2,
    hp: 0,
    element: 'astral',
    weakness: 'curse',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Supporter',
    trainerEffect: {
      kind: 'draw',
      amount: 3,
      targetMode: 'none',
      summary: 'Draw 3 cards from your Deck.',
    },
    sprite: 'duelist_serapeum_scholar',
    skillName: 'Draw 3 Cards',
    traitLabel: 'Trainer · Supporter',
    lore: 'Ancient Alexandrian folio containing rapid battle diagrams.',
    cost: 2,
    power: 4,
    health: 1,
  },
  {
    id: 'trainer_professor_tome',
    cardNumber: 'TR-04',
    name: 'Grand Archive',
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Advanced',
    biome: 'asia',
    tier: 3,
    hp: 0,
    element: 'astral',
    weakness: 'curse',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Supporter',
    trainerEffect: {
      kind: 'discard_draw',
      amount: 5,
      targetMode: 'none',
      summary: 'Discard your hand and draw 5 cards.',
    },
    sprite: 'duelist_celestial_master',
    skillName: 'Discard Hand → Draw 5',
    traitLabel: 'Trainer · Supporter',
    lore: 'Resets a stalled hand with fresh momentum straight from the Nalanda scrolls.',
    cost: 3,
    power: 4,
    health: 1,
  },
  {
    id: 'trainer_switch',
    cardNumber: 'TR-05',
    name: 'Tactical Switch',
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Basic',
    biome: 'uk',
    tier: 1,
    hp: 0,
    element: 'wind',
    weakness: 'storm',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Item',
    trainerEffect: {
      kind: 'switch',
      amount: 1,
      targetMode: 'own_bench',
      summary: 'Switch your Active Creature with 1 of your Benched Creatures for free.',
    },
    sprite: 'duelist_avalon_herald',
    skillName: 'Free Active Swap',
    traitLabel: 'Trainer · Item',
    lore: 'Rotates a wounded Active fighter to safety without discarding Energy.',
    cost: 1,
    power: 3,
    health: 1,
  },
  {
    id: 'trainer_gust',
    cardNumber: 'TR-06',
    name: 'Gale Summons',
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Standard',
    biome: 'north_america',
    tier: 2,
    hp: 0,
    element: 'wind',
    weakness: 'storm',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Supporter',
    trainerEffect: {
      kind: 'gust',
      amount: 1,
      targetMode: 'opp_bench',
      summary: "Switch 1 of your opponent's Benched Creatures into their Active spot.",
    },
    sprite: 'duelist_mound_watcher',
    skillName: 'Force Opponent Swap',
    traitLabel: 'Trainer · Supporter',
    lore: 'Pulls a vulnerable Benched target straight onto the frontline for a Prize KO.',
    cost: 2,
    power: 4,
    health: 1,
  },
  {
    id: 'trainer_calling_horn',
    cardNumber: 'TR-07',
    name: "Hunter's Horn",
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Basic',
    biome: 'scandinavia',
    tier: 1,
    hp: 0,
    element: 'physical',
    weakness: 'blood',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Item',
    trainerEffect: {
      kind: 'search_creature',
      amount: 1,
      targetMode: 'deck_creature',
      summary: 'Search your Deck for 1 Creature card and put it into your Hand.',
    },
    sprite: 'duelist_skald_champion',
    skillName: 'Search 1 Creature',
    traitLabel: 'Trainer · Item',
    lore: 'Calls any Creature or Pet out of your deck straight into play.',
    cost: 1,
    power: 4,
    health: 1,
  },
  {
    id: 'trainer_energy_retrieval',
    cardNumber: 'TR-08',
    name: 'Aether Conduit',
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Standard',
    biome: 'japan',
    tier: 2,
    hp: 0,
    element: 'storm',
    weakness: 'earth',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Item',
    trainerEffect: {
      kind: 'energy_retrieval',
      amount: 2,
      targetMode: 'none',
      summary: 'Return up to 2 Energy cards from your Discard Pile to your Hand.',
    },
    sprite: 'duelist_kurama_onmyo',
    skillName: 'Recover 2 Energy',
    traitLabel: 'Trainer · Item',
    lore: 'Reclaims spent Energy from your discard pile back to your hand.',
    cost: 1,
    power: 3,
    health: 1,
  },
  {
    id: 'trainer_war_banner',
    cardNumber: 'TR-09',
    name: 'Vanguard Banner',
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Standard',
    biome: 'europe',
    tier: 2,
    hp: 0,
    element: 'fire',
    weakness: 'water',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Item',
    trainerEffect: {
      kind: 'damage_boost',
      amount: 30,
      targetMode: 'none',
      summary: "Your Active Creature's attacks deal +30 more damage this turn.",
    },
    sprite: 'duelist_legion_tactician',
    skillName: '+30 Attack Damage',
    traitLabel: 'Trainer · Item',
    lore: 'Pushes an attack over the edge to secure a critical Prize Card knockout.',
    cost: 1,
    power: 4,
    health: 1,
  },
  {
    id: 'trainer_full_heal',
    cardNumber: 'TR-10',
    name: 'Purifying Panacea',
    cardKind: 'trainer',
    category: 'trainer',
    rarity: 'Basic',
    biome: 'south_america',
    tier: 1,
    hp: 0,
    element: 'astral',
    weakness: 'curse',
    resistance: null,
    retreatCost: 0,
    attacks: [],
    trainerSubType: 'Item',
    trainerEffect: {
      kind: 'full_heal',
      amount: 20,
      targetMode: 'none',
      summary: 'Cure Burn, Poison, Sleep & Paralysis on your Active and heal 20 HP.',
    },
    sprite: 'duelist_obsidian_oracle',
    skillName: 'Cure Status +20 HP',
    traitLabel: 'Trainer · Item',
    lore: 'Clears crippling ailments so your Active fighter stays ready to strike.',
    cost: 1,
    power: 2,
    health: 1,
  },
];

const BESTIARY_CARDS: DuelistCardDef[] = Object.values(ENEMY_BESTIARY).map((enemy, idx) => {
  const category: DuelistCardCategory = enemy.isBoss ? 'boss' : 'add';
  const rarity = resolveDuelistCardRarity(category, enemy.tier);
  const el = enemy.signatureSkill.element;
  const hp = enemy.isBoss
    ? roundTo10(130 + enemy.tier * 8, 140, 220)
    : roundTo10(60 + enemy.tier * 9, 60, 160);
  const retreatCost = (enemy.isBoss ? (enemy.tier >= 7 ? 3 : 2) : enemy.tier >= 6 ? 2 : 1) as
    | 0
    | 1
    | 2
    | 3;
  const attacks = buildCreatureAttacks({
    element: el,
    tier: enemy.tier,
    baseSkillName: enemy.signatureSkill.name,
    isBoss: enemy.isBoss,
    isRaid: false,
    rarity,
  });

  return {
    id: enemy.id,
    cardNumber: `PG-${String(idx + 1).padStart(3, '0')}`,
    name: enemy.name,
    cardKind: 'creature',
    category,
    rarity,
    biome: enemy.biome,
    tier: enemy.tier,
    hp,
    element: el,
    weakness: enemy.weakness ?? ELEMENT_WEAKNESS_MAP[el],
    resistance: ELEMENT_RESISTANCE_MAP[el],
    retreatCost,
    attacks,
    sprite: enemy.id as SpriteKey,
    skillName: enemy.signatureSkill.name,
    traitLabel: enemy.isBoss ? 'Boss Card · Max 3/Deck' : 'Wild Creature · 1 Stack/Kill',
    lore: enemy.lore ?? '',
    cost: clamp(Math.ceil(enemy.tier / 2.2) + (enemy.isBoss ? 1 : 0), 1, 5),
    power: Math.max(2, Math.round(attacks[attacks.length - 1].damage / 15)),
    health: Math.round(hp / 10),
  };
});

const RAID_CARDS: DuelistCardDef[] = RAID_BOSS_LIST.map((raid, idx) => {
  const rarity = resolveDuelistCardRarity('raid', raid.baseTier);
  const el = raid.element;
  const hp = roundTo10(200 + raid.baseTier * 6, 210, 260);
  const attacks = buildCreatureAttacks({
    element: el,
    tier: raid.baseTier,
    baseSkillName: raid.signatureSkill,
    isBoss: true,
    isRaid: true,
    rarity,
  });

  return {
    id: raid.id,
    cardNumber: `RD-${String(idx + 1).padStart(2, '0')}`,
    name: raid.name,
    cardKind: 'creature',
    category: 'raid',
    rarity,
    biome: raid.biome,
    tier: raid.baseTier,
    hp,
    element: el,
    weakness: raid.weakness ?? ELEMENT_WEAKNESS_MAP[el],
    resistance: ELEMENT_RESISTANCE_MAP[el],
    retreatCost: 3,
    attacks,
    sprite: raid.sprite,
    skillName: raid.signatureSkill,
    traitLabel: 'Raid Apex · Max 1/Deck',
    lore: raid.lore,
    cost: 6,
    power: Math.max(6, Math.round(attacks[attacks.length - 1].damage / 15)),
    health: Math.round(hp / 10),
  };
});

function buildPetDuelistCard(pet: PetDefinition, idx: number): DuelistCardDef {
  const rarityBonus =
    pet.rarity === 'Mythic'
      ? 40
      : pet.rarity === 'Legendary'
        ? 30
        : pet.rarity === 'Ornate'
          ? 20
          : pet.rarity === 'Advanced'
            ? 10
            : 0;
  const hp = roundTo10(70 + pet.tier * 6 + rarityBonus + (pet.role === 'ward' ? 20 : 0), 70, 200);
  const attacks = buildCreatureAttacks({
    element: pet.element,
    tier: pet.tier,
    baseSkillName: `${PET_TYPE_META[pet.petType].label} Surge`,
    isBoss: false,
    isRaid: false,
    petRole: pet.role,
    rarity: pet.rarity,
  });
  const retreatCost = (pet.petType === 'celestial' || pet.petType === 'ghost' ? 0 : pet.role === 'ward' ? 2 : 1) as
    | 0
    | 1
    | 2
    | 3;

  return {
    id: `pet_card_${pet.id}`,
    cardNumber: `PT-${String(idx + 1).padStart(2, '0')}`,
    name: pet.name,
    cardKind: 'creature',
    category: 'pet',
    rarity: pet.rarity,
    biome: pet.biome ?? 'uk',
    tier: pet.tier,
    hp,
    element: pet.element,
    weakness: ELEMENT_WEAKNESS_MAP[pet.element],
    resistance: ELEMENT_RESISTANCE_MAP[pet.element],
    retreatCost,
    attacks,
    sprite: pet.sprite,
    skillName: `${PET_TYPE_META[pet.petType].label} · ${PET_ROLE_META[pet.role].label}`,
    traitLabel: `Companion Pet · ${PET_TYPE_META[pet.petType].label} · ${PET_ROLE_META[pet.role].label}${pet.rarity === 'Mythic' ? ' · Max 1/Deck' : ''}`,
    lore: pet.lore,
    cost: clamp(Math.ceil(pet.tier / 2.5), 1, 5),
    power: Math.max(2, Math.round(attacks[attacks.length - 1].damage / 15)),
    health: Math.round(hp / 10),
    petId: pet.id,
    petType: pet.petType,
    petRole: pet.role,
  };
}

export const PET_CARDS: DuelistCardDef[] = PET_CATALOG.map(buildPetDuelistCard);

export const DUELIST_CARD_CATALOG: DuelistCardDef[] = [
  ...STARTER_CARDS,
  ...PET_CARDS,
  ...BESTIARY_CARDS,
  ...RAID_CARDS,
  ...TCG_TRAINER_CARDS,
  ...TCG_ENERGY_CARDS,
];

export const DUELIST_CARDS_BY_ID: Record<string, DuelistCardDef> = Object.fromEntries(
  DUELIST_CARD_CATALOG.map((card) => [card.id, card])
);

export function resolveAnyDuelistCard(cardId: string): DuelistCardDef | undefined {
  return DUELIST_CARDS_BY_ID[cardId];
}

export function getOwnedCardStacks(
  cardId: string,
  hero: HeroBuildState
): number {
  const card = DUELIST_CARDS_BY_ID[cardId];
  if (!card) return 0;
  const bonusStacks = Math.max(0, Math.floor(hero.unlockedBonusCards?.[card.id] ?? 0));
  if (card.category === 'energy') {
    return card.id === 'energy_double_colorless' ? SPECIAL_ENERGY_DECK_LIMIT : BASIC_ENERGY_DECK_LIMIT;
  }
  if (card.category === 'trainer') {
    if (card.id === 'trainer_solstice_lantern') {
      return Math.min(TRAINER_CARD_DECK_LIMIT, bonusStacks);
    }
    return TRAINER_CARD_DECK_LIMIT;
  }
  if (card.category === 'starter') return CREATURE_DECK_LIMIT;
  if (card.category === 'pet') {
    const ownsPet = (hero.ownedPetIds ?? []).includes(card.petId ?? '');
    if (!ownsPet && bonusStacks === 0) return 0;
    return card.rarity === 'Mythic' ? 1 : Math.max(ownsPet ? PET_CARD_DECK_LIMIT : 0, Math.min(PET_CARD_DECK_LIMIT, bonusStacks));
  }
  if (card.category === 'add') {
    return Math.max(0, Math.floor(hero.enemyKillCounts?.[card.id] ?? 0)) + bonusStacks;
  }
  if (card.category === 'boss') {
    const kills = Math.max(0, Math.floor(hero.enemyKillCounts?.[card.id] ?? 0));
    const flagWin = (hero.defeatedBossIds ?? []).includes(card.id) ? 1 : 0;
    return Math.max(kills, flagWin) + bonusStacks;
  }
  return Math.max(0, Math.floor(hero.activeRaids?.[card.id]?.defeatedCount ?? 0)) + bonusStacks;
}

export function getCardDeckLimit(card: DuelistCardDef, ownedStacks: number): number {
  if (card.category === 'energy') {
    return card.id === 'energy_double_colorless' ? SPECIAL_ENERGY_DECK_LIMIT : BASIC_ENERGY_DECK_LIMIT;
  }
  if (card.category === 'trainer') return Math.min(ownedStacks, TRAINER_CARD_DECK_LIMIT);
  if (card.category === 'raid') return Math.min(ownedStacks, RAID_CARD_DECK_LIMIT);
  if (card.category === 'boss') return Math.min(ownedStacks, BOSS_CARD_DECK_LIMIT);
  if (card.category === 'pet') {
    const maxAllowed = card.rarity === 'Mythic' ? 1 : PET_CARD_DECK_LIMIT;
    return Math.min(ownedStacks, maxAllowed);
  }
  return Math.min(ownedStacks, CREATURE_DECK_LIMIT);
}

export function sanitizeDeckCardIds(
  rawCardIds: string[],
  hero: HeroBuildState
): string[] {
  const result: string[] = [];
  const counts: Record<string, number> = {};
  for (const cardId of rawCardIds) {
    if (result.length >= DUELIST_DECK_SIZE) break;
    const card = DUELIST_CARDS_BY_ID[cardId];
    if (!card) continue;
    const owned = getOwnedCardStacks(cardId, hero);
    const cap = getCardDeckLimit(card, owned);
    const cur = counts[cardId] ?? 0;
    if (cur >= cap) continue;
    counts[cardId] = cur + 1;
    result.push(cardId);
  }
  return result;
}

export function validateDuelistDeck(
  cardIds: string[],
  hero: HeroBuildState
): { valid: boolean; reason?: string; sanitized: string[] } {
  const sanitized = sanitizeDeckCardIds(cardIds, hero);
  const creatureCount = sanitized.filter((id) => DUELIST_CARDS_BY_ID[id]?.cardKind === 'creature').length;
  if (sanitized.length < DUELIST_DECK_SIZE) {
    return {
      valid: false,
      reason: `Deck requires ${DUELIST_DECK_SIZE} valid cards (${sanitized.length}/${DUELIST_DECK_SIZE} ready).`,
      sanitized,
    };
  }
  if (creatureCount < 6) {
    return {
      valid: false,
      reason: `Include at least 6 Creature cards (${creatureCount}/6).`,
      sanitized,
    };
  }
  return { valid: true, sanitized };
}

function chooseBalancedEnergyAndTrainersForCreatures(
  creatureIds: string[],
  neededCount: number,
  existingCounts: Record<string, number>,
  hero: HeroBuildState
): string[] {
  const extra: string[] = [];
  const counts = { ...existingCounts };

  const pushIfAllowed = (cardId: string): boolean => {
    const card = DUELIST_CARDS_BY_ID[cardId];
    if (!card) return false;
    const owned = getOwnedCardStacks(cardId, hero);
    const cap = getCardDeckLimit(card, owned);
    const cur = counts[cardId] ?? 0;
    if (cur >= cap) return false;
    counts[cardId] = cur + 1;
    extra.push(cardId);
    return true;
  };

  // Tally energy needs across creatures
  const elWeight: Partial<Record<ElementType, number>> = {};
  for (const cid of creatureIds) {
    const c = DUELIST_CARDS_BY_ID[cid];
    if (!c || c.cardKind !== 'creature') continue;
    const el = c.element as ElementType;
    elWeight[el] = (elWeight[el] ?? 0) + 2;
    for (const atk of c.attacks) {
      for (const req of atk.energyCost) {
        if (req !== 'colorless') {
          elWeight[req] = (elWeight[req] ?? 0) + 1;
        }
      }
    }
  }

  const rankedElements = (Object.entries(elWeight) as [ElementType, number][])
    .sort((a, b) => b[1] - a[1])
    .map(([el]) => el);
  if (rankedElements.length === 0) {
    rankedElements.push('physical', 'astral', 'earth');
  }

  // Target ~14-15 Energy total, ~9-10 Trainers total
  const currentEnergyCount = creatureIds.filter(
    (id) => DUELIST_CARDS_BY_ID[id]?.cardKind === 'energy'
  ).length;
  const targetEnergyToAdd = Math.max(
    0,
    Math.min(neededCount, 15 - currentEnergyCount)
  );

  // Add Double Colorless Energy first (up to 3)
  for (let i = 0; i < 3 && extra.length < targetEnergyToAdd; i++) {
    pushIfAllowed('energy_double_colorless');
  }

  let eIdx = 0;
  while (extra.length < targetEnergyToAdd && eIdx < 40) {
    const el = rankedElements[eIdx % Math.min(3, rankedElements.length)];
    pushIfAllowed(`energy_${el}`);
    eIdx += 1;
  }

  // Add Trainers
  const trainerPriority = [
    'trainer_codex_draw',
    'trainer_codex_draw',
    'trainer_calling_horn',
    'trainer_calling_horn',
    'trainer_potion',
    'trainer_potion',
    'trainer_switch',
    'trainer_war_banner',
    'trainer_gust',
    'trainer_energy_retrieval',
    'trainer_professor_tome',
    'trainer_full_heal',
    'trainer_super_potion',
  ];
  for (const tid of trainerPriority) {
    if (extra.length >= neededCount) break;
    pushIfAllowed(tid);
  }

  // Fill any remaining slots alternating basic energy & trainers
  let fallback = 0;
  while (extra.length < neededCount && fallback < 80) {
    const el = rankedElements[fallback % rankedElements.length];
    if (!pushIfAllowed(`energy_${el}`)) {
      pushIfAllowed('trainer_potion') || pushIfAllowed('energy_physical');
    }
    fallback += 1;
  }

  return extra;
}

/**
 * Pads legacy 12-card or partial presets seamlessly up to 42 valid Soulbound Chronicles cards
 * so players can battle immediately without breaking existing saves.
 */
export function sanitizeOrPadDeckIds(
  rawCardIds: string[],
  hero: HeroBuildState
): string[] {
  const sanitized = sanitizeDeckCardIds(rawCardIds, hero);
  if (sanitized.length === DUELIST_DECK_SIZE) return sanitized;

  const counts: Record<string, number> = {};
  for (const id of sanitized) counts[id] = (counts[id] ?? 0) + 1;

  // Ensure at least 12 creatures before padding Energy/Trainers
  const result = [...sanitized];
  const currentCreatures = result.filter((id) => DUELIST_CARDS_BY_ID[id]?.cardKind === 'creature');
  if (currentCreatures.length < 14) {
    const ownedCreatures = DUELIST_CARD_CATALOG.filter(
      (c) => c.cardKind === 'creature' && getOwnedCardStacks(c.id, hero) > 0
    ).sort((a, b) => b.hp + b.power * 10 - (a.hp + a.power * 10));
    for (const c of ownedCreatures) {
      const cap = getCardDeckLimit(c, getOwnedCardStacks(c.id, hero));
      while ((counts[c.id] ?? 0) < cap && currentCreatures.length < 16 && result.length < DUELIST_DECK_SIZE - 14) {
        counts[c.id] = (counts[c.id] ?? 0) + 1;
        result.push(c.id);
        currentCreatures.push(c.id);
      }
    }
  }

  const padding = chooseBalancedEnergyAndTrainersForCreatures(
    result,
    DUELIST_DECK_SIZE - result.length,
    counts,
    hero
  );
  return [...result, ...padding].slice(0, DUELIST_DECK_SIZE);
}

export function autoBuildBestDeck(
  hero: HeroBuildState,
  biomeAffinity: BiomeId | 'all' = 'all'
): string[] {
  const creatureCandidates = DUELIST_CARD_CATALOG.filter(
    (card) => card.cardKind === 'creature' && getOwnedCardStacks(card.id, hero) > 0
  ).sort((a, b) => {
    const aMatch = biomeAffinity !== 'all' && a.biome === biomeAffinity ? 1 : 0;
    const bMatch = biomeAffinity !== 'all' && b.biome === biomeAffinity ? 1 : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;
    const catWeight: Record<DuelistCardCategory, number> = {
      raid: 4.5,
      boss: 3.8,
      pet: 3.4,
      add: 2.2,
      starter: 1.0,
      trainer: 0,
      energy: 0,
    };
    const aScore = a.hp * 0.4 + a.power * 5 + a.tier * 3 + catWeight[a.category] * 8;
    const bScore = b.hp * 0.4 + b.power * 5 + b.tier * 3 + catWeight[b.category] * 8;
    return bScore - aScore;
  });

  const built: string[] = [];
  const counts: Record<string, number> = {};
  const TARGET_CREATURES = 18;

  for (const card of creatureCandidates) {
    const owned = getOwnedCardStacks(card.id, hero);
    const maxCopy = getCardDeckLimit(card, owned);
    while (built.length < TARGET_CREATURES && (counts[card.id] ?? 0) < maxCopy) {
      counts[card.id] = (counts[card.id] ?? 0) + 1;
      built.push(card.id);
    }
    if (built.length >= TARGET_CREATURES) break;
  }

  const supportAndEnergy = chooseBalancedEnergyAndTrainersForCreatures(
    built,
    DUELIST_DECK_SIZE - built.length,
    counts,
    hero
  );

  return [...built, ...supportAndEnergy].slice(0, DUELIST_DECK_SIZE);
}

function buildStarterDeck42(): string[] {
  const creatures = [
    ...Array(4).fill('starter_avalon_militia'),
    ...Array(4).fill('starter_cairn_hound'),
    ...Array(4).fill('starter_ogham_wisp'),
    ...Array(3).fill('starter_ember_cub'),
    ...Array(3).fill('starter_tide_drake'),
  ]; // 18 creatures
  const trainers = [
    'trainer_codex_draw',
    'trainer_codex_draw',
    'trainer_calling_horn',
    'trainer_calling_horn',
    'trainer_potion',
    'trainer_potion',
    'trainer_switch',
    'trainer_war_banner',
    'trainer_full_heal',
  ]; // 9 trainers
  const energies = [
    'energy_double_colorless',
    'energy_double_colorless',
    ...Array(3).fill('energy_physical'),
    ...Array(3).fill('energy_earth'),
    ...Array(3).fill('energy_astral'),
    ...Array(2).fill('energy_fire'),
    ...Array(2).fill('energy_water'),
  ]; // 15 energy
  return [...creatures, ...trainers, ...energies]; // 42
}

export function createInitialDuelistDecks(
  hero?: HeroBuildState
): DuelistDeckPreset[] {
  const starterDeck = buildStarterDeck42();
  const autoPrimary = hero ? autoBuildBestDeck(hero, 'all') : starterDeck;
  const now = Date.now();
  return [
    {
      id: 'preset_1',
      name: 'Vanguard 42',
      biomeAffinity: 'all',
      cardIds: autoPrimary.length === DUELIST_DECK_SIZE ? autoPrimary : starterDeck,
      updatedAt: now,
    },
    {
      id: 'preset_2',
      name: 'Regional Raiders',
      biomeAffinity: 'uk',
      cardIds: [...starterDeck],
      updatedAt: now,
    },
    {
      id: 'preset_3',
      name: 'Apex Reserve',
      biomeAffinity: 'mediterranean',
      cardIds: [...starterDeck],
      updatedAt: now,
    },
  ];
}

function buildBiomeNpcDeck(biome: BiomeId, minTierBias: number): string[] {
  const biomeAdds = DUELIST_CARD_CATALOG.filter(
    (c) => c.biome === biome && c.category === 'add'
  ).sort((a, b) => Math.abs(a.tier - minTierBias) - Math.abs(b.tier - minTierBias) || a.cost - b.cost);

  const biomePets = DUELIST_CARD_CATALOG.filter(
    (c) => c.biome === biome && c.category === 'pet'
  ).sort((a, b) => a.tier - b.tier);

  const biomeBosses = DUELIST_CARD_CATALOG.filter(
    (c) => c.biome === biome && c.category === 'boss'
  ).sort((a, b) => a.tier - b.tier);

  const biomeRaids = DUELIST_CARD_CATALOG.filter(
    (c) => c.biome === biome && c.category === 'raid'
  );

  const creatures: string[] = [];
  const counts: Record<string, number> = {};
  const addCreature = (card: DuelistCardDef | undefined, maxAllowed: number) => {
    if (!card || creatures.length >= 18) return false;
    const cur = counts[card.id] ?? 0;
    if (cur >= maxAllowed) return false;
    counts[card.id] = cur + 1;
    creatures.push(card.id);
    return true;
  };

  if (minTierBias >= 5 && biomeRaids.length > 0) {
    addCreature(biomeRaids[0], RAID_CARD_DECK_LIMIT);
  }
  for (const boss of biomeBosses.slice(0, 2)) {
    addCreature(boss, 2);
  }
  for (const pet of biomePets.slice(0, 2)) {
    addCreature(pet, 2);
  }

  let safety = 0;
  let idx = 0;
  while (creatures.length < 18 && safety < 60) {
    safety += 1;
    if (biomeAdds.length > 0) {
      addCreature(biomeAdds[idx % biomeAdds.length], 4);
    } else if (biomeBosses.length > 0) {
      addCreature(biomeBosses[idx % biomeBosses.length], BOSS_CARD_DECK_LIMIT);
    } else {
      addCreature(STARTER_CARDS[idx % STARTER_CARDS.length], 4);
    }
    idx += 1;
  }

  // Fallback starter fill if a biome has few adds
  let sIdx = 0;
  while (creatures.length < 18 && sIdx < 20) {
    addCreature(STARTER_CARDS[sIdx % STARTER_CARDS.length], 4);
    sIdx += 1;
  }

  // Determine Energy distribution from Creatures
  const elCounts: Partial<Record<ElementType, number>> = {};
  for (const cid of creatures) {
    const c = DUELIST_CARDS_BY_ID[cid];
    if (!c) continue;
    const el = c.element as ElementType;
    elCounts[el] = (elCounts[el] ?? 0) + 1;
  }
  const topElements = (Object.entries(elCounts) as [ElementType, number][])
    .sort((a, b) => b[1] - a[1])
    .map(([el]) => el);
  if (topElements.length === 0) topElements.push('physical', 'earth');

  const trainers = [
    'trainer_codex_draw',
    'trainer_codex_draw',
    'trainer_calling_horn',
    'trainer_calling_horn',
    'trainer_potion',
    'trainer_potion',
    'trainer_switch',
    'trainer_gust',
    'trainer_war_banner',
  ]; // 9

  const energies: string[] = ['energy_double_colorless', 'energy_double_colorless'];
  let eIdx = 0;
  while (energies.length < DUELIST_DECK_SIZE - creatures.length - trainers.length) {
    const el = topElements[eIdx % Math.min(3, topElements.length)];
    energies.push(`energy_${el}`);
    eIdx += 1;
  }

  return [...creatures, ...trainers, ...energies].slice(0, DUELIST_DECK_SIZE);
}

export const NPC_DUELISTS: NpcDuelistDef[] = [
  {
    id: 'duelist-uk',
    name: 'Rowena of Stonehenge',
    title: 'Avalon Card Champion',
    biome: 'uk',
    sprite: 'duelist_avalon_herald',
    accentHex: BIOMES.uk.accentHex,
    difficultyLabel: 'Novice · Tier 1–2',
    maxHp: 24,
    quote: 'Shuffle your 42-card deck and lay out 6 Prize Cards! Stonehenge watches every battle.',
    victoryLine: 'Sharp play! Wear the Avalon Ace Aura with pride.',
    goldReward: 220,
    soulsReward: 70,
    cosmeticReward: {
      kind: 'crown',
      id: 'duelist_card_crest',
      name: 'Avalon Ace Aura',
      subtitle: 'Emerald & Gold Orbital Seal Back Aura',
      previewSprite: 'item_crown_duelist_card_crest',
    },
    buffReward: {
      id: 'buff_duelist_uk',
      title: 'Avalon Gambit',
      stat: 'atk',
      pct: 10,
      durationSec: 1200,
    },
    deckCardIds: buildBiomeNpcDeck('uk', 1),
  },
  {
    id: 'duelist-greenland',
    name: 'Tulugaq the Skraeling-Seer',
    title: 'Aurora Deck-Seer',
    biome: 'greenland',
    sprite: 'duelist_aurora_seer',
    accentHex: BIOMES.greenland.accentHex,
    difficultyLabel: 'Adept · Tier 2–3',
    maxHp: 28,
    quote: 'Beneath the northern lights, ivory cards foretell every Retreat, Weakness, and Prize draw.',
    victoryLine: 'The ice-spirits salute your card mastery.',
    goldReward: 320,
    soulsReward: 100,
    cosmeticReward: {
      kind: 'skin',
      id: 'duelist_avalon_herald',
      name: 'Skald-Herald Mantle',
      subtitle: 'Emerald & Gold Northern Card-Duelist Attire',
      previewSprite: 'duelist_avalon_herald',
    },
    buffReward: {
      id: 'buff_duelist_greenland',
      title: 'Glacier Poise',
      stat: 'def',
      pct: 12,
      durationSec: 1200,
    },
    deckCardIds: buildBiomeNpcDeck('greenland', 2),
  },
  {
    id: 'duelist-scand',
    name: 'Astrid Runecaster',
    title: 'Skald-Table Champion',
    biome: 'scandinavia',
    sprite: 'duelist_skald_champion',
    accentHex: BIOMES.scandinavia.accentHex,
    difficultyLabel: 'Seasoned · Tier 2–4',
    maxHp: 30,
    quote: 'Attach your Energy boldly! Only the sharpest 42-card tactician takes all 6 Prize Cards here.',
    victoryLine: 'Well fought! You command the arena like a jarl.',
    goldReward: 380,
    soulsReward: 130,
    cosmeticReward: {
      kind: 'skin',
      id: 'duelist_avalon_herald',
      name: 'Skald-Herald Mantle',
      subtitle: 'Emerald & Gold Northern Card-Duelist Attire',
      previewSprite: 'duelist_avalon_herald',
    },
    buffReward: {
      id: 'buff_duelist_scand',
      title: 'Runestone Pace',
      stat: 'spd',
      pct: 12,
      durationSec: 1500,
    },
    deckCardIds: buildBiomeNpcDeck('scandinavia', 3),
  },
  {
    id: 'duelist-europe',
    name: 'Aurelius of Lugdunum',
    title: 'Legionary Card Tactician',
    biome: 'europe',
    sprite: 'duelist_legion_tactician',
    accentHex: BIOMES.europe.accentHex,
    difficultyLabel: 'Tactician · Tier 3–5',
    maxHp: 34,
    quote: 'Disciplined Bench rotations and Elemental Weaknesses win empires. Show me your 42-card legion!',
    victoryLine: 'A textbook flank! Claim the Lugdunum Imperial Aura.',
    goldReward: 460,
    soulsReward: 160,
    cosmeticReward: {
      kind: 'crown',
      id: 'duelist_crimson_beret',
      name: 'Lugdunum Imperial Aura',
      subtitle: 'Scarlet & Gold Legion Flame-Wing Back Aura',
      previewSprite: 'item_crown_duelist_crimson_beret',
    },
    buffReward: {
      id: 'buff_duelist_europe',
      title: 'Imperial Phalanx',
      stat: 'maxHp',
      pct: 14,
      durationSec: 1500,
    },
    deckCardIds: buildBiomeNpcDeck('europe', 4),
  },
  {
    id: 'duelist-eastern-europe',
    name: 'Mirela of Sibiu',
    title: 'Carpathian Crimson Ace',
    biome: 'eastern_europe',
    sprite: 'duelist_imperial_tactician',
    accentHex: BIOMES.eastern_europe.accentHex,
    difficultyLabel: 'Master · Tier 7–10',
    maxHp: 44,
    quote: 'In Carpathia, Shadow and Blood cards strike deep—protect your Bench or lose your Prizes fast.',
    victoryLine: 'Steel nerve! Our Boyar coat is yours to wear.',
    goldReward: 850,
    soulsReward: 300,
    cosmeticReward: {
      kind: 'skin',
      id: 'duelist_imperial_tactician',
      name: 'Boyar Crimson Tactician',
      subtitle: 'Carpathian Silver & Scarlet Duelist Coat',
      previewSprite: 'duelist_imperial_tactician',
    },
    buffReward: {
      id: 'buff_duelist_eastern_europe',
      title: 'Crimson Focus',
      stat: 'crit',
      pct: 8,
      durationSec: 1800,
    },
    deckCardIds: buildBiomeNpcDeck('eastern_europe', 8),
  },
  {
    id: 'duelist-na',
    name: 'Tecumseh Sky-Watcher',
    title: 'Cahokia Mound Duelist',
    biome: 'north_america',
    sprite: 'duelist_mound_watcher',
    accentHex: BIOMES.north_america.accentHex,
    difficultyLabel: 'Tactician · Tier 3–6',
    maxHp: 35,
    quote: 'From prairie falcons to storm-winged Thunderbirds—my Volt and Gale cards strike like lightning.',
    victoryLine: 'You met the storm head-on. Accept the Cahokia Thunderbird Aura.',
    goldReward: 500,
    soulsReward: 180,
    cosmeticReward: {
      kind: 'crown',
      id: 'duelist_jade_plume',
      name: 'Cahokia Thunderbird Aura',
      subtitle: 'Turquoise & Gold Gale-Arc Back Aura',
      previewSprite: 'item_crown_duelist_jade_plume',
    },
    buffReward: {
      id: 'buff_duelist_na',
      title: 'Thunderbird Gale',
      stat: 'spd',
      pct: 15,
      durationSec: 1500,
    },
    deckCardIds: buildBiomeNpcDeck('north_america', 4),
  },
  {
    id: 'duelist-sa',
    name: 'Inti-Killa Star-Reader',
    title: 'Qorikancha Cloud-Duelist',
    biome: 'south_america',
    sprite: 'duelist_obsidian_oracle',
    accentHex: BIOMES.south_america.accentHex,
    difficultyLabel: 'Veteran · Tier 4–6',
    maxHp: 38,
    quote: 'Above the clouds of Qorikancha, every Energy attachment shifts the balance of all 6 Prizes.',
    victoryLine: 'Radiant judgment! The Star-Oracle garb awaits in your wardrobe.',
    goldReward: 580,
    soulsReward: 210,
    cosmeticReward: {
      kind: 'skin',
      id: 'duelist_obsidian_oracle',
      name: 'Qorikancha Star-Oracle',
      subtitle: 'Andean Turquoise & Obsidian Seer Regalia',
      previewSprite: 'duelist_obsidian_oracle',
    },
    buffReward: {
      id: 'buff_duelist_sa',
      title: 'Inti Radiance',
      stat: 'mag',
      pct: 15,
      durationSec: 1500,
    },
    deckCardIds: buildBiomeNpcDeck('south_america', 5),
  },
  {
    id: 'duelist-med',
    name: 'Hypatia of Alexandria',
    title: 'Serapeum Grand Duelist',
    biome: 'mediterranean',
    sprite: 'duelist_serapeum_scholar',
    accentHex: BIOMES.mediterranean.accentHex,
    difficultyLabel: 'Veteran · Tier 5–8',
    maxHp: 42,
    quote: 'Bronze hoplites, sea-beasts, and Scholar Trainers—every Energy and Retreat is a theorem.',
    victoryLine: 'Impeccable calculation! Take the Alexandrian Scarab Aura.',
    goldReward: 720,
    soulsReward: 260,
    cosmeticReward: {
      kind: 'crown',
      id: 'duelist_scarab_circlet',
      name: 'Alexandrian Scarab Aura',
      subtitle: 'Lapis & Sun-Gold Solar Rays Back Aura',
      previewSprite: 'item_crown_duelist_scarab_circlet',
    },
    buffReward: {
      id: 'buff_duelist_med',
      title: 'Serapeum Theorem',
      stat: 'mag',
      pct: 18,
      durationSec: 1800,
    },
    deckCardIds: buildBiomeNpcDeck('mediterranean', 6),
  },
  {
    id: 'duelist-africa',
    name: 'Mansa Tariq of Timbuktu',
    title: 'Sankoré Master Collector',
    biome: 'africa',
    sprite: 'duelist_duat_croupier',
    accentHex: BIOMES.africa.accentHex,
    difficultyLabel: 'Master · Tier 6–8',
    maxHp: 44,
    quote: 'Rare foils and desert titans fill my 42-card binder. Ready to wager 6 Prize Cards?',
    victoryLine: 'A sovereign victory! Wear the Sankoré Gold-Weave robes.',
    goldReward: 820,
    soulsReward: 290,
    cosmeticReward: {
      kind: 'skin',
      id: 'duelist_duat_croupier',
      name: 'Sankoré Gold-Weave Duelist',
      subtitle: 'Trans-Saharan Lapis & Sun-Gold Robes',
      previewSprite: 'duelist_duat_croupier',
    },
    buffReward: {
      id: 'buff_duelist_africa',
      title: 'Sankoré Bastion',
      stat: 'def',
      pct: 18,
      durationSec: 1800,
    },
    deckCardIds: buildBiomeNpcDeck('africa', 7),
  },
  {
    id: 'duelist-asia',
    name: 'Aryabhata of Nalanda',
    title: 'Silk-Road Lotus Master',
    biome: 'asia',
    sprite: 'duelist_celestial_master',
    accentHex: BIOMES.asia.accentHex,
    difficultyLabel: 'Master · Tier 6–8',
    maxHp: 46,
    quote: 'From astral Nagas to gilded cataphracts, every Active switch follows cosmic harmony.',
    victoryLine: 'Harmony perfected. The Nalanda Lotus vestments are yours.',
    goldReward: 880,
    soulsReward: 320,
    cosmeticReward: {
      kind: 'skin',
      id: 'duelist_celestial_master',
      name: 'Nalanda Lotus Cardmaster',
      subtitle: 'Silk-Road Crimson & Jade Duelist Vestments',
      previewSprite: 'duelist_celestial_master',
    },
    buffReward: {
      id: 'buff_duelist_asia',
      title: 'Lotus Precision',
      stat: 'atk',
      pct: 18,
      durationSec: 1800,
    },
    deckCardIds: buildBiomeNpcDeck('asia', 7),
  },
  {
    id: 'duelist-japan',
    name: 'Abe no Seimei',
    title: 'Kurama Onmyō Cardmaster',
    biome: 'japan',
    sprite: 'duelist_kurama_onmyo',
    accentHex: BIOMES.japan.accentHex,
    difficultyLabel: 'Grandmaster · Tier 7–9',
    maxHp: 49,
    quote: 'My spirit cards wield foxfire and shadow seals. Can your deck claim 6 Prizes against them?',
    victoryLine: 'Brilliant counter-seal! Accept the Kurama Kitsune Aura.',
    goldReward: 1050,
    soulsReward: 380,
    cosmeticReward: {
      kind: 'crown',
      id: 'duelist_tengu_crest',
      name: 'Kurama Kitsune Aura',
      subtitle: 'Sakura & Vermilion Onmyō Halo Back Aura',
      previewSprite: 'item_crown_duelist_tengu_crest',
    },
    buffReward: {
      id: 'buff_duelist_japan',
      title: 'Onmyō Star-Seal',
      stat: 'crit',
      pct: 10,
      durationSec: 1800,
    },
    deckCardIds: buildBiomeNpcDeck('japan', 8),
  },
  {
    id: 'duelist-aus',
    name: 'Kaelen of Uluru',
    title: 'Songline Grand Champion',
    biome: 'australia',
    sprite: 'duelist_dreamtime_sovereign',
    accentHex: BIOMES.australia.accentHex,
    difficultyLabel: 'Mythic · Tier 8–10',
    maxHp: 54,
    quote: 'The red horizon holds the strongest mythic cards in Pangaea. Draw your 7 and show your resolve!',
    victoryLine: 'Truly legendary! You have earned the Songline Horizon Aura.',
    goldReward: 1350,
    soulsReward: 500,
    cosmeticReward: {
      kind: 'crown',
      id: 'duelist_astral_tiara',
      name: 'Songline Horizon Aura',
      subtitle: 'Ochre & Starlight Astral Mandala Back Aura',
      previewSprite: 'item_crown_duelist_astral_tiara',
    },
    buffReward: {
      id: 'buff_duelist_aus',
      title: 'Dreamtime Surge',
      stat: 'maxHp',
      pct: 22,
      durationSec: 1800,
    },
    deckCardIds: buildBiomeNpcDeck('australia', 9),
  },
  {
    id: 'duelist-southern-europe',
    name: 'Tullia of Capua',
    title: 'Roman Via Appia Duelist',
    biome: 'southern_europe',
    sprite: 'duelist_legion_tactician',
    accentHex: BIOMES.southern_europe.accentHex,
    difficultyLabel: 'Praetorian · Tier 4–6',
    maxHp: 39,
    quote: 'Along the Appian Way, discipline and iron resolve break even mythical beasts. Draw your 7!',
    victoryLine: 'Ave, victor! The Senate records your Soulbound triumph.',
    goldReward: 620,
    soulsReward: 220,
    cosmeticReward: {
      kind: 'crown',
      id: 'duelist_crimson_beret',
      name: 'Lugdunum Imperial Aura',
      subtitle: 'Scarlet & Gold Legion Flame-Wing Back Aura',
      previewSprite: 'item_crown_duelist_crimson_beret',
    },
    buffReward: {
      id: 'buff_duelist_southern_europe',
      title: 'Roman Testudo',
      stat: 'def',
      pct: 16,
      durationSec: 1500,
    },
    deckCardIds: buildBiomeNpcDeck('southern_europe', 5),
  },
  {
    id: 'duelist-greece',
    name: 'Nikias of the Stoa',
    title: 'Aegean Stoa Grand Duelist',
    biome: 'ancient_greece',
    sprite: 'duelist_serapeum_scholar',
    accentHex: BIOMES.ancient_greece.accentHex,
    difficultyLabel: 'Mythic Heroic · Tier 5–8',
    maxHp: 46,
    quote: 'Heroes of the Aegean settle quarrels with Soulbound tablets beneath the columns of Athens!',
    victoryLine: 'Worthy of Athena herself! Bear the Strategos crest with honor.',
    goldReward: 940,
    soulsReward: 440,
    cosmeticReward: {
      kind: 'skin',
      id: 'greece_athenian_strategos',
      name: 'Athenian Strategos',
      subtitle: 'Azure-Crested Bronze Corinthian Helm & Owl Aegis',
      previewSprite: 'greece_athenian_strategos',
    },
    buffReward: {
      id: 'buff_duelist_greece',
      title: 'Athenian Insight',
      stat: 'crit',
      pct: 10,
      durationSec: 1800,
    },
    deckCardIds: buildBiomeNpcDeck('ancient_greece', 6),
  },
];

export const NPC_DUELISTS_BY_ID: Record<string, NpcDuelistDef> = Object.fromEntries(
  NPC_DUELISTS.map((d) => [d.id, d])
);

export function formatBuffStatLabel(stat: DuelistBuffStat): string {
  switch (stat) {
    case 'atk':
      return 'ATK';
    case 'mag':
      return 'MAG';
    case 'def':
      return 'DEF';
    case 'spd':
      return 'SPD';
    case 'crit':
      return 'CRIT';
    case 'maxHp':
      return 'Max HP';
  }
}

export function formatRemainingBuffTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s.toString().padStart(2, '0')}s`;
}

export function computeDuelistBuffTotals(buffs?: DuelistTempBuff[]): Record<DuelistBuffStat, number> {
  const totals: Record<DuelistBuffStat, number> = {
    atk: 0,
    mag: 0,
    def: 0,
    spd: 0,
    crit: 0,
    maxHp: 0,
  };
  for (const b of buffs ?? []) {
    if (b.remainingSec <= 0) continue;
    totals[b.stat] += b.pct;
  }
  return totals;
}

/**
 * Helper to verify if attached energy satisfies a Pokémon-style attack's energyCost.
 * Specific elements must be matched first, then 'colorless' slots accept any remaining energy.
 */
export function hasEnoughEnergyForAttack(
  attachedEnergy: TcgEnergyType[],
  cost: TcgEnergyType[]
): boolean {
  const pool = [...attachedEnergy];
  const colorlessNeeded: number[] = [];

  for (const req of cost) {
    if (req === 'colorless') {
      colorlessNeeded.push(1);
    } else {
      const idx = pool.indexOf(req);
      if (idx === -1) return false;
      pool.splice(idx, 1);
    }
  }
  return pool.length >= colorlessNeeded.length;
}
