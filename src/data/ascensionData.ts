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
    summary: 'Fortified earthen bastion: +35% DEF, +15% ATK, +25% Max Ward, and Stone-Thorn retaliation on hit (trades burst for mitigation).',
    statBadges: ['+35% DEF', '+15% ATK', '+25% Ward', 'Stone Thorns'],
  },
  dire_wolf: {
    id: 'dire_wolf',
    name: 'Fenrir Crimson Packform',
    shortName: 'Dire-Wolf',
    accentHex: '#EF4444',
    summary: 'Sustained predator: +25% SPD, +18% Crit, +18% ATK, reliable Rend Bleed on strikes, and +25% additive DMG vs Bleeding foes.',
    statBadges: ['+25% SPD', '+18% Crit', '+18% ATK', 'Rend Bleed'],
  },
  storm_eagle: {
    id: 'storm_eagle',
    name: 'Aether Tempest Rocform',
    shortName: 'Storm-Eagle',
    accentHex: '#38BDF8',
    summary: 'Skyborne storm-caller: +22% Dodge, +20% SPD, +20% MAG, +22% additive Skill DMG, and crackling storm arcs.',
    statBadges: ['+22% Dodge', '+20% SPD', '+20% MAG', 'Storm Arc'],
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
    tagline: 'Bound to an eternal Spirit Companion with batched Pack Volleys, RES-scaled Ward, and up to 5 active summons.',
    accentHex: '#10B981',
    secondaryHex: '#22D3EE',
    lore: 'Walking between bark and starlight, the Spirit Warden binds an immortal stag-spirit of Albion directly to their pulse, commanding +1 pack bond and synchronizing up to five companions into unified Pack Volleys.',
    bonusesSummary: [
      '+18% Max HP & ATK, +22% MAG, +25% Max Ward, and +1 Maximum Active Summon slot (up to 5 active companions)',
      'Batches companion basic attacks into a unified Pack Volley summary alongside the Ancestral Spirit Stag (165%–215% MAG follow-up)',
      'Every Warden skill restores +10% RES-scaled Max Ward and heals +5% Max HP (subject to Boss Suppression)',
    ],
    sacrificeSummary: 'Trades shapeshifting savagery for pack synergy; relies on active Guard/Ward timing vs Tank-Busters.',
    statHighlights: ['Up to 5 Summons', 'Batched Pack Volley', '165–215% Stag Follow'],
  },
  {
    id: 'warden_druid',
    archetype: 'warden',
    name: 'Druid Warden',
    title: 'Primal Apex Shapeshifter',
    tagline: 'Channel Bear, Dire-Wolf, or Storm-Eagle forms freely mid-battle and convert Summon rites into Primal Aspect Surges.',
    accentHex: '#F59E0B',
    secondaryHex: '#38BDF8',
    lore: 'Severing external pack-bonds to reclaim primordial tooth and storm, the Druid Warden converts every equipped Warden Summon & Pack skill into a Primal Aspect Surge and morphs freely mid-battle at zero turn cost.',
    bonusesSummary: [
      'Free Form-Shifting mid-combat between Humanoid, Bear (DEF/Ward/Thorns), Dire-Wolf (SPD/Crit/Bleed), and Storm-Eagle (Dodge/MAG/Storm)',
      'Equipped Warden Summon & Pack skills dynamically convert into Primal Aspect Surges (+25% additive DMG & Resistance-scaled Ward)',
      '+20% Max HP, +12% ATK/MAG, & primal form-shift Ward surge on shift',
    ],
    sacrificeSummary: 'Summon & Pack skills channel into personal Primal Aspect Surges (max active companions becomes 0).',
    statHighlights: ['Combat-Only Morphs', 'Primal Aspect Surges', 'RES-Scaled Ward'],
  },

  // 2. WARRIOR
  {
    id: 'warrior_dreadnought',
    archetype: 'warrior',
    name: 'Dreadnought Warrior',
    title: 'Unbreakable Bastion of Rome',
    tagline: 'Stun-immune tower-shield juggernaut scaling ATK from DEF and Ward strength from Shield Resistance.',
    accentHex: '#F59E0B',
    secondaryHex: '#94A3B8',
    lore: 'Tempered inside Tartarus siege-lines, the Dreadnought plants a golden-obsidian tower shield into the earth—converting fortification and arcane warding itself into relentless counter-force.',
    bonusesSummary: [
      'Complete immunity to Stun in all combat arenas; Shield-locked posture grants +20% Resistance and converts 25% of Shield Resistance into Ward strength',
      'Adds 55% of total DEF directly to ATK while wielding a Shield (110% with Ultra-Mythic)',
      '+22% DEF & Max Ward and +35% Shield Defend counter-riposte damage',
    ],
    sacrificeSummary: 'Off-Hand slot is strictly locked to Shields; trades immediate burst for defensive counter windows.',
    statHighlights: ['Stun Immune · +20% RES', '55% DEF -> ATK', '25% Shield RES -> Ward'],
  },
  {
    id: 'warrior_berserker',
    archetype: 'warrior',
    name: 'Berserker Warrior',
    title: 'Dual-Greatsword Blood Warlord',
    tagline: 'Dual-wield two-handed weapons with Blood-Grit Mitigation (up to +20% DR) and missing-HP ramp — zero Ward.',
    accentHex: '#EF4444',
    secondaryHex: '#F97316',
    lore: 'Shattering shields and discipline alike, the Berserker hefts colossal greatswords in each scarred fist, enduring boss Ultimates through Blood-Grit tenacity and cleaving back life with every blow.',
    bonusesSummary: [
      'Dual-wields full Two-Handed Weapons in both Main & Off-Hand (75% off-hand / 85% with Sequencer)',
      'Blood-Grit Mitigation grants up to +20% Damage Reduction scaling with missing HP (inside the 65% passive DR cap) for 0-Ward Ultimate survival',
      'Missing HP grants up to +45% SPD, +45% additive Strike/Skill DMG, and up to +14% Life-on-Hit (affected by Boss Suppression)',
    ],
    sacrificeSummary: '0 Max Ward, no Shields/Guard stances, and Bloodlust Exposure (+15% incoming DMG) below 40% HP.',
    statHighlights: ['Dual-Wield 2H Weapons', 'Blood-Grit +20% DR', '0 Ward · Life-on-Hit'],
  },

  // 3. MAGE (OMNIMANCER)
  {
    id: 'mage_astral_omnimancer',
    archetype: 'mage',
    name: 'Astral Omnimancer',
    title: 'Cosmic Astrolabe Archmage',
    tagline: 'Weave 3 slotted elements (1/3–3/3) to auto-detonate 150% Echo Surges and turn Mana into Ward.',
    accentHex: '#A855F7',
    secondaryHex: '#FBBF24',
    lore: 'Orbiting solar astrolabes align Fire, Frost, and Storm around the Astral Omnimancer, weaving pure resonance cascades that materialize spent Mana into crystalline celestial Ward.',
    bonusesSummary: [
      'Casting 3 elements fills the HUD Elemental Triad (1/3–3/3) and auto-triggers a 150% Astral Echo Surge (+20% vs debuffed foes)',
      'Every point of Mana spent generates +45% Resistance-scaled Astral Ward barrier (subject to Boss Suppression)',
      '+20% MAG & Max Mana; +20% Echo & Synergy damage',
    ],
    sacrificeSummary: 'Casting the 3rd Triad element without an active Ward Spell triggers 1T Arcane Overheat (+20% DMG taken).',
    statHighlights: ['3-Element Echo Triad', 'Mana -> 45% Ward', 'Overheat Warning'],
  },
  {
    id: 'mage_shadow_weaver',
    archetype: 'mage',
    name: 'Shadow-Weaver Omnimancer',
    title: 'Twilight Blink Spellblade',
    tagline: 'Fuse MAG and SPD into lethal sword/dagger spell-steel; avoids Staves and 1-Handed Wands.',
    accentHex: '#6366F1',
    secondaryHex: '#2DD4BF',
    lore: 'Abandoning both slow staves and 1-handed wands for rune-etched blades, off-hand orbs, or Mythic hybrid weapons (≤80% cap), the Shadow-Weaver folds evaded blows into mana and ward.',
    bonusesSummary: [
      'Basic strikes & weapon attacks scale off MAG + 65% SPD (best paired with Swords/Daggers + Focus/Orb or Mythic hybrids ≤80% cap)',
      'Dodging an enemy attack restores +10% Max Ward and +12% Max Mana (subject to Boss Suppression)',
      '+22% SPD and +18% base Dodge chance with non-staff/non-wand weapons',
    ],
    sacrificeSummary: 'Wielding Staves or 1-Handed Wands incurs a -15% total damage penalty; Telegraphed Tank-Busters cannot be passively dodged.',
    statHighlights: ['MAG + 65% SPD Hits', 'Dodge -> +10% Ward/12% MP', '-15% w/ Staff or 1H Wand'],
  },

  // 4. ROGUE
  {
    id: 'rogue_nightblade',
    archetype: 'rogue',
    name: 'Nightblade Rogue',
    title: 'Phantom Venom Illusionist',
    tagline: 'Spawn up to 3 Shadow Decoys whose detonations grant +20% Armor Penetration to Bleed & Venom DoTs.',
    accentHex: '#8B5CF6',
    secondaryHex: '#84CC16',
    lore: 'Each sidestep leaves a breathing silhouette of dusk and toxin. Up to three Shadow Decoys mirror every lunge and shatter enemy armor when detonated so non-critting DoTs bite deep into T10 bosses.',
    bonusesSummary: [
      'Dodging spawns +1 Shadow Decoy (max 3); each Decoy mirrors attacks & Rogue skills for 28% damage',
      'Sacrificing a Decoy reduces hit damage by 22%, inflicts Bleed + Venom, and grants +20% Armor Penetration on Bleed/Venom ticks',
      '+16% Dodge chance and +25% Poison/Bleed potency',
    ],
    sacrificeSummary: 'Relies on evasion & decoys rather than sustained direct parry; must Guard Telegraphed Tank-Busters.',
    statHighlights: ['Up to 3 Shadow Decoys', '+20% DoT Armor Pen', '22% Decoy Mitigation'],
  },
  {
    id: 'rogue_crimson_duelist',
    archetype: 'rogue',
    name: 'Crimson Duelist Rogue',
    title: 'Scarlet Rose Rapier Virtuoso',
    tagline: 'Uncapped Bleed-stacking Crit scaling smoothly pushes past 100% to fire guaranteed 75% Double-Strikes.',
    accentHex: '#F43F5E',
    secondaryHex: '#FB7185',
    lore: 'Trading cloak-and-smoke for aristocratic steel in open daylight, the Crimson Duelist parries steel on gilded edges and lets Bleed-stacked Crit overflow smoothly past 100% into lethal Double-Strike lunges.',
    bonusesSummary: [
      '+18% Parry chance against incoming attacks (Tank-Busters pierce parry for 40% reduction) and +15% Crit per active Bleed stack (up to +45%)',
      'Uncapped Critical Chance scaling past 100% triggers a guaranteed 75% Double-Strike lunge',
      '+25% ATK & +20% Crit Damage across sword and rapier strikes',
    ],
    sacrificeSummary: 'Sacrifices all Stealth & Trap skills from the Rogue deck.',
    statHighlights: ['+18% Parry', 'Crit >100% Double-Strike', 'No Stealth / Traps'],
  },

  // 5. SHADOWMANCER
  {
    id: 'shadowmancer_necro_sovereign',
    archetype: 'shadowmancer',
    name: 'Necro-Sovereign Shadowmancer',
    title: 'Undying Phalanx Lich-Lord',
    tagline: 'Command up to 6 undead servitors with Soul-Link Guard (25% damage split) and an Abyssal Abomination.',
    accentHex: '#14B8A6',
    secondaryHex: '#9333EA',
    lore: 'Crowned with Stygian bone, the Necro-Sovereign expands the grave-bound phalanx to six servitors, splitting incoming harm across the legion via Soul-Link Guard while an Abyssal Abomination echoes its master.',
    bonusesSummary: [
      'Doubles Maximum Active Summon cap (up to 6 undead servitors) and activates Soul-Link Guard, splitting up to 25% of incoming damage across active servitors',
      'Summons & empowers the Abyssal Abomination inheriting 100% of your Max HP, ATK+MAG, and DEF',
      'Undead summons gain +40% power and siphon +2% HP per strike (capped at 10% HP/turn, affected by Boss Suppression)',
    ],
    sacrificeSummary: 'Channels power through undead cohorts rather than direct void obliteration.',
    statHighlights: ['Up to 6 Undead', 'Soul-Link 25% Split', 'Stat-Linked Abomination'],
  },
  {
    id: 'shadowmancer_void_channeler',
    archetype: 'shadowmancer',
    name: 'Void-Channeler Shadowmancer',
    title: 'Singularity Abyss Oracle',
    tagline: 'Pure Curse-scaling True Damage and Hex Life-Siphons with non-lethal 4% HP Void Recoil (1 HP floor).',
    accentHex: '#7C3AED',
    secondaryHex: '#E879F9',
    lore: 'Collapsing every bound wraith inward into a silent black hole in the chest, the Void-Channeler casts pure armor-piercing abyssal sorcery that ruptures Cursed souls while clamping recoil safely at 1 HP.',
    bonusesSummary: [
      '+18% baseline True Damage (+35% True Damage vs Cursed or Armor-Broken foes)',
      'Striking Cursed foes detonates a Hex Siphon restoring +5% Max HP & +7% Max Ward (subject to Boss Suppression)',
      '+25% MAG and +20% Curse / Abyssal Spell Crit Chance',
    ],
    sacrificeSummary: '0 Summons allowed; every Void-Channeler spell costs 4% Max HP Void Recoil (clamped at 1 HP minimum).',
    statHighlights: ['+18–35% True DMG', '4% Recoil (1 HP Floor)', '0 Summons Allowed'],
  },

  // 6. MONK
  {
    id: 'monk_eight_limb',
    archetype: 'monk',
    name: 'Eight-Limb Grandmaster Monk',
    title: 'Solar Avatar of Martial Mastery',
    tagline: 'Hold Tiger, Crane, and Turtle stances simultaneously (60% combined) and time 3T Hyper-Burst Meditate.',
    accentHex: '#F59E0B',
    secondaryHex: '#FDE047',
    lore: 'Six radiant Ki arms blaze behind the Grandmaster’s shoulders, tracking live Tiger/Crane/Turtle stance pips and Hyper-Burst Meditate windows directly on the combat bar.',
    bonusesSummary: [
      'Shifting stances keeps up to 3 Monk Stances (Tiger / Crane / Turtle) simultaneously active at 60% combined potency with live HUD stance pips',
      'Meditate Hyper-Burst (3T CD tracked on HUD): restores +40% HP/Ward & +60% Chi, grants +3 Flow & +35% additive next strike',
      '+15% ATK & SPD, +18% additive Martial Damage, & Spectral Palm Shockwaves (30% AoE Chi burst) on attack',
    ],
    sacrificeSummary: 'Hyper-Burst Meditate has a 3-turn cooldown and leaves you Exposed (+20% DMG taken, 1T) after unleashing the burst.',
    statHighlights: ['3 Stances @ 60%', '3T CD Hyper-Burst HUD', 'Post-Burst Exposure'],
  },
  {
    id: 'monk_astral',
    archetype: 'monk',
    name: 'Astral Monk',
    title: 'Pure Celestial Ward Mystic',
    tagline: 'Pure MAG Celestial mystic with Resistance-scaled Ward/Heal, +45% Max Ward, and 50% DEF & RES pierce.',
    accentHex: '#38BDF8',
    secondaryHex: '#E0F2FE',
    lore: 'Rising inches above the shattered earth with hands clasped in starry serenity, the Astral Monk amplifies every Ward and Heal with Resistance while piercing half of enemy defense and resistances.',
    bonusesSummary: [
      'All Monk abilities scale as pure MAG celestial spells (+10% baseline, +22% vs Debuffed foes), piercing 50% DEF & 50% resistances',
      'All Astral Monk Ward & Heal abilities scale with Resistance; +45% Additive Max Ward (+85% with Firmament Ward-Fold Ultra-Mythic)',
      '+22% MAG and +6% RES-amplified Ward regeneration per turn (affected by Boss Suppression; passive DR hard-capped at 65%)',
    ],
    sacrificeSummary: 'Removes Meditate & Unarmed physical bonus; must actively cast Ward Spells / Guard to survive boss Tank-Busters.',
    statHighlights: ['RES-Scaled Ward & Heal', '50% DEF & RES Pierce', '+45% Max Ward'],
  },

  // 7. SWORD-DANCER
  {
    id: 'sword_dancer_master_ansei',
    archetype: 'sword_dancer',
    name: 'Master Ansei Sword-Dancer',
    title: 'Sovereign of Six Spirit Blades',
    tagline: 'Command 6 orbiting Spirit Blades that auto-parry and scale Atom Split from 4.2× up to 5.4×.',
    accentHex: '#06B6D4',
    secondaryHex: '#FACC15',
    lore: 'Ansei mastery perfected: six luminous Shehai Spirit Blades circle the Master like silent satellites, intercepting enemy steel mid-swing and converging into a 6-blade Atom Split.',
    bonusesSummary: [
      'Maximum Spirit Blade cap raised to 6 orbiting blades (default 3 -> 6); Atom Split scales across up to 6 blades (4.2× at 3 blades up to 5.4× at 6 blades)',
      'Orbiting blades grant 4% DR each (max 36% inside 65% cap) and up to 28% autonomous Parry chance & 30% reflect (55% Ultra)',
      '+25% Sword-Form & Spirit Blade follow-up damage',
    ],
    sacrificeSummary: 'Passive blade parry cannot fully negate Telegraphed Tank-Busters; demands active Guard or Blade Shield timing.',
    statHighlights: ['6 Blades · 5.4× Atom Split', 'Up to 28% Auto-Parry', '+25% Blade Damage'],
  },
  {
    id: 'sword_dancer_astral',
    archetype: 'sword_dancer',
    name: 'Astral Sword-Dancer',
    title: 'Starlight Shehai Arcanist',
    tagline: 'Transform all Sword-Forms into ranged Astral spells and unlock 1H Wands, Staves, Orbs & Omnimancer gear.',
    accentHex: '#818CF8',
    secondaryHex: '#38BDF8',
    lore: 'Dissolving steel form into pure nebula light, the Astral Sword-Dancer projects Shehai blades through 1-Handed Wands, Staves, Orbs, and forbidden Omnimancer relics empowered by boundless Mana.',
    bonusesSummary: [
      'Can equip all 1-Handed Wands, Staves, Orbs, Omnimancer armour, Mythics & Ultra-Mythics in addition to Sword-Dancer gear',
      'All Sword-Forms & Spirit Blade follow-ups deal ranged Astral spell damage scaling off MAG + current Mana',
      '+30% MAG & Max Mana; Spirit Blade detonations pierce 50% enemy resistance and gain +25% Crit Damage',
    ],
    sacrificeSummary: 'Shifts away from physical melee DEF/Parry scaling into ranged astral potency.',
    statHighlights: ['1H Wands & Omni Gear', 'Ranged Astral Blades', '+30% MAG / Max Mana'],
  },

  // 8. BLOOD MAGE
  {
    id: 'blood_mage_crimson_lord',
    archetype: 'blood_mage',
    name: 'Crimson Lord Blood Mage',
    title: 'Immortal Ichor Sovereign',
    tagline: 'Resistance-amplified Blood-Ward absorbs Bleed ticks to over-extend and detonates at 100% Charge.',
    accentHex: '#DC2626',
    secondaryHex: '#FDA4AF',
    lore: 'Floating above boiling ruby tides, the Crimson Lord banishes mortal apothecaries—anchoring a Max HP & Resistance-amplified Blood-Ward that converts hits into Bleed, over-extends on hemorrhage, and erupts at 100% Charge.',
    bonusesSummary: [
      'Blood-Ward scales with Max HP (+55% HP base) & converts up to 45% of incoming hits into Bleed (inside the 65% passive DR cap)',
      'Resistance amplifies Blood-Ward regeneration and Bleed-absorption overheal conversion (20–30% base × RES multiplier, subject to Boss Suppression)',
      'At 100% Charge: Detonates for (220% MAG + 85% Blood-Ward) × Bleed-Turn Ramp (up to 2.5×) True Blood DMG, resets Ward & Charge, inflicts 1T Self-Stun + Exposed (+20% DMG taken)',
    ],
    sacrificeSummary: 'Disables Health Potions; 100% Detonation leaves a vulnerable 1T Self-Stun + Exposed recovery window.',
    statHighlights: ['RES-Amplified Blood-Ward', '45% Mit -> Bleed', 'No Health Potions'],
  },
  {
    id: 'blood_mage_reaver',
    archetype: 'blood_mage',
    name: 'Reaver Mage',
    title: 'Abyssal Scythe Executioner',
    tagline: 'Charge 100% Reave from Bleeds for a True Blood execution with a clear 1 HP Immunity Shield (1T Status Immunity).',
    accentHex: '#991B1B',
    secondaryHex: '#FB7185',
    lore: 'Trading every undead thrall for a colossal sanguine scythe, the Reaver drinks battlefield hemorrhage to fill the Reave Gauge—gambling down to 1 HP protected by a luminous 1 HP Immunity Shield.',
    bonusesSummary: [
      'Active Bleed effects on hero & foe charge the Reave Gauge (0–100%); Attack transforms into Reave',
      'At 100% Reave Charge: Strikes for +180% additive True Blood Damage (2.8× total), Staggers target (subject to Raid Stun DR), drops HP to 1, and raises a clear 1 HP Immunity Shield (1T Status Immunity)',
      '+22% additive Blood Skill damage (+65% at ≤1% HP) and guaranteed Bleed application on Reave',
    ],
    sacrificeSummary: 'Sacrifices all Summon skills (max active summons becomes 0) and risks a 1 HP recoil window.',
    statHighlights: ['+180% Reave Execution', '1 HP Immunity Shield', '0 Summons Allowed'],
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

