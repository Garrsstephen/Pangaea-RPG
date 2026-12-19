import type { CombatWeatherId } from './combatData';
import type { BiomeId } from './worldData';
import type { SpriteKey } from '../utils/pixelSprites';
import type { HeroBuildState, SeasonalEventHeroProgress } from '../types/game';

export type SeasonalEventId =
  | 'midwinter'
  | 'spring_equinox'
  | 'midsummer_solstice'
  | 'harvest_eclipse';

export type SeasonalEventMode = 'auto' | 'force_on' | 'force_off';

export type SeasonalActivationSource =
  | 'local_preview'
  | 'remote_config'
  | 'calendar';

export type SeasonalQuestMetric =
  | 'slay_enemies'
  | 'slay_rime_enemies'
  | 'open_chests'
  | 'frostbound_chests_or_shards'
  | 'slay_boss_or_raid'
  | 'slay_event_boss';

export interface SeasonalEventQuestDef {
  id: string;
  eventId: SeasonalEventId;
  title: string;
  description: string;
  metric: SeasonalQuestMetric;
  targetCount: number;
  /** Optional alternate currency-earned target (e.g. "Open 3 Frostbound Chests OR gather 25 Frost Shards") */
  altCurrencyTarget?: number;
  /** Story chain chapter number (1, 2, 3) */
  storyStep?: number;
  /** Optional prerequisite story quest id */
  requiresQuestId?: string;
  /** True for repeatable daily bounties that reset each local calendar day */
  isDaily?: boolean;
  rewardCurrency: number;
  rewardGold: number;
  rewardXp: number;
  rewardAetherMarks: number;
}

export interface SeasonalEventRewardDef {
  id: string;
  eventId: SeasonalEventId;
  kind: 'weapon' | 'pet' | 'title' | 'booster_pack' | 'coffer';
  name: string;
  subtitle: string;
  costCurrency: number;
  badgeLabel: string;
  classTag?: string;
  templateId?: string;
  petId?: string;
  titleId?: string;
  titleLabel?: string;
  boosterCardPool?: string[];
  sprite?: SpriteKey;
}

export interface SeasonalEncounterSpec {
  kind: 'boss' | 'raid' | 'mini_boss';
  enemyId: string;
  title: string;
  subtitle: string;
  sprite: SpriteKey;
  biome: BiomeId;
  tierBonus: number;
  rewardCurrency: number;
  rewardAetherMarks: number;
  relicDropChance?: number;
  relicDropPool?: string[];
}

export interface SeasonalRimeVariantDef {
  enemyId: string;
  name: string;
  sprite: SpriteKey;
  frostShardsReward: number;
}

export interface SeasonalEventDefinition {
  id: SeasonalEventId;
  remoteConfigKey:
    | 'midwinter_mode'
    | 'vernal_equinox_mode'
    | 'midsummer_sunspire_mode'
    | 'harvest_blood_eclipse_mode';
  name: string;
  shortLabel: string;
  tagline: string;
  description: string;
  iconGlyph: string;
  accentHex: string;
  secondaryAccentHex: string;
  borderClass: string;
  badgeBgClass: string;
  badgeTextClass: string;
  /** 1-indexed calendar month (1 = Jan .. 12 = Dec) */
  startMonth: number;
  startDay: number;
  endMonth: number;
  endDay: number;
  weatherId: CombatWeatherId;
  weatherLabel: string;
  currencyId: string;
  currencyName: string;
  chestLabel: string;
  chestBonusCurrency: number;
  frostboundChestBonusCurrency?: number;
  rimeVariants?: SeasonalRimeVariantDef[];
  miniBossEncounter?: SeasonalEncounterSpec;
  bossEncounter: SeasonalEncounterSpec;
  raidEncounter: SeasonalEncounterSpec;
  quests: SeasonalEventQuestDef[];
  rewards: SeasonalEventRewardDef[];
}

export interface ResolvedSeasonalEvent {
  def: SeasonalEventDefinition;
  isActive: boolean;
  source: SeasonalActivationSource;
  effectiveMode: SeasonalEventMode;
  remoteConfigMode: SeasonalEventMode;
  localPreviewMode: SeasonalEventMode | null;
  inCalendarWindow: boolean;
  daysRemaining: number | null;
  daysUntilStart: number | null;
  calendarWindowLabel: string;
}

/** 30-minute safety cooldown for Seasonal Event Boss and Raid encounters. */
export const SEASONAL_BOSS_COOLDOWN_MS = 30 * 60 * 1000;
export const SEASONAL_RAID_COOLDOWN_MS = 30 * 60 * 1000;

export const MIDWINTER_RIME_VARIANTS: SeasonalRimeVariantDef[] = [
  {
    enemyId: 'rime_frostbound_stalker',
    name: 'Frostbound Stalker',
    sprite: 'thule_frost_stalker',
    frostShardsReward: 8,
  },
  {
    enemyId: 'rime_glacial_wisp',
    name: 'Glacial Wisp',
    sprite: 'ghost_lantern_wisp',
    frostShardsReward: 8,
  },
  {
    enemyId: 'rime_rimeguard_sentinel',
    name: 'Rimeguard Sentinel',
    sprite: 'glacier_wight',
    frostShardsReward: 10,
  },
  {
    enemyId: 'rime_bruiser',
    name: 'Rime Bruiser',
    sprite: 'rime_bruiser',
    frostShardsReward: 12,
  },
];

export const MIDWINTER_RIME_ENEMY_IDS = new Set<string>([
  ...MIDWINTER_RIME_VARIANTS.map((v) => v.enemyId),
  'yule_goliath',
]);

export const YULE_GOLIATH_SIGNATURE_DROP_POOL: string[] = [
  'yule_runed_greatsword',
  'glacial_craghammer',
  'yule_rimefang_twin_daggers',
  'hearth_shard_runic_staff',
  'yule_ember_battleaxe',
  'yule_goliath_trophy',
];

export const MIDWINTER_WEAPON_TEMPLATE_IDS: string[] = [
  'midwinter_glacierbreaker_greatsword',
  'midwinter_rimefang_daggers',
  'midwinter_solstice_longbow',
  'midwinter_permafrost_sceptre',
];

export const MIDWINTER_RELIC_DROP_POOL: string[] = [
  ...MIDWINTER_WEAPON_TEMPLATE_IDS,
  'midwinter_frostbound_signet',
  ...YULE_GOLIATH_SIGNATURE_DROP_POOL,
];

export const MIDWINTER_BOOSTER_CARD_POOL: string[] = [
  'ymir_vane_glacial_regent',
  'yule_goliath',
  'rime_bruiser',
  'pet_midwinter_frost_fox_pup',
  'rime_frostbound_stalker',
  'rime_glacial_wisp',
  'rime_rimeguard_sentinel',
  'trainer_solstice_lantern',
];

export interface PlayerTitleDef {
  id: string;
  label: string;
  sourceLabel: string;
  accentHex: string;
}

export const PLAYER_TITLE_CATALOG: Record<string, PlayerTitleDef> = {
  title_solstice_warden: {
    id: 'title_solstice_warden',
    label: 'Solstice Warden',
    sourceLabel: 'Midwinter: The Frostbound Sovereign',
    accentHex: '#F5B942',
  },
};

export const SEASONAL_EVENTS: SeasonalEventDefinition[] = [
  {
    id: 'midwinter',
    remoteConfigKey: 'midwinter_mode',
    name: 'Midwinter: The Frostbound Sovereign',
    shortLabel: 'Midwinter',
    tagline: 'Glacial Blue · Frosted Cyan · Warm Lantern Gold',
    description:
      'Gentle solstice snow sweeps across every biome as Ymir-Vane, the Glacial Regent claims the frozen horizon. Hunt Rime-Touched roamers, unlock Frostbound Treasure Chests, complete the 3-part story & daily winter bounties, and exchange Frost Shards for class-matched Frost Weapons, the Frost-Fox Pup companion, the Solstice Warden title, and Midwinter Booster Card Packs.',
    iconGlyph: '❄',
    accentHex: '#38BDF8',
    secondaryAccentHex: '#F5B942',
    borderClass: 'border-cyan-400/75',
    badgeBgClass: 'bg-[#0A1D33]',
    badgeTextClass: 'text-cyan-100',
    startMonth: 12,
    startDay: 12,
    endMonth: 1,
    endDay: 5,
    weatherId: 'blizzard',
    weatherLabel: 'Midwinter Snowfall',
    currencyId: 'frost_shards',
    currencyName: 'Frost Shards',
    chestLabel: 'Frostbound Treasure Chest',
    chestBonusCurrency: 8,
    frostboundChestBonusCurrency: 18,
    rimeVariants: MIDWINTER_RIME_VARIANTS,
    miniBossEncounter: {
      kind: 'mini_boss',
      enemyId: 'yule_goliath',
      title: 'Yule Goliath (Midwinter Elite Mini-Boss)',
      subtitle: 'Repeatable Midwinter Snowman Mini-Boss · Drops 5 Signature Yule Weapons & Trophy',
      sprite: 'yule_goliath',
      biome: 'scandinavia',
      tierBonus: 0,
      rewardCurrency: 28,
      rewardAetherMarks: 16,
      relicDropChance: 0.65,
      relicDropPool: YULE_GOLIATH_SIGNATURE_DROP_POOL,
    },
    bossEncounter: {
      kind: 'boss',
      enemyId: 'ymir_vane_glacial_regent',
      title: 'Ymir-Vane, the Glacial Regent',
      subtitle: 'Midwinter Event Boss · 30m Cooldown · Frost Shards + Rare Midwinter Relic Chance',
      sprite: 'torngarsuk_boss',
      biome: 'scandinavia',
      tierBonus: 1,
      rewardCurrency: 45,
      rewardAetherMarks: 26,
      relicDropChance: 0.35,
      relicDropPool: MIDWINTER_RELIC_DROP_POOL,
    },
    raidEncounter: {
      kind: 'raid',
      enemyId: 'fenrir_boss',
      title: 'Fenrir, Fimbulwinter World-Eater',
      subtitle: 'Midwinter Solstice Raid · 30m Cooldown · Apex Frost Shards & Rare Relic Chance',
      sprite: 'fenrir_boss',
      biome: 'greenland',
      tierBonus: 2,
      rewardCurrency: 65,
      rewardAetherMarks: 40,
      relicDropChance: 0.45,
      relicDropPool: MIDWINTER_RELIC_DROP_POOL,
    },
    quests: [
      // 3-Part Event Story Chain
      {
        id: 'mw_story_1',
        eventId: 'midwinter',
        storyStep: 1,
        title: 'Chill on the Wind',
        description:
          'Defeat 8 Rime-Touched enemies (Frostbound Stalker, Glacial Wisp, or Rimeguard Sentinel) on the overworld.',
        metric: 'slay_rime_enemies',
        targetCount: 8,
        rewardCurrency: 35,
        rewardGold: 520,
        rewardXp: 360,
        rewardAetherMarks: 14,
      },
      {
        id: 'mw_story_2',
        eventId: 'midwinter',
        storyStep: 2,
        requiresQuestId: 'mw_story_1',
        title: 'Shards of the Solstice',
        description:
          'Open 3 Frostbound Treasure Chests on the overworld OR gather 25 Frost Shards.',
        metric: 'frostbound_chests_or_shards',
        targetCount: 3,
        altCurrencyTarget: 25,
        rewardCurrency: 45,
        rewardGold: 680,
        rewardXp: 460,
        rewardAetherMarks: 18,
      },
      {
        id: 'mw_story_3',
        eventId: 'midwinter',
        storyStep: 3,
        requiresQuestId: 'mw_story_2',
        title: "Shatter the Regent's Crown",
        description:
          'Challenge and defeat Ymir-Vane, the Glacial Regent in the Event Hub or on the overworld.',
        metric: 'slay_event_boss',
        targetCount: 1,
        rewardCurrency: 70,
        rewardGold: 1100,
        rewardXp: 780,
        rewardAetherMarks: 30,
      },
      // 2 Repeatable Daily Winter Bounties
      {
        id: 'mw_daily_rime_patrol',
        eventId: 'midwinter',
        isDaily: true,
        title: 'Daily Bounty: Frostbound Patrol',
        description:
          'Defeat 5 Rime-Touched or roaming enemies today to keep the winter roads clear.',
        metric: 'slay_enemies',
        targetCount: 5,
        rewardCurrency: 22,
        rewardGold: 360,
        rewardXp: 260,
        rewardAetherMarks: 8,
      },
      {
        id: 'mw_daily_winter_caches',
        eventId: 'midwinter',
        isDaily: true,
        title: 'Daily Bounty: Solstice Forager',
        description:
          'Open 2 Frostbound or overworld treasure chests today to recover lost winter caches.',
        metric: 'open_chests',
        targetCount: 2,
        rewardCurrency: 26,
        rewardGold: 420,
        rewardXp: 290,
        rewardAetherMarks: 10,
      },
    ],
    rewards: [
      {
        id: 'mw_rew_greatsword',
        eventId: 'midwinter',
        kind: 'weapon',
        name: 'Glacierbreaker Greatsword',
        subtitle:
          'Melee/Heavy Ornate 2H · +28% Frost DMG · +22% Ward · 45% Slow · Articulated Cyan/Silver Blade',
        costCurrency: 65,
        badgeLabel: 'Melee / Heavy',
        classTag: 'Warrior · Sword-Dancer',
        templateId: 'midwinter_glacierbreaker_greatsword',
        sprite: 'item_orn_tezcat_mirror_blade',
      },
      {
        id: 'mw_rew_daggers',
        eventId: 'midwinter',
        kind: 'weapon',
        name: 'Rimefang Daggers',
        subtitle:
          'Rogue Dual-Wield Ornate · +26% Frost DMG · +24 SPD · 50% Slow · Articulated Twin Ice Fangs',
        costCurrency: 65,
        badgeLabel: 'Rogue / Dual-Wield',
        classTag: 'Rogue · Monk',
        templateId: 'midwinter_rimefang_daggers',
        sprite: 'item_orn_scorpion_stiletto',
      },
      {
        id: 'mw_rew_longbow',
        eventId: 'midwinter',
        kind: 'weapon',
        name: 'Solstice Longbow',
        subtitle:
          'Ranged Ornate 2H · +28% Frost DMG · +24 CRIT · 45% Armor Break · Articulated Cyan Frostbow',
        costCurrency: 65,
        badgeLabel: 'Ranged',
        classTag: 'Warden · Rogue',
        templateId: 'midwinter_solstice_longbow',
        sprite: 'item_orn_astral_runebow',
      },
      {
        id: 'mw_rew_sceptre',
        eventId: 'midwinter',
        kind: 'weapon',
        name: 'Permafrost Sceptre',
        subtitle:
          'Caster Ornate · +30% Frost DMG · +16 Resource/Atk · 50% Slow · Articulated Lantern-Frost Sceptre',
        costCurrency: 65,
        badgeLabel: 'Caster',
        classTag: 'Omnimancer · Shadowmancer · Blood Mage',
        templateId: 'midwinter_permafrost_sceptre',
        sprite: 'item_orn_brahmanda_scepter',
      },
      {
        id: 'mw_rew_frost_fox_pup',
        eventId: 'midwinter',
        kind: 'pet',
        name: 'Frost-Fox Pup',
        subtitle:
          'Ornate Companion Pet · Follows in Overworld · Frost Ward + Slow + +10% Loot/Shard Utility Passive',
        costCurrency: 80,
        badgeLabel: 'Companion Pet',
        petId: 'pet_midwinter_frost_fox_pup',
        sprite: 'kitsune_shrine_spirit',
      },
      {
        id: 'mw_rew_title_solstice_warden',
        eventId: 'midwinter',
        kind: 'title',
        name: 'Title: Solstice Warden',
        subtitle:
          'Permanent Cosmetic Player Title displayed on your Hero Banner & Character Sheet',
        costCurrency: 40,
        badgeLabel: 'Player Title',
        titleId: 'title_solstice_warden',
        titleLabel: 'Solstice Warden',
      },
      {
        id: 'mw_rew_booster_pack',
        eventId: 'midwinter',
        kind: 'booster_pack',
        name: 'Midwinter Booster Card Pack',
        subtitle:
          'Grants 3 permanent Midwinter Soulbound Duelist Cards (Rime-Touched, Frost-Fox Pup, or Ymir-Vane)',
        costCurrency: 30,
        badgeLabel: 'Repeatable Pack',
        boosterCardPool: MIDWINTER_BOOSTER_CARD_POOL,
      },
    ],
  },
  {
    id: 'spring_equinox',
    remoteConfigKey: 'vernal_equinox_mode',
    name: 'Vernal Equinox Bloom',
    shortLabel: 'Equinox',
    tagline: 'Blossom Showers & Verdant Relics',
    description:
      'Ancient leylines awaken with blossom rain. Gather Verdant Petals from overworld chests and vernal bounties to unlock the Equinox Thornblade and Emerald Moss-Sprite pet.',
    iconGlyph: '✿',
    accentHex: '#4ADE80',
    secondaryAccentHex: '#FDE047',
    borderClass: 'border-emerald-400/70',
    badgeBgClass: 'bg-[#0F261A]',
    badgeTextClass: 'text-emerald-200',
    startMonth: 3,
    startDay: 18,
    endMonth: 4,
    endDay: 10,
    weatherId: 'rain',
    weatherLabel: 'Vernal Blossom Rain',
    currencyId: 'verdant_petals',
    currencyName: 'Verdant Petals',
    chestLabel: 'Equinox Bloom Chest',
    chestBonusCurrency: 15,
    bossEncounter: {
      kind: 'boss',
      enemyId: 'event_abyssal_morrigan',
      title: 'Briar-Crowned Morrígan',
      subtitle: 'Seasonal Event Boss · 30m Cooldown · High Verdant Petal Yield',
      sprite: 'event_abyssal_morrigan',
      biome: 'uk',
      tierBonus: 1,
      rewardCurrency: 35,
      rewardAetherMarks: 22,
    },
    raidEncounter: {
      kind: 'raid',
      enemyId: 'yurlunggur_boss',
      title: 'Yurlunggur, Sovereign of the Green Tide',
      subtitle: 'Seasonal Event Raid · 30m Cooldown · Apex Vernal Loot & Marks',
      sprite: 'yurlunggur_boss',
      biome: 'australia',
      tierBonus: 2,
      rewardCurrency: 60,
      rewardAetherMarks: 38,
    },
    quests: [
      {
        id: 'sp_q_slay_6',
        eventId: 'spring_equinox',
        title: 'Thornfield Clearing',
        description: 'Defeat 6 enemies across Pangaea during the Vernal Equinox.',
        metric: 'slay_enemies',
        targetCount: 6,
        rewardCurrency: 30,
        rewardGold: 450,
        rewardXp: 320,
        rewardAetherMarks: 12,
      },
      {
        id: 'sp_q_chests_2',
        eventId: 'spring_equinox',
        title: 'Blossom Cache Seeker',
        description: 'Open 2 overworld treasure chests during the Vernal Equinox.',
        metric: 'open_chests',
        targetCount: 2,
        rewardCurrency: 35,
        rewardGold: 520,
        rewardXp: 360,
        rewardAetherMarks: 15,
      },
      {
        id: 'sp_q_boss_1',
        eventId: 'spring_equinox',
        title: 'Champion of Renewal',
        description: 'Vanquish 1 Boss or Raid encounter while Vernal Equinox is active.',
        metric: 'slay_boss_or_raid',
        targetCount: 1,
        rewardCurrency: 50,
        rewardGold: 850,
        rewardXp: 600,
        rewardAetherMarks: 24,
      },
    ],
    rewards: [
      {
        id: 'sp_rew_weapon',
        eventId: 'spring_equinox',
        kind: 'weapon',
        name: 'Equinox Verdant Thornblade',
        subtitle: 'Ornate Weapon · +28% Earth DMG · 45% Venom on Hit · Articulated 2D Blade',
        costCurrency: 70,
        badgeLabel: 'Event Weapon',
        templateId: 'seasonal_spring_thornblade',
      },
      {
        id: 'sp_rew_pet',
        eventId: 'spring_equinox',
        kind: 'pet',
        name: 'Emerald Moss-Sprite',
        subtitle: 'Ornate Support Companion Pet · Healing & Cleansing · Overworld Follower',
        costCurrency: 85,
        badgeLabel: 'Event Pet',
        petId: 'pet_seasonal_spring_sprite',
        sprite: 'druidic_wicker_stalker',
      },
      {
        id: 'sp_rew_coffer',
        eventId: 'spring_equinox',
        kind: 'coffer',
        name: 'Vernal Provisions Coffer',
        subtitle: '+3 Health Potions, +3 Mana Potions, +1 Boss Rune & +12 Aether Marks',
        costCurrency: 35,
        badgeLabel: 'Repeatable',
      },
    ],
  },
  {
    id: 'midsummer_solstice',
    remoteConfigKey: 'midsummer_sunspire_mode',
    name: 'Midsummer Sunspire',
    shortLabel: 'Midsummer',
    tagline: 'Radiant Zenith & Solar Armaments',
    description:
      'The high sun blazes over Pangaea. Collect Sunfire Embers from bounties, chests, and solar champions to claim the Helios Sunspire Spear and Solar Phoenix Chick pet.',
    iconGlyph: '☀',
    accentHex: '#FBBF24',
    secondaryAccentHex: '#FB923C',
    borderClass: 'border-amber-400/70',
    badgeBgClass: 'bg-[#2C1E0B]',
    badgeTextClass: 'text-amber-200',
    startMonth: 6,
    startDay: 15,
    endMonth: 7,
    endDay: 8,
    weatherId: 'solar_zenith',
    weatherLabel: 'Golden Solar Zenith',
    currencyId: 'sunfire_embers',
    currencyName: 'Sunfire Embers',
    chestLabel: 'Sunspire Solar Coffer',
    chestBonusCurrency: 15,
    bossEncounter: {
      kind: 'boss',
      enemyId: 'event_solar_ra_phoenix',
      title: 'Bennu, Zenith Flame-Sovereign',
      subtitle: 'Seasonal Event Boss · 30m Cooldown · High Sunfire Ember Yield',
      sprite: 'camazotz_boss',
      biome: 'mediterranean',
      tierBonus: 1,
      rewardCurrency: 35,
      rewardAetherMarks: 22,
    },
    raidEncounter: {
      kind: 'raid',
      enemyId: 'event_thunderbird_sovereign',
      title: 'Wakinyan, Crown of the Sunspire',
      subtitle: 'Seasonal Event Raid · 30m Cooldown · Apex Solar Loot & Marks',
      sprite: 'piasa_thunderbird_boss',
      biome: 'north_america',
      tierBonus: 2,
      rewardCurrency: 60,
      rewardAetherMarks: 38,
    },
    quests: [
      {
        id: 'ms_q_slay_6',
        eventId: 'midsummer_solstice',
        title: 'Sunlit Skirmisher',
        description: 'Defeat 6 enemies across Pangaea during Midsummer Sunspire.',
        metric: 'slay_enemies',
        targetCount: 6,
        rewardCurrency: 30,
        rewardGold: 450,
        rewardXp: 320,
        rewardAetherMarks: 12,
      },
      {
        id: 'ms_q_chests_2',
        eventId: 'midsummer_solstice',
        title: 'Gilded Reliquaries',
        description: 'Open 2 overworld treasure chests during Midsummer Sunspire.',
        metric: 'open_chests',
        targetCount: 2,
        rewardCurrency: 35,
        rewardGold: 520,
        rewardXp: 360,
        rewardAetherMarks: 15,
      },
      {
        id: 'ms_q_boss_1',
        eventId: 'midsummer_solstice',
        title: 'Solar Zenith Conqueror',
        description: 'Vanquish 1 Boss or Raid encounter while Midsummer Sunspire is active.',
        metric: 'slay_boss_or_raid',
        targetCount: 1,
        rewardCurrency: 50,
        rewardGold: 850,
        rewardXp: 600,
        rewardAetherMarks: 24,
      },
    ],
    rewards: [
      {
        id: 'ms_rew_weapon',
        eventId: 'midsummer_solstice',
        kind: 'weapon',
        name: 'Helios Sunspire Spear',
        subtitle: 'Ornate Weapon · +28% Fire DMG · 45% Burn on Hit · Articulated 2D Polearm',
        costCurrency: 70,
        badgeLabel: 'Event Weapon',
        templateId: 'seasonal_midsummer_sunspear',
      },
      {
        id: 'ms_rew_pet',
        eventId: 'midsummer_solstice',
        kind: 'pet',
        name: 'Solar Phoenix Chick',
        subtitle: 'Ornate Celestial Companion Pet · Fire Surge & Crit Buff · Overworld Follower',
        costCurrency: 85,
        badgeLabel: 'Event Pet',
        petId: 'pet_seasonal_midsummer_chick',
        sprite: 'impundulu_storm_bird',
      },
      {
        id: 'ms_rew_coffer',
        eventId: 'midsummer_solstice',
        kind: 'coffer',
        name: 'Sunspire Provisions Coffer',
        subtitle: '+3 Health Potions, +3 Mana Potions, +1 Boss Rune & +12 Aether Marks',
        costCurrency: 35,
        badgeLabel: 'Repeatable',
      },
    ],
  },
  {
    id: 'harvest_eclipse',
    remoteConfigKey: 'harvest_blood_eclipse_mode',
    name: 'Harvest Blood Eclipse',
    shortLabel: 'Eclipse',
    tagline: 'Crimson Moons & Lantern Relics',
    description:
      'Autumn twilight deepens into a crimson harvest eclipse. Earn Eclipse Lanterns from nocturnal hunts and coffers to claim the Harvest Scythe and Lantern Wisp pet.',
    iconGlyph: '☾',
    accentHex: '#FB7185',
    secondaryAccentHex: '#F59E0B',
    borderClass: 'border-rose-400/70',
    badgeBgClass: 'bg-[#2A1018]',
    badgeTextClass: 'text-rose-200',
    startMonth: 10,
    startDay: 18,
    endMonth: 11,
    endDay: 7,
    weatherId: 'blood_eclipse',
    weatherLabel: 'Harvest Crimson Moon',
    currencyId: 'eclipse_lanterns',
    currencyName: 'Eclipse Lanterns',
    chestLabel: 'Harvest Eclipse Coffer',
    chestBonusCurrency: 15,
    bossEncounter: {
      kind: 'boss',
      enemyId: 'event_crimson_archvampire',
      title: 'Carmilla, Harvest Blood-Countess',
      subtitle: 'Seasonal Event Boss · 30m Cooldown · High Eclipse Lantern Yield',
      sprite: 'dracul_sovereign_boss',
      biome: 'eastern_europe',
      tierBonus: 1,
      rewardCurrency: 35,
      rewardAetherMarks: 22,
    },
    raidEncounter: {
      kind: 'raid',
      enemyId: 'event_astral_valkyrie',
      title: 'Skuld, Reaper of the Crimson Harvest',
      subtitle: 'Seasonal Event Raid · 30m Cooldown · Apex Eclipse Loot & Marks',
      sprite: 'valkyrie_shieldmaiden',
      biome: 'scandinavia',
      tierBonus: 2,
      rewardCurrency: 60,
      rewardAetherMarks: 38,
    },
    quests: [
      {
        id: 'he_q_slay_6',
        eventId: 'harvest_eclipse',
        title: 'Twilight Reaping',
        description: 'Defeat 6 enemies across Pangaea during the Harvest Blood Eclipse.',
        metric: 'slay_enemies',
        targetCount: 6,
        rewardCurrency: 30,
        rewardGold: 450,
        rewardXp: 320,
        rewardAetherMarks: 12,
      },
      {
        id: 'he_q_chests_2',
        eventId: 'harvest_eclipse',
        title: 'Lantern-Lit Hoards',
        description: 'Open 2 overworld treasure chests during the Harvest Blood Eclipse.',
        metric: 'open_chests',
        targetCount: 2,
        rewardCurrency: 35,
        rewardGold: 520,
        rewardXp: 360,
        rewardAetherMarks: 15,
      },
      {
        id: 'he_q_boss_1',
        eventId: 'harvest_eclipse',
        title: 'Sovereign of the Red Moon',
        description: 'Vanquish 1 Boss or Raid encounter while Harvest Blood Eclipse is active.',
        metric: 'slay_boss_or_raid',
        targetCount: 1,
        rewardCurrency: 50,
        rewardGold: 850,
        rewardXp: 600,
        rewardAetherMarks: 24,
      },
    ],
    rewards: [
      {
        id: 'he_rew_weapon',
        eventId: 'harvest_eclipse',
        kind: 'weapon',
        name: "Reaper's Harvest Scythe",
        subtitle: 'Ornate Weapon · +28% Blood DMG · 50% Bleed on Hit · Articulated 2D Scythe',
        costCurrency: 70,
        badgeLabel: 'Event Weapon',
        templateId: 'seasonal_harvest_scythe',
      },
      {
        id: 'he_rew_pet',
        eventId: 'harvest_eclipse',
        kind: 'pet',
        name: 'Harvest Lantern Wisp',
        subtitle: 'Ornate Ghost Companion Pet · Curse Debuffs (+50% Shadowmancer Synergy)',
        costCurrency: 85,
        badgeLabel: 'Event Pet',
        petId: 'pet_seasonal_harvest_wisp',
        sprite: 'ghost_lantern_wisp',
      },
      {
        id: 'he_rew_coffer',
        eventId: 'harvest_eclipse',
        kind: 'coffer',
        name: 'Eclipse Provisions Coffer',
        subtitle: '+3 Health Potions, +3 Mana Potions, +1 Boss Rune & +12 Aether Marks',
        costCurrency: 35,
        badgeLabel: 'Repeatable',
      },
    ],
  },
];

export const SEASONAL_EVENT_BY_ID: Record<SeasonalEventId, SeasonalEventDefinition> =
  SEASONAL_EVENTS.reduce(
    (acc, ev) => {
      acc[ev.id] = ev;
      return acc;
    },
    {} as Record<SeasonalEventId, SeasonalEventDefinition>
  );

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function getLocalCalendarDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCalendarWindow(
  def: Pick<SeasonalEventDefinition, 'startMonth' | 'startDay' | 'endMonth' | 'endDay'>
): string {
  const sMon = MONTH_SHORT[Math.max(0, Math.min(11, def.startMonth - 1))];
  const eMon = MONTH_SHORT[Math.max(0, Math.min(11, def.endMonth - 1))];
  return `${sMon} ${def.startDay} – ${eMon} ${def.endDay}`;
}

export function sanitizeSeasonalMode(raw: unknown): SeasonalEventMode {
  if (raw === 'force_on' || raw === 'force_off' || raw === 'auto') {
    return raw;
  }
  return 'auto';
}

/**
 * Migrates legacy 'midwinter_solstice' keys into canonical 'midwinter' while sanitizing saved progress.
 */
export function normalizeSeasonalEventProgressMap(
  raw: unknown
): Record<string, SeasonalEventHeroProgress> {
  if (!raw || typeof raw !== 'object') return {};
  const src = raw as Record<string, Partial<SeasonalEventHeroProgress>>;
  const out: Record<string, SeasonalEventHeroProgress> = {};
  for (const [rawKey, val] of Object.entries(src)) {
    if (!val || typeof val !== 'object') continue;
    const key = rawKey === 'midwinter_solstice' ? 'midwinter' : rawKey;
    const existing = out[key];
    const currency = Math.max(0, Math.floor(Number(val.currency ?? 0)));
    const totalEarned = Math.max(
      currency,
      Math.floor(Number(val.totalEarnedCurrency ?? currency))
    );
    const merged: SeasonalEventHeroProgress = {
      currency: (existing?.currency ?? 0) + currency,
      totalEarnedCurrency: Math.max(
        existing?.totalEarnedCurrency ?? 0,
        (existing?.totalEarnedCurrency ?? 0) + totalEarned
      ),
      questCounts: {
        ...(existing?.questCounts ?? {}),
        ...(val.questCounts && typeof val.questCounts === 'object' ? val.questCounts : {}),
      },
      claimedQuestIds: Array.from(
        new Set([
          ...(existing?.claimedQuestIds ?? []),
          ...(Array.isArray(val.claimedQuestIds)
            ? val.claimedQuestIds.filter((id): id is string => typeof id === 'string')
            : []),
        ])
      ),
      dailyResetDate:
        typeof val.dailyResetDate === 'string'
          ? val.dailyResetDate
          : existing?.dailyResetDate,
      dailyQuestCounts: {
        ...(existing?.dailyQuestCounts ?? {}),
        ...(val.dailyQuestCounts && typeof val.dailyQuestCounts === 'object'
          ? val.dailyQuestCounts
          : {}),
      },
      dailyClaimedQuestIds: Array.from(
        new Set([
          ...(existing?.dailyClaimedQuestIds ?? []),
          ...(Array.isArray(val.dailyClaimedQuestIds)
            ? val.dailyClaimedQuestIds.filter((id): id is string => typeof id === 'string')
            : []),
        ])
      ),
      claimedRewardIds: Array.from(
        new Set([
          ...(existing?.claimedRewardIds ?? []),
          ...(Array.isArray(val.claimedRewardIds)
            ? val.claimedRewardIds.filter((id): id is string => typeof id === 'string')
            : []),
        ])
      ),
      lastBossSummonAt:
        typeof val.lastBossSummonAt === 'number'
          ? Math.max(existing?.lastBossSummonAt ?? 0, val.lastBossSummonAt)
          : existing?.lastBossSummonAt,
      lastRaidSummonAt:
        typeof val.lastRaidSummonAt === 'number'
          ? Math.max(existing?.lastRaidSummonAt ?? 0, val.lastRaidSummonAt)
          : existing?.lastRaidSummonAt,
    };
    out[key] = merged;
  }
  return out;
}

/**
 * Evaluates a recurring month/day calendar window against the local device clock (`now`),
 * safely supporting windows that wrap across New Year (e.g. Dec 12 – Jan 5).
 */
export function evaluateCalendarWindow(
  def: Pick<SeasonalEventDefinition, 'startMonth' | 'startDay' | 'endMonth' | 'endDay'>,
  now: Date = new Date()
): {
  inWindow: boolean;
  daysRemaining: number | null;
  daysUntilStart: number | null;
} {
  const year = now.getFullYear();
  const todayMid = new Date(year, now.getMonth(), now.getDate()).getTime();
  const msPerDay = 24 * 60 * 60 * 1000;
  const wrapsYear =
    def.startMonth > def.endMonth ||
    (def.startMonth === def.endMonth && def.startDay > def.endDay);

  if (!wrapsYear) {
    const startTs = new Date(year, def.startMonth - 1, def.startDay).getTime();
    const endTs = new Date(year, def.endMonth - 1, def.endDay).getTime();
    if (todayMid >= startTs && todayMid <= endTs) {
      return {
        inWindow: true,
        daysRemaining: Math.max(1, Math.floor((endTs - todayMid) / msPerDay) + 1),
        daysUntilStart: 0,
      };
    }
    const nextStartTs =
      todayMid < startTs
        ? startTs
        : new Date(year + 1, def.startMonth - 1, def.startDay).getTime();
    return {
      inWindow: false,
      daysRemaining: null,
      daysUntilStart: Math.max(1, Math.ceil((nextStartTs - todayMid) / msPerDay)),
    };
  }

  // Year-wrapping window (e.g. Dec 12 -> Jan 5): check both (year-1..year) and (year..year+1)
  const prevStartTs = new Date(year - 1, def.startMonth - 1, def.startDay).getTime();
  const currEndTs = new Date(year, def.endMonth - 1, def.endDay).getTime();
  if (todayMid >= prevStartTs && todayMid <= currEndTs) {
    return {
      inWindow: true,
      daysRemaining: Math.max(1, Math.floor((currEndTs - todayMid) / msPerDay) + 1),
      daysUntilStart: 0,
    };
  }
  const currStartTs = new Date(year, def.startMonth - 1, def.startDay).getTime();
  const nextEndTs = new Date(year + 1, def.endMonth - 1, def.endDay).getTime();
  if (todayMid >= currStartTs && todayMid <= nextEndTs) {
    return {
      inWindow: true,
      daysRemaining: Math.max(1, Math.floor((nextEndTs - todayMid) / msPerDay) + 1),
      daysUntilStart: 0,
    };
  }

  return {
    inWindow: false,
    daysRemaining: null,
    daysUntilStart: Math.max(1, Math.ceil((currStartTs - todayMid) / msPerDay)),
  };
}

/**
 * Exact Option 2 Resolution Order:
 * (1) Local Event Schedule Preview override unlocked in Settings
 * (2) Firebase Remote Config mode ('force_on' | 'force_off' | 'auto')
 * (3) Recurring local calendar window (startMonth/startDay to endMonth/endDay) on new Date()
 */
export function resolveSeasonalEventState(
  def: SeasonalEventDefinition,
  options: {
    previewUnlocked: boolean;
    localOverrides: Partial<Record<SeasonalEventId, SeasonalEventMode>>;
    remoteConfigModes: Partial<Record<SeasonalEventDefinition['remoteConfigKey'], SeasonalEventMode>>;
    now?: Date;
  }
): ResolvedSeasonalEvent {
  const now = options.now ?? new Date();
  const cal = evaluateCalendarWindow(def, now);
  const calendarWindowLabel = formatCalendarWindow(def);
  const remoteMode = sanitizeSeasonalMode(options.remoteConfigModes[def.remoteConfigKey]);
  const rawLocal = options.previewUnlocked
    ? sanitizeSeasonalMode(options.localOverrides[def.id])
    : 'auto';
  const localPreviewMode =
    options.previewUnlocked && rawLocal !== 'auto' ? rawLocal : null;

  // (1) Local Event Schedule Preview override (when unlocked in Settings)
  if (localPreviewMode === 'force_on') {
    return {
      def,
      isActive: true,
      source: 'local_preview',
      effectiveMode: 'force_on',
      remoteConfigMode: remoteMode,
      localPreviewMode,
      inCalendarWindow: cal.inWindow,
      daysRemaining: cal.daysRemaining,
      daysUntilStart: cal.daysUntilStart,
      calendarWindowLabel,
    };
  }
  if (localPreviewMode === 'force_off') {
    return {
      def,
      isActive: false,
      source: 'local_preview',
      effectiveMode: 'force_off',
      remoteConfigMode: remoteMode,
      localPreviewMode,
      inCalendarWindow: cal.inWindow,
      daysRemaining: cal.daysRemaining,
      daysUntilStart: cal.daysUntilStart,
      calendarWindowLabel,
    };
  }

  // (2) Firebase Remote Config mode ('force_on' | 'force_off' | 'auto')
  if (remoteMode === 'force_on') {
    return {
      def,
      isActive: true,
      source: 'remote_config',
      effectiveMode: 'force_on',
      remoteConfigMode: remoteMode,
      localPreviewMode: null,
      inCalendarWindow: cal.inWindow,
      daysRemaining: cal.daysRemaining,
      daysUntilStart: cal.daysUntilStart,
      calendarWindowLabel,
    };
  }
  if (remoteMode === 'force_off') {
    return {
      def,
      isActive: false,
      source: 'remote_config',
      effectiveMode: 'force_off',
      remoteConfigMode: remoteMode,
      localPreviewMode: null,
      inCalendarWindow: cal.inWindow,
      daysRemaining: cal.daysRemaining,
      daysUntilStart: cal.daysUntilStart,
      calendarWindowLabel,
    };
  }

  // (3) Recurring local calendar window on device clock
  return {
    def,
    isActive: cal.inWindow,
    source: 'calendar',
    effectiveMode: 'auto',
    remoteConfigMode: remoteMode,
    localPreviewMode: null,
    inCalendarWindow: cal.inWindow,
    daysRemaining: cal.daysRemaining,
    daysUntilStart: cal.daysUntilStart,
    calendarWindowLabel,
  };
}

/**
 * Clock-skew-safe 30-minute Boss/Raid cooldown computation.
 * If the device clock moved backward (lastTriggeredAt > nowMs), safely clamps the remaining
 * cooldown to cooldownMs instead of locking the player out for days/years.
 */
export function getSafeCooldownRemainingMs(
  lastTriggeredAt: number | undefined,
  cooldownMs: number,
  nowMs: number = Date.now()
): number {
  if (!lastTriggeredAt || !Number.isFinite(lastTriggeredAt) || lastTriggeredAt <= 0) {
    return 0;
  }
  const elapsed = nowMs - lastTriggeredAt;
  if (elapsed < 0) {
    return cooldownMs;
  }
  if (elapsed >= cooldownMs) {
    return 0;
  }
  return cooldownMs - elapsed;
}

export function formatCooldownMmSs(remainingMs: number): string {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getHeroSeasonalProgress(
  hero: HeroBuildState,
  eventId: SeasonalEventId,
  now: Date = new Date()
): SeasonalEventHeroProgress {
  const existing =
    hero.seasonalEventProgress?.[eventId] ??
    (eventId === 'midwinter' ? hero.seasonalEventProgress?.['midwinter_solstice'] : undefined);
  const todayKey = getLocalCalendarDateKey(now);
  const isSameDay = existing?.dailyResetDate === todayKey;
  const currency = Math.max(0, Math.floor(existing?.currency ?? 0));
  const totalEarnedCurrency = Math.max(
    currency,
    Math.floor(existing?.totalEarnedCurrency ?? currency)
  );
  return {
    currency,
    totalEarnedCurrency,
    questCounts: { ...(existing?.questCounts ?? {}) },
    claimedQuestIds: Array.isArray(existing?.claimedQuestIds) ? [...existing.claimedQuestIds] : [],
    dailyResetDate: todayKey,
    dailyQuestCounts: isSameDay ? { ...(existing?.dailyQuestCounts ?? {}) } : {},
    dailyClaimedQuestIds:
      isSameDay && Array.isArray(existing?.dailyClaimedQuestIds)
        ? [...existing.dailyClaimedQuestIds]
        : [],
    claimedRewardIds: Array.isArray(existing?.claimedRewardIds)
      ? [...existing.claimedRewardIds]
      : [],
    lastBossSummonAt: existing?.lastBossSummonAt,
    lastRaidSummonAt: existing?.lastRaidSummonAt,
  };
}

export function isSeasonalQuestUnlocked(
  quest: SeasonalEventQuestDef,
  prog: SeasonalEventHeroProgress
): boolean {
  if (!quest.requiresQuestId) return true;
  return prog.claimedQuestIds.includes(quest.requiresQuestId);
}

export function evaluateSeasonalQuestStatus(
  quest: SeasonalEventQuestDef,
  prog: SeasonalEventHeroProgress
): {
  unlocked: boolean;
  claimed: boolean;
  count: number;
  target: number;
  pct: number;
  ready: boolean;
  progressLabel: string;
} {
  const unlocked = isSeasonalQuestUnlocked(quest, prog);
  const claimed = quest.isDaily
    ? (prog.dailyClaimedQuestIds ?? []).includes(quest.id)
    : prog.claimedQuestIds.includes(quest.id);

  if (quest.metric === 'frostbound_chests_or_shards' && quest.altCurrencyTarget) {
    const chestCount = Math.min(quest.targetCount, prog.questCounts[quest.id] ?? 0);
    const shardCount = Math.min(
      quest.altCurrencyTarget,
      Math.max(prog.currency, prog.totalEarnedCurrency ?? 0)
    );
    const chestPct = chestCount / Math.max(1, quest.targetCount);
    const shardPct = shardCount / Math.max(1, quest.altCurrencyTarget);
    const ready = unlocked && !claimed && (chestCount >= quest.targetCount || shardCount >= quest.altCurrencyTarget);
    const pct = Math.min(100, Math.round(Math.max(chestPct, shardPct) * 100));
    return {
      unlocked,
      claimed,
      count: chestCount,
      target: quest.targetCount,
      pct,
      ready,
      progressLabel: `${chestCount}/${quest.targetCount} Chests · ${shardCount}/${quest.altCurrencyTarget} Shards`,
    };
  }

  const rawCount = quest.isDaily
    ? (prog.dailyQuestCounts?.[quest.id] ?? 0)
    : (prog.questCounts[quest.id] ?? 0);
  const count = Math.min(quest.targetCount, rawCount);
  const ready = unlocked && !claimed && count >= quest.targetCount;
  const pct = Math.min(100, Math.round((count / Math.max(1, quest.targetCount)) * 100));
  return {
    unlocked,
    claimed,
    count,
    target: quest.targetCount,
    pct,
    ready,
    progressLabel: `${count}/${quest.targetCount}`,
  };
}

export function advanceSeasonalProgressForActiveEvents(
  hero: HeroBuildState,
  activeEventIds: SeasonalEventId[],
  event:
    | {
        kind: 'combat_victory';
        wasBossOrRaid: boolean;
        enemyId?: string;
        isRimeTouched?: boolean;
        seasonalEventBonusId?: SeasonalEventId;
        seasonalBonusCurrency?: number;
      }
    | {
        kind: 'chest_open';
        isFrostboundChest?: boolean;
      },
  now: Date = new Date()
): {
  nextSeasonalEventProgress: Record<string, SeasonalEventHeroProgress>;
  earnedCurrencySummary: { eventId: SeasonalEventId; currencyName: string; amount: number }[];
} {
  const prevMap: Record<string, SeasonalEventHeroProgress> = {
    ...(hero.seasonalEventProgress ?? {}),
  };
  const earnedCurrencySummary: {
    eventId: SeasonalEventId;
    currencyName: string;
    amount: number;
  }[] = [];

  if (activeEventIds.length === 0) {
    return { nextSeasonalEventProgress: prevMap, earnedCurrencySummary };
  }

  const hasFrostFoxUtility = hero.equippedPetId === 'pet_midwinter_frost_fox_pup';

  for (const eventId of activeEventIds) {
    const def = SEASONAL_EVENT_BY_ID[eventId];
    if (!def) continue;
    const cur = getHeroSeasonalProgress(hero, eventId, now);
    const nextCounts = { ...cur.questCounts };
    const nextDailyCounts = { ...(cur.dailyQuestCounts ?? {}) };
    let currencyDelta = 0;

    if (event.kind === 'combat_victory') {
      const isRimeHit =
        Boolean(event.isRimeTouched) ||
        Boolean(event.enemyId && MIDWINTER_RIME_ENEMY_IDS.has(event.enemyId));
      const isEventBossHit = Boolean(
        event.enemyId &&
          (event.enemyId === def.bossEncounter.enemyId || event.enemyId === def.raidEncounter.enemyId)
      );

      if (event.seasonalEventBonusId === eventId && (event.seasonalBonusCurrency ?? 0) > 0) {
        currencyDelta += event.seasonalBonusCurrency ?? 0;
      } else if (isRimeHit && eventId === 'midwinter') {
        currencyDelta += 8;
      } else {
        currencyDelta += event.wasBossOrRaid ? 12 : 3;
      }

      for (const q of def.quests) {
        const targetBucket = q.isDaily ? nextDailyCounts : nextCounts;
        if (q.metric === 'slay_enemies') {
          targetBucket[q.id] = Math.min(q.targetCount, (targetBucket[q.id] ?? 0) + 1);
        } else if (q.metric === 'slay_rime_enemies' && isRimeHit) {
          targetBucket[q.id] = Math.min(q.targetCount, (targetBucket[q.id] ?? 0) + 1);
        } else if (q.metric === 'slay_boss_or_raid' && event.wasBossOrRaid) {
          targetBucket[q.id] = Math.min(q.targetCount, (targetBucket[q.id] ?? 0) + 1);
        } else if (q.metric === 'slay_event_boss' && isEventBossHit) {
          targetBucket[q.id] = Math.min(q.targetCount, (targetBucket[q.id] ?? 0) + 1);
        }
      }
    } else if (event.kind === 'chest_open') {
      const isFrostbound = Boolean(event.isFrostboundChest);
      currencyDelta +=
        isFrostbound && def.frostboundChestBonusCurrency
          ? def.frostboundChestBonusCurrency
          : def.chestBonusCurrency;
      for (const q of def.quests) {
        const targetBucket = q.isDaily ? nextDailyCounts : nextCounts;
        if (q.metric === 'open_chests') {
          targetBucket[q.id] = Math.min(q.targetCount, (targetBucket[q.id] ?? 0) + 1);
        } else if (q.metric === 'frostbound_chests_or_shards' && isFrostbound) {
          targetBucket[q.id] = Math.min(q.targetCount, (targetBucket[q.id] ?? 0) + 1);
        }
      }
    }

    // Frost-Fox Pup minor frost/loot utility passive: +10% bonus Frost Shards (min +1)
    if (hasFrostFoxUtility && eventId === 'midwinter' && currencyDelta > 0) {
      currencyDelta += Math.max(1, Math.round(currencyDelta * 0.1));
    }

    prevMap[eventId] = {
      ...cur,
      currency: cur.currency + currencyDelta,
      totalEarnedCurrency: (cur.totalEarnedCurrency ?? cur.currency) + currencyDelta,
      questCounts: nextCounts,
      dailyQuestCounts: nextDailyCounts,
    };

    if (currencyDelta > 0) {
      earnedCurrencySummary.push({
        eventId,
        currencyName: def.currencyName,
        amount: currencyDelta,
      });
    }
  }

  return { nextSeasonalEventProgress: prevMap, earnedCurrencySummary };
}

export function countClaimableSeasonalQuests(
  hero: HeroBuildState,
  activeEvents: ResolvedSeasonalEvent[],
  now: Date = new Date()
): number {
  let ready = 0;
  for (const ev of activeEvents) {
    if (!ev.isActive) continue;
    const prog = getHeroSeasonalProgress(hero, ev.def.id, now);
    for (const q of ev.def.quests) {
      if (evaluateSeasonalQuestStatus(q, prog).ready) {
        ready++;
      }
    }
  }
  return ready;
}
