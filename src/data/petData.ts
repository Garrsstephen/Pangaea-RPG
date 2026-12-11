import { ArchetypeId, ElementType, StatusEffectId } from './classData';
import { EnemySummonerSpec, EnemyTemplate, getEnemySummonerConfig } from './combatData';
import { BiomeId } from './worldData';
import { HeroBuildState, LootRarity, PetDefinition, PetRole, PetType } from '../types/game';

export const PET_MAX_BLOCK_PCT = 8;
export const PET_TAME_CHANCE = 0.005; // 0.5% chance on taking down an enemy
export const SHADOWMANCER_GHOST_PET_BUFF_PCT = 50; // +50% Ghost Pet synergy buff

export const PET_TYPE_META: Record<
  PetType,
  { label: string; badgeClass: string; accentHex: string; shortDesc: string }
> = {
  ghost: {
    label: 'Ghost',
    badgeClass: 'border-violet-400/50 bg-violet-500/15 text-violet-200',
    accentHex: '#A78BFA',
    shortDesc: 'Spectral spirits (+50% all effects for Shadowmancer)',
  },
  beast: {
    label: 'Beast',
    badgeClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
    accentHex: '#34D399',
    shortDesc: 'Feral hounds, raptors, and apex predators',
  },
  construct: {
    label: 'Construct',
    badgeClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    accentHex: '#F59E0B',
    shortDesc: 'Stone, bronze, and terracotta ward-guardians',
  },
  elemental: {
    label: 'Elemental',
    badgeClass: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
    accentHex: '#38BDF8',
    shortDesc: 'Primordial storm, water, and gale spirits',
  },
  celestial: {
    label: 'Celestial',
    badgeClass: 'border-yellow-300/50 bg-yellow-500/15 text-yellow-200',
    accentHex: '#FDE047',
    shortDesc: 'Solar and valkyrie emissaries of mythic awe',
  },
  wyrm: {
    label: 'Wyrm',
    badgeClass: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    accentHex: '#FB7185',
    shortDesc: 'Ancient drakes, serpents, and sky-wyverns',
  },
};

export const PET_ROLE_META: Record<
  PetRole,
  { label: string; summary: string; badgeClass: string; accentHex: string }
> = {
  attacker: {
    label: 'Damage',
    summary: 'High-impact offensive strikes & status procs; minimal defense',
    badgeClass: 'border-rose-400/50 bg-rose-500/15 text-rose-200',
    accentHex: '#FB7185',
  },
  buffer: {
    label: 'Buffing',
    summary: 'Strong stat auras & temporary combat buffs with modest strikes',
    badgeClass: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
    accentHex: '#FBBF24',
  },
  debuffer: {
    label: 'Debuffing',
    summary: 'Enemy stat debuffs & crippling afflictions with moderate strikes',
    badgeClass: 'border-purple-400/50 bg-purple-500/15 text-purple-200',
    accentHex: '#C084FC',
  },
  ward: {
    label: 'Ward Mgmt',
    summary: 'Starting Ward shields, per-turn Ward barrier & high block; low damage',
    badgeClass: 'border-sky-400/50 bg-sky-500/15 text-sky-200',
    accentHex: '#38BDF8',
  },
  support: {
    label: 'Support',
    summary: 'HP healing, sustain & minor utility buffs; very low direct damage',
    badgeClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200',
    accentHex: '#34D399',
  },
};

export const PET_CATALOG: PetDefinition[] = [
  // ===========================================================================
  // TIER 1 (Basic, Standard, Standard, Advanced, Ornate)
  // ===========================================================================
  {
    id: 'pet_t1_cairn_pup',
    name: 'Albion Cairn Hound',
    tier: 1,
    rarity: 'Basic',
    petType: 'beast',
    role: 'attacker',
    sprite: 'uluru_dreamtime_dingo',
    element: 'physical',
    shopPriceGold: 120,
    biome: 'uk',
    tamableEnemyIds: ['celtic_woad_raider', 'pictish_boar_skirmisher'],
    blockChancePct: 3,
    attackPowerPct: 52,
    statusOnHit: { id: 'bleeding', chance: 0.42 },
    lore: 'Loyal moorland terrier bred around standing stones to flush out raiders and rend heels.',
  },
  {
    id: 'pet_t1_willow_sprite',
    name: 'Fenland Willow-Sprite',
    tier: 1,
    rarity: 'Standard',
    petType: 'elemental',
    role: 'support',
    sprite: 'druidic_wicker_stalker',
    element: 'water',
    shopPriceGold: 165,
    biome: 'uk',
    tamableEnemyIds: ['druidic_wicker_stalker', 'celtic_woad_raider'],
    blockChancePct: 4,
    attackPowerPct: 14,
    auraBuff: { stat: 'def', pct: 6 },
    healPerTurnPct: 5,
    lore: 'Gentle marsh herb-spirit that channels dewdrop poultices and a light defensive breeze rather than fierce strikes.',
  },
  {
    id: 'pet_t1_lantern_wisp',
    name: 'Lantern Wisp',
    tier: 1,
    rarity: 'Standard',
    petType: 'ghost',
    role: 'buffer',
    sprite: 'ghost_lantern_wisp',
    element: 'astral',
    shopPriceGold: 185,
    biome: 'uk',
    tamableEnemyIds: ['standing_stone_warden', 'druidic_wicker_stalker'],
    blockChancePct: 4,
    attackPowerPct: 26,
    auraBuff: { stat: 'crit', pct: 10 },
    tempBuff: { stat: 'crit', pct: 14, turns: 2 },
    statusOnHit: { id: 'cursed', chance: 0.25 },
    lore: 'Flickering fen-ghost that guides travelers through fog and sharpens deadly strikes.',
  },
  {
    id: 'pet_t1_clay_sentinel',
    name: 'Uruk Clay Cherub',
    tier: 1,
    rarity: 'Advanced',
    petType: 'construct',
    role: 'ward',
    sprite: 'clay_golem',
    element: 'earth',
    shopPriceGold: 260,
    biome: 'uk',
    tamableEnemyIds: ['iceni_chariot_spearmaiden', 'standing_stone_warden'],
    blockChancePct: 6,
    attackPowerPct: 18,
    auraBuff: { stat: 'def', pct: 10 },
    startWardPct: 20,
    wardPerTurnPct: 10,
    lore: 'Palm-sized cuneiform ward-tablet animated to reinforce its bearer’s defensive Ward.',
  },
  {
    id: 'pet_t1_mire_spirit',
    name: 'Black-Shuck Shade',
    tier: 1,
    rarity: 'Ornate',
    petType: 'ghost',
    role: 'debuffer',
    sprite: 'ghost_shadow_hound',
    element: 'curse',
    shopPriceGold: 420,
    biome: 'uk',
    tamableEnemyIds: ['cernunnos_boss', 'kelpie_loch_kelpfiend'],
    blockChancePct: 6,
    attackPowerPct: 34,
    auraBuff: { stat: 'spd', pct: 8 },
    enemyDebuff: { stat: 'def', pct: 18, turns: 2 },
    statusOnHit: { id: 'cursed', chance: 0.6 },
    lore: 'Rare spectral hound of Norfolk lanes whose hollow howl strips armor from mortal foes.',
  },

  // ===========================================================================
  // TIER 2 (Standard, Advanced, Ornate, Legendary)
  // ===========================================================================
  {
    id: 'pet_t2_briar_boarlet',
    name: 'Pictish Briar-Boar',
    tier: 2,
    rarity: 'Standard',
    petType: 'beast',
    role: 'attacker',
    sprite: 'pictish_boar_skirmisher',
    element: 'physical',
    shopPriceGold: 320,
    biome: 'uk',
    tamableEnemyIds: ['pictish_boar_skirmisher', 'viking_ulfhednar'],
    blockChancePct: 4,
    attackPowerPct: 56,
    auraBuff: { stat: 'atk', pct: 8 },
    statusOnHit: { id: 'bleeding', chance: 0.48 },
    lore: 'Stubborn tusked piglet armored in heather thorns that charges alongside frontline heroes.',
  },
  {
    id: 'pet_t2_loch_kelpie',
    name: 'Tide-Foal Kelpie',
    tier: 2,
    rarity: 'Advanced',
    petType: 'elemental',
    role: 'support',
    sprite: 'kelpie_loch_kelpfiend',
    element: 'water',
    shopPriceGold: 460,
    biome: 'uk',
    tamableEnemyIds: ['kelpie_loch_kelpfiend', 'jomsviking_shieldbreaker'],
    blockChancePct: 5,
    attackPowerPct: 18,
    auraBuff: { stat: 'mag', pct: 8 },
    wardPerTurnPct: 8,
    healPerTurnPct: 6,
    statusOnHit: { id: 'drenched', chance: 0.45 },
    lore: 'Freshwater spirit-colt trailing cool loch-mist that mends wounds and replenishes light Ward with gentle splashes.',
  },
  {
    id: 'pet_t2_spectral_squire',
    name: 'Spectral Shield-Squire',
    tier: 2,
    rarity: 'Ornate',
    petType: 'ghost',
    role: 'ward',
    sprite: 'ghost_spectral_knight',
    element: 'astral',
    shopPriceGold: 690,
    biome: 'scandinavia',
    tamableEnemyIds: ['balor_boss', 'viking_ulfhednar', 'norse_draugr_mariner'],
    blockChancePct: 7,
    attackPowerPct: 22,
    auraBuff: { stat: 'def', pct: 12 },
    startWardPct: 24,
    wardPerTurnPct: 12,
    tempBuff: { stat: 'def', pct: 14, turns: 2 },
    lore: 'Oathbound phantom retainer carrying a translucent kite shield to absorb lethal blows.',
  },
  {
    id: 'pet_t2_frost_pup',
    name: 'Skald Frost-Wolf',
    tier: 2,
    rarity: 'Legendary',
    petType: 'beast',
    role: 'buffer',
    sprite: 'fenrir_boss',
    element: 'wind',
    biome: 'scandinavia',
    tamableEnemyIds: ['viking_ulfhednar', 'balor_boss', 'skraeling_narwhal_hunter'],
    blockChancePct: 7,
    attackPowerPct: 36,
    auraBuff: { stat: 'spd', pct: 16 },
    tempBuff: { stat: 'atk', pct: 18, turns: 2 },
    statusOnHit: { id: 'slowed', chance: 0.45 },
    lore: 'Rare snow-maned wolf cub of northern fjords whose battle-howl quickens and empowers every strike.',
  },

  // ===========================================================================
  // TIER 3 (Standard, Advanced, Ornate, Legendary)
  // ===========================================================================
  {
    id: 'pet_t3_amber_tanuki',
    name: 'Shrine Moon-Tanuki',
    tier: 3,
    rarity: 'Standard',
    petType: 'beast',
    role: 'support',
    sprite: 'kitsune_shrine_spirit',
    element: 'earth',
    shopPriceGold: 540,
    biome: 'greenland',
    tamableEnemyIds: ['skraeling_narwhal_hunter', 'inuit_qivittoq_wanderer'],
    blockChancePct: 5,
    attackPowerPct: 20,
    auraBuff: { stat: 'mag', pct: 10 },
    healPerTurnPct: 6,
    lore: 'Playful belly-drumming spirit beast focused on steady field healing and a modest arcane blessing.',
  },
  {
    id: 'pet_t3_banshee_chorister',
    name: 'Banshee Chorister',
    tier: 3,
    rarity: 'Advanced',
    petType: 'ghost',
    role: 'debuffer',
    sprite: 'ghost_banshee_cantor',
    element: 'curse',
    shopPriceGold: 780,
    biome: 'scandinavia',
    tamableEnemyIds: ['glacier_wight', 'nordic_runestone_troll'],
    blockChancePct: 5,
    attackPowerPct: 36,
    auraBuff: { stat: 'mag', pct: 10 },
    enemyDebuff: { stat: 'atk', pct: 20, turns: 2 },
    statusOnHit: { id: 'cursed', chance: 0.65 },
    lore: 'Silver-voiced wraith whose dirge drains enemy attack power while weaving dark curses.',
  },
  {
    id: 'pet_t3_root_wyrmling',
    name: 'Yggdrasil Root-Drake',
    tier: 3,
    rarity: 'Ornate',
    petType: 'wyrm',
    role: 'attacker',
    sprite: 'nidhogg_root_wyrmling',
    element: 'earth',
    shopPriceGold: 1100,
    biome: 'scandinavia',
    tamableEnemyIds: ['nidhogg_root_wyrmling', 'nordic_runestone_troll'],
    blockChancePct: 6,
    attackPowerPct: 64,
    auraBuff: { stat: 'atk', pct: 12 },
    statusOnHit: { id: 'venom', chance: 0.58 },
    lore: 'Scaled hatchling gnawing the frost-roots of world ash, spitting corrosive venom.',
  },
  {
    id: 'pet_t3_aurora_cub',
    name: 'Torngarsuk Spirit-Bear',
    tier: 3,
    rarity: 'Legendary',
    petType: 'elemental',
    role: 'ward',
    sprite: 'torngarsuk_boss',
    element: 'water',
    shopPriceGold: 1650,
    biome: 'greenland',
    tamableEnemyIds: ['torngarsuk_boss', 'thule_frost_stalker', 'glacier_wight'],
    blockChancePct: 8,
    attackPowerPct: 26,
    auraBuff: { stat: 'def', pct: 16 },
    startWardPct: 28,
    wardPerTurnPct: 14,
    tempBuff: { stat: 'def', pct: 14, turns: 2 },
    lore: 'Rare polar spirit bear ringed in aurora frost, guarding travelers beneath massive glacial Ward.',
  },

  // ===========================================================================
  // TIER 4 (Standard, Advanced, Ornate, Legendary)
  // ===========================================================================
  {
    id: 'pet_t4_crypt_bat',
    name: 'Carpathian Dusk-Bat',
    tier: 4,
    rarity: 'Standard',
    petType: 'beast',
    role: 'debuffer',
    sprite: 'crimson_flail_bat',
    element: 'blood',
    shopPriceGold: 860,
    biome: 'europe',
    tamableEnemyIds: ['thracian_falx_duelist', 'gaul_iron_chieftain'],
    blockChancePct: 5,
    attackPowerPct: 36,
    healPerTurnPct: 3,
    enemyDebuff: { stat: 'spd', pct: 18, turns: 2 },
    statusOnHit: { id: 'bleeding', chance: 0.6 },
    lore: 'Swift nocturnal leech-wing that cripples enemy speed and siphons drops of blood back to its master.',
  },
  {
    id: 'pet_t4_bronze_automaton',
    name: 'Aqueduct Bronze-Hound',
    tier: 4,
    rarity: 'Advanced',
    petType: 'construct',
    role: 'ward',
    sprite: 'roman_legion_automaton',
    element: 'physical',
    shopPriceGold: 1180,
    biome: 'europe',
    tamableEnemyIds: ['roman_legion_automaton', 'iberic_falcata_rebel'],
    blockChancePct: 7,
    attackPowerPct: 24,
    auraBuff: { stat: 'def', pct: 15 },
    startWardPct: 28,
    wardPerTurnPct: 13,
    lore: 'Clockwork legionary mascot forged from shield-rivets that intercepts incoming blows.',
  },
  {
    id: 'pet_t4_umbral_reaper',
    name: 'Umbral Scythe-Wraith',
    tier: 4,
    rarity: 'Ornate',
    petType: 'ghost',
    role: 'attacker',
    sprite: 'ghost_umbral_phantom',
    element: 'curse',
    shopPriceGold: 1650,
    biome: 'europe',
    tamableEnemyIds: ['leshy_hercynian_stalker', 'glacier_wight', 'jormungandr_boss'],
    blockChancePct: 6,
    attackPowerPct: 68,
    auraBuff: { stat: 'atk', pct: 12 },
    tempBuff: { stat: 'crit', pct: 12, turns: 2 },
    statusOnHit: { id: 'bleeding', chance: 0.62 },
    lore: 'Cloaked phantom duelist drifting behind its master to carve open exposed flanks.',
  },
  {
    id: 'pet_t4_alpine_griffin',
    name: 'Glacial Crown-Griffin',
    tier: 4,
    rarity: 'Legendary',
    petType: 'celestial',
    role: 'buffer',
    sprite: 'alpine_glacial_griffin',
    element: 'wind',
    biome: 'europe',
    tamableEnemyIds: ['alpine_glacial_griffin', 'hercynian_boar_boss', 'valkyrie_shieldmaiden'],
    blockChancePct: 8,
    attackPowerPct: 42,
    auraBuff: { stat: 'spd', pct: 18 },
    tempBuff: { stat: 'atk', pct: 20, turns: 2 },
    statusOnHit: { id: 'slowed', chance: 0.45 },
    lore: 'High-altitude lion-eagle of icy crags whose battle-cry supercharges speed and offensive fury.',
  },

  // ===========================================================================
  // TIER 5 (Standard, Advanced, Ornate, Legendary)
  // ===========================================================================
  {
    id: 'pet_t5_flood_toad',
    name: 'Mire Tide-Toad',
    tier: 5,
    rarity: 'Standard',
    petType: 'beast',
    role: 'debuffer',
    sprite: 'billabong_bunyip',
    element: 'water',
    shopPriceGold: 1350,
    biome: 'eastern_europe',
    tamableEnemyIds: ['vodyanoi_swamp_demon', 'cossack_sabre_duelist'],
    blockChancePct: 5,
    attackPowerPct: 38,
    enemyDebuff: { stat: 'def', pct: 22, turns: 2 },
    statusOnHit: { id: 'drenched', chance: 0.68 },
    lore: 'Bellowing marsh amphibian whose sticky deluge coats armor in slick river silt.',
  },
  {
    id: 'pet_t5_void_oracle',
    name: 'Void Oracle Shade',
    tier: 5,
    rarity: 'Advanced',
    petType: 'ghost',
    role: 'support',
    sprite: 'ghost_void_oracle',
    element: 'astral',
    shopPriceGold: 1850,
    biome: 'eastern_europe',
    tamableEnemyIds: ['koschei_deathless_lich', 'baba_yaga_crone'],
    blockChancePct: 6,
    attackPowerPct: 22,
    auraBuff: { stat: 'spd', pct: 12 },
    tempBuff: { stat: 'mag', pct: 14, turns: 2 },
    healPerTurnPct: 7,
    lore: 'Floating spectral seer whispering restorative timeline omens while offering light casting blessings.',
  },
  {
    id: 'pet_t5_rusalka_choir',
    name: 'Frost-Rusalka Sprite',
    tier: 5,
    rarity: 'Ornate',
    petType: 'ghost',
    role: 'ward',
    sprite: 'frost_rusalka_maiden',
    element: 'water',
    shopPriceGold: 2450,
    biome: 'eastern_europe',
    tamableEnemyIds: ['frost_rusalka_maiden', 'alkonost_bird_maiden', 'chimera_boss'],
    blockChancePct: 7,
    attackPowerPct: 28,
    auraBuff: { stat: 'def', pct: 16 },
    startWardPct: 30,
    wardPerTurnPct: 15,
    statusOnHit: { id: 'drenched', chance: 0.55 },
    lore: 'Translucent river maiden woven from frost-mist that wraps her companion in crystalline Ward.',
  },
  {
    id: 'pet_t5_crimson_wyvern',
    name: 'Carpathian Ember-Wyvern',
    tier: 5,
    rarity: 'Legendary',
    petType: 'wyrm',
    role: 'attacker',
    sprite: 'raid_st_leonards_wyrm',
    element: 'fire',
    biome: 'eastern_europe',
    tamableEnemyIds: ['chimera_boss', 'carpathian_vampire_stalker', 'wallachian_strigoi_knight'],
    blockChancePct: 7,
    attackPowerPct: 76,
    auraBuff: { stat: 'crit', pct: 14 },
    tempBuff: { stat: 'atk', pct: 14, turns: 2 },
    statusOnHit: { id: 'burning', chance: 0.68 },
    lore: 'Scarlet ridge-wyvern hatched in volcanic ash, breathing searing embers before each hero strike.',
  },

  // ===========================================================================
  // TIER 6 (Advanced, Ornate, Ornate, Legendary)
  // ===========================================================================
  {
    id: 'pet_t6_geoglyph_wisp',
    name: 'Nazca Geoglyph Wisp',
    tier: 6,
    rarity: 'Advanced',
    petType: 'ghost',
    role: 'buffer',
    sprite: 'nazca_geoglyph_wisp',
    element: 'astral',
    shopPriceGold: 2300,
    biome: 'south_america',
    tamableEnemyIds: ['nazca_geoglyph_wisp', 'inca_sinchi_maceman'],
    blockChancePct: 6,
    attackPowerPct: 40,
    auraBuff: { stat: 'crit', pct: 16 },
    tempBuff: { stat: 'spd', pct: 20, turns: 2 },
    statusOnHit: { id: 'cursed', chance: 0.45 },
    lore: 'Luminous line-spirit drifting above desert plateaus to align astral critical strikes and haste.',
  },
  {
    id: 'pet_t6_inti_golem',
    name: 'Andean Sun-Golem',
    tier: 6,
    rarity: 'Ornate',
    petType: 'construct',
    role: 'ward',
    sprite: 'andean_inti_golem',
    element: 'earth',
    shopPriceGold: 3100,
    biome: 'south_america',
    tamableEnemyIds: ['andean_inti_golem', 'moche_condor_lancer'],
    blockChancePct: 8,
    attackPowerPct: 30,
    auraBuff: { stat: 'def', pct: 18 },
    startWardPct: 34,
    wardPerTurnPct: 16,
    statusOnHit: { id: 'stunned', chance: 0.2 },
    lore: 'Gold-inlaid stone idol humming with solar warmth, erecting thick earth Wards.',
  },
  {
    id: 'pet_t6_jaguar_cub',
    name: 'Tepeyollotl Night-Jaguar',
    tier: 6,
    rarity: 'Ornate',
    petType: 'beast',
    role: 'attacker',
    sprite: 'jaguar_stalker',
    element: 'physical',
    shopPriceGold: 3250,
    biome: 'north_america',
    tamableEnemyIds: ['jaguar_stalker', 'aztec_eagle_champion'],
    blockChancePct: 6,
    attackPowerPct: 80,
    auraBuff: { stat: 'atk', pct: 14 },
    statusOnHit: { id: 'bleeding', chance: 0.68 },
    lore: 'Obsidian-spotted temple panther whose silent pounce rends armor and triggers deep bleeds.',
  },
  {
    id: 'pet_t6_shadow_mastiff',
    name: 'Xibalba Shadow-Hound',
    tier: 6,
    rarity: 'Legendary',
    petType: 'ghost',
    role: 'debuffer',
    sprite: 'ghost_shadow_hound',
    element: 'curse',
    biome: 'north_america',
    tamableEnemyIds: ['wendigo_frost_hunger', 'aztec_eagle_champion', 'cahokia_falcon_warrior'],
    blockChancePct: 7,
    attackPowerPct: 50,
    auraBuff: { stat: 'crit', pct: 12 },
    enemyDebuff: { stat: 'def', pct: 26, turns: 3 },
    statusOnHit: { id: 'maimed', chance: 0.66 },
    lore: 'Spectral underworld hound crowned in cenote mist that shreds foe defenses and maims champions.',
  },

  // ===========================================================================
  // TIER 7 (Advanced, Ornate, Legendary, Legendary)
  // ===========================================================================
  {
    id: 'pet_t7_storm_bird',
    name: 'Impundulu Storm-Bird',
    tier: 7,
    rarity: 'Advanced',
    petType: 'elemental',
    role: 'attacker',
    sprite: 'impundulu_storm_bird',
    element: 'storm',
    shopPriceGold: 3400,
    biome: 'africa',
    tamableEnemyIds: ['impundulu_storm_bird', 'mali_savanna_lancer'],
    blockChancePct: 6,
    attackPowerPct: 82,
    auraBuff: { stat: 'spd', pct: 14 },
    statusOnHit: { id: 'stunned', chance: 0.32 },
    lore: 'Crackling thunder-raptor summoning lightning arcs from high savanna stormheads.',
  },
  {
    id: 'pet_t7_duat_jackal',
    name: 'Anubis Duat-Jackal',
    tier: 7,
    rarity: 'Ornate',
    petType: 'ghost',
    role: 'debuffer',
    sprite: 'anubis_duat_jackal',
    element: 'curse',
    shopPriceGold: 4400,
    biome: 'mediterranean',
    tamableEnemyIds: ['anubis_duat_jackal', 'gorgon_aegean_petrifier', 'minotaur_raider'],
    blockChancePct: 7,
    attackPowerPct: 50,
    auraBuff: { stat: 'mag', pct: 12 },
    enemyDebuff: { stat: 'atk', pct: 26, turns: 3 },
    statusOnHit: { id: 'cursed', chance: 0.76 },
    lore: 'Spectral weigher of souls that curses transgressors and weakens their strongest strikes.',
  },
  {
    id: 'pet_t7_eclipse_seraph',
    name: 'Eclipse Seraph Wisp',
    tier: 7,
    rarity: 'Legendary',
    petType: 'ghost',
    role: 'support',
    sprite: 'ghost_eclipse_seraph',
    element: 'astral',
    shopPriceGold: 5900,
    biome: 'mediterranean',
    tamableEnemyIds: ['anubis_duat_jackal', 'astral_naga', 'spartan_bronze_hoplite'],
    blockChancePct: 7,
    attackPowerPct: 28,
    auraBuff: { stat: 'mag', pct: 14 },
    tempBuff: { stat: 'mag', pct: 14, turns: 2 },
    wardPerTurnPct: 10,
    healPerTurnPct: 8,
    lore: 'Winged twilight spirit radiating continuous healing, minor Astral Ward, and gentle spell-blessings.',
  },
  {
    id: 'pet_t7_crowned_lion',
    name: 'Nubian Crowned Lion',
    tier: 7,
    rarity: 'Legendary',
    petType: 'beast',
    role: 'buffer',
    sprite: 'apedemak_boss',
    element: 'fire',
    biome: 'africa',
    tamableEnemyIds: ['kandake_royal_spear', 'zimbabwe_stone_guardian', 'songhai_sofa_shieldman'],
    blockChancePct: 8,
    attackPowerPct: 50,
    auraBuff: { stat: 'atk', pct: 22 },
    tempBuff: { stat: 'atk', pct: 24, turns: 3 },
    statusOnHit: { id: 'burning', chance: 0.55 },
    lore: 'Solar-maned guardian lion of Kushite temples whose roar ignites heroic ferocity.',
  },

  // ===========================================================================
  // TIER 8 (Ornate, Ornate, Legendary, Mythic)
  // ===========================================================================
  {
    id: 'pet_t8_terracotta_guard',
    name: 'Qin Terracotta Vanguard',
    tier: 8,
    rarity: 'Ornate',
    petType: 'construct',
    role: 'ward',
    sprite: 'terracotta_sentinel',
    element: 'earth',
    shopPriceGold: 5200,
    biome: 'asia',
    tamableEnemyIds: ['terracotta_sentinel', 'scythian_gilded_cataphract'],
    blockChancePct: 8,
    attackPowerPct: 32,
    auraBuff: { stat: 'def', pct: 20 },
    startWardPct: 38,
    wardPerTurnPct: 18,
    lore: 'Miniature lacquered clay general bound to defend its commander with imperial Ward.',
  },
  {
    id: 'pet_t8_astral_sovereign',
    name: 'Astral Sovereign Shade',
    tier: 8,
    rarity: 'Ornate',
    petType: 'ghost',
    role: 'buffer',
    sprite: 'ghost_astral_sovereign',
    element: 'astral',
    shopPriceGold: 6100,
    biome: 'mediterranean',
    tamableEnemyIds: ['talos_boss', 'astral_naga'],
    blockChancePct: 7,
    attackPowerPct: 50,
    auraBuff: { stat: 'def', pct: 18 },
    tempBuff: { stat: 'crit', pct: 22, turns: 3 },
    wardPerTurnPct: 8,
    lore: 'Crowned nether-monarch phantom bestowing unshakable resolve and piercing critical focus.',
  },
  {
    id: 'pet_t8_amaru_serpent',
    name: 'Amaru Cloud-Serpent',
    tier: 8,
    rarity: 'Legendary',
    petType: 'wyrm',
    role: 'debuffer',
    sprite: 'amaru_cloud_serpent',
    element: 'storm',
    shopPriceGold: 7800,
    biome: 'south_america',
    tamableEnemyIds: ['amaru_cloud_serpent', 'talos_boss', 'kshatriya_urumi_duelist'],
    blockChancePct: 8,
    attackPowerPct: 54,
    auraBuff: { stat: 'spd', pct: 16 },
    wardPerTurnPct: 8,
    enemyDebuff: { stat: 'spd', pct: 25, turns: 3 },
    statusOnHit: { id: 'drenched', chance: 0.72 },
    lore: 'Two-headed Andean sky-dragon slowing foes in hailstorms while weaving minor monsoon Ward.',
  },
  {
    id: 'pet_t8_garuda_solar',
    name: 'Garuda Sun-Raptor',
    tier: 8,
    rarity: 'Mythic',
    petType: 'celestial',
    role: 'attacker',
    sprite: 'garuda_solar_raptor',
    element: 'fire',
    biome: 'asia',
    tamableEnemyIds: ['garuda_solar_raptor', 'talos_boss', 'vedic_yaksha_monk'],
    blockChancePct: 8,
    attackPowerPct: 96,
    auraBuff: { stat: 'atk', pct: 20 },
    tempBuff: { stat: 'crit', pct: 18, turns: 3 },
    statusOnHit: { id: 'burning', chance: 0.78 },
    lore: 'Mythic golden eagle mount of celestial lore whose dive-strikes incinerate titans.',
  },

  // ===========================================================================
  // TIER 9 (Ornate, Legendary, Legendary, Mythic)
  // ===========================================================================
  {
    id: 'pet_t9_kitsune_spirit',
    name: 'Nine-Tail Kitsune Spirit',
    tier: 9,
    rarity: 'Ornate',
    petType: 'ghost',
    role: 'debuffer',
    sprite: 'kitsune_shrine_spirit',
    element: 'astral',
    shopPriceGold: 7600,
    biome: 'japan',
    tamableEnemyIds: ['kitsune_shrine_spirit', 'yamato_tengu_duelist'],
    blockChancePct: 7,
    attackPowerPct: 56,
    auraBuff: { stat: 'spd', pct: 16 },
    enemyDebuff: { stat: 'def', pct: 28, turns: 3 },
    statusOnHit: { id: 'cursed', chance: 0.78 },
    lore: 'Illusory shrine fox-ghost whose foxfire unravels enemy focus and armor.',
  },
  {
    id: 'pet_t9_jade_long',
    name: 'Jade Imperial Lung',
    tier: 9,
    rarity: 'Legendary',
    petType: 'wyrm',
    role: 'support',
    sprite: 'amaru_cloud_serpent',
    element: 'water',
    shopPriceGold: 9800,
    biome: 'asia',
    tamableEnemyIds: ['jade_long_dragon', 'apep_boss', 'sohei_naginata_monk'],
    blockChancePct: 8,
    attackPowerPct: 32,
    auraBuff: { stat: 'mag', pct: 16 },
    tempBuff: { stat: 'mag', pct: 16, turns: 3 },
    healPerTurnPct: 10,
    statusOnHit: { id: 'drenched', chance: 0.7 },
    lore: 'Celestial jade river dragon showering auspicious healing mists and gentle spell blessings.',
  },
  {
    id: 'pet_t9_valkyrie_echo',
    name: 'Asgard Shield-Valkyrie',
    tier: 9,
    rarity: 'Legendary',
    petType: 'celestial',
    role: 'ward',
    sprite: 'valkyrie_shieldmaiden',
    element: 'astral',
    shopPriceGold: 10200,
    biome: 'scandinavia',
    tamableEnemyIds: ['valkyrie_shieldmaiden', 'apep_boss', 'oni_iron_kanabo'],
    blockChancePct: 8,
    attackPowerPct: 34,
    auraBuff: { stat: 'def', pct: 22 },
    startWardPct: 42,
    wardPerTurnPct: 20,
    tempBuff: { stat: 'def', pct: 20, turns: 3 },
    lore: 'Radiant chooser of the slain who locks radiant Bifrost Ward ahead of lethal blows.',
  },
  {
    id: 'pet_t9_phantom_wyrm',
    name: 'Abyssal Phantom Wyrm',
    tier: 9,
    rarity: 'Mythic',
    petType: 'ghost',
    role: 'buffer',
    sprite: 'ghost_phantom_wyrm',
    element: 'astral',
    biome: 'japan',
    tamableEnemyIds: ['apep_boss', 'kitsune_shrine_spirit', 'oni_iron_kanabo'],
    blockChancePct: 8,
    attackPowerPct: 62,
    auraBuff: { stat: 'crit', pct: 24 },
    tempBuff: { stat: 'atk', pct: 26, turns: 3 },
    wardPerTurnPct: 10,
    statusOnHit: { id: 'cursed', chance: 0.75 },
    lore: 'Mythic spectral dragon amplifying critical fury and attack power (+50% for Shadowmancers).',
  },

  // ===========================================================================
  // TIER 10 (Ornate, Legendary, Legendary, Mythic)
  // ===========================================================================
  {
    id: 'pet_t10_dreamtime_dingo',
    name: 'Uluru Ochre Dingo',
    tier: 10,
    rarity: 'Ornate',
    petType: 'beast',
    role: 'attacker',
    sprite: 'uluru_dreamtime_dingo',
    element: 'earth',
    shopPriceGold: 11200,
    biome: 'australia',
    tamableEnemyIds: ['uluru_dreamtime_dingo', 'kalkadoon_boomerang_tracker'],
    blockChancePct: 7,
    attackPowerPct: 96,
    auraBuff: { stat: 'atk', pct: 20 },
    statusOnHit: { id: 'bleeding', chance: 0.8 },
    lore: 'Red-desert songline hound blessed by ochre sandstone to hunt apex titans.',
  },
  {
    id: 'pet_t10_wandjina_spirit',
    name: 'Wandjina Cloud-Ghost',
    tier: 10,
    rarity: 'Legendary',
    petType: 'ghost',
    role: 'ward',
    sprite: 'wandjina_spirit',
    element: 'water',
    shopPriceGold: 14500,
    biome: 'australia',
    tamableEnemyIds: ['wandjina_spirit', 'mimi_rock_art_shadow', 'yurlunggur_boss'],
    blockChancePct: 8,
    attackPowerPct: 36,
    auraBuff: { stat: 'def', pct: 24 },
    startWardPct: 46,
    wardPerTurnPct: 22,
    healPerTurnPct: 4,
    statusOnHit: { id: 'drenched', chance: 0.75 },
    lore: 'Ancient monsoon spirit of Kimberley rock-art summoning rain-charged Ward and subtle renewal.',
  },
  {
    id: 'pet_t10_thunderbird_elder',
    name: 'Pangaean Thunder-Drake',
    tier: 10,
    rarity: 'Legendary',
    petType: 'wyrm',
    role: 'debuffer',
    sprite: 'raid_minion_albion_drake',
    element: 'storm',
    shopPriceGold: 15200,
    biome: 'australia',
    tamableEnemyIds: ['billabong_bunyip', 'yowie_red_ridge_titan', 'yurlunggur_boss'],
    blockChancePct: 8,
    attackPowerPct: 60,
    auraBuff: { stat: 'spd', pct: 18 },
    enemyDebuff: { stat: 'def', pct: 32, turns: 3 },
    statusOnHit: { id: 'stunned', chance: 0.38 },
    lore: 'Primordial storm-drake shattering enemy armor with thunderclap wingbeats.',
  },
  {
    id: 'pet_t10_eclipse_sovereign_wraith',
    name: 'Astral Eclipse Sovereign',
    tier: 10,
    rarity: 'Mythic',
    petType: 'ghost',
    role: 'support',
    sprite: 'ghost_astral_sovereign',
    element: 'astral',
    biome: 'australia',
    tamableEnemyIds: ['yurlunggur_boss', 'mimi_rock_art_shadow', 'wandjina_spirit'],
    blockChancePct: 8,
    attackPowerPct: 38,
    auraBuff: { stat: 'crit', pct: 18 },
    tempBuff: { stat: 'mag', pct: 18, turns: 3 },
    startWardPct: 32,
    wardPerTurnPct: 16,
    healPerTurnPct: 11,
    enemyDebuff: { stat: 'atk', pct: 20, turns: 3 },
    statusOnHit: { id: 'cursed', chance: 0.82 },
    lore: 'Apex mythic spectral monarch sacrificing raw strike damage to sustain heroes with healing, Ward, and astral blessings (+50% for Shadowmancers).',
  },
  // ===========================================================================
  // SEASONAL LIVE EVENT COMPANION PETS
  // ===========================================================================
  {
    id: 'pet_midwinter_frost_fox_pup',
    name: 'Frost-Fox Pup',
    tier: 5,
    rarity: 'Ornate',
    petType: 'beast',
    role: 'ward',
    sprite: 'kitsune_shrine_spirit',
    element: 'water',
    biome: 'scandinavia',
    tamableEnemyIds: [],
    blockChancePct: 7,
    attackPowerPct: 52,
    startWardPct: 22,
    wardPerTurnPct: 11,
    auraBuff: { stat: 'spd', pct: 10 },
    statusOnHit: { id: 'slowed', chance: 0.55 },
    lore: 'Snow-white solstice kit from Midwinter: The Frostbound Sovereign. Trails beside you on the overworld, grants Frost Ward + Slow in combat, and confers a +10% Overworld Loot & Frost Shard find utility passive.',
  },
  {
    id: 'pet_seasonal_midwinter_fox',
    name: 'Boreal Frost-Kit',
    tier: 5,
    rarity: 'Ornate',
    petType: 'beast',
    role: 'ward',
    sprite: 'fenrir_boss',
    element: 'water',
    biome: 'scandinavia',
    tamableEnemyIds: [],
    blockChancePct: 7,
    attackPowerPct: 54,
    startWardPct: 24,
    wardPerTurnPct: 12,
    auraBuff: { stat: 'def', pct: 12 },
    statusOnHit: { id: 'slowed', chance: 0.55 },
    lore: 'Aurora-born frost cub earned during the Midwinter Solstice; wraps its champion in crystalline ward shields.',
  },
  {
    id: 'pet_seasonal_spring_sprite',
    name: 'Emerald Moss-Sprite',
    tier: 5,
    rarity: 'Ornate',
    petType: 'elemental',
    role: 'support',
    sprite: 'druidic_wicker_stalker',
    element: 'water',
    biome: 'uk',
    tamableEnemyIds: [],
    blockChancePct: 6,
    attackPowerPct: 44,
    healPerTurnPct: 9,
    auraBuff: { stat: 'spd', pct: 12 },
    statusOnHit: { id: 'venom', chance: 0.5 },
    lore: 'Playful vernal forest spirit earned during the Vernal Equinox Bloom; mends wounds with blossom dew.',
  },
  {
    id: 'pet_seasonal_midsummer_chick',
    name: 'Solar Phoenix Chick',
    tier: 5,
    rarity: 'Ornate',
    petType: 'celestial',
    role: 'attacker',
    sprite: 'impundulu_storm_bird',
    element: 'fire',
    biome: 'mediterranean',
    tamableEnemyIds: [],
    blockChancePct: 6,
    attackPowerPct: 74,
    auraBuff: { stat: 'crit', pct: 12 },
    tempBuff: { stat: 'atk', pct: 14, turns: 3 },
    statusOnHit: { id: 'burning', chance: 0.55 },
    lore: 'Radiant sun-fledgling earned during Midsummer Sunspire; dives with searing trails of golden flame.',
  },
  {
    id: 'pet_seasonal_harvest_wisp',
    name: 'Harvest Lantern Wisp',
    tier: 5,
    rarity: 'Ornate',
    petType: 'ghost',
    role: 'debuffer',
    sprite: 'ghost_lantern_wisp',
    element: 'astral',
    biome: 'eastern_europe',
    tamableEnemyIds: [],
    blockChancePct: 7,
    attackPowerPct: 56,
    enemyDebuff: { stat: 'def', pct: 24, turns: 3 },
    statusOnHit: { id: 'cursed', chance: 0.65 },
    lore: 'Crimson harvest lantern spirit earned during the Harvest Blood Eclipse (+50% synergy for Shadowmancers).',
  },
];

export const PET_BY_ID: Record<string, PetDefinition> = Object.fromEntries(
  PET_CATALOG.map((p) => [p.id, p])
);

export const PET_CUSTOM_NAME_MAX_LENGTH = 28;

export function sanitizePetCustomName(rawName: string): string {
  return rawName
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, PET_CUSTOM_NAME_MAX_LENGTH);
}

export function getPetDisplayName(
  pet: Pick<PetDefinition, 'id' | 'name'>,
  petCustomNames?: Record<string, string>
): string {
  const custom = petCustomNames?.[pet.id];
  if (!custom) return pet.name;
  const cleaned = sanitizePetCustomName(custom);
  return cleaned || pet.name;
}

export function getPetById(petId?: string | null): PetDefinition | undefined {
  if (!petId) return undefined;
  return PET_BY_ID[petId];
}

export function isSummonerArchetype(archetype?: ArchetypeId | null): boolean {
  return archetype === 'warden';
}

export function canHeroUsePets(
  heroOrArchetype: Pick<HeroBuildState, 'archetype'> | ArchetypeId | null | undefined
): boolean {
  const arch =
    typeof heroOrArchetype === 'string'
      ? heroOrArchetype
      : heroOrArchetype?.archetype;
  return !isSummonerArchetype(arch);
}

export function isShadowmancerGhostSynergy(
  pet: PetDefinition | undefined,
  archetype: ArchetypeId
): boolean {
  return archetype === 'shadowmancer' && pet?.petType === 'ghost';
}

export interface ComputedPetCombatValues {
  synergyActive: boolean;
  synergyMult: number;
  blockChancePct: number;
  attackPowerPct: number;
  estimatedHitDamage: number;
  auraBuff?: { stat: 'atk' | 'mag' | 'def' | 'spd' | 'crit'; pct: number };
  tempBuff?: { stat: 'atk' | 'mag' | 'def' | 'spd' | 'crit'; pct: number; turns: number };
  startWardAmount: number;
  wardPerTurnAmount: number;
  healPerTurnAmount: number;
  enemyDebuff?: { stat: 'atk' | 'mag' | 'def' | 'spd' | 'crit'; pct: number; turns: number };
}

/**
 * Pets adopt the hero's live base + temporary buffed stats (atk/mag, maxHp, maxWard),
 * have up to 8% block chance, and gain +50% potency on all effects when paired with
 * a Shadowmancer and a Ghost-type pet.
 */
export function computePetCombatValues(
  pet: PetDefinition,
  heroLiveStats: { atk: number; mag: number; maxHp: number },
  maxHeroWard: number,
  archetype: ArchetypeId
): ComputedPetCombatValues {
  const synergyActive = isShadowmancerGhostSynergy(pet, archetype);
  const synergyMult = synergyActive ? 1 + SHADOWMANCER_GHOST_PET_BUFF_PCT / 100 : 1;
  const blockChancePct = Math.min(
    PET_MAX_BLOCK_PCT,
    Math.max(0, Math.round(pet.blockChancePct * synergyMult))
  );
  const attackPowerPct = Math.round(pet.attackPowerPct * synergyMult);
  const offenseBasis = Math.max(heroLiveStats.atk, heroLiveStats.mag);
  const estimatedHitDamage = Math.max(4, Math.round(offenseBasis * (attackPowerPct / 100)));

  const auraBuff = pet.auraBuff
    ? {
        stat: pet.auraBuff.stat,
        pct: Math.round(pet.auraBuff.pct * synergyMult),
      }
    : undefined;

  const tempBuff = pet.tempBuff
    ? {
        stat: pet.tempBuff.stat,
        pct: Math.round(pet.tempBuff.pct * synergyMult),
        turns: pet.tempBuff.turns,
      }
    : undefined;

  const startWardAmount =
    maxHeroWard > 0 && pet.startWardPct
      ? Math.max(4, Math.round(maxHeroWard * (pet.startWardPct / 100) * synergyMult))
      : 0;

  const wardPerTurnAmount =
    maxHeroWard > 0 && pet.wardPerTurnPct
      ? Math.max(3, Math.round(maxHeroWard * (pet.wardPerTurnPct / 100) * synergyMult))
      : 0;

  const healPerTurnAmount = pet.healPerTurnPct
    ? Math.max(4, Math.round(heroLiveStats.maxHp * (pet.healPerTurnPct / 100) * synergyMult))
    : 0;

  const enemyDebuff = pet.enemyDebuff
    ? {
        stat: pet.enemyDebuff.stat,
        pct: Math.round(pet.enemyDebuff.pct * synergyMult),
        turns: pet.enemyDebuff.turns,
      }
    : undefined;

  return {
    synergyActive,
    synergyMult,
    blockChancePct,
    attackPowerPct,
    estimatedHitDamage,
    auraBuff,
    tempBuff,
    startWardAmount,
    wardPerTurnAmount,
    healPerTurnAmount,
    enemyDebuff,
  };
}

export function getShopPetsForCatalog(biomeId?: BiomeId): PetDefinition[] {
  const shoppable = PET_CATALOG.filter((p) => typeof p.shopPriceGold === 'number' && p.shopPriceGold > 0);
  if (!biomeId) return shoppable;
  return [...shoppable].sort((a, b) => {
    const aLocal = a.biome === biomeId ? 0 : 1;
    const bLocal = b.biome === biomeId ? 0 : 1;
    if (aLocal !== bLocal) return aLocal - bLocal;
    if (a.tier !== b.tier) return a.tier - b.tier;
    return (a.shopPriceGold ?? 0) - (b.shopPriceGold ?? 0);
  });
}

const RARITY_TAME_WEIGHT: Record<LootRarity, number> = {
  Basic: 40,
  Standard: 30,
  Advanced: 18,
  Ornate: 8,
  Legendary: 3.5,
  Mythic: 1.2,
};

export const ENEMY_PET_SPAWN_CHANCE_MOB = 0.35; // 35% chance for standard mobs to spawn with a pet
export const ENEMY_PET_SPAWN_CHANCE_BOSS = 0.5; // 50% chance for bosses to spawn with a pet
export const ENEMY_PET_SPAWN_CHANCE_RAID = 0.7; // 70% chance for raids to spawn with a pet

function pickWeightedPet(
  pool: PetDefinition[],
  weightFn?: (pet: PetDefinition) => number
): PetDefinition | null {
  if (pool.length === 0) return null;
  const getW = (pet: PetDefinition) =>
    weightFn ? weightFn(pet) : RARITY_TAME_WEIGHT[pet.rarity] ?? 10;
  const total = pool.reduce((sum, p) => sum + getW(p), 0);
  if (total <= 0) return pool[Math.floor(Math.random() * pool.length)];
  let roll = Math.random() * total;
  for (const pet of pool) {
    roll -= getW(pet);
    if (roll <= 0) return pet;
  }
  return pool[0];
}

/**
 * Randomly determines whether an enemy mob, boss, or raid spawns with a companion pet
 * and picks a random eligible pet from the catalog rather than locking to a fixed enemy pet.
 */
export function selectEnemyEncounterPet(
  enemy: Pick<EnemyTemplate, 'id' | 'biome' | 'tier'> & {
    summonerConfig?: EnemySummonerSpec;
    isSummoner?: boolean;
    isBoss?: boolean;
    isRaid?: boolean;
  }
): PetDefinition | null {
  if (PET_CATALOG.length === 0) return null;
  if (enemy.isSummoner || getEnemySummonerConfig(enemy)) {
    return null;
  }

  const spawnChance = enemy.isRaid
    ? ENEMY_PET_SPAWN_CHANCE_RAID
    : enemy.isBoss
      ? ENEMY_PET_SPAWN_CHANCE_BOSS
      : ENEMY_PET_SPAWN_CHANCE_MOB;

  if (Math.random() >= spawnChance) {
    return null;
  }

  const maxPetTier =
    enemy.isRaid || enemy.isBoss
      ? Math.min(10, enemy.tier + 2)
      : Math.max(2, Math.min(10, enemy.tier + 1));

  const wildCatalog = PET_CATALOG.filter(
    (p) => !p.id.startsWith('pet_seasonal_') && !p.id.startsWith('pet_midwinter_')
  );
  const tierEligiblePool = wildCatalog.filter((p) => p.tier <= maxPetTier);
  const pool = tierEligiblePool.length > 0 ? tierEligiblePool : wildCatalog;

  return pickWeightedPet(pool, (pet) => {
    const baseWeight = RARITY_TAME_WEIGHT[pet.rarity] ?? 10;
    const biomeBoost = pet.biome === enemy.biome ? 1.4 : 1;
    const highRarityBossBoost =
      (enemy.isRaid || enemy.isBoss) &&
      (pet.rarity === 'Ornate' || pet.rarity === 'Legendary' || pet.rarity === 'Mythic')
        ? 1.5
        : 1;
    return baseWeight * biomeBoost * highRarityBossBoost;
  });
}

/**
 * 0.5% chance to tame the enemy's companion pet once the owner is killed.
 */
export function rollPetTameFromEnemy(
  enemy: Pick<EnemyTemplate, 'id' | 'biome' | 'tier'> & {
    summonerConfig?: EnemySummonerSpec;
    isSummoner?: boolean;
  },
  ownedPetIds: string[] = [],
  encounterPet?: PetDefinition | null
): PetDefinition | null {
  if (enemy.isSummoner || getEnemySummonerConfig(enemy)) return null;
  if (Math.random() >= PET_TAME_CHANCE) return null;
  const owned = new Set(ownedPetIds);
  if (encounterPet) {
    return owned.has(encounterPet.id) ? null : encounterPet;
  }

  const unowned = PET_CATALOG.filter(
    (p) => !p.id.startsWith('pet_seasonal_') && !p.id.startsWith('pet_midwinter_') && !owned.has(p.id)
  );
  if (unowned.length === 0) return null;

  const biomeTierPool = unowned.filter(
    (p) => p.biome === enemy.biome && Math.abs(p.tier - enemy.tier) <= 2
  );
  if (biomeTierPool.length > 0) {
    return pickWeightedPet(biomeTierPool);
  }

  const tierPool = unowned.filter((p) => Math.abs(p.tier - enemy.tier) <= 1);
  return pickWeightedPet(tierPool.length > 0 ? tierPool : unowned);
}
