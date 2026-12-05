import type { ArchetypeId, SkillDefinition } from './classData';
import type { LocalForgeEndgameSave } from './forgeEndgameData';
import type { ClassAscensionId, DruidFormId, HeroBuildState } from '../types/game';

export interface ClassAscensionDef {
  id: ClassAscensionId;
  archetype: ArchetypeId;
  name: string;
  title: string;
  tagline: string;
  accentHex: string;
  secondaryHex: string;
  lore: string;
  bonusesSummary: string[];
  sacrificeSummary: string;
  statHighlights: string[];
}

export interface DruidFormDef {
  id: DruidFormId;
  name: string;
  shortName: string;
  accentHex: string;
  summary: string;
  statBadges: string[];
}

export const ASCENSION_RESPEC_COST = {
  reapedSouls: 60,
  astralDust: 8,
} as const;

export const DRUID_FORM_DEFS: Record<DruidFormId, DruidFormDef> = {
  bear: {
    id: 'bear',
    name: 'Ursa Tectonic Form',
    shortName: 'Bear',
    accentHex: '#D97706',
    summary: 'Fortified earthen behemoth: +55% DEF, +35% ATK, +35% Max Ward, and Stone-Thorn retaliation on hit.',
    statBadges: ['+55% DEF', '+35% ATK', '+35% Ward', 'Stone Thorns'],
  },
  dire_wolf: {
    id: 'dire_wolf',
    name: 'Fenrir Crimson Packform',
    shortName: 'Dire-Wolf',
    accentHex: '#EF4444',
    summary: 'Apex predator: +50% SPD, +28% Crit, +25% ATK, lethal Rend Bleed on strikes, and +45% vs bleeding foes.',
    statBadges: ['+50% SPD', '+28% Crit', '+25% ATK', 'Rend Bleed'],
  },
  storm_eagle: {
    id: 'storm_eagle',
    name: 'Aether Tempest Rocform',
    shortName: 'Storm-Eagle',
    accentHex: '#38BDF8',
    summary: 'Skyborne storm-caller: +35% Dodge, +30% SPD, +30% MAG, +40% Skill DMG, and crackling storm arcs.',
    statBadges: ['+35% Dodge', '+30% SPD', '+30% MAG', 'Storm Arc'],
  },
};

export const DRUID_FORM_ORDER: DruidFormId[] = ['bear', 'dire_wolf', 'storm_eagle'];

export const CLASS_ASCENSIONS: ClassAscensionDef[] = [
  // 1. WARDEN
  {
    id: 'warden_spirit',
    archetype: 'warden',
    name: 'Spirit Warden',
    title: 'Keeper of the Ancestral Grove',
    tagline: 'Bound to an eternal Spirit Companion that heals, strikes, and replenishes Ward.',
    accentHex: '#10B981',
    secondaryHex: '#22D3EE',
    lore: 'Walking between bark and starlight, the Spirit Warden binds an immortal stag-spirit of Albion directly to their pulse, commanding +1 pack bond and restoring living Ward with every rite.',
    bonusesSummary: [
      '+18% Max HP & ATK, +22% MAG, +35% Max Ward, and +1 Maximum Active Summon slot (up to 5 active companions)',
      'Summons an empowered Ancestral Spirit Stag that strikes alongside you every turn for 215% MAG',
      'Every Warden skill restores +22% Max Ward and heals +10% Max HP',
    ],
    sacrificeSummary: 'Trades personal shapeshifting savagery for guardian pack sustain.',
    statHighlights: ['+1 Max Summon', '+22% Ward / Skill', '215% Stag Follow'],
  },
  {
    id: 'warden_druid',
    archetype: 'warden',
    name: 'Druid Warden',
    title: 'Primal Apex Shapeshifter',
    tagline: 'Channel Bear, Dire-Wolf, or Storm-Eagle forms freely mid-battle.',
    accentHex: '#F59E0B',
    secondaryHex: '#38BDF8',
    lore: 'Severing external pack-bonds to reclaim primordial tooth and storm, the Druid Warden keeps every Warden rite as an internal Primal Aspect Surge and morphs freely mid-battle at zero turn cost.',
    bonusesSummary: [
      'Free Form-Shifting mid-combat between Humanoid, Bear (DEF/ATK/Thorns), Dire-Wolf (SPD/Crit/Bleed), and Storm-Eagle (Dodge/MAG/Storm)',
      'Retains all equipped Warden Summon & Pack skills — channeling them into Primal Aspect Surges (+60% Base DMG & Ward)',
      '+35% Max HP, +20% ATK/MAG, +30% Ward surge & primal form-shift roar on every shift',
    ],
    sacrificeSummary: 'Summon & Pack skills channel into personal Primal Aspect Surges (max active companions becomes 0).',
    statHighlights: ['Combat-Only Morphs', 'Primal Aspect Surges', '+35% Max HP'],
  },

  // 2. WARRIOR
  {
    id: 'warrior_dreadnought',
    archetype: 'warrior',
    name: 'Dreadnought Warrior',
    title: 'Unbreakable Bastion of Rome',
    tagline: 'Tower-shield juggernaut immune to Stun who converts Armor into crushing ATK.',
    accentHex: '#F59E0B',
    secondaryHex: '#94A3B8',
    lore: 'Tempered inside Tartarus siege-lines, the Dreadnought plants a golden-obsidian tower shield into the earth—converting fortification itself into overwhelming physical devastation.',
    bonusesSummary: [
      'Complete immunity to Stun in all combat arenas',
      'Adds 90% of total DEF directly to ATK while wielding a Shield',
      '+25% DEF & Max Ward and +35% Shield Defend counter-riposte damage',
    ],
    sacrificeSummary: 'Off-Hand slot is strictly locked to Shields; cannot dual-wield.',
    statHighlights: ['Stun Immune', '90% DEF -> ATK', 'Shield-Locked Off-Hand'],
  },
  {
    id: 'warrior_berserker',
    archetype: 'warrior',
    name: 'Berserker Warrior',
    title: 'Dual-Greatsword Blood Warlord',
    tagline: 'Dual-wield two-handed weapons and accelerate wildly as HP falls.',
    accentHex: '#EF4444',
    secondaryHex: '#F97316',
    lore: 'Shattering shields and discipline alike, the Berserker hefts colossal greatswords in each scarred fist, feeding on wounds to move like wildfire and cleave back life with every blow.',
    bonusesSummary: [
      'Dual-wields full Two-Handed Weapons in both Main & Off-Hand (75% off-hand / 85% with Sequencer)',
      'Missing HP grants up to +80% SPD and up to +30% Life-on-Hit',
      'Basic Strikes & Warrior Skills gain +25% damage per 25% missing HP',
    ],
    sacrificeSummary: 'Forbids Ward completely (0 Max Ward; no Ward spells or barriers), forbids Shields, & hides Defend / Guard stances.',
    statHighlights: ['Dual-Wield 2H Weapons', 'Up to +80% SPD', '0 Ward · No Shields'],
  },

  // 3. MAGE (OMNIMANCER)
  {
    id: 'mage_astral_omnimancer',
    archetype: 'mage',
    name: 'Astral Omnimancer',
    title: 'Cosmic Astrolabe Archmage',
    tagline: 'Weave 3 distinct elements to auto-detonate 150% Echo Surges and turn Mana into Ward.',
    accentHex: '#A855F7',
    secondaryHex: '#FBBF24',
    lore: 'Orbiting solar astrolabes align Fire, Frost, and Storm around the Astral Omnimancer, weaving pure resonance cascades that materialize spent Mana into crystalline celestial Ward.',
    bonusesSummary: [
      'Casting 3 distinct elements fills the Elemental Triad and auto-triggers a 150% Astral Echo Surge',
      'Every point of Mana spent generates +120% Astral Ward barrier',
      '+20% MAG & Max Mana; +25% Echo & Synergy damage',
    ],
    sacrificeSummary: 'Focuses strictly on ranged tri-element spellcasting over close-quarters agility.',
    statHighlights: ['3-Element Echo Triad', 'Mana -> 120% Ward', '+20% MAG / Mana'],
  },
  {
    id: 'mage_shadow_weaver',
    archetype: 'mage',
    name: 'Shadow-Weaver Omnimancer',
    title: 'Twilight Blink Spellblade',
    tagline: 'Fuse MAG and SPD into lethal rune-dagger strikes that replenish Ward on every dodge.',
    accentHex: '#6366F1',
    secondaryHex: '#2DD4BF',
    lore: 'Abandoning slow staves for twin rune-etched daggers, the Shadow-Weaver steps between blinks—carving targets with hybrid spell-steel and folding evaded blows into mana and ward.',
    bonusesSummary: [
      'Basic strikes & weapon attacks scale off MAG + 65% SPD',
      'Dodging any enemy attack restores +20% Max Ward and +20% Max Mana',
      '+22% SPD and +18% base Dodge chance with non-staff weapons',
    ],
    sacrificeSummary: 'Wielding Staves or Wands incurs a -15% total damage penalty.',
    statHighlights: ['MAG + 65% SPD Hits', 'Dodge -> +20% Ward/Mana', '-15% w/ Staff or Wand'],
  },

  // 4. ROGUE
  {
    id: 'rogue_nightblade',
    archetype: 'rogue',
    name: 'Nightblade Rogue',
    title: 'Phantom Venom Illusionist',
    tagline: 'Evade blows to spawn up to 3 Shadow Decoys that mirror strikes and detonate afflictions.',
    accentHex: '#8B5CF6',
    secondaryHex: '#84CC16',
    lore: 'Each sidestep leaves a breathing silhouette of dusk and toxin. Up to three Shadow Decoys mirror the Nightblade’s every lunge and burst in venomous shrapnel when struck.',
    bonusesSummary: [
      'Dodging spawns +1 Shadow Decoy (max 3); each Decoy mirrors attacks & Rogue skills for 28% damage',
      'Taking a direct hit sacrifices 1 Decoy to reduce damage by 30% and inflict Bleed + Venom',
      '+16% Dodge chance and +25% Poison/Bleed potency',
    ],
    sacrificeSummary: 'Relies on evasion & decoys rather than sustained direct parry.',
    statHighlights: ['Up to 3 Shadow Decoys', 'Mirror Strikes', 'Decoy Hit Mitigation'],
  },
  {
    id: 'rogue_crimson_duelist',
    archetype: 'rogue',
    name: 'Crimson Duelist Rogue',
    title: 'Scarlet Rose Rapier Virtuoso',
    tagline: 'High-parry fencing virtuoso turning excess Crit above 100% into guaranteed Double-Strikes.',
    accentHex: '#F43F5E',
    secondaryHex: '#FB7185',
    lore: 'Trading cloak-and-smoke for aristocratic steel in open daylight, the Crimson Duelist dances inside sword-reach—parrying steel on gilded edges and slicing twice whenever crit overflows.',
    bonusesSummary: [
      '+25% Parry chance against incoming attacks and +15% Crit per active Bleed stack (up to +45%)',
      'Critical Chance exceeding 100% triggers a guaranteed 75% Double-Strike lunge',
      '+25% ATK & Crit Damage across sword and rapier strikes',
    ],
    sacrificeSummary: 'Sacrifices all Stealth & Trap skills from the Rogue deck.',
    statHighlights: ['+25% Parry', 'Crit >100% Double-Strike', 'No Stealth / Traps'],
  },

  // 5. SHADOWMANCER
  {
    id: 'shadowmancer_necro_sovereign',
    archetype: 'shadowmancer',
    name: 'Necro-Sovereign Shadowmancer',
    title: 'Undying Phalanx Lich-Lord',
    tagline: 'Double your active undead legion and fuse an Abyssal Abomination inheriting your stats.',
    accentHex: '#14B8A6',
    secondaryHex: '#9333EA',
    lore: 'Crowned with Stygian bone, the Necro-Sovereign expands the grave-bound phalanx two-fold and weaves fallen wraiths into a towering Abyssal Abomination echoing its master’s own power.',
    bonusesSummary: [
      'Doubles Maximum Active Summon cap (up to 6 undead servitors)',
      'Summons & empowers the Abyssal Abomination inheriting 100% of your Max HP, ATK+MAG, and DEF',
      'Undead summons gain +40% power and siphon +5% HP to you per strike',
    ],
    sacrificeSummary: 'Channels power through undead cohorts rather than direct void obliteration.',
    statHighlights: ['2x Summon Cap', 'Stat-Linked Abomination', '+40% Summon Power'],
  },
  {
    id: 'shadowmancer_void_channeler',
    archetype: 'shadowmancer',
    name: 'Void-Channeler Shadowmancer',
    title: 'Singularity Abyss Oracle',
    tagline: 'Consume summon rites into +35% True Damage and detonating Hex Life-Siphons.',
    accentHex: '#7C3AED',
    secondaryHex: '#E879F9',
    lore: 'Collapsing every bound wraith inward into a silent black hole in the chest, the Void-Channeler casts pure armor-piercing abyssal sorcery that ruptures Cursed souls for life.',
    bonusesSummary: [
      '+35% bonus True Damage added to every attack and Shadowmancer spell',
      'Striking Cursed foes detonates a Hex Siphon restoring 12% Max HP & 15% Max Ward',
      '+25% MAG and +20% Curse / Abyssal Spell Crit Chance',
    ],
    sacrificeSummary: 'Sacrifices all Summon & Pact Sacrifice skills (max active summons becomes 0).',
    statHighlights: ['+35% True Damage', 'Curse Hex Siphon', '0 Summons Allowed'],
  },

  // 6. MONK
  {
    id: 'monk_eight_limb',
    archetype: 'monk',
    name: 'Eight-Limb Grandmaster Monk',
    title: 'Solar Avatar of Martial Mastery',
    tagline: 'Hold multiple martial stances at once and turn Meditate into an instant 1-turn hyper-burst.',
    accentHex: '#F59E0B',
    secondaryHex: '#FDE047',
    lore: 'Six radiant Ki arms blaze behind the Grandmaster’s shoulders, letting Tiger ferocity, Crane precision, and Turtle iron discipline coexist in a single unbroken hurricane of blows.',
    bonusesSummary: [
      'Shifting stances keeps up to 3 Monk Stances simultaneously active at full power',
      'Meditate triggers 1-turn Hyper-Burst: restores +100% HP/Ward/Chi, grants +3 Flow, & +60% next strike',
      '+25% ATK & SPD, +30% Martial Damage, & Spectral Palm Shockwaves (35% AoE Chi burst) on every attack',
    ],
    sacrificeSummary: 'Bound to close-range martial stances and Chi Flow expenditure.',
    statHighlights: ['Multi-Stance Active', '1T Hyper-Burst Meditate', 'Spectral Shockwaves'],
  },
  {
    id: 'monk_astral',
    archetype: 'monk',
    name: 'Astral Monk',
    title: 'Pure Celestial Ward Mystic',
    tagline:
      'Pure MAG cosmic caster who multiplies Max Ward 2.5×, boosts spells +45%, and ignores 100% DEF & all enemy resistances.',
    accentHex: '#38BDF8',
    secondaryHex: '#E0F2FE',
    lore: 'Rising inches above the shattered earth with hands clasped in starry serenity, the Astral Monk sheds physical striking entirely—folding massive celestial Ward and piercing all defenses and resistances cleanly.',
    bonusesSummary: [
      'All Monk abilities scale as pure MAG celestial spells (+45% Celestial DMG) and ignore 100% of enemy DEF & all resistances (elemental, barrier, & status)',
      '2.5× Total Max Ward (4.0× with Firmament Ward-Fold Ultra-Mythic) across combat & character sheet',
      '+35% MAG and +20% Ward regeneration at the end of every turn',
    ],
    sacrificeSummary: 'Removes Meditate & Unarmed physical attack bonus.',
    statHighlights: ['2.5x Total Ward', '+45% Celestial DMG', 'Ignore DEF & All Res'],
  },

  // 7. SWORD-DANCER
  {
    id: 'sword_dancer_master_ansei',
    archetype: 'sword_dancer',
    name: 'Master Ansei Sword-Dancer',
    title: 'Sovereign of Six Spirit Blades',
    tagline: 'Command up to 6 orbiting Spirit Blades that autonomously parry and reflect enemy blows.',
    accentHex: '#06B6D4',
    secondaryHex: '#FACC15',
    lore: 'Ansei mastery perfected: six luminous Shehai Spirit Blades circle the Master like silent satellites, intercepting enemy steel mid-swing and returning radiant retribution.',
    bonusesSummary: [
      'Maximum Spirit Blade cap raised to 6 orbiting blades (default 3 -> 6)',
      'Each orbiting Spirit Blade grants autonomous Parry chance and reflects up to 50% incoming hit damage',
      '+25% Sword-Form & Spirit Blade follow-up damage',
    ],
    sacrificeSummary: 'Centers on physical blade-dance counterplay rather than pure cosmic spellcasting.',
    statHighlights: ['6 Max Spirit Blades', 'Auto-Parry & 50% Reflect', '+25% Blade Damage'],
  },
  {
    id: 'sword_dancer_astral',
    archetype: 'sword_dancer',
    name: 'Astral Sword-Dancer',
    title: 'Starlight Shehai Arcanist',
    tagline: 'Transform all Sword-Forms into pure ranged Astral spells and unlock all Mage gear & Mythics.',
    accentHex: '#818CF8',
    secondaryHex: '#38BDF8',
    lore: 'Dissolving steel form into pure nebula light, the Astral Sword-Dancer projects every Shehai blade across the battlefield as a ranged arcane conduit empowered by boundless Mana and forbidden Mage relics.',
    bonusesSummary: [
      'Can equip all Mage gear, staves, orbs, armor, Mythics & Ultra-Mythics in addition to Sword-Dancer gear',
      'All Sword-Forms & Spirit Blade follow-ups deal ranged Astral spell damage scaling off MAG + current Mana',
      '+30% MAG & Max Mana; Spirit Blade detonations pierce 50% enemy resistance and gain +30% Crit Damage',
    ],
    sacrificeSummary: 'Shifts away from physical melee DEF/Parry scaling into ranged astral potency.',
    statHighlights: ['Equips Mage Gear', 'Ranged Astral Blades', '+30% MAG / Max Mana'],
  },

  // 8. BLOOD MAGE
  {
    id: 'blood_mage_crimson_lord',
    archetype: 'blood_mage',
    name: 'Crimson Lord Blood Mage',
    title: 'Immortal Ichor Sovereign',
    tagline: '45k+ Blood-Ward mitigates & converts hits into Bleed, over-extends on Bleed ticks, and detonates at 100% Charge.',
    accentHex: '#DC2626',
    secondaryHex: '#FDA4AF',
    lore: 'Floating above boiling ruby tides, the Crimson Lord banishes mortal apothecaries—anchoring a 45,000+ Blood-Ward that converts incoming blows into Bleed, over-extends from battlefield hemorrhage, and erupts at 100% Charge.',
    bonusesSummary: [
      'Blood-Ward starts at 45,000 base Ward and scales with Max HP & Ward stats/bonuses; acts as mitigation ward converting incoming attacks into Bleed damage',
      'Blood-Ward absorbs Bleed DoTs (player/ally, enemy, & converted Bleeds) to restore or over-extend beyond baseline capacity while charging Blood-Ward (0–100%)',
      'At 100% Charge: Blood-Ward detonates for 100,000 × (Bleed-tick turns before last cast/round start) True Blood DMG, resets Ward & Charge to 0, applies 1T Self-Stun & 2T Enemy Stun (both ignore stun immunity); low HP scales Spell Power & Crit DMG up to +100%',
    ],
    sacrificeSummary: 'Disables Health Potions completely in combat; 100% Blood-Ward Detonation inflicts a 1T Self-Stun (ignores stun immunity).',
    statHighlights: ['45k+ Blood-Ward', 'Bleed Over-Extension', '100k×T Detonation', 'Up to +100% Low-HP Power', 'No Health Potions'],
  },
  {
    id: 'blood_mage_reaver',
    archetype: 'blood_mage',
    name: 'Reaver Mage',
    title: 'Abyssal Scythe Executioner',
    tagline: 'Charge Reave from active Bleeds to unleash a 10000% Scythe execution bypassing Stun immunity.',
    accentHex: '#991B1B',
    secondaryHex: '#FB7185',
    lore: 'Trading every undead thrall for a colossal sanguine scythe, the Reaver drinks battlefield hemorrhage to fill the Reave Gauge—gambling down to 1 HP for an unstoppable execution.',
    bonusesSummary: [
      'Active Bleed effects on hero & foe charge the Reave Gauge (0–100%); Attack transforms into Reave',
      'At 100% Reave Charge: Reave strikes for 10000% damage (10,000+ base damage at ≤1% HP), Stuns even Stun-Immune bosses, and grants 1T Status Immunity (drops HP to 1)',
      '+30% Blood Skill damage and guaranteed Bleed application on Reave',
    ],
    sacrificeSummary: 'Sacrifices all Summon skills (max active summons becomes 0).',
    statHighlights: ['10000% Reave Execution', 'Bypasses Stun Immunity', '0 Summons Allowed'],
  },
];

export const ASCENSIONS_BY_ID: Record<ClassAscensionId, ClassAscensionDef> = CLASS_ASCENSIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ClassAscensionId, ClassAscensionDef>
);

export const ASCENSIONS_BY_ARCHETYPE: Record<ArchetypeId, [ClassAscensionDef, ClassAscensionDef]> = {
  warden: [ASCENSIONS_BY_ID.warden_spirit, ASCENSIONS_BY_ID.warden_druid],
  warrior: [ASCENSIONS_BY_ID.warrior_dreadnought, ASCENSIONS_BY_ID.warrior_berserker],
  mage: [ASCENSIONS_BY_ID.mage_astral_omnimancer, ASCENSIONS_BY_ID.mage_shadow_weaver],
  rogue: [ASCENSIONS_BY_ID.rogue_nightblade, ASCENSIONS_BY_ID.rogue_crimson_duelist],
  shadowmancer: [
    ASCENSIONS_BY_ID.shadowmancer_necro_sovereign,
    ASCENSIONS_BY_ID.shadowmancer_void_channeler,
  ],
  monk: [ASCENSIONS_BY_ID.monk_eight_limb, ASCENSIONS_BY_ID.monk_astral],
  sword_dancer: [ASCENSIONS_BY_ID.sword_dancer_master_ansei, ASCENSIONS_BY_ID.sword_dancer_astral],
  blood_mage: [ASCENSIONS_BY_ID.blood_mage_crimson_lord, ASCENSIONS_BY_ID.blood_mage_reaver],
};

export function getAscensionDef(id?: ClassAscensionId | null): ClassAscensionDef | null {
  if (!id) return null;
  return ASCENSIONS_BY_ID[id] ?? null;
}

export function getAscensionsForArchetype(archetype: ArchetypeId): [ClassAscensionDef, ClassAscensionDef] {
  return ASCENSIONS_BY_ARCHETYPE[archetype];
}

export function getEffectiveAscensionId(hero: Pick<HeroBuildState, 'archetype' | 'ascensionId' | 'classAscensions'>): ClassAscensionId | null {
  const fromMap = hero.classAscensions?.[hero.archetype];
  const candidate = fromMap ?? hero.ascensionId ?? null;
  if (!candidate) return null;
  const def = ASCENSIONS_BY_ID[candidate];
  return def && def.archetype === hero.archetype ? candidate : null;
}

export function isEndgameAscensionUnlocked(
  hero: Pick<
    HeroBuildState,
    | 'archetype'
    | 'tier'
    | 'unlockedSubClasses'
    | 'gauntletHighestFloor'
    | 'defeatedBossIds'
    | 'vanHelsingQuest'
    | 'paleBastionQuest'
    | 'ascensionId'
    | 'classAscensions'
  >,
  forgeEndgame?: LocalForgeEndgameSave | null,
  targetArchetype?: ArchetypeId
): boolean {
  const arch = targetArchetype ?? hero.archetype;
  const unlockedSubs = new Set(hero.unlockedSubClasses ?? []);
  if (arch === 'blood_mage') {
    const bmUnlocked = Boolean(hero.vanHelsingQuest?.completed) || unlockedSubs.has('blood_mage_7');
    if (!bmUnlocked) return false;
  }
  const hasPriorAscension =
    Boolean(hero.ascensionId) ||
    Object.values(hero.classAscensions ?? {}).some((v) => Boolean(v));
  if (hasPriorAscension) return true;

  const hasTier10 = hero.tier >= 10 || unlockedSubs.has(`${arch}_10`);
  const hasEndgameProgress =
    Boolean(forgeEndgame?.hadesDefeated) ||
    (hero.gauntletHighestFloor ?? 0) >= 20 ||
    (forgeEndgame?.reapedSouls ?? 0) >= 500 ||
    (hero.defeatedBossIds ?? []).some((id) => id.includes('hades') || id.includes('tartarus') || id.includes('rift'));
  const meetsTierRequirement = hasTier10 || (hero.tier >= 9 && hasEndgameProgress);
  if (!meetsTierRequirement) return false;

  // Unlocked through Death's Pale Bastion storyline (or Hades clear for existing saves)
  return Boolean(hero.paleBastionQuest?.ascensionTrialCompleted) || Boolean(forgeEndgame?.hadesDefeated);
}

export function isAscensionSacrificingSummons(ascId?: ClassAscensionId | null): boolean {
  return (
    ascId === 'warden_druid' ||
    ascId === 'shadowmancer_void_channeler' ||
    ascId === 'blood_mage_reaver'
  );
}

export function isSkillForbiddenByAscension(
  skill: Pick<
    SkillDefinition,
    | 'id'
    | 'name'
    | 'powerMultiplier'
    | 'summon'
    | 'pactSacrifice'
    | 'selfBuff'
    | 'wardDamageAbsorbPct'
    | 'wardGainPct'
    | 'wardOnIntScale'
  >,
  ascId?: ClassAscensionId | null
): { forbidden: boolean; reason?: string } {
  if (!ascId) return { forbidden: false };
  if (ascId === 'warden_druid') {
    // Druid Warden retains all Warden Summon & Pack rites and channels them into Primal Aspect Surges
    return { forbidden: false };
  }
  if (isAscensionSacrificingSummons(ascId) && (skill.summon || skill.pactSacrifice)) {
    return { forbidden: true, reason: '0 Summons (Path Pact)' };
  }
  if (ascId === 'warrior_berserker') {
    if (skill.selfBuff === 'ironwall') {
      return { forbidden: true, reason: 'Berserker forbids Shields & Guard' };
    }
    if (
      Boolean(skill.wardDamageAbsorbPct) ||
      (skill.selfBuff === 'eclipse_ward' && skill.powerMultiplier <= 0) ||
      ((skill.wardGainPct ?? 0) > 0 && skill.powerMultiplier <= 0) ||
      (Boolean(skill.wardOnIntScale) && skill.powerMultiplier <= 0)
    ) {
      return { forbidden: true, reason: 'Berserker forbids Ward Spells' };
    }
  }
  if (
    ascId === 'rogue_crimson_duelist' &&
    (skill.selfBuff === 'shadow_evade' || /stealth|trap|smoke/i.test(`${skill.id} ${skill.name}`))
  ) {
    return { forbidden: true, reason: 'Crimson Duelist forbids Stealth & Traps' };
  }
  return { forbidden: false };
}

export type AscensionSpriteKey =
  | 'asc_warden_spirit'
  | 'asc_warden_druid'
  | 'asc_warden_druid_bear'
  | 'asc_warden_druid_dire_wolf'
  | 'asc_warden_druid_storm_eagle'
  | 'asc_warrior_dreadnought'
  | 'asc_warrior_berserker'
  | 'asc_mage_astral_omnimancer'
  | 'asc_mage_shadow_weaver'
  | 'asc_rogue_nightblade'
  | 'asc_rogue_crimson_duelist'
  | 'asc_shadowmancer_necro_sovereign'
  | 'asc_shadowmancer_void_channeler'
  | 'asc_monk_eight_limb'
  | 'asc_monk_astral'
  | 'asc_sword_dancer_master_ansei'
  | 'asc_sword_dancer_astral'
  | 'asc_blood_mage_crimson_lord'
  | 'asc_blood_mage_reaver';

const ASC_KEY_MAP: Record<ClassAscensionId, AscensionSpriteKey> = {
  warden_spirit: 'asc_warden_spirit',
  warden_druid: 'asc_warden_druid',
  warrior_dreadnought: 'asc_warrior_dreadnought',
  warrior_berserker: 'asc_warrior_berserker',
  mage_astral_omnimancer: 'asc_mage_astral_omnimancer',
  mage_shadow_weaver: 'asc_mage_shadow_weaver',
  rogue_nightblade: 'asc_rogue_nightblade',
  rogue_crimson_duelist: 'asc_rogue_crimson_duelist',
  shadowmancer_necro_sovereign: 'asc_shadowmancer_necro_sovereign',
  shadowmancer_void_channeler: 'asc_shadowmancer_void_channeler',
  monk_eight_limb: 'asc_monk_eight_limb',
  monk_astral: 'asc_monk_astral',
  sword_dancer_master_ansei: 'asc_sword_dancer_master_ansei',
  sword_dancer_astral: 'asc_sword_dancer_astral',
  blood_mage_crimson_lord: 'asc_blood_mage_crimson_lord',
  blood_mage_reaver: 'asc_blood_mage_reaver',
};

export function getAscensionSpriteKey(
  ascensionId: ClassAscensionId,
  druidForm?: DruidFormId | null
): AscensionSpriteKey {
  if (ascensionId === 'warden_druid') {
    if (druidForm === 'bear') return 'asc_warden_druid_bear';
    if (druidForm === 'dire_wolf') return 'asc_warden_druid_dire_wolf';
    if (druidForm === 'storm_eagle') return 'asc_warden_druid_storm_eagle';
    return 'asc_warden_druid';
  }
  return ASC_KEY_MAP[ascensionId];
}

export function parseAscensionFromSpriteKey(
  key?: string | null
): { ascensionId: ClassAscensionId; druidForm?: DruidFormId } | null {
  if (!key || !key.startsWith('asc_')) return null;
  if (key === 'asc_warden_druid_bear') {
    return { ascensionId: 'warden_druid', druidForm: 'bear' };
  }
  if (key === 'asc_warden_druid_dire_wolf') {
    return { ascensionId: 'warden_druid', druidForm: 'dire_wolf' };
  }
  if (key === 'asc_warden_druid_storm_eagle') {
    return { ascensionId: 'warden_druid', druidForm: 'storm_eagle' };
  }
  for (const [ascId, ascKey] of Object.entries(ASC_KEY_MAP) as [ClassAscensionId, AscensionSpriteKey][]) {
    if (ascKey === key) {
      return { ascensionId: ascId };
    }
  }
  return null;
}

