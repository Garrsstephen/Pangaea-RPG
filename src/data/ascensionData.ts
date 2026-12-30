import type { ArchetypeId, SkillDefinition } from './classData';
import type { LocalForgeEndgameSave } from './forgeEndgameData';
import type { ClassAscensionId, DruidFormId, HeroBuildState } from '../types/game';

export const ASCENSION_UNLOCK_LEVEL = 250;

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
    summary:
      'Fortified earthen bastion: +35% DEF, +15% ATK, +25% Max Ward, and Stone-Thorn retaliation on hit.',
    statBadges: ['+35% DEF', '+15% ATK', '+25% Ward', 'Stone Thorns'],
  },
  dire_wolf: {
    id: 'dire_wolf',
    name: 'Fenrir Crimson Packform',
    shortName: 'Dire-Wolf',
    accentHex: '#EF4444',
    summary:
      'Sustained predator: +25% SPD, +18% Crit, +18% ATK, reliable Rend Bleed on strikes, and +25% additive DMG vs Bleeding foes.',
    statBadges: ['+25% SPD', '+18% Crit', '+18% ATK', 'Rend Bleed'],
  },
  storm_eagle: {
    id: 'storm_eagle',
    name: 'Aether Tempest Rocform',
    shortName: 'Storm-Eagle',
    accentHex: '#38BDF8',
    summary:
      'Skyborne storm-caller: +22% Dodge, +20% SPD, +20% MAG, +22% additive Skill DMG, and crackling storm arcs.',
    statBadges: ['+22% Dodge', '+20% SPD', '+20% MAG', 'Storm Arc'],
  },
};

export const DRUID_FORM_ORDER: DruidFormId[] = ['bear', 'dire_wolf', 'storm_eagle'];

export const CLASS_ASCENSIONS: ClassAscensionDef[] = [
  {
    id: 'exorcist_grace',
    archetype: 'exorcist',
    name: 'Vessel of Grace',
    title: 'God / Celestial Absolution',
    tagline:
      '4 Grace Sigils · Zero HP cost · Mutates Covenant Bargain & Rite of Banishment into Judicator’s Vow & Decree of Absolution.',
    accentHex: '#FDE047',
    secondaryHex: '#38BDF8',
    lore: 'Kneeling before the Pale Altar of Absolution, the Exorcist binds luminous choir-seals to their trench-coat reliquaries—converting Curses and Pact Marks into near-impervious Sanctified Wards while shattering Undead & Fiend resistances.',
    bonusesSummary: [
      'Raises Sigil Cap to 4 Grace Sigils with strictly 0 HP-cost mechanics across the entire kit',
      'Judicator’s Vow (Slot 8): +2 Grace Sigils, cleanses 1 debuff, converts Pact Mark into +20% RES-scaled Sanctified Ward (+15% RES vs Anathema targets)',
      'Decree of Absolution (Slot 9): Consumes 1–4 Grace Sigils for MAG+RES smite ignoring 100% RES on Undead/Fiends/Summons, clears 2 buffs, refunds 1 Sigil on kill/Cursed, Staggers at 4 Sigils',
    ],
    sacrificeSummary:
      'Trades Damnation’s high-crit Hellbrand burst ceiling for impervious RES Ward sustain and purification tempo.',
    statHighlights: ['4 Grace Sigils', '100% RES Ignore (Unholy)', '0 HP Cost · Sanctified Ward'],
  },
  {
    id: 'exorcist_damnation',
    archetype: 'exorcist',
    name: 'Vessel of Damnation',
    title: 'Devil / Infernal Pact',
    tagline:
      '5 Infernal Sigils · Zero HP cost · Mutates Covenant Bargain & Rite of Banishment into Infernal Tithe & Condemnation Engine.',
    accentHex: '#F97316',
    secondaryHex: '#EF4444',
    lore: 'Signing an infernal counter-contract in smoldering brimstone, the Exorcist surrenders passive ward regeneration to wield a crown of embers—extending every Hex and Burn to fuel 5-Sigil Condemnation Engine executions.',
    bonusesSummary: [
      'Raises Sigil Cap to 5 Infernal Sigils with strictly 0 HP-cost mechanics across the entire kit',
      'Infernal Tithe (Slot 8): +3 Infernal Sigils, +40% Fire/Curse DMG (2T), applies Hellbrand (+20% threat & debuff susceptibility, 0 HP drain), and extends Hexed/Cursed/Burning by +1T',
      'Condemnation Engine (Slot 9): Consumes 1–5 Infernal Sigils (+12% Crit DMG/Sigil), detonates Cursed & Burning debuffs, and pierces 75% RES + Stagger (1T) + Vulnerable (2T) at 5 Sigils',
    ],
    sacrificeSummary:
      'Surrenders passive Ward restoration and takes on Hellbrand threat & debuff vulnerability for explosive execution nukes.',
    statHighlights: ['5 Infernal Sigils', '+12% Crit DMG/Sigil', '75% RES Pierce + Stagger'],
  },
  // 1. WARDEN
  {
    id: 'warden_spirit',
    archetype: 'warden',
    name: 'Spirit Warden',
    title: 'Channeler of Ancestral Spirits',
    tagline:
      'Non-summoner offensive spirit spellcaster (0 persistent pets) with Spirit Resonance, Grove Aura & Briar Counter.',
    accentHex: '#10B981',
    secondaryHex: '#22D3EE',
    lore: 'Instead of binding persistent pets, the Spirit Warden channels ancestral animal spirits directly into high-impact offensive Physical-scaling spirit spells (ATK + DEF + SPD) backed by Grove regeneration and Briar thorns.',
    bonusesSummary: [
      'Non-summoner offensive spirit caster (0 persistent pets): channels ancestral spirits as direct Physical-scaling spells (ATK + DEF + SPD)',
      'Spirit Resonance grants +35% spell damage, 50% armor pierce, and guaranteed status procs on spirit spells',
      'Grove Aura restores +8% Max Ward & +4% Max HP/turn, and Guarding triggers Briar Counter thorns with Maimed/Slowed',
    ],
    sacrificeSummary:
      '0 persistent summons (replaces pet summoning with offensive spirit spells & Grove/Briar sustain).',
    statHighlights: ['0 Pets · Spirit Spells', '+35% DMG · 50% Pierce', 'Grove Aura & Briars'],
  },
  {
    id: 'warden_druid',
    archetype: 'warden',
    name: 'Druid Warden',
    title: 'Primal Apex Shapeshifter',
    tagline:
      'Turn-using Bear, Dire-Wolf, and Storm-Eagle morphs that stun on shift and swap into dedicated 3-skill kits.',
    accentHex: '#F59E0B',
    secondaryHex: '#38BDF8',
    lore: 'Severing external pack-bonds to reclaim primordial tooth and storm, the Druid Warden converts Warden spirit/pack rites into Primal Aspect Surges, shifts into feared beast forms with bespoke 3-skill toolkits, and commands Humanoid mastery between shifts.',
    bonusesSummary: [
      'Shifting into Bear, Dire-Wolf, or Storm-Eagle consumes your turn, fears/stuns the enemy on shift, and swaps your active bar to a dedicated 3-skill Beast Morph kit until form changes',
      'Reverting to Humanoid form does not stun the enemy and restores access to the full Druid skill kit (spirit/pack rites convert into Primal Aspect Surges)',
      'Tracks independent 1–12 turn HUD counters for Dire-Wolf Sanguine Howl & Storm-Eagle Gale Slip / Aether Dive',
    ],
    sacrificeSummary:
      '0 active summons allowed; Beast shifts use your turn and swap your bar.',
    statHighlights: ['Turn Morph + Stun', '3-Skill Beast Kits', '0 Summons Allowed'],
  },

  // 2. WARRIOR
  {
    id: 'warrior_dreadnought',
    archetype: 'warrior',
    name: 'Dreadnought Warrior',
    title: 'Unbreakable Bastion of Rome',
    tagline:
      'Stun-immune shield-locked juggernaut pairing 1H or 2H melee weapons with an Off-Hand Shield.',
    accentHex: '#F59E0B',
    secondaryHex: '#94A3B8',
    lore: 'Tempered inside Tartarus siege-lines, the Dreadnought plants a golden-obsidian tower shield into the earth alongside heavy 1-Handed or 2-Handed steel—converting fortification and warding into relentless counter-force.',
    bonusesSummary: [
      'Complete immunity to Stun; Off-Hand is strictly locked to Shields while Main-Hand supports 1-Handed or 2-Handed melee weapons',
      'Adds 72% of total DEF directly to ATK while wielding a Shield + +50 Stance Poise, +25% RES, and 30% Shield RES -> Ward potency',
      '+32% DEF & +34% Max Ward, +45% Guard Ward gain, and 100% Shield Defend riposte inflicting Maimed & Stun',
    ],
    sacrificeSummary:
      'Off-Hand slot is strictly locked to Shields; lower speed/mobility and 2H+Shield handling trade-off.',
    statHighlights: ['Shield Required + 1H/2H', 'Stun Immune · +25% RES', '100% Riposte + Maim/Stun'],
  },
  {
    id: 'warrior_berserker',
    archetype: 'warrior',
    name: 'Berserker Warrior',
    title: 'Dual-Greatsword Blood Warlord',
    tagline:
      'Dual-wield two-handed melee weapons with guaranteed Crits vs Bleeding/Maimed/Slowed/Suspended foes — 0 Ward.',
    accentHex: '#EF4444',
    secondaryHex: '#F97316',
    lore: 'Shattering shields and discipline alike, the Berserker hefts colossal greatswords in each scarred fist, guaranteeing lethal Critical Strikes against Bleeding, Maimed, Slowed, or Suspended foes while enduring heavy hits through Blood-Grit DR.',
    bonusesSummary: [
      "Titan's Grip: Dual-wields Two-Handed melee weapons in Main & Off-Hand (+50% Spell Cost, -5% SPD) plus +26% ATK & +8% CRIT",
      'Grants guaranteed Critical Strikes against Bleeding, Maimed, Slowed, or Suspended targets across strikes & skills',
      'Frenzy stacks, Blood-Grit Mitigation (up to +28% DR at low HP), +20% vs Bleeding/Maimed foes, & up to +20% Life-on-Hit',
    ],
    sacrificeSummary:
      '0 Max Ward, no Shields, and no Guard stances — relies on aggressive tempo, lifesteal, and timing.',
    statHighlights: ['Dual-Wield 2H Melee', 'Guaranteed Afflicted Crit', '0 Ward / No Guard'],
  },

  // 3. MAGE (OMNIMANCER)
  {
    id: 'mage_astral_omnimancer',
    archetype: 'mage',
    name: 'Astral Elementalist',
    title: 'Cosmic Astrolabe Archmage',
    tagline:
      '3rd Triad element auto-casts 250% Elemental Echo Surge; chaining applies stacking +300% Mana Burn per proc.',
    accentHex: '#A855F7',
    secondaryHex: '#FBBF24',
    lore: 'Orbiting solar astrolabes align Fire, Water, Storm, and Ice around the Astral Elementalist, auto-detonating 250% Elemental Echo Surges on every 3rd element while piling on volatile Mana Burn.',
    bonusesSummary: [
      'Casting 3 different elements fills the Elemental Triad (1/3–3/3) and immediately auto-casts a 250% Elemental Echo Surge with no extra action required',
      'Can chain Triad auto-casts indefinitely without Overheat lockout, but each consecutive Triad proc applies a stacking Mana Burn debuff increasing all skill/spell Mana costs by +300% per stack (300% -> 600% -> 900%)',
      '+20% MAG & Max Mana; spending Mana generates +45% Resistance-scaled Astral Ward barrier',
    ],
    sacrificeSummary:
      'Each consecutive Triad proc stacks +300% skill/spell Mana cost via Mana Burn (cleanse/manage via Aether Siphon & Mana cycling).',
    statHighlights: ['250% Auto Echo Surge', '+300%/Stack Mana Burn', 'Mana -> RES Ward'],
  },
  {
    id: 'mage_shadow_weaver',
    archetype: 'mage',
    name: 'Shadow-Weaver Omnimancer',
    title: 'Twilight Blink Spellblade',
    tagline:
      'Melee spellblade whose Physical skills, basic strikes & Bleed/Maimed/Venom DoTs scale with MAG + 65% SPD.',
    accentHex: '#6366F1',
    secondaryHex: '#2DD4BF',
    lore: 'Abandoning slow staves and wands for rune-etched blades or off-hand orbs, the Shadow-Weaver channels MAG and SPD directly into melee strikes, gap-closers, and shadow-blade DoTs.',
    bonusesSummary: [
      'Basic strikes, Physical skills (cleaves/lunges/flurry) & Bleed/Maimed/Venom DoTs scale off MAG + 65% SPD (best paired with Swords/Daggers + Focus/Orb)',
      'Dodging an enemy attack restores +10% Max Ward and +12% Max Mana',
      '+22% SPD and +18% base Dodge chance with non-staff/non-wand weapons',
    ],
    sacrificeSummary:
      'Wielding Staves or 1-Handed Wands incurs a -15% total damage penalty; Tank-Busters cannot be passively dodged.',
    statHighlights: ['MAG + 65% SPD Melee', 'Phys Skills -> MAG', 'Dodge -> +10% Ward/12% MP'],
  },

  // 4. ROGUE
  {
    id: 'rogue_nightblade',
    archetype: 'rogue',
    name: 'Nightblade Rogue',
    title: 'Phantom Venom Saboteur',
    tagline:
      'Start w/ 2 Rigged Decoys (65% mirror DMG) that detonate for -50% hit DMG, 4x Venom+Bleed, Blinded & +50% DoT Pen.',
    accentHex: '#8B5CF6',
    secondaryHex: '#84CC16',
    lore: 'Every battlefield is rigged before the first blade is drawn. Two Shadow Decoys open every encounter, mirroring Rogue skills for 65% damage and detonating in a toxic burst of Venom, Bleed, and Blinded.',
    bonusesSummary: [
      'Starts combat with 2 Rigged Shadow Decoys active (65% mirrored damage on Rogue skills); Rogue skills and dodges spawn +1 Decoy (up to 3)',
      'Enemy attacks on a Decoy detonate it—mitigating hit damage by 50%, injecting 4 stacks of Venom + Bleed, applying Blinded (-30% accuracy/crit), and granting +50% DoT Armor Penetration',
      'Skills deal +35% bonus damage per active Decoy or DoT type on the target, plus +16% Dodge and +25% Poison/Bleed potency',
    ],
    sacrificeSummary:
      'Relies on evasion & rigged decoys rather than direct parry; must Guard Telegraphed Tank-Busters.',
    statHighlights: ['2 Decoys @ 65% Mirror', '4x DoT + Blinded + 50% Pen', '+35% DMG / Decoy or DoT'],
  },
  {
    id: 'rogue_crimson_duelist',
    archetype: 'rogue',
    name: 'Crimson Duelist Rogue',
    title: 'Scarlet Rose Rapier Virtuoso',
    tagline:
      '50% Parry · 165% ATK Riposte on Parry/Dodge/Crit · +35% Crit & +20% Crit DMG/Bleed · 185% Crit-Overflow Strike + 30% LS.',
    accentHex: '#F43F5E',
    secondaryHex: '#FB7185',
    lore: 'Trading cloak-and-smoke for aristocratic steel in open daylight, the Crimson Duelist parries, dodges, and crits into relentless 165% ATK Bleed Ripostes and overflows past 100% Crit into 185% lifestealing Double-Strikes.',
    bonusesSummary: [
      '50% base Parry chance; every Parry, Dodge, or Crit triggers an automatic 165% ATK Crimson Riposte applying 2 stacks of Bleed (cannot be dodged or parried)',
      'Each active Bleed stack grants +35% Crit Chance and +20% Crit Damage (up to +105% Crit / +60% Crit DMG), plus +26% ATK, +12% CRIT & +45% Crit Damage on swords and rapiers',
      'Every 1% Crit Chance above 100% converts into +1.5% Double-Strike Damage (185% base Double-Strike) with 30% Lifesteal (pairs with Sanguine Step Mythic boots)',
    ],
    sacrificeSummary:
      'Sacrifices Stealth & Smoke skills; Tank-Busters still partially pierce parry.',
    statHighlights: ['50% Parry · 165% Riposte', '+35% Crit & +20% CritD/Bleed', '185% Overflow + 30% LS'],
  },

  // 5. SHADOWMANCER
  {
    id: 'shadowmancer_necro_sovereign',
    archetype: 'shadowmancer',
    name: 'Necro-Sovereign Shadowmancer',
    title: 'Undying Phalanx Lich-Lord',
    tagline:
      'Build up to 6 undead/ghost servitors with Soul-Link Guard (up to 62% split) and Sacrifice 6 summons for an Abomination.',
    accentHex: '#14B8A6',
    secondaryHex: '#9333EA',
    lore: 'Crowned with Stygian bone, the Necro-Sovereign builds a 6-servitor undead phalanx buffered by Soul-Link Guard—then sacrifices all six servitors via a dedicated Sacrifice button to raise a huge Abyssal Abomination.',
    bonusesSummary: [
      'Build up to 6 active undead/ghost servitors supported by Soul-Link Guard (splitting up to 62% of incoming hits across active servitors)',
      'Once 6 summons are active, a dedicated Sacrifice button consumes all 6 summons to raise a huge Abyssal Abomination and restart the 6-summon cycle',
      'Undead & Ghost summons gain +55% power and siphon +2% HP per strike',
    ],
    sacrificeSummary:
      'Relies on building the 6-summon swarm and timing the Sacrifice button; heavy AoE can thin servitors mid-cycle.',
    statHighlights: ['6-Summon Cycle', 'Sacrifice -> Abomination', '62% Soul-Link Split'],
  },
  {
    id: 'shadowmancer_void_channeler',
    archetype: 'shadowmancer',
    name: 'Void-Channeler Shadowmancer',
    title: 'Singularity Abyss Oracle',
    tagline:
      'Pure Curse-scaling True Damage and Hex Life-Siphons with non-lethal 4% HP Void Recoil (1 HP floor).',
    accentHex: '#7C3AED',
    secondaryHex: '#E879F9',
    lore: 'Collapsing every bound wraith inward into a silent black hole in the chest, the Void-Channeler casts pure armor-piercing abyssal sorcery that ruptures Cursed souls while clamping recoil safely at 1 HP.',
    bonusesSummary: [
      '+18% baseline True Damage (+35% True Damage vs Cursed or Armor-Broken foes)',
      'Striking Cursed foes detonates a Hex Siphon restoring +5% Max HP & +7% Max Ward',
      '+25% MAG and +20% Curse / Abyssal Spell Crit Chance',
    ],
    sacrificeSummary:
      '0 Summons allowed; every Void-Channeler spell costs 4% Max HP Void Recoil (clamped at 1 HP minimum).',
    statHighlights: ['+18–35% True DMG', '4% Recoil (1 HP Floor)', '0 Summons Allowed'],
  },

  // 6. MONK
  {
    id: 'monk_eight_limb',
    archetype: 'monk',
    name: 'Eight-Limb Grandmaster Monk',
    title: 'Solar Avatar of Martial Mastery',
    tagline:
      'Top-bar Stance Rotation mini-game (3 stances @ 100% potency), +35% Martial DMG & 2T Meditate Hyper-Burst (0 Exposed).',
    accentHex: '#F59E0B',
    secondaryHex: '#FDE047',
    lore: 'Weaving Tiger-Storm, Crane-Gale, and Turtle-Stone across the top Stance Rotation bar without spending combat turns, the Grandmaster chains Elemental Enlightenment with a flawless 2T Meditate Hyper-Burst.',
    bonusesSummary: [
      'Top-bar Stance Rotation mini-game allows holding up to 3 Stances active simultaneously at 100% potency without consuming combat turns; matching Harmonic Flow advances Flow Combo (1/3 -> 3/3) to trigger Elemental Enlightenment (+40% Martial & Elemental DMG, +30 Chi, 100% Crit on next skill)',
      '2T CD Meditate Hyper-Burst restores +50% HP/Ward & +100% Chi, and empowers the next strike by +120% with zero Exposed self-debuff',
      '+20% ATK & SPD, +35% additive Martial Damage, 0.85x Tiger bonus claw & 1.65x Crane riposte',
    ],
    sacrificeSummary:
      'Requires active top-bar stance rotation and martial tempo to sustain frontline pressure.',
    statHighlights: ['Top-Bar 3-Stance Flow', '+35% Martial DMG', '2T Meditate (+120% / 0 Exp)'],
  },
  {
    id: 'monk_astral',
    archetype: 'monk',
    name: 'Astral Monk',
    title: 'Pure Celestial Ward Mystic',
    tagline:
      'Pure MAG celestial scaling with 75% DEF & RES pierce, +40% MAG, +65% Max Ward, and Celestial Aegis.',
    accentHex: '#38BDF8',
    secondaryHex: '#E0F2FE',
    lore: 'Rising inches above the shattered earth with hands clasped in starry serenity, the Astral Monk pierces 75% of enemy defenses and converts MAG damage into Celestial Aegis Ward.',
    bonusesSummary: [
      'Pure MAG celestial scaling on all Monk abilities with 75% DEF & 75% RES pierce',
      '+40% MAG, +65% additive Max Ward, and RES-scaled Ward & Heals',
      'Celestial Aegis: converts MAG damage dealt into Ward and reduces Tank-Buster damage by 35% while Ward is active',
    ],
    sacrificeSummary:
      'Replaces Meditate & unarmed physical bonus; relies on Celestial Aegis Ward and Guard timing.',
    statHighlights: ['75% DEF & RES Pierce', '+40% MAG · +65% Ward', 'Celestial Aegis Ward'],
  },

  // 7. SWORD-DANCER
  {
    id: 'sword_dancer_master_ansei',
    archetype: 'sword_dancer',
    name: 'Master Ansei Sword-Dancer',
    title: 'Sovereign of Eight Spirit Blades',
    tagline:
      'Start w/ 3 Blades & +3/turn/skill (cap 8) for 56% DR, 55% Parry, 85% Reflect & 6.0x–11.5x Atom Split (70% pierce, 100% cleave, 3-blade refund).',
    accentHex: '#06B6D4',
    secondaryHex: '#FACC15',
    lore: 'Ansei mastery perfected: three Spirit Blades orbit from the start and multiply by three per turn or skill up to eight—granting 56% DR, 55% Parry, 85% Bleed-inflicting Reflect, and a devastating 11.5x Atom Split that refunds three blades.',
    bonusesSummary: [
      'Starts combat with 3 Spirit Blades orbiting and generates 3 Spirit Blades per turn/skill (up to 8 Spirit Blades)',
      'Each Spirit Blade grants 7% DR (up to 56% DR at 8 blades), 55% autonomous Parry, and 85% autonomous Reflect (applying Bleed), plus +20% ATK, +18% SPD & +8% CRIT',
      'Atom Split scales from 6.0x (at 3 blades) up to 11.5x (at 8 blades), ignores 70% DEF & RES, cleaves all enemies for 100% damage, and refunds 3 Spirit Blades after casting',
    ],
    sacrificeSummary:
      'Autonomous blade parry does not fully replace active Guard/Blade Shield on Telegraphed Tank-Busters.',
    statHighlights: ['Start 3 · +3/Turn (Cap 8)', '56% DR · 55% Parry · 85% Refl', '6.0x–11.5x Split + 3 Refund'],
  },
  {
    id: 'sword_dancer_astral',
    archetype: 'sword_dancer',
    name: 'Astral Sword-Dancer',
    title: 'Starlight Shehai Arcanist',
    tagline:
      'Unlock 1H Wands, Staves, Orbs & Omnimancer gear; scale off 135% MAG + 50% Max Mana with 75% RES pierce & +50% Crit DMG.',
    accentHex: '#818CF8',
    secondaryHex: '#38BDF8',
    lore: 'Dissolving steel form into pure nebula light, the Astral Sword-Dancer projects Shehai blades through 1-Handed Wands, Staves, Orbs, and Omnimancer relics—converting spent Mana into Starlight Ward.',
    bonusesSummary: [
      'Unlocks 1H Wands, Staves, Orbs, and Omnimancer gear/Mythics/Ultra-Mythics alongside Sword-Dancer gear',
      'Converts Sword-Forms & conjured Spirit Blades into Astral magic melee bursts scaling off 135% MAG + 50% Max Mana',
      '75% enemy resistance pierce, +50% Crit Damage, +30% MAG & Max Mana, and 25% of Mana spent converted to Starlight Ward',
    ],
    sacrificeSummary:
      'Shifts away from traditional melee frontline parry reliance toward Astral magic bursts and Mana management.',
    statHighlights: ['135% MAG + 50% Max MP', '75% RES Pierce · +50% CritD', '25% MP -> Starlight Ward'],
  },

  // 8. BLOOD MAGE
  {
    id: 'blood_mage_elder',
    archetype: 'blood_mage',
    name: 'Elder Blood Mage',
    title: 'High-Risk Burst Surgeon',
    tagline:
      'Sanguine Overflow (excess Bleed Ward -> Crimson Charge) · Blood-Bound Grace (reduced Mist Turn 1 drain <30% HP) · Deep Mist & Crimson Rupture.',
    accentHex: '#DC2626',
    secondaryHex: '#FDA4AF',
    lore: 'Crowned in jagged dark-crimson over charcoal Van Helsing vestments with orbiting blood sigils, the Elder Blood Mage weaponizes every drop spilled on the razor’s edge—converting excess Bleed Ward into Crimson Charge bursts and fading into ember-lit Deep Mist.',
    bonusesSummary: [
      'Sanguine Overflow (Upgrades Crimson Reservoir): Bleed ticks exceeding your Ward cap or per-turn cap convert into stacking Crimson Charge (up to 5 stacks), empowering your next Siphon Pulse or Exsanguinate with bonus burst damage',
      'Blood-Bound Grace (Upgrades Thin Veil): In addition to Thin Veil low-HP Spell Power / Crit scaling, dropping below ~30% HP reduces Mist Form Turn 1 HP drain for cleaner telegraphed dodges',
      'Deep Mist & Crimson Ambush: Unlocks an extra Turn 4+ mitigation ceiling in Mist Form, while Lash Out applies +1 extra Hemorrhage stack per turn spent in Mist (up to +2 bonus stacks); Exsanguinate becomes Crimson Rupture, refunding a portion of HP cost into Ward when Self-Bleed + Crimson Charge are active',
    ],
    sacrificeSummary:
      'Hard Rule Kept: Sanguine Bastion remains locked—standard Ward skills, items, and pet buffs stay blocked (0 Ward).',
    statHighlights: ['Sanguine Overflow -> Charge', 'Deep Mist & Crimson Ambush', '0 Standard Ward (Bleed Only)'],
  },
  {
    id: 'blood_mage_ward_mage',
    archetype: 'blood_mage',
    name: 'Blood Ward Mage',
    title: 'Methodical Attritional Drain-Caster',
    tagline:
      'Standard MP casting · Universal Bleed on every damaging skill · Regenerating dark-crimson Bloodward · Thin Veil low-HP bonus retained.',
    accentHex: '#991B1B',
    secondaryHex: '#F43F5E',
    lore: 'Cloaked in layered dark-crimson and slate with a pulsing scarlet Bloodward halo, the Blood Ward Mage casts from standard MP, spreads Hemorrhage with every strike, and sustains an attritional dark-crimson barrier off enemy Bleed stacks.',
    bonusesSummary: [
      'Resource Shift (Standard MP) & Universal Bleed: Spells cost standard MP instead of HP-as-mana, and every damaging skill applies 1 stack of Hemorrhage (AoE applies 1 stack per enemy)',
      'Bloodward (Upgrades Sanguine Bastion / Crimson Reservoir): Standard Ward skills remain blocked; your Ward turns into dark-crimson Bloodward that actively regenerates each turn and when hit by absorbing active enemy Bleed stacks',
      'Thin Veil Retained & MP Kit Adaptation: Missing HP still amplifies Spell Power / Crit chance by choice, Bloodletting boosts Bloodward absorption per stack, Siphon Pulse surges Bloodward + restores MP/HP, and Mist Form uses light MP drain',
    ],
    sacrificeSummary:
      'Standard in-game Ward skills/items/pet buffs stay blocked—Bloodward is sustained strictly by bleeding enemies.',
    statHighlights: ['Standard MP · Universal Bleed', 'Dark-Crimson Bloodward', 'Thin Veil Risk/Reward'],
  },

  // 10. SKALD
  {
    id: 'skald_harmonic',
    archetype: 'skald',
    name: 'Harmonic Skald',
    title: 'Polyphony / Chord Engine',
    tagline:
      '4-Slot FIFO Buffer · Dual-Voice 5th Harmony & Echo DMG · Overlapping Chord-Triggering · Twin-Tongue Saga & Endless Chorus · Symphony of Blood & Iron.',
    accentHex: '#38BDF8',
    secondaryHex: '#FBBF24',
    lore: 'Shattering the old monotone law, the Harmonic Skald weaves radiant fifth-interval chords across four echoing voices—firing overlapping melodies back-to-back in a single turn and culminating in the Symphony of Blood & Iron.',
    bonusesSummary: [
      '4-Slot Buffer & Dual-Voice Synthesis: Rolling buffer expands from 3 slots to 4, and every note plays a 5th harmony over the Web Audio tone while dealing bonus Harmonic Echo damage',
      'Chord-Triggering (Overlapping Songs): When two 3-note melodies overlap inside the 4-slot buffer (such as Storm-Refrain + Blood-Oath Chant), both fire back-to-back on the same turn with a layered chord payoff',
      'Ascension Songs — Twin-Tongue Saga (I→II→III→II: massive sonic DMG + copies last self-buff onto party/companions) & Endless Chorus (IV→III→IV→I: extends all active song buffs/debuffs +2T & refunds 1 Resonance)',
      'Crescendo Upgrade — Symphony of Blood & Iron: Fires your last 3 unique songs in a rapid harmonic cascade (combined Web Audio melody) for a massive finale',
    ],
    sacrificeSummary:
      'Trades Iron-Horn’s out-of-turn Enemy Echo interrupts and War-Banner taunt for polyphonic multi-song chains.',
    statHighlights: ['4-Slot Chord Buffer', 'Dual-Voice 5th Harmony', 'Symphony Cascade Finale'],
  },
  {
    id: 'skald_iron_horn',
    archetype: 'skald',
    name: 'Iron-Horn Skald',
    title: 'Dissonance & War-Banner Engine',
    tagline:
      '3-Slot Buffer + 2-Slot Enemy Echo Bar · Out-of-Turn Counter-Chants · Horn of Shattering & Dirge of the Fallen · Sub-Bass Death-Horn Crescendo.',
    accentHex: '#D97706',
    secondaryHex: '#94A3B8',
    lore: 'Sounding a dread iron-bound war-horn across the shield-wall, the Iron-Horn Skald forces enemy blows and buffs into a 2-slot Reverse Tempo bar—answering aggression with out-of-turn Counter-Chants and the field-shattering Death-Horn.',
    bonusesSummary: [
      'Reverse Tempo & Counter-Songs: Keeps the 3-slot friendly buffer plus a 2-slot Enemy Echo bar. Every enemy attack or buff forces a distorted brass note in; at 2/2, you automatically blow an out-of-turn Counter-Chant (0 AP/turn spent)',
      'Ascension Song — Horn of Shattering (III→II→II): Converts all accumulated Enemy Echoes into a massive armor-shredding shockwave that shatters enemy Ward (0) and delays their next turn',
      'Ascension Song — Dirge of the Fallen (III→I→III): Forces enemies to target you for 2 turns; every hit they land amplifies your party’s next War-Hymn damage multiplier',
      'Crescendo Upgrade — Death-Horn: Deep sustained sub-bass horn drone that wipes all enemy buffs/Ward, Staggers the entire field, and resets their initiative/turn bar',
    ],
    sacrificeSummary:
      'Keeps the compact 3-slot friendly buffer and invites focused frontline enemy pressure while taunting.',
    statHighlights: ['2-Slot Enemy Echo', 'Free Counter-Chant', 'Sub-Bass Death-Horn'],
  },
];

export function normalizeBloodMageAscensionId(
  id?: ClassAscensionId | string | null
): ClassAscensionId | null {
  if (!id) return null;
  if (id === 'blood_mage_crimson_lord') return 'blood_mage_elder';
  if (id === 'blood_mage_reaver') return 'blood_mage_ward_mage';
  return id as ClassAscensionId;
}

const RAW_ASCENSIONS_BY_ID = CLASS_ASCENSIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ClassAscensionId, ClassAscensionDef>
);

export const ASCENSIONS_BY_ID: Record<ClassAscensionId, ClassAscensionDef> = {
  ...RAW_ASCENSIONS_BY_ID,
  blood_mage_crimson_lord: RAW_ASCENSIONS_BY_ID.blood_mage_elder,
  blood_mage_reaver: RAW_ASCENSIONS_BY_ID.blood_mage_ward_mage,
};

export const ASCENSIONS_BY_ARCHETYPE: Record<ArchetypeId, [ClassAscensionDef, ClassAscensionDef]> = {
  exorcist: [ASCENSIONS_BY_ID.exorcist_grace, ASCENSIONS_BY_ID.exorcist_damnation],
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
  blood_mage: [ASCENSIONS_BY_ID.blood_mage_elder, ASCENSIONS_BY_ID.blood_mage_ward_mage],
  skald: [ASCENSIONS_BY_ID.skald_harmonic, ASCENSIONS_BY_ID.skald_iron_horn],
};

export function getAscensionDef(id?: ClassAscensionId | null): ClassAscensionDef | null {
  const norm = normalizeBloodMageAscensionId(id);
  if (!norm) return null;
  return ASCENSIONS_BY_ID[norm] ?? null;
}

export function getAscensionsForArchetype(archetype: ArchetypeId): [ClassAscensionDef, ClassAscensionDef] {
  return ASCENSIONS_BY_ARCHETYPE[archetype];
}

export function getEffectiveAscensionId(
  hero: Pick<HeroBuildState, 'archetype' | 'ascensionId' | 'classAscensions'> & {
    level?: number;
    tier?: number;
  }
): ClassAscensionId | null {
  if (typeof hero.tier === 'number' && hero.tier < 10) {
    return null;
  }
  if (typeof hero.level === 'number' && hero.level < ASCENSION_UNLOCK_LEVEL) {
    return null;
  }
  const fromMap = hero.classAscensions?.[hero.archetype];
  const candidate = normalizeBloodMageAscensionId(fromMap ?? hero.ascensionId ?? null);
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
  > & { level?: number },
  _forgeEndgame?: LocalForgeEndgameSave | null,
  _targetArchetype?: ArchetypeId
): boolean {
  const tier = typeof hero.tier === 'number' ? hero.tier : 1;
  const level = typeof hero.level === 'number' ? hero.level : 1;
  const hasPaleBastionSeal = Boolean(
    hero.paleBastionQuest?.ascensionTrialCompleted ||
      hero.paleBastionQuest?.completed ||
      hero.ascensionId ||
      (hero.classAscensions && Object.keys(hero.classAscensions).length > 0)
  );
  return tier >= 10 && level >= ASCENSION_UNLOCK_LEVEL && hasPaleBastionSeal;
}

export function isAscensionSacrificingSummons(ascId?: ClassAscensionId | null): boolean {
  return (
    ascId === 'warden_spirit' ||
    ascId === 'warden_druid' ||
    ascId === 'shadowmancer_void_channeler'
  );
}

const BLOOD_MAGE_NATIVE_SKILL_IDS = new Set([
  'bm_bloodletting',
  'bm_sanguine_bolt',
  'bm_scarlet_mist',
  'bm_siphon_pulse',
  'bm_mist_form',
  'bm_exsanguinate',
]);

export function isSkillBlockedBySanguineBastion(
  skill: Pick<
    SkillDefinition,
    'id' | 'name' | 'powerMultiplier' | 'selfBuff' | 'wardDamageAbsorbPct' | 'wardGainPct' | 'wardOnIntScale'
  >,
  archetype?: ArchetypeId | null
): { blocked: boolean; reason?: string } {
  if (archetype !== 'blood_mage') return { blocked: false };
  if (BLOOD_MAGE_NATIVE_SKILL_IDS.has(skill.id)) return { blocked: false };
  if (
    Boolean(skill.wardDamageAbsorbPct) ||
    skill.selfBuff === 'eclipse_ward' ||
    skill.selfBuff === 'ironwall' ||
    (skill.wardGainPct ?? 0) > 0 ||
    Boolean(skill.wardOnIntScale) ||
    /ward|aegis|bastion|bulwark|carapace|barrier/i.test(`${skill.id} ${skill.name}`)
  ) {
    return { blocked: true, reason: 'Blocked: Ward can only be sustained via Bleed' };
  }
  return { blocked: false };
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
    | 'triggersMeditateBurst'
  >,
  ascId?: ClassAscensionId | null,
  archetype?: ArchetypeId | null
): { forbidden: boolean; reason?: string } {
  const effectiveArchetype = archetype ?? (ascId ? ASCENSIONS_BY_ID[normalizeBloodMageAscensionId(ascId) ?? ascId]?.archetype : undefined);
  const sanguineCheck = isSkillBlockedBySanguineBastion(skill, effectiveArchetype);
  if (sanguineCheck.blocked) {
    return { forbidden: true, reason: sanguineCheck.reason };
  }
  const normAsc = normalizeBloodMageAscensionId(ascId);
  if (!normAsc) return { forbidden: false };
  if (normAsc === 'warden_spirit' || normAsc === 'warden_druid') {
    return { forbidden: false };
  }
  if (isAscensionSacrificingSummons(normAsc) && (skill.summon || skill.pactSacrifice)) {
    return { forbidden: true, reason: '0 Persistent Summons (Path Pact)' };
  }
  if (normAsc === 'warrior_berserker') {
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
    normAsc === 'rogue_crimson_duelist' &&
    (skill.selfBuff === 'shadow_evade' || /stealth|trap|smoke/i.test(`${skill.id} ${skill.name}`))
  ) {
    return { forbidden: true, reason: 'Crimson Duelist forbids Stealth & Smoke' };
  }
  if (normAsc === 'monk_astral' && (skill.triggersMeditateBurst || skill.id === 'monk_meditate')) {
    return { forbidden: true, reason: 'Astral Monk replaces Meditate with Celestial Aegis' };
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
  | 'asc_blood_mage_elder'
  | 'asc_blood_mage_ward_mage'
  | 'asc_blood_mage_crimson_lord'
  | 'asc_blood_mage_reaver'
  | 'asc_exorcist_grace'
  | 'asc_exorcist_damnation'
  | 'asc_skald_harmonic'
  | 'asc_skald_iron_horn';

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
  blood_mage_elder: 'asc_blood_mage_elder',
  blood_mage_ward_mage: 'asc_blood_mage_ward_mage',
  blood_mage_crimson_lord: 'asc_blood_mage_elder',
  blood_mage_reaver: 'asc_blood_mage_ward_mage',
  exorcist_grace: 'asc_exorcist_grace',
  exorcist_damnation: 'asc_exorcist_damnation',
  skald_harmonic: 'asc_skald_harmonic',
  skald_iron_horn: 'asc_skald_iron_horn',
};

export function getAscensionSpriteKey(
  ascensionId: ClassAscensionId,
  druidForm?: DruidFormId | null
): AscensionSpriteKey {
  const norm = normalizeBloodMageAscensionId(ascensionId) ?? ascensionId;
  if (norm === 'warden_druid') {
    if (druidForm === 'bear') return 'asc_warden_druid_bear';
    if (druidForm === 'dire_wolf') return 'asc_warden_druid_dire_wolf';
    if (druidForm === 'storm_eagle') return 'asc_warden_druid_storm_eagle';
    return 'asc_warden_druid';
  }
  return ASC_KEY_MAP[norm];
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
  for (const [ascId, ascKey] of Object.entries(ASC_KEY_MAP) as [
    ClassAscensionId,
    AscensionSpriteKey,
  ][]) {
    if (ascKey === key) {
      return { ascensionId: ascId };
    }
  }
  return null;
}