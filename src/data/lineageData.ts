import type {
  ArchetypeId,
  ElementType,
  SkillDefinition,
  StatModifierSpec,
  StatusEffectId,
  SummonCompanionSpec,
} from './classData';
import type { ClassAscensionId, HeroBuildState } from '../types/game';
import { getSkillRankSpec } from './soulSkillLeveling';

export const LINEAGE_MAX_ACTIVE_SUMMONS = 3;

export interface LineageStatBoostSpec {
  hpPct: number;
  atkPct: number;
  magPct: number;
  defPct: number;
  spdPct: number;
  critFlat: number;
}

export interface LineageProficiencySpec {
  archetype: ArchetypeId;
  title: string;
  shortTag: string;
  accentHex: string;
  summary: string;
  statBoostSummary: string;
  statBoosts: LineageStatBoostSpec;
  bonuses: string[];
  /** Bonus % to Elemental (fire, water, storm, earth, wind) spells & skills */
  elementalDmgBonusPct: number;
  /** Bonus % to Astral damage */
  astralDmgBonusPct: number;
  /** Bonus % to Physical skills/strikes and Bleeding DoT damage */
  physicalBleedDmgBonusPct: number;
  /** Bonus % to Blood Magic effectiveness (Blood DMG, HP Drain, Blood Ward, Bleed DoTs & Blood Summons) */
  bloodMagicBonusPct: number;
  /** Bonus % to Curse/Hex damage, Cursed weakening, and enemy stat debuffs */
  hexPotencyBonusPct: number;
  /** Bonus % to Status Effect potency (Slow/DoTs) including Burning, Bleeding & Venom */
  statusDotPotencyBonusPct: number;
  /** Extra turns added to applied status effects & DoTs */
  statusDurationBonusTurns: number;
  /** Flat bonus % to status infliction chance */
  statusChanceBonusPct: number;
  /** Flat bonus % added to Dodge chance */
  dodgeChanceBonusPct: number;
  /** Multiplier to Ward / Guard mitigation & Ward heals (1.25 = +25%, 0.67 = -33% cut) */
  wardPotencyMultiplier: number;
  /** Bonus % to Summon Companion attack strength & max HP */
  summonStrengthBonusPct: number;
  /** Chance (0..1) for active summons to block an incoming enemy attack completely */
  summonBlockChance: number;
  /** Auto-spawns random equipped summon skills at combat start, scaling T1 -> T10 (3 summons) */
  combatStartAutoSummon: boolean;
  /** Bonus % potency on Ghost-type Pet abilities, auras, buffs, and wards */
  ghostPetSynergyPct?: number;
  /** Bonus % to Bow and Crossbow weapon & martial skill damage */
  bowCrossbowDmgBonusPct?: number;
}

export const LINEAGE_PROFICIENCIES: Record<ArchetypeId, LineageProficiencySpec> = {
  mage: {
    archetype: 'mage',
    title: 'Omnimancer Lineage & Elemental Convergence',
    shortTag: '+22% MAG · +14% SPD · +25% Elemental · +20% Burn/DoT · +25% Ward',
    accentHex: '#4BA3C7',
    summary:
      'Premier Burst DPS caster: elevates MAG, SPD & CRIT, amplifies Elemental & Astral spells (+25%/+18%), ignites stronger Burn/status DoTs (+20%), and reinforces protective Wards.',
    statBoostSummary: '+22% MAG, +14% SPD, +4% HP, +6% CRIT',
    statBoosts: { hpPct: 4, atkPct: 0, magPct: 22, defPct: 0, spdPct: 14, critFlat: 6 },
    bonuses: [
      '+22% Max MAG, +14% SPD, +4% HP & +6% CRIT (Applied to Hero Totals)',
      '+25% Elemental Damage (Fire, Water, Storm, Earth & Wind) + +18% Astral & +20% Burn/DoT Potency',
      '+25% Ward Potency (Guard blocks 56% DMG & +25% Ward Healing)',
    ],
    elementalDmgBonusPct: 25,
    astralDmgBonusPct: 18,
    physicalBleedDmgBonusPct: 0,
    bloodMagicBonusPct: 0,
    hexPotencyBonusPct: 0,
    statusDotPotencyBonusPct: 20,
    statusDurationBonusTurns: 0,
    statusChanceBonusPct: 10,
    dodgeChanceBonusPct: 0,
    wardPotencyMultiplier: 1.25,
    summonStrengthBonusPct: 0,
    summonBlockChance: 0,
    combatStartAutoSummon: false,
  },
  warrior: {
    archetype: 'warrior',
    title: 'Bastion & Carnage Proficiency',
    shortTag: '+20% DEF · +18% HP · +12% ATK · +25% Phys/Bleed · +25% Ward',
    accentHex: '#D97736',
    summary:
      'Tank & Ward Mitigation vanguard: bolsters Defense, Max HP & Attack, empowers fortified Wards & Armor Breaks, and drives steady Physical & Bleed pressure.',
    statBoostSummary: '+20% DEF, +18% HP, +12% ATK, +4% CRIT',
    statBoosts: { hpPct: 18, atkPct: 12, magPct: 0, defPct: 20, spdPct: 0, critFlat: 4 },
    bonuses: [
      '+20% DEF, +18% Max HP, +12% ATK & +4% CRIT (Applied to Hero Totals)',
      '+25% Physical Damage, +25% Bleeding DoT Damage & +15% Status/Armor-Break Inflict Chance',
      '+25% Ward Potency (Guard blocks 56% DMG & +25% Ward Healing)',
    ],
    elementalDmgBonusPct: 0,
    astralDmgBonusPct: 0,
    physicalBleedDmgBonusPct: 25,
    bloodMagicBonusPct: 0,
    hexPotencyBonusPct: 0,
    statusDotPotencyBonusPct: 10,
    statusDurationBonusTurns: 0,
    statusChanceBonusPct: 15,
    dodgeChanceBonusPct: 0,
    wardPotencyMultiplier: 1.25,
    summonStrengthBonusPct: 0,
    summonBlockChance: 0,
    combatStartAutoSummon: false,
  },
  rogue: {
    archetype: 'rogue',
    title: 'Bow, Crossbow, Hex & Shadow Proficiency',
    shortTag: '+18% SPD · +14% ATK · +10% CRIT · +25% Bow/XBow · +25% DoT (+1T)',
    accentHex: '#2FB573',
    summary:
      'Sustained DoT & Precision Striker: masters Bows & Crossbows (+25% DMG), sharpens ATK/SPD/CRIT, extends Bleed/Venom/Hex DoTs (+25% potency & +1T), and evades lethal blows.',
    statBoostSummary: '+18% SPD, +14% ATK, +4% HP, +10% CRIT',
    statBoosts: { hpPct: 4, atkPct: 14, magPct: 0, defPct: 0, spdPct: 18, critFlat: 10 },
    bonuses: [
      '+18% SPD, +14% ATK, +4% HP & +10% CRIT (Applied to Hero Totals)',
      '+25% Bow & Crossbow Weapon/Skill Damage + Enhanced Quiver & Bolt DoT Synergy',
      '+25% Hex & Armor-Break Debuff Potency + +25% Status/DoT Potency (+1 Turn & +15% Inflict Chance)',
      '+28% Increased Dodge Chance',
    ],
    elementalDmgBonusPct: 0,
    astralDmgBonusPct: 0,
    physicalBleedDmgBonusPct: 10,
    bloodMagicBonusPct: 0,
    hexPotencyBonusPct: 25,
    statusDotPotencyBonusPct: 25,
    statusDurationBonusTurns: 1,
    statusChanceBonusPct: 15,
    dodgeChanceBonusPct: 28,
    wardPotencyMultiplier: 1.0,
    summonStrengthBonusPct: 0,
    summonBlockChance: 0,
    combatStartAutoSummon: false,
    bowCrossbowDmgBonusPct: 25,
  },
  warden: {
    archetype: 'warden',
    title: 'Primal Pact & Spirit-Guard Proficiency',
    shortTag: '+16% HP · +12% DEF · +10% ATK/MAG · +60% Pact · 30% Block',
    accentHex: '#14B8A6',
    summary:
      'Hybrid Support & Pack Commander: balances HP, DEF, ATK & MAG, auto-summons pack allies at battle start (scaling up to 3 at Tier 10), empowers companions by +60%, heals +4% HP & +8% Ward/turn via Grove Aura, and intercepts blows.',
    statBoostSummary: '+16% HP, +12% DEF, +10% ATK, +10% MAG, +4% SPD, +4% CRIT',
    statBoosts: { hpPct: 16, atkPct: 10, magPct: 10, defPct: 12, spdPct: 4, critFlat: 4 },
    bonuses: [
      '+16% Max HP, +12% DEF, +10% ATK/MAG, +4% SPD & +4% CRIT (Applied to Hero Totals)',
      '+15% Elemental & Astral Damage + +60% Summon Strength (Companion Attack Power & Max HP)',
      'Battle Start Auto-Summon: 1 guaranteed random summon off your skill bar (scales to all 3 at Tier 10)',
      '30% Chance for Active Summons to Intercept Non-Tank-Buster Hits (+20% personal Ward potency & Grove Aura regen)',
      'Summoner Pact: Cannot equip companion pets in battle',
    ],
    elementalDmgBonusPct: 15,
    astralDmgBonusPct: 15,
    physicalBleedDmgBonusPct: 0,
    bloodMagicBonusPct: 0,
    hexPotencyBonusPct: 0,
    statusDotPotencyBonusPct: 0,
    statusDurationBonusTurns: 0,
    statusChanceBonusPct: 18,
    dodgeChanceBonusPct: 0,
    wardPotencyMultiplier: 1.2,
    summonStrengthBonusPct: 60,
    summonBlockChance: 0.3,
    combatStartAutoSummon: true,
  },
  blood_mage: {
    archetype: 'blood_mage',
    title: 'Blood Magic, Curse & Sanguine Bastion Proficiency',
    shortTag: '+20% HP · +16% DEF · +14% MAG · HP-Cast · +25% Blood/Curse',
    accentHex: '#DC2626',
    summary:
      'Tank/Ramp Hemomancer: pays % Max HP instead of Mana, relies on high HP/DEF/RES mitigation while trading immediate burst for escalating Bleed, Curse & Drain ramp-up.',
    statBoostSummary: '+20% HP, +16% DEF, +14% MAG, +4% CRIT',
    statBoosts: { hpPct: 20, atkPct: 0, magPct: 14, defPct: 16, spdPct: 0, critFlat: 4 },
    bonuses: [
      '+20% Max HP, +16% DEF, +14% MAG & +4% CRIT (Applied to Hero Totals)',
      'Blood Pact Casting: Blood Magic & Curse spells spend % Max HP instead of Mana',
      'Sanguine Bastion (Tier 7+): DEF, RES & Max HP are your primary damage mitigation while Bleed/Drain ramps sustain',
      '+25% Blood Magic Effectiveness (Blood DMG, HP Drain & Bleed DoTs) + +22% Curse/Hex + +12% Astral/Elem DMG',
    ],
    elementalDmgBonusPct: 12,
    astralDmgBonusPct: 12,
    physicalBleedDmgBonusPct: 0,
    bloodMagicBonusPct: 25,
    hexPotencyBonusPct: 22,
    statusDotPotencyBonusPct: 15,
    statusDurationBonusTurns: 0,
    statusChanceBonusPct: 10,
    dodgeChanceBonusPct: 0,
    wardPotencyMultiplier: 0.75,
    summonStrengthBonusPct: 0,
    summonBlockChance: 0,
    combatStartAutoSummon: false,
  },
  exorcist: {
    archetype: 'exorcist',
    title: 'Occult Abjuration, Binding Sigils & Anathema Proficiency',
    shortTag: '+20% MAG · +14% SPD · +10% HP · +5% CRIT · Anathema +25% · 0 HP Cost',
    accentHex: '#F59E0B',
    summary:
      'Occult Banisher: relies strictly on Binding Mana and Binding Sigils (0 HP-cost mechanics), pairing MAG spell potency and RES-scaled Wards with Anathema (+25% DMG vs Unholy, Undead, Fiends, and Cursed targets).',
    statBoostSummary: '+20% MAG, +14% SPD, +10% HP, +5% CRIT',
    statBoosts: { hpPct: 10, atkPct: 0, magPct: 20, defPct: 0, spdPct: 14, critFlat: 5 },
    bonuses: [
      '+20% MAG, +14% SPD, +10% HP & +5% CRIT (Applied to Hero Totals)',
      'Zero HP-Cost Casting: Every Exorcist rite spends Binding Mana and generates Binding Sigils (Cap 3; 4 Grace / 5 Damnation)',
      'Anathema (+25% DMG): Flat non-stacking bonus vs Unholy, Undead, Fiends, or Cursed targets (primed Turn 1 via Hexed Chalk Sigil)',
      '+24% Curse/Hex Potency & +22% Astral/Consecrated & Fire Spell Damage',
    ],
    elementalDmgBonusPct: 22,
    astralDmgBonusPct: 22,
    physicalBleedDmgBonusPct: 0,
    bloodMagicBonusPct: 0,
    hexPotencyBonusPct: 24,
    statusDotPotencyBonusPct: 18,
    statusDurationBonusTurns: 1,
    statusChanceBonusPct: 12,
    dodgeChanceBonusPct: 0,
    wardPotencyMultiplier: 1.28,
    summonStrengthBonusPct: 0,
    summonBlockChance: 0,
    combatStartAutoSummon: false,
  },
  shadowmancer: {
    archetype: 'shadowmancer',
    title: 'Spectral, Ghost-Pet (+50%) & Shadow Combo Proficiency',
    shortTag: '+18% MAG · +15% ATK · +12% SPD · +10% CRIT · +30% Spectral/Hex · Ghost Summons',
    accentHex: '#8B5CF6',
    summary:
      'Sustained DoT, Summon & Combo Hybrid: weaves Astral Spectral Magic (+30%) and armor-rending Shadow Hexes (+30%), empowers Ghost Pets & Undead Summons (+50%), and spends up to 5 Shadow Combos on high-crit Finishers.',
    statBoostSummary: '+18% MAG, +15% ATK, +12% SPD, +8% HP, +10% CRIT',
    statBoosts: { hpPct: 8, atkPct: 15, magPct: 18, defPct: 0, spdPct: 12, critFlat: 10 },
    bonuses: [
      '+18% MAG, +15% ATK, +12% SPD, +8% HP & +10% CRIT (Applied to Hero Totals)',
      '+30% Spectral Magic (Astral DMG) & +30% Shadow Magic (Curse DMG & Enemy Stat Debuffs)',
      'Ghost & Undead Covenant: +50% Potency to Ghost-Type Pets & Undead Summons (Damage, Auras, Buffs, Ward & Debuffs)',
      'Shadow Combos: Strikes & Builders stack up to 5 Combos (+6% CRIT/stack) spent by Finishers (+22% DoT potency)',
    ],
    elementalDmgBonusPct: 0,
    astralDmgBonusPct: 30,
    physicalBleedDmgBonusPct: 0,
    bloodMagicBonusPct: 0,
    hexPotencyBonusPct: 30,
    statusDotPotencyBonusPct: 22,
    statusDurationBonusTurns: 0,
    statusChanceBonusPct: 16,
    dodgeChanceBonusPct: 12,
    wardPotencyMultiplier: 1.0,
    summonStrengthBonusPct: 0,
    summonBlockChance: 0,
    combatStartAutoSummon: false,
    ghostPetSynergyPct: 50,
  },
  monk: {
    archetype: 'monk',
    title: 'Stance, Chi Flow & Martial Proficiency',
    shortTag: '+55% Quarterstaff (1.55×) · +85% Unarmed (1.85×) · Unbroken Flow',
    accentHex: '#F59E0B',
    summary:
      'Burst Tempo Martial Artist: shifts Tiger, Crane & Turtle stances to stack Unbroken Flow (max 3), channeling +55% Quarterstaff or +85% Unarmed weapon compensation without runaway stat inflation.',
    statBoostSummary: '+18% ATK, +20% SPD, +12% MAG, +8% HP/DEF, +10% CRIT',
    statBoosts: { hpPct: 8, atkPct: 18, magPct: 12, defPct: 8, spdPct: 20, critFlat: 10 },
    bonuses: [
      'Unbroken Flow: Shifting Stances grants +1 Flow (max 3); at 3 Flow, next attack gains +40% additive DMG & refunds 20 Chi Mana',
      '2H Quarterstaff (+55% additive DMG, locks Off-Hand) OR Unarmed (+85% additive strike power with no Weapon or Off-Hand)',
      'Tiger (+24% ATK), Crane (+20% CRIT & 1.65× Riposte), Turtle (+32% DEF & +20 Mana on shift)',
    ],
    elementalDmgBonusPct: 10,
    astralDmgBonusPct: 16,
    physicalBleedDmgBonusPct: 16,
    bloodMagicBonusPct: 0,
    hexPotencyBonusPct: 0,
    statusDotPotencyBonusPct: 0,
    statusDurationBonusTurns: 0,
    statusChanceBonusPct: 12,
    dodgeChanceBonusPct: 24,
    wardPotencyMultiplier: 1.25,
    summonStrengthBonusPct: 0,
    summonBlockChance: 0,
    combatStartAutoSummon: false,
  },
  sword_dancer: {
    archetype: 'sword_dancer',
    title: 'Astral Sword-Dancer & Shehai Proficiency',
    shortTag: '+25% Sword / Pure Shehai · Soul-Forged Edge · Counter & Riposte',
    accentHex: '#38BDF8',
    summary:
      'Evasive Spellblade Hybrid: deals +25% Sword damage (or Pure Shehai Astral Blade when unarmed), orbits up to 3 Spirit Blades (+20% INT slash with 50% AoE cleave & +8% mitigation each), and weaves Dodge Momentum, Counter & Riposte.',
    statBoostSummary: '+18% MAG, +15% ATK, +18% SPD, +8% HP/DEF, +10% CRIT',
    statBoosts: { hpPct: 8, atkPct: 15, magPct: 18, defPct: 8, spdPct: 18, critFlat: 10 },
    bonuses: [
      'Soul-Forged Edge: Martial hits & Sword-Forms manifest +1 Spirit Blade (max 3; +20% INT slash with 50% AoE cleave & +8% mitigation each)',
      '+25% Sword Damage OR Unarmed Pure Shehai Astral Blade scaling off INT + DEX',
      'Counter & Riposte: Dodging grants +1 Spirit Blade, +15% SPD/ATK/MAG (2T) & Extra Turn; Defend + Dodge refunds 33% Max Ward',
      'Meditate Mastery: Recover Ward, HP & Astral Mana across tranquil meditative turns',
    ],
    elementalDmgBonusPct: 0,
    astralDmgBonusPct: 22,
    physicalBleedDmgBonusPct: 15,
    bloodMagicBonusPct: 0,
    hexPotencyBonusPct: 0,
    statusDotPotencyBonusPct: 0,
    statusDurationBonusTurns: 0,
    statusChanceBonusPct: 10,
    dodgeChanceBonusPct: 22,
    wardPotencyMultiplier: 1.25,
    summonStrengthBonusPct: 0,
    summonBlockChance: 0,
    combatStartAutoSummon: false,
  },
  skald: {
    archetype: 'skald',
    title: 'Runic Cadence, Rolling Buffer & War-Horn Proficiency',
    shortTag: '+18% ATK · +14% DEF · +14% HP · +12% MAG · Rolling Note Songs',
    accentHex: '#D9A441',
    summary:
      'Frontline Rhythm & Melody Bruiser: chains 4 monotone melee Notes (Iron Strike D3, Horn Call F3, Steel Ring A3, Battle Cry C4) into a rolling FIFO note buffer, auto-firing free end-of-turn Songs and Crescendo finales.',
    statBoostSummary: '+18% ATK, +14% DEF, +14% HP, +12% MAG, +10% SPD, +6% CRIT',
    statBoosts: { hpPct: 14, atkPct: 18, magPct: 12, defPct: 14, spdPct: 10, critFlat: 6 },
    bonuses: [
      '+18% ATK, +14% DEF, +14% Max HP, +12% MAG, +10% SPD & +6% CRIT (Applied to Hero Totals)',
      'Rolling Note Buffer (3 slots FIFO; 4 on Harmonic Skald): Playing Note I–IV triggers a monotone Web Audio tone + melee strike and chains auto-triggered Songs for free at turn end',
      'Anti-Spam Tactical Tempo: Completed Songs reset the buffer and gain Echoed (1T) so players weave overlapping melodies',
      '+20% Physical & +18% Storm/Sonic Song Damage + +20% Ward Potency (Shield-Wall Saga & Steel Ring)',
    ],
    elementalDmgBonusPct: 18,
    astralDmgBonusPct: 10,
    physicalBleedDmgBonusPct: 20,
    bloodMagicBonusPct: 0,
    hexPotencyBonusPct: 0,
    statusDotPotencyBonusPct: 12,
    statusDurationBonusTurns: 0,
    statusChanceBonusPct: 15,
    dodgeChanceBonusPct: 0,
    wardPotencyMultiplier: 1.2,
    summonStrengthBonusPct: 0,
    summonBlockChance: 0,
    combatStartAutoSummon: false,
  },
};

export const LINEAGE_THEME_CLASSES: Record<
  ArchetypeId,
  { text: string; border: string; badge: string; panelBorder: string }
> = {
  mage: {
    text: 'text-[#4BA3C7]',
    border: 'border-[#4BA3C7]/45',
    badge: 'border-[#4BA3C7]/50 bg-[#4BA3C7]/15 text-[#E0F2FE]',
    panelBorder: 'border-[#4BA3C7]/40',
  },
  warrior: {
    text: 'text-[#D97736]',
    border: 'border-[#D97736]/45',
    badge: 'border-[#D97736]/50 bg-[#D97736]/15 text-[#FFEDD5]',
    panelBorder: 'border-[#D97736]/40',
  },
  rogue: {
    text: 'text-[#2FB573]',
    border: 'border-[#2FB573]/45',
    badge: 'border-[#2FB573]/50 bg-[#2FB573]/15 text-[#D1FAE5]',
    panelBorder: 'border-[#2FB573]/40',
  },
  warden: {
    text: 'text-[#14B8A6]',
    border: 'border-[#14B8A6]/45',
    badge: 'border-[#14B8A6]/50 bg-[#14B8A6]/15 text-[#CCFBF1]',
    panelBorder: 'border-[#14B8A6]/40',
  },
  blood_mage: {
    text: 'text-[#EF4444]',
    border: 'border-[#DC2626]/50',
    badge: 'border-[#DC2626]/55 bg-[#DC2626]/15 text-[#FEE2E2]',
    panelBorder: 'border-[#DC2626]/45',
  },
  shadowmancer: {
    text: 'text-[#A78BFA]',
    border: 'border-[#8B5CF6]/50',
    badge: 'border-[#8B5CF6]/55 bg-[#8B5CF6]/15 text-[#EDE9FE]',
    panelBorder: 'border-[#8B5CF6]/45',
  },
  monk: {
    text: 'text-[#F59E0B]',
    border: 'border-[#F59E0B]/50',
    badge: 'border-[#F59E0B]/55 bg-[#F59E0B]/15 text-[#FEF3C7]',
    panelBorder: 'border-[#F59E0B]/45',
  },
  sword_dancer: {
    text: 'text-[#38BDF8]',
    border: 'border-[#0EA5E9]/50',
    badge: 'border-[#0EA5E9]/55 bg-[#0EA5E9]/15 text-[#E0F2FE]',
    panelBorder: 'border-[#0EA5E9]/45',
  },
  exorcist: {
    text: 'text-[#FACC15]',
    border: 'border-[#EAB308]/50',
    badge: 'border-[#EAB308]/55 bg-[#EAB308]/15 text-[#FEF9C3]',
    panelBorder: 'border-[#EAB308]/45',
  },
  skald: {
    text: 'text-[#FBBF24]',
    border: 'border-[#D9A441]/55',
    badge: 'border-[#D9A441]/60 bg-[#D9A441]/15 text-[#FEF3C7]',
    panelBorder: 'border-[#D9A441]/45',
  },
};

export function getLineageProficiency(archetype: ArchetypeId): LineageProficiencySpec {
  return LINEAGE_PROFICIENCIES[archetype];
}

export function applyLineageStatBoosts(
  archetype: ArchetypeId,
  totals: { maxHp: number; atk: number; mag: number; def: number; spd: number; crit: number }
): { maxHp: number; atk: number; mag: number; def: number; spd: number; crit: number } {
  const boosts = LINEAGE_PROFICIENCIES[archetype].statBoosts;
  return {
    maxHp: Math.round(totals.maxHp * (1 + boosts.hpPct / 100)),
    atk: Math.round(totals.atk * (1 + boosts.atkPct / 100)),
    mag: Math.round(totals.mag * (1 + boosts.magPct / 100)),
    def: Math.round(totals.def * (1 + boosts.defPct / 100)),
    spd: Math.round(totals.spd * (1 + boosts.spdPct / 100)),
    crit: totals.crit + boosts.critFlat,
  };
}

export function getWardenStartSummonRoll(tier: number): {
  guaranteedCount: number;
  bonusChancePct: number;
  maxPossible: number;
} {
  const clamped = Math.max(1, Math.min(10, Math.round(tier)));
  if (clamped >= 10) {
    return { guaranteedCount: 3, bonusChancePct: 0, maxPossible: 3 };
  }
  if (clamped >= 5) {
    const bonusChancePct = (clamped - 5) * 20;
    return {
      guaranteedCount: 2,
      bonusChancePct,
      maxPossible: bonusChancePct > 0 ? 3 : 2,
    };
  }
  const bonusChancePct = (clamped - 1) * 20;
  return {
    guaranteedCount: 1,
    bonusChancePct,
    maxPossible: bonusChancePct > 0 ? 2 : 1,
  };
}

export function rollWardenStartSummonCount(
  tier: number,
  rng: () => number = Math.random
): number {
  const { guaranteedCount, bonusChancePct } = getWardenStartSummonRoll(tier);
  const extra = bonusChancePct > 0 && rng() < bonusChancePct / 100 ? 1 : 0;
  return Math.min(LINEAGE_MAX_ACTIVE_SUMMONS, guaranteedCount + extra);
}

const TIER_RESOURCE_COST_ANCHORS: Record<number, number> = {
  1: 38,
  2: 65,
  3: 98,
  4: 138,
  5: 185,
  6: 235,
  7: 290,
  8: 355,
  9: 430,
  10: 520,
};

function getSkillTierRelativeWeight(skill: SkillDefinition): number {
  const tier = Math.max(1, Math.min(10, Math.round(skill.tierUnlock || 1)));
  if (skill.archetype === 'rogue') {
    return 0.82 + Math.min(0.42, Math.max(0, skill.resourceCost - 1) * 0.14);
  }
  const expectedRaw = 16 + (tier - 1) * 3.8;
  return Math.max(0.72, Math.min(1.36, skill.resourceCost / expectedRaw));
}

export function isBloodWardMageAscension(
  ascId?: ClassAscensionId | null
): boolean {
  return ascId === 'blood_mage_ward_mage' || ascId === 'blood_mage_reaver';
}

export function getSkillHpCost(
  skill: SkillDefinition,
  activeArchetype: ArchetypeId,
  heroMaxHp: number,
  hasCostReduction: boolean | number = false,
  ascId?: ClassAscensionId | null
): number {
  if (activeArchetype === 'blood_mage' && isBloodWardMageAscension(ascId)) {
    return 0;
  }
  const safeMaxHp = Math.max(1, Math.round(heroMaxHp));
  const reductionFrac =
    typeof hasCostReduction === 'number' ? hasCostReduction : hasCostReduction ? 0.15 : 0;
  if (typeof skill.hpCostPct === 'number' && skill.hpCostPct > 0) {
    const pct = skill.hpCostPct * (1 - reductionFrac);
    return Math.max(1, Math.round(safeMaxHp * pct));
  }
  if (activeArchetype === 'blood_mage' && skill.resourceCost > 0) {
    const tier = Math.max(1, Math.min(10, Math.round(skill.tierUnlock || 1)));
    const rel = getSkillTierRelativeWeight(skill);
    const tierBasePct = 0.028 + (tier - 1) * 0.009 + (rel - 1) * 0.015;
    const convertedPct = Math.max(0.025, Math.min(0.14, tierBasePct));
    const pct = convertedPct * (1 - reductionFrac);
    return Math.max(1, Math.round(safeMaxHp * pct));
  }
  return 0;
}

export function getAdaptedSkillCost(
  skill: SkillDefinition,
  activeArchetype: ArchetypeId,
  hasCostReduction: boolean | number = false,
  ascId?: ClassAscensionId | null,
  weaponSpellCostPct = 0,
  options?: { heroTier?: number; skillRank?: number }
): number {
  const isWardMage = activeArchetype === 'blood_mage' && isBloodWardMageAscension(ascId);
  if (!isWardMage && typeof skill.hpCostPct === 'number' && skill.hpCostPct > 0) {
    return 0;
  }
  if (activeArchetype === 'blood_mage' && !isWardMage) {
    return 0;
  }
  if (skill.resourceCost <= 0 && !isWardMage) {
    return 0;
  }

  const rawSkillTier = Math.max(1, Math.min(10, Math.round(skill.tierUnlock || 1)));
  // Exclusive lineage skills share tierUnlock: 1 and scale with hero progression
  const tier =
    rawSkillTier === 1 && skill.archetype !== 'universal' && options?.heroTier
      ? Math.max(1, Math.min(10, Math.round(options.heroTier)))
      : rawSkillTier;
  const reductionFrac =
    typeof hasCostReduction === 'number' ? hasCostReduction : hasCostReduction ? 0.15 : 0;
  const weaponCostMult = Math.max(0.25, 1 + weaponSpellCostPct / 100);

  if (activeArchetype === 'rogue') {
    let chargeCost: number;
    if (skill.archetype === 'rogue') {
      const tierFloor =
        tier <= 2 ? 1 : tier <= 4 ? 2 : tier <= 6 ? 3 : tier <= 8 ? 3 : 4;
      const tierCap =
        tier <= 2 ? 2 : tier <= 4 ? 3 : tier <= 6 ? 4 : tier <= 8 ? 5 : 6;
      chargeCost = Math.min(tierCap, Math.max(tierFloor, skill.resourceCost + Math.floor((tier - 1) / 4)));
    } else {
      chargeCost = tier <= 2 ? 1 : tier <= 4 ? 2 : tier <= 6 ? 3 : tier <= 8 ? 4 : 5;
    }
    if (reductionFrac > 0 && chargeCost >= 3) {
      chargeCost = Math.max(2, Math.floor(chargeCost * (1 - reductionFrac)));
    }
    if (weaponSpellCostPct !== 0) {
      chargeCost = Math.max(1, Math.round(chargeCost * weaponCostMult));
    }
    return chargeCost;
  }

  const anchor = TIER_RESOURCE_COST_ANCHORS[tier] ?? 38;
  const effectiveRawCost =
    skill.resourceCost > 0
      ? skill.resourceCost
      : isWardMage && skill.hpCostPct
        ? Math.max(10, Math.round(skill.hpCostPct * 260))
        : skill.resourceCost;
  const expectedRaw = 16 + (rawSkillTier - 1) * 3.8;
  const rel = effectiveRawCost > 0 ? Math.max(0.72, Math.min(1.45, effectiveRawCost / expectedRaw)) : 0.72;
  const classPoolScale =
    activeArchetype === 'monk' ? 0.84 : activeArchetype === 'warrior' ? 0.9 : 1.0;
  const spellWeight = skill.skillKind === 'spell' ? 1.15 : 1.0;
  const rankMult =
    options?.skillRank && options.skillRank > 1
      ? getSkillRankSpec(options.skillRank).resourceCostMultiplier
      : 1.0;

  let baseCost = Math.max(8, Math.round(anchor * rel * classPoolScale * spellWeight * rankMult));
  if (reductionFrac > 0) {
    baseCost = Math.max(6, Math.floor(baseCost * (1 - reductionFrac)));
  }
  if (weaponSpellCostPct !== 0) {
    baseCost = Math.max(6, Math.round(baseCost * weaponCostMult));
  }
  return baseCost;
}

export function getActiveResourceUnitLabel(
  archetype: ArchetypeId,
  ascId?: ClassAscensionId | null
): string {
  switch (archetype) {
    case 'warrior':
      return 'Poise';
    case 'mage':
      return 'Mana';
    case 'rogue':
      return 'Charges';
    case 'warden':
      return 'Spirit';
    case 'blood_mage':
      return isBloodWardMageAscension(ascId) ? 'MP' : 'Blood HP';
    case 'shadowmancer':
      return 'Focus';
    case 'monk':
      return 'Chi Mana';
    case 'sword_dancer':
      return 'Astral Mana';
    case 'exorcist':
      return 'Sigils';
  }
}

export interface HeroResourceDisplayInfo {
  label: string;
  uppercaseLabel: string;
  shortUnit: string;
  accentHex: string;
  usesHpAsResource: boolean;
  usesManaPotions: boolean;
  roleSummary: string;
  generationRule: string;
}

export function getHeroResourceDisplayInfo(
  hero: Pick<HeroBuildState, 'archetype' | 'ascensionId' | 'classAscensions'>
): HeroResourceDisplayInfo {
  const ascId: ClassAscensionId | null =
    hero.classAscensions?.[hero.archetype] ?? hero.ascensionId ?? null;

  switch (hero.archetype) {
    case 'warrior': {
      const ascNote =
        ascId === 'warrior_dreadnought'
          ? ' Dreadnoughts convert Shield Guard blocks into surging Stance Poise counter-windows.'
          : ascId === 'warrior_berserker'
            ? ' Berserkers channel relentless bloodlust and incoming damage directly into Stance Poise.'
            : '';
      return {
        label: 'Stance Poise',
        uppercaseLabel: 'STANCE POISE',
        shortUnit: 'Poise',
        accentHex: '#F97316',
        usesHpAsResource: false,
        usesManaPotions: false,
        roleSummary:
          'Warrior martial battle-energy consumed by heavy cleaves, warcries, and bastion finishers.' +
          ascNote,
        generationRule:
          'Generated in battle via Basic Strikes, Defending/Guarding, and taking incoming hits rather than Mana Philtres.',
      };
    }
    case 'mage':
      return {
        label: 'Astral Mana',
        uppercaseLabel: 'ASTRAL MANA',
        shortUnit: 'Astral Mana',
        accentHex: '#3B82F6',
        usesHpAsResource: false,
        usesManaPotions: true,
        roleSummary:
          ascId === 'mage_astral_omnimancer'
            ? 'Expanded Omnimancer reservoir fueling Elemental Triad convergences and multi-element spells.'
            : ascId === 'mage_shadow_weaver'
              ? 'High-tempo arcane blade conduit fueling MAG-scaled melee strikes, gap-closers, and shadow-weave combos.'
              : 'Arcane spellcasting reservoir fueling Elemental, Astral, and Triad sorceries.',
        generationRule:
          'Scales with MAG, Level, Tier, and Gear Mana bonuses; restored by Basic Astral Strikes, Astral Mana Philtres, and per-turn regeneration.',
      };
    case 'rogue':
      return {
        label: 'Shadow & Blood',
        uppercaseLabel: 'SHADOW & BLOOD',
        shortUnit: 'Charges',
        accentHex: '#84CC16',
        usesHpAsResource: false,
        usesManaPotions: true,
        roleSummary:
          ascId === 'rogue_crimson_duelist'
            ? 'Discrete combo charges spent on lethal Crimson Duelist finishers and bleed-amplified strikes.'
            : ascId === 'rogue_nightblade'
              ? 'Discrete stealth charges fueling Nightblade ambushes, venom rites, and shadow finishers.'
              : 'Discrete combo charge pool fueling agile assassinations, ranged volleys, and finisher skills.',
        generationRule:
          'Earned per Basic Strike, Critical Hit, Bow/Quiver synergy, and Shadow-Mana Phials (starts battle full).',
      };
    case 'warden':
      return {
        label: 'Spirit Bond',
        uppercaseLabel: 'SPIRIT BOND',
        shortUnit: 'Spirit',
        accentHex: '#14B8A6',
        usesHpAsResource: false,
        usesManaPotions: true,
        roleSummary:
          ascId === 'warden_druid'
            ? 'Primal nature reservoir powering shapeshift Aspect Surges across Bear, Dire-Wolf, and Storm-Eagle forms.'
            : 'Living grove energy consumed to summon Pack Companions, fortify Wards, and invoke nature rites.',
        generationRule:
          'Scales with MAG, Max HP, Level, and Gear bonuses; replenished via Strikes, Spirit-Mana Draughts, and pack resonance.',
      };
    case 'blood_mage':
      if (isBloodWardMageAscension(ascId)) {
        return {
          label: 'Bloodward MP',
          uppercaseLabel: 'BLOODWARD MP',
          shortUnit: 'MP',
          accentHex: '#E11D48',
          usesHpAsResource: false,
          usesManaPotions: true,
          roleSummary:
            'Blood Ward Mage shifts casting to standard MP, applies Hemorrhage on every damaging skill, and regenerates dark-crimson Bloodward off enemy Bleed stacks.',
          generationRule:
            'Scales with MAG, Level, Tier, and Gear Mana bonuses; restored by Siphon Pulse, Basic Strikes, and Mana Philtres.',
        };
      }
      return {
        label: 'Blood Pact (HP)',
        uppercaseLabel: 'BLOOD PACT (HP)',
        shortUnit: 'Blood HP',
        accentHex: '#EF4444',
        usesHpAsResource: true,
        usesManaPotions: false,
        roleSummary:
          ascId === 'blood_mage_elder' || ascId === 'blood_mage_crimson_lord'
            ? 'Elder Blood Mage spends HP (stopped at 1 HP) to stack Crimson Charge overflow bursts and shelter inside Deep Mist.'
            : 'Blood Mage spells spend a percentage of HP instead of Mana (clamped at 1 HP); Ward is sustained strictly via Bleed ticks and Siphon Pulse.',
        generationRule:
          'Mirrors Max HP directly. Sustain HP via Siphon Pulse and Health Potions while generating Ward strictly from Hemorrhage bleed ticks.',
      };
    case 'shadowmancer':
      return {
        label: 'Shadow Focus',
        uppercaseLabel: 'SHADOW FOCUS',
        shortUnit: 'Focus',
        accentHex: '#94A3B8',
        usesHpAsResource: false,
        usesManaPotions: true,
        roleSummary:
          ascId === 'shadowmancer_necro_sovereign'
            ? 'Umbral command pool fueling Dread Marshal necromancy, spectral pacts, and soul detonations.'
            : 'Umbral conduit powering Void channeling, Curse hexes, and Shadow Combo finishers.',
        generationRule:
          'Scales with MAG, ATK, and Gear bonuses; replenished via Strikes, Void-Mana Philtres, and DoT/Debuff synergies.',
      };
    case 'monk':
      return {
        label: 'Chi Mana',
        uppercaseLabel: 'CHI MANA',
        shortUnit: 'Chi Mana',
        accentHex: '#F59E0B',
        usesHpAsResource: false,
        usesManaPotions: true,
        roleSummary:
          ascId === 'monk_eight_limb'
            ? 'Martial-spiritual Ki powering dual-stance Eight-Limb flurries and Tiger/Crane/Turtle techniques.'
            : 'Harmonized Ki reservoir powering flowing Martial Stances, palm strikes, and Astral meditation.',
        generationRule:
          'Scales with SPD, MAG, and Level; restored through Tiger/Crane Strikes, Chi-Mana Elixirs, and stance flow.',
      };
    case 'sword_dancer':
      return {
        label: 'Astral Mana',
        uppercaseLabel: 'ASTRAL MANA',
        shortUnit: 'Astral Mana',
        accentHex: '#38BDF8',
        usesHpAsResource: false,
        usesManaPotions: true,
        roleSummary:
          ascId === 'sword_dancer_master_ansei'
            ? 'Shehai blade-spirit energy woven into lethal Ansei swordforms, counters, and astral slashes.'
            : 'Spirit-blade reservoir channeling Spirit Blade summons, Star-Edge arcs, and celestial sword dances.',
        generationRule:
          'Scales with SPD, MAG, and Gear bonuses; restored via Spirit Blade Strikes, Star-Mana Philtres, and offensive weaves.',
      };
  }
  return {
    label: 'Sigils',
    uppercaseLabel: 'SIGILS',
    shortUnit: 'Sigils',
    accentHex: '#EAB308',
    usesHpAsResource: false,
    usesManaPotions: true,
    roleSummary: 'Occult banishment sigils and rites empowering sacred and profane purges.',
    generationRule: 'Built through rites, banish strikes, and combat actions.',
  };
}

export function isElementalElement(element: ElementType): boolean {
  return (
    element === 'fire' ||
    element === 'water' ||
    element === 'storm' ||
    element === 'earth' ||
    element === 'wind'
  );
}

export function getLineageElementDamageMultiplier(
  archetype: ArchetypeId,
  element: ElementType
): { multiplier: number; label?: string } {
  const prof = LINEAGE_PROFICIENCIES[archetype];
  if (prof.elementalDmgBonusPct > 0 && isElementalElement(element)) {
    return {
      multiplier: 1 + prof.elementalDmgBonusPct / 100,
      label: `Lineage +${prof.elementalDmgBonusPct}% Elem`,
    };
  }
  if (prof.astralDmgBonusPct > 0 && element === 'astral') {
    return {
      multiplier: 1 + prof.astralDmgBonusPct / 100,
      label: `Lineage +${prof.astralDmgBonusPct}% Astral`,
    };
  }
  if (prof.physicalBleedDmgBonusPct > 0 && element === 'physical') {
    return {
      multiplier: 1 + prof.physicalBleedDmgBonusPct / 100,
      label: `Lineage +${prof.physicalBleedDmgBonusPct}% Phys`,
    };
  }
  if (prof.bloodMagicBonusPct > 0 && element === 'blood') {
    return {
      multiplier: 1 + prof.bloodMagicBonusPct / 100,
      label: `Blood Mage +${prof.bloodMagicBonusPct}% Blood`,
    };
  }
  if (prof.hexPotencyBonusPct > 0 && element === 'curse') {
    return {
      multiplier: 1 + prof.hexPotencyBonusPct / 100,
      label: `Lineage +${prof.hexPotencyBonusPct}% Hex`,
    };
  }
  return { multiplier: 1.0 };
}

export function getSkillLineageSynergyBadges(
  skill: SkillDefinition,
  archetype: ArchetypeId
): string[] {
  const badges: string[] = [];
  const prof = LINEAGE_PROFICIENCIES[archetype];
  const skillEls: ElementType[] = skill.secondaryElement
    ? [skill.element, skill.secondaryElement]
    : [skill.element];

  if (prof.elementalDmgBonusPct > 0) {
    if (skill.powerMultiplier > 0 && skillEls.some(isElementalElement)) {
      badges.push(`+${prof.elementalDmgBonusPct}% Elem DMG`);
    }
    if (skill.selfBuff === 'ironwall' || skill.selfBuff === 'eclipse_ward') {
      badges.push('+25% Ward');
    }
  }
  if (prof.astralDmgBonusPct > 0 && skill.powerMultiplier > 0 && skillEls.includes('astral')) {
    badges.push(`+${prof.astralDmgBonusPct}% Astral DMG`);
  }

  if (prof.physicalBleedDmgBonusPct > 0) {
    if (skill.powerMultiplier > 0 && skillEls.includes('physical')) {
      badges.push(`+${prof.physicalBleedDmgBonusPct}% Phys DMG`);
    }
    if (skill.appliesStatus === 'bleeding' || skill.secondaryStatus?.id === 'bleeding') {
      badges.push(`+${prof.physicalBleedDmgBonusPct}% Bleed`);
    }
    if (skill.selfBuff === 'ironwall' || skill.selfBuff === 'eclipse_ward') {
      badges.push('+25% Ward');
    }
  }

  if (archetype === 'rogue') {
    const hasEnemyDebuff = Boolean(skill.statModifiers?.some((m) => m.target === 'enemy'));
    if (
      (skill.powerMultiplier > 0 && skillEls.includes('curse')) ||
      skill.appliesStatus === 'cursed' ||
      skill.secondaryStatus?.id === 'cursed' ||
      hasEnemyDebuff
    ) {
      badges.push(`+${prof.hexPotencyBonusPct}% Hex`);
    }
    if (skill.appliesStatus || skill.secondaryStatus) {
      badges.push(`+${prof.statusDotPotencyBonusPct}% Status · +${prof.statusDurationBonusTurns}T`);
    }
    if (skill.selfBuff === 'shadow_evade') {
      badges.push('+33% Lineage Dodge');
    }
  }

  if (archetype === 'warden') {
    if (skill.summon) {
      badges.push(`Auto-Summon · +${prof.summonStrengthBonusPct}% Str`);
    }
    if (skill.selfBuff === 'ironwall' || skill.selfBuff === 'eclipse_ward') {
      badges.push('+20% Ward');
    }
  }

  if (archetype === 'blood_mage') {
    const isBloodSkill = skillEls.includes('blood') || skill.summon?.element === 'blood';
    if (skill.hpCostPct) {
      badges.push(`Blood Pact (${Math.round(skill.hpCostPct * 100)}% HP)`);
    }
    if (skill.powerMultiplier > 0 && skillEls.includes('blood')) {
      badges.push(`+${prof.bloodMagicBonusPct}% Blood Magic`);
    } else if (isBloodSkill && prof.bloodMagicBonusPct > 0) {
      badges.push(`+${prof.bloodMagicBonusPct}% Blood Potency`);
    }
    if (skill.powerMultiplier > 0 && skillEls.includes('curse')) {
      badges.push(`+${prof.hexPotencyBonusPct}% Curse`);
    }
    if (skill.summon) {
      badges.push(skill.summon.element === 'blood' ? 'Blood Summon (+25%)' : 'Blood Summon');
    }
    if (skill.wardGainPct || skill.selfBuff === 'ironwall' || skill.selfBuff === 'eclipse_ward') {
      badges.push('+45% Ward');
    }
    if (skill.wardDamageScalePct || skill.hpDamageScalePct) {
      badges.push('HP + Ward Scaling');
    }
    if (skill.lifestealPct) {
      const effectiveDrainPct = isBloodSkill
        ? Math.round(skill.lifestealPct * (1 + prof.bloodMagicBonusPct / 100) * 100)
        : Math.round(skill.lifestealPct * 100);
      badges.push(`${effectiveDrainPct}% HP Drain`);
    }
  }

  if (archetype === 'mage' && skill.secondaryElement) {
    badges.push('Dual-Element Synergy');
  }

  if (archetype === 'shadowmancer') {
    const hasEnemyDebuff = Boolean(skill.statModifiers?.some((m) => m.target === 'enemy'));
    if (skill.comboBuilder) {
      badges.push(`+${skill.comboBuilder.stacks} Combo Builder`);
    }
    if (skill.comboFinisher) {
      badges.push(`Combo Finisher (+${skill.comboFinisher.critChancePerStack}% CRIT/stk)`);
    }
    if (skill.wardGainPct || skill.selfBuff === 'eclipse_ward') {
      badges.push('Spectral Ward');
    }
    if (
      (skill.powerMultiplier > 0 && skillEls.includes('curse')) ||
      skill.appliesStatus === 'cursed' ||
      hasEnemyDebuff
    ) {
      badges.push(`+${prof.hexPotencyBonusPct}% Shadow Hex`);
    }
  }

  if (archetype === 'monk') {
    if (skill.flowGain) {
      badges.push(`+${skill.flowGain} Flow`);
    }
    if (skill.minFlowRequired) {
      badges.push(`Req ${skill.minFlowRequired} Flow`);
    }
    if (skill.isTrueDamage) {
      badges.push('True Damage');
    }
    if (skill.stunAtFlow) {
      badges.push(`Stun @ ${skill.stunAtFlow}+ Flow`);
    }
    if (skill.armorBreakOnCrit) {
      badges.push('Armor Break on Crit');
    }
    if (skill.skillTag === 'unarmed' || skill.skillTag === 'quarterstaff') {
      badges.push('Martial / Staff Synergy');
    }
  }

  if (archetype === 'sword_dancer') {
    if (skill.spiritBladeGain) {
      badges.push(`+${skill.spiritBladeGain} Spirit Blade`);
    } else if (skill.spiritBladeGainOnCritOrKill) {
      badges.push('+1 Blade (Crit/Kill)');
    }
    if (skill.minSpiritBladesRequired) {
      badges.push(`Req ${skill.minSpiritBladesRequired} Blades`);
    }
    if (skill.wardOnIntScale) {
      badges.push(`Ward ${skill.wardOnIntScale}× INT`);
    }
    if (skill.isTrueDamage) {
      badges.push('True Damage');
    }
    if (skill.tempEvasionBonusPct) {
      badges.push(`+${skill.tempEvasionBonusPct}% Evasion`);
    }
    if (skill.armorBreakPct || skill.armorBreakIfShieldedOrDay) {
      badges.push('Armor Break');
    }
    if (skill.skillTag === 'sword_form' || skill.skillTag === 'shehai') {
      badges.push('Sword / Shehai Synergy');
    }
  }

  return badges;
}

// =============================================================================
// CLASS-LINKED ANCESTRAL FRAGMENTS & SLOT A + SLOT B ECHO CREATION SYSTEM
// =============================================================================

export type EchoFragmentRole =
  | 'stun'
  | 'heavy_damage'
  | 'ward_recovery'
  | 'cleanse'
  | 'elemental_dot'
  | 'vulnerability';

export type EchoFlavorCategory =
  | 'elemental_burn'
  | 'mana_drain'
  | 'aoe_detonation'
  | 'ward_recovery'
  | 'heavy_stun'
  | 'armor_break'
  | 'speed_buff'
  | 'crit_multiplier'
  | 'cleanse_dispel';

export const ECHO_FRAGMENT_ROLE_LABELS: Record<EchoFragmentRole, string> = {
  stun: 'Stun Fragment',
  heavy_damage: 'Heavy Damage Fragment',
  ward_recovery: 'Ward Recovery Fragment',
  cleanse: 'Cleanse Fragment',
  elemental_dot: 'Elemental DoT Fragment',
  vulnerability: 'Vulnerability Fragment',
};

export const ECHO_FLAVOR_CATEGORY_LABELS: Record<EchoFlavorCategory, string> = {
  elemental_burn: 'Elemental Burn',
  mana_drain: 'Mana Drain',
  aoe_detonation: 'AoE Detonation',
  ward_recovery: 'Ward Recovery',
  heavy_stun: 'Heavy Stun',
  armor_break: 'Armor Break',
  speed_buff: 'Speed Buffs',
  crit_multiplier: 'Critical Multipliers',
  cleanse_dispel: 'Cleanse & Dispel',
};

export interface AncestralEchoDefinition {
  id: string;
  name: string;
  title: string;
  linkedMilestoneId: string;
  sourceArchetype: ArchetypeId;
  sourceClassTitle: string;
  flavorCategory: EchoFlavorCategory;
  fragmentRole: EchoFragmentRole;
  element: ElementType;
  tierUnlock: number;
  usesPerBattle: 1 | 2;
  freeTurn?: boolean;
  scalingBasis: 'atk' | 'mag' | 'hybrid';
  powerMultiplier: number;
  guaranteedCrit?: boolean;
  ignoreDefPct?: number;
  executeBonusBelow50Pct?: number;
  cleanseHeroNegativeStatuses?: boolean;
  healPct?: number;
  restoreResourcePct?: number;
  selfBuff?: 'ironwall' | 'eclipse_ward' | 'shadow_evade';
  guardTurns?: number;
  evadeTurns?: number;
  inflictStatuses?: Array<{ id: StatusEffectId; chance: number; duration?: number }>;
  shredEnemyDef?: boolean;
  statModifiers?: StatModifierSpec[];
  summon?: SummonCompanionSpec;
  healSummonsPct?: number;
  tideTurnTag: string;
  description: string;
}

export const ANCESTRAL_ECHO_RULES = {
  title: 'Class-Linked Fragments & Echo Creation Menu',
  summary:
    'Unlocking or mastering any class tier adds its signature Ancestral Fragment permanently to your Spell Book. Slot two distinct fragments into Slot A + Slot B to forge a unique Ancestral Echo—castable at any Charge % (+15% Action / +25% Crit or Weakness) with linear potency or at 100% for turn-altering Ultimates.',
  slotRule:
    'Slot A + Slot B forge your active Ancestral Echo. Unlock class milestones across the 8 Lineages (Warrior, Omnimancer, Rogue, Warden, Shadowmancer, Monk, Sword-Dancer, and Blood Mage) to discover powerful hybrid combinations.',
};

export function getMaxEchoSlots(_maxTier?: number): number {
  // Slot A + Slot B two-fragment synthesis architecture
  return 2;
}

export const ANCESTRAL_ECHO_CATALOG: AncestralEchoDefinition[] = [
  // ======================== WARRIOR LINE (Ward Recovery · Heavy Stun · Armor Break) ========================
  {
    id: 'echo_colossus_bastion',
    name: 'Iron Bastion',
    title: 'Phalanx Ward-Core',
    linkedMilestoneId: 'warrior_1',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T1 · Fighter',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'physical',
    tierUnlock: 1,
    usesPerBattle: 2,
    scalingBasis: 'atk',
    powerMultiplier: 1.75,
    selfBuff: 'ironwall',
    guardTurns: 3,
    healPct: 0.15,
    statModifiers: [
      { id: 'temp_def_up', target: 'self', stat: 'def', direction: 'up', durationType: 'temp', pct: 35, turns: 3 },
      { id: 'temp_atk_up', target: 'self', stat: 'atk', direction: 'up', durationType: 'temp', pct: 25, turns: 3 },
    ],
    tideTurnTag: 'Ward Recovery · 3T Guard + +35% DEF',
    description:
      'Warrior T1 (Fighter) Signature Fragment [Ward Recovery]: Smash for 175% ATK, invoke 3T Ward Guard, mend 15% HP, and raise +35% DEF & +25% ATK (3T).',
  },
  {
    id: 'echo_warrior_armor_break',
    name: 'Siege Maul',
    title: 'Wall-Shattering Armor Break',
    linkedMilestoneId: 'warrior_2',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T2 · Footman',
    flavorCategory: 'armor_break',
    fragmentRole: 'vulnerability',
    element: 'physical',
    tierUnlock: 2,
    usesPerBattle: 2,
    scalingBasis: 'atk',
    powerMultiplier: 2.35,
    ignoreDefPct: 0.45,
    shredEnemyDef: true,
    inflictStatuses: [{ id: 'bleeding', chance: 0.85, duration: 3 }],
    statModifiers: [
      { id: 'temp_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'temp', pct: 38, turns: 3 },
    ],
    tideTurnTag: 'Armor Break · -38% DEF + Shred',
    description:
      'Warrior T2 (Footman) Signature Fragment [Armor Break]: Crush for 235% ATK ignoring 45% DEF, shatter enemy armor (-38% DEF, 3T), and inflict Bleeding.',
  },
  {
    id: 'echo_warrior_heavy_stun',
    name: 'Shock Roar',
    title: 'Concussive Heavy Stun',
    linkedMilestoneId: 'warrior_3',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T3 · Knight',
    flavorCategory: 'heavy_stun',
    fragmentRole: 'stun',
    element: 'physical',
    tierUnlock: 3,
    usesPerBattle: 2,
    scalingBasis: 'atk',
    powerMultiplier: 2.2,
    inflictStatuses: [
      { id: 'stunned', chance: 0.85 },
      { id: 'bleeding', chance: 0.8, duration: 3 },
    ],
    statModifiers: [
      { id: 'temp_atk_up', target: 'self', stat: 'atk', direction: 'up', durationType: 'temp', pct: 35, turns: 3 },
    ],
    tideTurnTag: 'Heavy Stun · 85% Stun + +35% ATK',
    description:
      'Warrior T3 (Knight) Signature Fragment [Heavy Stun]: Unleash a 220% ATK seismic roar with 85% Stun chance, Bleeding (3T), and +35% ATK (3T).',
  },
  {
    id: 'echo_warrior_titan_ward',
    name: 'Earth Pillar',
    title: 'Impenetrable Bastion Ward',
    linkedMilestoneId: 'warrior_4',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T4 · Vanguard',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'earth',
    tierUnlock: 4,
    usesPerBattle: 1,
    scalingBasis: 'atk',
    powerMultiplier: 1.9,
    healPct: 0.3,
    selfBuff: 'ironwall',
    guardTurns: 3,
    statModifiers: [
      { id: 'temp_all_up', target: 'self', stat: 'all', direction: 'up', durationType: 'temp', pct: 30, turns: 3 },
    ],
    tideTurnTag: 'Ward Recovery · +30% All + 30% HP',
    description:
      'Warrior T4 (Vanguard) Signature Fragment [Ward Recovery]: Slam for 190% Earth damage, restore 30% HP, invoke 3T Ward Guard, and grant +30% All Stats (3T).',
  },
  {
    id: 'echo_pale_toll',
    name: 'Astral Ruin',
    title: 'Apex Armor Break & Execution',
    linkedMilestoneId: 'warrior_5',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T5 · Marshal',
    flavorCategory: 'armor_break',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 5,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.6,
    executeBonusBelow50Pct: 0.4,
    shredEnemyDef: true,
    ignoreDefPct: 0.6,
    statModifiers: [
      { id: 'perm_all_down', target: 'enemy', stat: 'all', direction: 'down', durationType: 'permanent', pct: 28 },
    ],
    tideTurnTag: 'Armor Break · 360% Execute + ∞ Ruin',
    description:
      'Warrior T5 (Marshal) Signature Fragment [Armor Break]: Deliver a 360% execution (+40% <50% HP), ignore 60% DEF, shred armor, and inflict -28% All Stats (∞).',
  },
  {
    id: 'echo_warrior_6_vanguard',
    name: 'Earth Counter',
    title: 'Vanguard Ward & Shockwave',
    linkedMilestoneId: 'warrior_6',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T6 · Guardian',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'earth',
    tierUnlock: 6,
    usesPerBattle: 1,
    scalingBasis: 'atk',
    powerMultiplier: 2.45,
    healPct: 0.35,
    selfBuff: 'ironwall',
    guardTurns: 3,
    statModifiers: [
      { id: 'temp_def_up', target: 'self', stat: 'def', direction: 'up', durationType: 'temp', pct: 42, turns: 3 },
      { id: 'temp_atk_up', target: 'self', stat: 'atk', direction: 'up', durationType: 'temp', pct: 32, turns: 3 },
    ],
    tideTurnTag: 'Ward Recovery · 35% HP + +42% DEF',
    description:
      'Warrior T6 (Guardian) Signature Fragment [Ward Recovery]: Smash for 245% Earth DMG, restore 35% HP, raise 3T Guard, and grant +42% DEF & +32% ATK (3T).',
  },
  {
    id: 'echo_warrior_7_cataphract',
    name: 'Siege Lance',
    title: 'Armor-Piercing Lance Breach',
    linkedMilestoneId: 'warrior_7',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T7 · Bulwark',
    flavorCategory: 'armor_break',
    fragmentRole: 'vulnerability',
    element: 'physical',
    tierUnlock: 7,
    usesPerBattle: 1,
    scalingBasis: 'atk',
    powerMultiplier: 3.1,
    ignoreDefPct: 0.65,
    shredEnemyDef: true,
    inflictStatuses: [{ id: 'bleeding', chance: 1.0, duration: 3 }],
    statModifiers: [
      { id: 'temp_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'temp', pct: 48, turns: 3 },
    ],
    tideTurnTag: 'Armor Break · 65% Pierce + -48% DEF',
    description:
      'Warrior T7 (Bulwark) Signature Fragment [Armor Break]: Impale for 310% ATK ignoring 65% DEF, shred armor (-48% DEF, 3T), and inflict guaranteed Bleeding.',
  },
  {
    id: 'echo_warrior_8_titan',
    name: 'Earth Crater',
    title: 'Colossal Heavy Stun',
    linkedMilestoneId: 'warrior_8',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T8 · Dreadnought',
    flavorCategory: 'heavy_stun',
    fragmentRole: 'stun',
    element: 'earth',
    tierUnlock: 8,
    usesPerBattle: 1,
    scalingBasis: 'atk',
    powerMultiplier: 3.35,
    inflictStatuses: [
      { id: 'stunned', chance: 0.95 },
      { id: 'slowed', chance: 1.0, duration: 3 },
    ],
    statModifiers: [
      { id: 'temp_def_up', target: 'self', stat: 'def', direction: 'up', durationType: 'temp', pct: 45, turns: 3 },
    ],
    tideTurnTag: 'Heavy Stun · 95% Stun + 335% Earth',
    description:
      'Warrior T8 (Dreadnought) Signature Fragment [Heavy Stun]: Crush the battlefield for 335% Earth DMG with 95% Stun, Slowed (3T), and +45% Hero DEF (3T).',
  },
  {
    id: 'echo_warrior_9_conqueror',
    name: 'Storm Halo',
    title: 'Sovereign Arsenal Surge',
    linkedMilestoneId: 'warrior_9',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T9 · Juggernaut',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'storm',
    tierUnlock: 9,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.95,
    healPct: 0.42,
    selfBuff: 'eclipse_ward',
    guardTurns: 3,
    restoreResourcePct: 0.6,
    statModifiers: [
      { id: 'temp_all_up', target: 'self', stat: 'all', direction: 'up', durationType: 'temp', pct: 38, turns: 3 },
    ],
    tideTurnTag: 'Ward Recovery · 42% HP + +38% All',
    description:
      'Warrior T9 (Juggernaut) Signature Fragment [Ward Recovery]: 295% Storm sweep restoring 42% HP & 60% Poise, invoking 3T Guard, and granting +38% All Stats (3T).',
  },
  {
    id: 'echo_warrior_10_godslayer',
    name: 'Star Split',
    title: 'Warlord Ultimate Execution',
    linkedMilestoneId: 'warrior_10',
    sourceArchetype: 'warrior',
    sourceClassTitle: 'Warrior T10 · Warlord',
    flavorCategory: 'armor_break',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 10,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 4.45,
    guaranteedCrit: true,
    executeBonusBelow50Pct: 0.5,
    ignoreDefPct: 0.75,
    shredEnemyDef: true,
    statModifiers: [
      { id: 'perm_all_down', target: 'enemy', stat: 'all', direction: 'down', durationType: 'permanent', pct: 32 },
    ],
    tideTurnTag: 'Armor Break · 445% Crit + -32% All ∞',
    description:
      'Warrior T10 (Warlord) Signature Fragment [Armor Break]: Guaranteed-Crit 445% Astral cleave (+50% <50% HP), 75% DEF pierce, and -32% All Enemy Stats (∞).',
  },

  // ======================== MAGE LINE (Elemental Burn · Mana Drain · AoE Detonation) ========================
  {
    id: 'echo_solar_zenith',
    name: 'Solar Flare',
    title: 'Incinerating Elemental Burn',
    linkedMilestoneId: 'mage_1',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T1 · Apprentice',
    flavorCategory: 'elemental_burn',
    fragmentRole: 'heavy_damage',
    element: 'fire',
    tierUnlock: 1,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 2.95,
    guaranteedCrit: true,
    ignoreDefPct: 0.45,
    inflictStatuses: [
      { id: 'burning', chance: 1.0, duration: 3 },
      { id: 'blind', chance: 0.75, duration: 2 },
    ],
    tideTurnTag: 'Elemental Burn · 295% Crit + Burn',
    description:
      'Omnimancer T1 (Apprentice) Signature Fragment [Elemental Burn]: Call down a 295% Fire solar lance that always Crits, pierces 45% DEF, and inflicts Burning (3T) & Blind.',
  },
  {
    id: 'echo_mage_mana_drain',
    name: 'Tidal Siphon',
    title: 'Tidal Mana Drain & Leech',
    linkedMilestoneId: 'mage_2',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T2 · Mage',
    flavorCategory: 'mana_drain',
    fragmentRole: 'elemental_dot',
    element: 'water',
    tierUnlock: 2,
    usesPerBattle: 2,
    scalingBasis: 'mag',
    powerMultiplier: 2.05,
    restoreResourcePct: 0.55,
    inflictStatuses: [
      { id: 'drenched', chance: 1.0, duration: 3 },
      { id: 'slowed', chance: 0.9, duration: 3 },
    ],
    statModifiers: [
      { id: 'temp_mag_up', target: 'self', stat: 'mag', direction: 'up', durationType: 'temp', pct: 35, turns: 3 },
    ],
    tideTurnTag: 'Mana Drain · +55% Resource + +35% MAG',
    description:
      'Omnimancer T2 (Mage) Signature Fragment [Mana Drain]: Siphon 205% Water/Astral essence to restore 55% Resource, raise +35% MAG (3T), and inflict Drenched & Slowed.',
  },
  {
    id: 'echo_duat_nightveil',
    name: 'Void Blast',
    title: 'Abyssal AoE Detonation',
    linkedMilestoneId: 'mage_3',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T3 · Sorcerer',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'elemental_dot',
    element: 'curse',
    tierUnlock: 3,
    usesPerBattle: 2,
    scalingBasis: 'mag',
    powerMultiplier: 2.3,
    selfBuff: 'shadow_evade',
    evadeTurns: 2,
    inflictStatuses: [
      { id: 'cursed', chance: 1.0, duration: 3 },
      { id: 'slowed', chance: 0.95, duration: 3 },
      { id: 'blind', chance: 0.9, duration: 3 },
    ],
    tideTurnTag: 'AoE Detonation · Triple Status + Evade',
    description:
      'Omnimancer T3 (Sorcerer) Signature Fragment [AoE Detonation]: Erupt a 230% Curse shockwave applying Cursed, Slowed & Blind while cloaking you in 2T Shadow Evade.',
  },
  {
    id: 'echo_elemental_convergence',
    name: 'Storm Deluge',
    title: 'Storm-Gale AoE Detonation',
    linkedMilestoneId: 'mage_4',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T4 · Warlock',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'vulnerability',
    element: 'storm',
    tierUnlock: 4,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 2.65,
    shredEnemyDef: true,
    restoreResourcePct: 0.35,
    inflictStatuses: [
      { id: 'drenched', chance: 1.0, duration: 3 },
      { id: 'slowed', chance: 1.0, duration: 3 },
      { id: 'stunned', chance: 0.85, duration: 1 },
    ],
    statModifiers: [
      { id: 'temp_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'temp', pct: 32, turns: 3 },
    ],
    tideTurnTag: 'AoE Detonation · Drenched + Stun + -32% DEF',
    description:
      'Omnimancer T4 (Warlock) Signature Fragment [AoE Detonation]: Crash a 265% Storm tempest priming Drenched, Slowed & 85% Stun, -32% DEF (3T), and restoring 35% Resource.',
  },
  {
    id: 'echo_sage_eclipse_siphon',
    name: 'Star Conduit',
    title: 'Grand Mana Drain & Cosmic Suspend',
    linkedMilestoneId: 'mage_5',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T5 · Sage',
    flavorCategory: 'mana_drain',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 5,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 3.45,
    ignoreDefPct: 0.65,
    restoreResourcePct: 0.75,
    inflictStatuses: [
      { id: 'suspended', chance: 0.8, duration: 1 },
      { id: 'slowed', chance: 1.0, duration: 3 },
    ],
    tideTurnTag: 'Mana Drain · 345% Astral + 75% Resource',
    description:
      'Omnimancer T5 (Sage) Signature Fragment [Mana Drain]: Unleash a 345% Astral beam ignoring 65% DEF, recharging 75% Resource, and locking foes with Suspended & Slowed.',
  },
  {
    id: 'echo_mage_6_battlemage',
    name: 'Flame Forge',
    title: 'Omnimancer Wizard Elemental Burn',
    linkedMilestoneId: 'mage_6',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T6 · Wizard',
    flavorCategory: 'elemental_burn',
    fragmentRole: 'elemental_dot',
    element: 'fire',
    tierUnlock: 6,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 2.95,
    selfBuff: 'eclipse_ward',
    guardTurns: 2,
    inflictStatuses: [
      { id: 'burning', chance: 1.0, duration: 4 },
      { id: 'armor_break', chance: 1.0, duration: 3 },
    ],
    tideTurnTag: 'Elemental Burn · 295% Fire + 4T Burn',
    description:
      'Omnimancer T6 (Wizard) Signature Fragment [Elemental Burn]: 295% Fire Qi blast inflicting 4T Burning & Armor-Broken while raising 2T Eclipse Ward.',
  },
  {
    id: 'echo_mage_7_spellweaver',
    name: 'Tidal Siphon',
    title: 'Archmage Time-Tide Drain',
    linkedMilestoneId: 'mage_7',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T7 · Archmage',
    flavorCategory: 'mana_drain',
    fragmentRole: 'cleanse',
    element: 'water',
    tierUnlock: 7,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 2.7,
    cleanseHeroNegativeStatuses: true,
    restoreResourcePct: 0.8,
    healPct: 0.35,
    inflictStatuses: [
      { id: 'drenched', chance: 1.0, duration: 3 },
      { id: 'slowed', chance: 1.0, duration: 3 },
    ],
    tideTurnTag: 'Mana Drain · Cleanse + 80% Resource',
    description:
      'Omnimancer T7 (Archmage) Signature Fragment [Mana Drain]: 270% Water spell purging debuffs, restoring 35% HP & 80% Resource, and inflicting Drenched & Slowed.',
  },
  {
    id: 'echo_mage_8_cosmicinvoker',
    name: 'Star Surge',
    title: 'Magus AoE Detonation',
    linkedMilestoneId: 'mage_8',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T8 · Magus',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 8,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 3.75,
    guaranteedCrit: true,
    ignoreDefPct: 0.65,
    inflictStatuses: [
      { id: 'suspended', chance: 0.85, duration: 1 },
      { id: 'blind', chance: 1.0, duration: 3 },
    ],
    tideTurnTag: 'AoE Detonation · 375% Crit + Suspend/Blind',
    description:
      'Omnimancer T8 (Magus) Signature Fragment [AoE Detonation]: Guaranteed-Crit 375% Astral beam ignoring 65% DEF and inflicting Suspended & Blind.',
  },
  {
    id: 'echo_mage_9_grandmagus',
    name: 'Curse Rupture',
    title: 'High Magus Vulnerability Seal',
    linkedMilestoneId: 'mage_9',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T9 · High Magus',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'vulnerability',
    element: 'curse',
    tierUnlock: 9,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 3.4,
    shredEnemyDef: true,
    restoreResourcePct: 0.65,
    inflictStatuses: [
      { id: 'cursed', chance: 1.0, duration: 4 },
      { id: 'slowed', chance: 0.9, duration: 3 },
    ],
    statModifiers: [
      { id: 'perm_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'permanent', pct: 35 },
    ],
    tideTurnTag: 'AoE Detonation · -35% DEF ∞ + 65% Mana',
    description:
      'Omnimancer T9 (High Magus) Signature Fragment [AoE Detonation]: 340% Curse collapse applying Cursed & Slowed, +65% Resource, and Perm -35% Enemy DEF (∞).',
  },
  {
    id: 'echo_mage_10_archsage',
    name: 'Fire Nova',
    title: 'Archon Astral Burn',
    linkedMilestoneId: 'mage_10',
    sourceArchetype: 'mage',
    sourceClassTitle: 'Omnimancer T10 · Archon',
    flavorCategory: 'elemental_burn',
    fragmentRole: 'heavy_damage',
    element: 'fire',
    tierUnlock: 10,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 4.5,
    guaranteedCrit: true,
    ignoreDefPct: 0.8,
    restoreResourcePct: 0.85,
    inflictStatuses: [
      { id: 'burning', chance: 1.0, duration: 4 },
      { id: 'armor_break', chance: 1.0, duration: 3 },
      { id: 'stunned', chance: 0.85, duration: 1 },
    ],
    tideTurnTag: 'Elemental Burn · 450% Crit + 85% Mana',
    description:
      'Omnimancer T10 (Archon) Signature Fragment [Elemental Burn]: Guaranteed-Crit 450% Fire blast (80% pierce) restoring 85% Resource and applying Burning, Armor-Broken & Stun.',
  },

  // ======================== ROGUE LINE (Speed Buffs · Critical Multipliers · Cleanse & Dispel) ========================
  {
    id: 'echo_rogue_windrunner',
    name: 'Quick Tempo',
    title: 'Quicksilver Speed Buff',
    linkedMilestoneId: 'rogue_1',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T1 · Scout',
    flavorCategory: 'speed_buff',
    fragmentRole: 'stun',
    element: 'physical',
    tierUnlock: 1,
    usesPerBattle: 2,
    scalingBasis: 'atk',
    powerMultiplier: 1.8,
    inflictStatuses: [{ id: 'stunned', chance: 0.6 }],
    statModifiers: [
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 40, turns: 3 },
    ],
    tideTurnTag: 'Speed Buffs · +40% SPD + Stagger',
    description:
      'Rogue T1 (Scout) Signature Fragment [Speed Buffs]: Strike at 180% ATK with 60% Stun stagger and surge +40% SPD (3T) to command turn priority.',
  },
  {
    id: 'echo_rogue_crit_viper',
    name: 'Venom Fang',
    title: 'Lethal Critical Multiplier',
    linkedMilestoneId: 'rogue_2',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T2 · Marksman',
    flavorCategory: 'crit_multiplier',
    fragmentRole: 'heavy_damage',
    element: 'physical',
    tierUnlock: 2,
    usesPerBattle: 2,
    scalingBasis: 'atk',
    powerMultiplier: 2.55,
    guaranteedCrit: true,
    inflictStatuses: [
      { id: 'bleeding', chance: 1.0, duration: 3 },
      { id: 'venom', chance: 0.9, duration: 3 },
    ],
    statModifiers: [
      { id: 'temp_crit_up', target: 'self', stat: 'crit', direction: 'up', durationType: 'temp', pct: 35, turns: 3 },
    ],
    tideTurnTag: 'Critical Multipliers · +35% CRIT + Bleed',
    description:
      'Rogue T2 (Marksman) Signature Fragment [Critical Multipliers]: Guaranteed-Crit 255% strike inflicting Bleeding & Venom while granting +35% CRIT Rate (3T).',
  },
  {
    id: 'echo_taweret_rebirth',
    name: 'Mist Mend',
    title: 'Sanctuary Cleanse & Dispel',
    linkedMilestoneId: 'rogue_3',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T3 · Stalker',
    flavorCategory: 'cleanse_dispel',
    fragmentRole: 'cleanse',
    element: 'astral',
    tierUnlock: 3,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 0,
    cleanseHeroNegativeStatuses: true,
    healPct: 0.42,
    restoreResourcePct: 0.45,
    selfBuff: 'shadow_evade',
    evadeTurns: 2,
    guardTurns: 1,
    tideTurnTag: 'Cleanse & Dispel · Purge + 42% HP + Evade',
    description:
      'Rogue T3 (Stalker) Signature Fragment [Cleanse & Dispel]: Purge ALL negative statuses & debuffs, mend 42% HP & 45% Resource, and cloak in 2T Shadow Evade.',
  },
  {
    id: 'echo_chronos_overdrive',
    name: 'Spark Burst',
    title: 'Overclock Speed Buffs',
    linkedMilestoneId: 'rogue_4',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T4 · Ranger',
    flavorCategory: 'speed_buff',
    fragmentRole: 'stun',
    element: 'storm',
    tierUnlock: 4,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'hybrid',
    powerMultiplier: 1.75,
    restoreResourcePct: 0.45,
    inflictStatuses: [{ id: 'stunned', chance: 0.8 }],
    statModifiers: [
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 45, turns: 3 },
      { id: 'temp_crit_up', target: 'self', stat: 'crit', direction: 'up', durationType: 'temp', pct: 25, turns: 3 },
    ],
    tideTurnTag: 'Speed Buffs · Free Turn + +45% SPD',
    description:
      'Rogue T4 (Ranger) Signature Fragment [Speed Buffs]: FREE Bonus Turn! 175% Storm strike (80% Stun), +45% SPD & +25% CRIT (3T), and +45% Resource.',
  },
  {
    id: 'echo_shadowmaster_rupture',
    name: 'Shadow Rend',
    title: 'Apex Crit Multiplier & Cleanse',
    linkedMilestoneId: 'rogue_5',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T5 · Shadow',
    flavorCategory: 'crit_multiplier',
    fragmentRole: 'cleanse',
    element: 'curse',
    tierUnlock: 5,
    usesPerBattle: 1,
    scalingBasis: 'atk',
    powerMultiplier: 3.15,
    guaranteedCrit: true,
    cleanseHeroNegativeStatuses: true,
    executeBonusBelow50Pct: 0.35,
    selfBuff: 'shadow_evade',
    evadeTurns: 2,
    statModifiers: [
      { id: 'temp_crit_up', target: 'self', stat: 'crit', direction: 'up', durationType: 'temp', pct: 40, turns: 3 },
    ],
    tideTurnTag: 'Critical Multipliers · Cleanse + 315% Crit',
    description:
      'Rogue T5 (Shadow) Signature Fragment [Critical Multipliers]: Purge debuffs, veil 2T Evade, +40% CRIT, and strike for guaranteed-Crit 315% (+35% execute).',
  },
  {
    id: 'echo_rogue_6_shinobi',
    name: 'Smoke Veil',
    title: 'Sharpshooter Cleanse & Evade',
    linkedMilestoneId: 'rogue_6',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T6 · Sharpshooter',
    flavorCategory: 'cleanse_dispel',
    fragmentRole: 'cleanse',
    element: 'physical',
    tierUnlock: 6,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.1,
    cleanseHeroNegativeStatuses: true,
    healPct: 0.45,
    restoreResourcePct: 0.6,
    selfBuff: 'shadow_evade',
    evadeTurns: 2,
    inflictStatuses: [{ id: 'bleeding', chance: 1.0, duration: 3 }],
    tideTurnTag: 'Cleanse & Dispel · Purge + 45% HP + Evade',
    description:
      'Rogue T6 (Sharpshooter) Signature Fragment [Cleanse & Dispel]: Purge negative effects, heal 45% HP & 60% Resource, cloak 2T Evade, and volley for 210% Bleed.',
  },
  {
    id: 'echo_rogue_7_masterassassin',
    name: 'Viper Fang',
    title: 'Deadeye Vulnerability Toxin',
    linkedMilestoneId: 'rogue_7',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T7 · Deadeye',
    flavorCategory: 'crit_multiplier',
    fragmentRole: 'vulnerability',
    element: 'physical',
    tierUnlock: 7,
    usesPerBattle: 1,
    scalingBasis: 'atk',
    powerMultiplier: 3.1,
    guaranteedCrit: true,
    shredEnemyDef: true,
    inflictStatuses: [
      { id: 'venom', chance: 1.0, duration: 4 },
      { id: 'bleeding', chance: 1.0, duration: 4 },
    ],
    statModifiers: [
      { id: 'temp_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'temp', pct: 48, turns: 3 },
      { id: 'temp_crit_up', target: 'self', stat: 'crit', direction: 'up', durationType: 'temp', pct: 40, turns: 3 },
    ],
    tideTurnTag: 'Critical Multipliers · +40% CRIT + -48% DEF',
    description:
      'Rogue T7 (Deadeye) Signature Fragment [Critical Multipliers]: Guaranteed-Crit 310% Venom/Bleed execution shredding -48% DEF & raising +40% CRIT (3T).',
  },
  {
    id: 'echo_rogue_8_winddancer',
    name: 'Storm Step',
    title: 'Hawkeye Speed Buff',
    linkedMilestoneId: 'rogue_8',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T8 · Hawkeye',
    flavorCategory: 'speed_buff',
    fragmentRole: 'stun',
    element: 'storm',
    tierUnlock: 8,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.65,
    selfBuff: 'shadow_evade',
    evadeTurns: 2,
    inflictStatuses: [{ id: 'stunned', chance: 0.9 }],
    statModifiers: [
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 60, turns: 3 },
    ],
    tideTurnTag: 'Speed Buffs · Free Turn + +60% SPD',
    description:
      'Rogue T8 (Hawkeye) Signature Fragment [Speed Buffs]: FREE Bonus Turn! 265% Storm strike (90% Stun), 2T Shadow Evade, and +60% SPD (3T).',
  },
  {
    id: 'echo_rogue_9_phantom',
    name: 'Phantom Strike',
    title: 'Reaper True-Damage Crit',
    linkedMilestoneId: 'rogue_9',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T9 · Reaper',
    flavorCategory: 'crit_multiplier',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 9,
    usesPerBattle: 1,
    scalingBasis: 'atk',
    powerMultiplier: 3.95,
    guaranteedCrit: true,
    ignoreDefPct: 0.85,
    executeBonusBelow50Pct: 0.45,
    inflictStatuses: [{ id: 'suspended', chance: 0.85, duration: 1 }],
    tideTurnTag: 'Critical Multipliers · 395% Crit (85% Pierce)',
    description:
      'Rogue T9 (Reaper) Signature Fragment [Critical Multipliers]: Guaranteed-Crit 395% Astral shot ignoring 85% DEF (+45% execute) & inflicting Suspended.',
  },
  {
    id: 'echo_rogue_10_shadowlord',
    name: 'Shadow Zenith',
    title: 'Nightblade Cleanse & Execution',
    linkedMilestoneId: 'rogue_10',
    sourceArchetype: 'rogue',
    sourceClassTitle: 'Rogue T10 · Nightblade',
    flavorCategory: 'cleanse_dispel',
    fragmentRole: 'heavy_damage',
    element: 'physical',
    tierUnlock: 10,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'hybrid',
    powerMultiplier: 4.3,
    guaranteedCrit: true,
    cleanseHeroNegativeStatuses: true,
    healPct: 0.35,
    restoreResourcePct: 0.8,
    selfBuff: 'shadow_evade',
    evadeTurns: 2,
    inflictStatuses: [
      { id: 'bleeding', chance: 1.0, duration: 4 },
      { id: 'venom', chance: 1.0, duration: 4 },
    ],
    tideTurnTag: 'Cleanse & Dispel · Free Turn + 430% Crit',
    description:
      'Rogue T10 (Nightblade) Signature Fragment [Cleanse & Dispel]: FREE Bonus Turn! Purges debuffs, heals 35% HP, 2T Evade, and strikes for guaranteed-Crit 430% Bleed/Venom.',
  },

  // ======================== WARDEN LINE (Primal Ward · Speed · Mana Drain · Stun · Detonation) ========================
  {
    id: 'echo_worldroot_pack',
    name: 'Root Guardian',
    title: 'Twin Guardian Ward Recovery',
    linkedMilestoneId: 'warden_1',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T1 · Initiate',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'earth',
    tierUnlock: 1,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 0,
    selfBuff: 'ironwall',
    guardTurns: 2,
    healSummonsPct: 1.0,
    summon: {
      id: 'ancestral_worldroot_guardian',
      name: 'Root Guardian',
      sprite: 'summon_world_tree_stag',
      element: 'earth',
      role: 'guardian',
      powerMultiplier: 0.85,
      maxHpPct: 0.42,
      durationTurns: 5,
      guardSharePct: 0.28,
      auraStat: { stat: 'def', pct: 15 },
      spawnCount: 2,
    },
    statModifiers: [
      { id: 'temp_all_up', target: 'self', stat: 'all', direction: 'up', durationType: 'temp', pct: 25, turns: 3 },
    ],
    tideTurnTag: 'Ward Recovery · 2× Guardians + +25% All',
    description:
      'Warden T1 (Initiate) Signature Fragment [Ward Recovery]: Summon 2× World-Root Guardians (+15% DEF aura), invoke 2T Guard, heal summons 100%, +25% All Stats.',
  },
  {
    id: 'echo_warden_pack_frenzy',
    name: 'Tide Howl',
    title: 'Pack Haste Speed Buff',
    linkedMilestoneId: 'warden_2',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T2 · Naturalist',
    flavorCategory: 'speed_buff',
    fragmentRole: 'elemental_dot',
    element: 'water',
    tierUnlock: 2,
    usesPerBattle: 2,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.0,
    healSummonsPct: 0.5,
    inflictStatuses: [
      { id: 'drenched', chance: 1.0, duration: 3 },
      { id: 'slowed', chance: 0.85, duration: 2 },
    ],
    statModifiers: [
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 35, turns: 3 },
    ],
    tideTurnTag: 'Speed Buffs · +35% SPD + Heal Pact',
    description:
      'Warden T2 (Naturalist) Signature Fragment [Speed Buffs]: 200% Water rush inflicting Drenched & Slowed, granting +35% SPD (3T) and mending active companions 50%.',
  },
  {
    id: 'echo_warden_spirit_siphon',
    name: 'Water Mend',
    title: 'Spirit Siphon & Cleanse',
    linkedMilestoneId: 'warden_3',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T3 · Thornblade',
    flavorCategory: 'mana_drain',
    fragmentRole: 'cleanse',
    element: 'water',
    tierUnlock: 3,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 1.85,
    cleanseHeroNegativeStatuses: true,
    healPct: 0.3,
    restoreResourcePct: 0.5,
    inflictStatuses: [{ id: 'drenched', chance: 1.0, duration: 3 }],
    tideTurnTag: 'Mana Drain · Cleanse + 50% Resource',
    description:
      'Warden T3 (Thornblade) Signature Fragment [Mana Drain]: 185% Water surge purging negative statuses, healing 30% HP, and restoring 50% Resource.',
  },
  {
    id: 'echo_warden_garuda_stun',
    name: 'Storm Crater',
    title: 'Sky-Sovereign Heavy Stun',
    linkedMilestoneId: 'warden_4',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T4 · Wildkeeper',
    flavorCategory: 'heavy_stun',
    fragmentRole: 'stun',
    element: 'storm',
    tierUnlock: 4,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.65,
    inflictStatuses: [{ id: 'stunned', chance: 0.85 }],
    statModifiers: [
      { id: 'temp_atk_up', target: 'self', stat: 'atk', direction: 'up', durationType: 'temp', pct: 30, turns: 3 },
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 30, turns: 3 },
    ],
    tideTurnTag: 'Heavy Stun · 265% Storm + 85% Stun',
    description:
      'Warden T4 (Wildkeeper) Signature Fragment [Heavy Stun]: 265% Storm dive with 85% Stun chance while rallying +30% ATK & SPD (3T).',
  },
  {
    id: 'echo_warden_yggdrasil_pyre',
    name: 'Flame Bloom',
    title: 'Keeper AoE Detonation',
    linkedMilestoneId: 'warden_5',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T5 · Keeper',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'elemental_dot',
    element: 'fire',
    tierUnlock: 5,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.3,
    healPct: 0.25,
    healSummonsPct: 1.0,
    selfBuff: 'ironwall',
    guardTurns: 2,
    inflictStatuses: [
      { id: 'burning', chance: 1.0, duration: 3 },
      { id: 'armor_break', chance: 1.0, duration: 3 },
    ],
    tideTurnTag: 'AoE Detonation · 330% Pyre + Pact Heal',
    description:
      'Warden T5 (Keeper) Signature Fragment [AoE Detonation]: 330% Fire eruption scorching with Burning & Armor-Broken while healing Hero 25% & Pact 100%.',
  },
  {
    id: 'echo_warden_6_hierophant',
    name: 'Fire Eruption',
    title: 'Wildshaper Elemental DoT',
    linkedMilestoneId: 'warden_6',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T6 · Wildshaper',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'elemental_dot',
    element: 'fire',
    tierUnlock: 6,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.15,
    healSummonsPct: 0.75,
    inflictStatuses: [
      { id: 'burning', chance: 1.0, duration: 4 },
      { id: 'armor_break', chance: 1.0, duration: 3 },
      { id: 'stunned', chance: 0.75, duration: 1 },
    ],
    tideTurnTag: 'AoE Detonation · Triple Impact + 75% Pact',
    description:
      'Warden T6 (Wildshaper) Signature Fragment [AoE Detonation]: 315% Fire blast applying Burning, Armor-Broken & 75% Stun while healing companions 75%.',
  },
  {
    id: 'echo_warden_7_totemsovereign',
    name: 'Storm Bulwark',
    title: 'Elderwood Ward Recovery',
    linkedMilestoneId: 'warden_7',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T7 · Elderwood',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'storm',
    tierUnlock: 7,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.3,
    healPct: 0.4,
    healSummonsPct: 1.0,
    selfBuff: 'ironwall',
    guardTurns: 3,
    statModifiers: [
      { id: 'temp_def_up', target: 'self', stat: 'def', direction: 'up', durationType: 'temp', pct: 45, turns: 3 },
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 30, turns: 3 },
    ],
    tideTurnTag: 'Ward Recovery · 40% HP + +45% DEF + Pact',
    description:
      'Warden T7 (Elderwood) Signature Fragment [Ward Recovery]: 230% Storm totem surge restoring 40% Hero HP & 100% Pack HP with 3T Guard and +45% DEF.',
  },
  {
    id: 'echo_warden_8_astralshepherd',
    name: 'Tide Coils',
    title: 'Stormcaller Heavy Stun',
    linkedMilestoneId: 'warden_8',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T8 · Stormcaller',
    flavorCategory: 'heavy_stun',
    fragmentRole: 'stun',
    element: 'storm',
    tierUnlock: 8,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 3.35,
    inflictStatuses: [
      { id: 'stunned', chance: 0.95 },
      { id: 'drenched', chance: 1.0, duration: 4 },
    ],
    statModifiers: [
      { id: 'temp_spd_down', target: 'enemy', stat: 'spd', direction: 'down', durationType: 'temp', pct: 42, turns: 3 },
    ],
    tideTurnTag: 'Heavy Stun · 95% Stun + 335% Storm',
    description:
      'Warden T8 (Stormcaller) Signature Fragment [Heavy Stun]: 335% Storm serpent-coil surge with 95% Stun, Drenched (4T), and -42% Enemy SPD (3T).',
  },
  {
    id: 'echo_warden_9_chimerabinder',
    name: 'Tidal Rend',
    title: 'High Druid Vulnerability',
    linkedMilestoneId: 'warden_9',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T9 · High Druid',
    flavorCategory: 'armor_break',
    fragmentRole: 'vulnerability',
    element: 'water',
    tierUnlock: 9,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.55,
    shredEnemyDef: true,
    ignoreDefPct: 0.65,
    inflictStatuses: [
      { id: 'drenched', chance: 1.0, duration: 4 },
      { id: 'slowed', chance: 1.0, duration: 4 },
    ],
    statModifiers: [
      { id: 'perm_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'permanent', pct: 35 },
    ],
    tideTurnTag: 'Armor Break · 355% DMG + -35% DEF ∞',
    description:
      'Warden T9 (High Druid) Signature Fragment [Armor Break]: 355% Water abyssal strike ignoring 65% DEF, inflicting Drenched & Slowed, and Perm -35% Enemy DEF (∞).',
  },
  {
    id: 'echo_warden_10_avatargaia',
    name: 'Astral Sanctum',
    title: 'Archdruid Cleanse & Pact',
    linkedMilestoneId: 'warden_10',
    sourceArchetype: 'warden',
    sourceClassTitle: 'Warden T10 · Archdruid',
    flavorCategory: 'cleanse_dispel',
    fragmentRole: 'cleanse',
    element: 'astral',
    tierUnlock: 10,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.85,
    cleanseHeroNegativeStatuses: true,
    healPct: 0.5,
    healSummonsPct: 1.0,
    restoreResourcePct: 0.8,
    selfBuff: 'ironwall',
    guardTurns: 3,
    statModifiers: [
      { id: 'temp_all_up', target: 'self', stat: 'all', direction: 'up', durationType: 'temp', pct: 45, turns: 3 },
    ],
    tideTurnTag: 'Cleanse & Dispel · 50% HP + +45% All + Pact',
    description:
      'Warden T10 (Archdruid) Signature Fragment [Cleanse & Dispel]: 385% Astral blast purging all debuffs, restoring 50% HP, 80% Spirit & 100% Pack HP + 3T Guard.',
  },

  // ======================== BLOOD MAGE LINE (Tier 7–10) ========================
  {
    id: 'echo_revenant_7_sanguimancer',
    name: 'Blood Seal',
    title: 'Carpathian Crimson Ward Fragment',
    linkedMilestoneId: 'blood_mage_7',
    sourceArchetype: 'blood_mage',
    sourceClassTitle: 'Blood Mage T7 · Blood Acolyte',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'blood',
    tierUnlock: 7,
    usesPerBattle: 2,
    scalingBasis: 'mag',
    powerMultiplier: 2.65,
    selfBuff: 'eclipse_ward',
    guardTurns: 3,
    healPct: 0.35,
    inflictStatuses: [{ id: 'bleeding', chance: 1.0, duration: 3 }],
    statModifiers: [
      { id: 'temp_def_up', target: 'self', stat: 'def', direction: 'up', durationType: 'temp', pct: 40, turns: 3 },
    ],
    tideTurnTag: 'Ward Recovery · 35% HP + 3T Blood-Ward',
    description:
      'Blood Mage T7 (Blood Acolyte) Signature Fragment [Ward Recovery]: 265% Blood surge restoring 35% HP, raising 3T Crimson Ward + +40% DEF (3T), and Bleeding.',
  },
  {
    id: 'echo_revenant_8_hemomancer',
    name: 'Blood Vortex',
    title: 'Hemomancer Drain Fragment',
    linkedMilestoneId: 'blood_mage_8',
    sourceArchetype: 'blood_mage',
    sourceClassTitle: 'Blood Mage T8 · Hemomancer',
    flavorCategory: 'mana_drain',
    fragmentRole: 'elemental_dot',
    element: 'blood',
    tierUnlock: 8,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 3.2,
    healPct: 0.42,
    selfBuff: 'eclipse_ward',
    guardTurns: 2,
    inflictStatuses: [
      { id: 'bleeding', chance: 1.0, duration: 4 },
      { id: 'maimed', chance: 1.0, duration: 3 },
    ],
    tideTurnTag: 'Blood Siphon · 320% Blood + 42% Heal',
    description:
      'Blood Mage T8 (Hemomancer) Signature Fragment [Blood Siphon]: Drain 320% Blood damage, mend 42% HP, raise 2T Ward, and inflict 4T Bleeding & Maimed.',
  },
  {
    id: 'echo_revenant_9_revenantlord',
    name: 'Star Pact',
    title: 'Crimson Lord Armor Break',
    linkedMilestoneId: 'blood_mage_9',
    sourceArchetype: 'blood_mage',
    sourceClassTitle: 'Blood Mage T9 · Crimson Lord',
    flavorCategory: 'armor_break',
    fragmentRole: 'vulnerability',
    element: 'astral',
    tierUnlock: 9,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 3.65,
    ignoreDefPct: 0.65,
    shredEnemyDef: true,
    healPct: 0.38,
    inflictStatuses: [{ id: 'suspended', chance: 0.85, duration: 1 }],
    statModifiers: [
      { id: 'perm_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'permanent', pct: 35 },
    ],
    tideTurnTag: 'Armor Break · 65% Pierce + -35% DEF ∞',
    description:
      'Blood Mage T9 (Crimson Lord) Signature Fragment [Armor Break]: 365% Astral lance ignoring 65% DEF, inflicting Suspended, restoring 38% HP & Perm -35% DEF (∞).',
  },
  {
    id: 'echo_revenant_10_nosferatu',
    name: 'Eclipse Crimson',
    title: 'Blood Lord Crimson Finale',
    linkedMilestoneId: 'blood_mage_10',
    sourceArchetype: 'blood_mage',
    sourceClassTitle: 'Blood Mage T10 · Blood Lord',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'heavy_damage',
    element: 'blood',
    tierUnlock: 10,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 4.55,
    guaranteedCrit: true,
    ignoreDefPct: 0.75,
    healPct: 0.5,
    selfBuff: 'eclipse_ward',
    guardTurns: 3,
    inflictStatuses: [
      { id: 'bleeding', chance: 1.0, duration: 4 },
      { id: 'maimed', chance: 1.0, duration: 4 },
    ],
    tideTurnTag: 'Blood-Moon · 455% Crit + 50% HP + 3T Ward',
    description:
      'Blood Mage T10 (Blood Lord) Signature Fragment [Heavy Damage]: Guaranteed-Crit 455% Blood cataclysm ignoring 75% DEF, inflicting Bleeding & Maimed, mending 50% HP, and 3T Ward.',
  },

  // ======================== SHADOWMANCER LINE (Spectral · Ghost Buff · Shadow Hex · Melee Combo) ========================
  {
    id: 'echo_shadowmancer_1_acolyte',
    name: 'Wisp Pulse',
    title: 'Acolyte Spectral Spark',
    linkedMilestoneId: 'shadowmancer_1',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T1 · Acolyte',
    flavorCategory: 'crit_multiplier',
    fragmentRole: 'vulnerability',
    element: 'curse',
    tierUnlock: 1,
    usesPerBattle: 2,
    scalingBasis: 'hybrid',
    powerMultiplier: 1.75,
    inflictStatuses: [{ id: 'cursed', chance: 1.0, duration: 3 }],
    statModifiers: [
      { id: 'temp_crit_up', target: 'self', stat: 'crit', direction: 'up', durationType: 'temp', pct: 22, turns: 3 },
      { id: 'temp_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'temp', pct: 22, turns: 3 },
    ],
    tideTurnTag: 'Spectral Hex · +22% CRIT + -22% DEF',
    description:
      'Shadowmancer T1 (Acolyte) Signature Fragment [Vulnerability]: 175% Curse surge inflicting Cursed, -22% DEF & +22% CRIT (3T).',
  },
  {
    id: 'echo_shadowmancer_2_adept',
    name: 'Ghost Vigil',
    title: 'Armored Ghost Ward-Chant',
    linkedMilestoneId: 'shadowmancer_2',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T2 · Shade',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'astral',
    tierUnlock: 2,
    usesPerBattle: 2,
    scalingBasis: 'hybrid',
    powerMultiplier: 1.95,
    selfBuff: 'eclipse_ward',
    guardTurns: 3,
    healPct: 0.16,
    statModifiers: [
      { id: 'perm_def_up', target: 'self', stat: 'def', direction: 'up', durationType: 'permanent', pct: 20 },
    ],
    tideTurnTag: 'Ghost Ward · 3T Guard + +20% DEF ∞',
    description:
      'Shadowmancer T2 (Shade) Signature Fragment [Ward Recovery]: 195% Astral strike, 3T Ward Guard, 16% HP mend & Perm +20% DEF (∞).',
  },
  {
    id: 'echo_shadowmancer_3_wraithblade',
    name: 'Wraith Crit',
    title: 'High-Crit Scythe Execution',
    linkedMilestoneId: 'shadowmancer_3',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T3 · Wraithblade',
    flavorCategory: 'crit_multiplier',
    fragmentRole: 'heavy_damage',
    element: 'physical',
    tierUnlock: 3,
    usesPerBattle: 2,
    scalingBasis: 'atk',
    powerMultiplier: 2.35,
    guaranteedCrit: true,
    ignoreDefPct: 0.3,
    inflictStatuses: [{ id: 'bleeding', chance: 0.95, duration: 3 }],
    tideTurnTag: 'Guaranteed Crit · 235% ATK + 30% Pierce',
    description:
      'Shadowmancer T3 (Wraithblade) Signature Fragment [Heavy Damage]: Guaranteed-Crit 235% ATK scythe slash ignoring 30% DEF & Bleeding.',
  },
  {
    id: 'echo_shadowmancer_4_conjurer',
    name: 'Decay Cloud',
    title: 'Eternal Shadow Curse',
    linkedMilestoneId: 'shadowmancer_4',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T4 · Conjurer',
    flavorCategory: 'armor_break',
    fragmentRole: 'elemental_dot',
    element: 'curse',
    tierUnlock: 4,
    usesPerBattle: 2,
    scalingBasis: 'mag',
    powerMultiplier: 2.3,
    shredEnemyDef: true,
    inflictStatuses: [
      { id: 'cursed', chance: 1.0, duration: 4 },
      { id: 'slowed', chance: 0.9, duration: 4 },
    ],
    statModifiers: [
      { id: 'perm_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'permanent', pct: 26 },
    ],
    tideTurnTag: 'Shadow Hex · Perm -26% DEF + Cursed',
    description:
      'Shadowmancer T4 (Conjurer) Signature Fragment [Elemental DoT]: 230% Curse eruption with Cursed/Slowed & Perm -26% DEF (∞).',
  },
  {
    id: 'echo_shadowmancer_5_duskweaver',
    name: 'Void Vision',
    title: 'Astral Tempo & Cleanse',
    linkedMilestoneId: 'shadowmancer_5',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T5 · Channeler',
    flavorCategory: 'cleanse_dispel',
    fragmentRole: 'cleanse',
    element: 'astral',
    tierUnlock: 5,
    usesPerBattle: 2,
    scalingBasis: 'mag',
    powerMultiplier: 2.45,
    cleanseHeroNegativeStatuses: true,
    restoreResourcePct: 0.45,
    statModifiers: [
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 34, turns: 3 },
    ],
    tideTurnTag: 'Cleanse · +45% Focus + +34% SPD',
    description:
      'Shadowmancer T5 (Channeler) Signature Fragment [Cleanse]: 245% Astral nova purging debuffs, restoring 45% Focus & +34% SPD (3T).',
  },
  {
    id: 'echo_shadowmancer_6_reaver',
    name: 'Shade Ambush',
    title: 'Shadow-Mist Stun & Shred',
    linkedMilestoneId: 'shadowmancer_6',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T6 · Reaver',
    flavorCategory: 'heavy_stun',
    fragmentRole: 'stun',
    element: 'physical',
    tierUnlock: 6,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.85,
    inflictStatuses: [
      { id: 'stunned', chance: 0.9, duration: 1 },
      { id: 'maimed', chance: 1.0, duration: 3 },
    ],
    tideTurnTag: 'Ghost Ambush · 90% Stun + Maimed',
    description:
      'Shadowmancer T6 (Reaver) Signature Fragment [Stun]: 285% Hybrid strike with 90% Stun & 100% Maimed affliction.',
  },
  {
    id: 'echo_shadowmancer_7_voidcaller',
    name: 'Seraph Mend',
    title: 'Astral Choir Ward & Mend',
    linkedMilestoneId: 'shadowmancer_7',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T7 · Voidcaller',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'astral',
    tierUnlock: 7,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 2.95,
    selfBuff: 'eclipse_ward',
    guardTurns: 3,
    healPct: 0.32,
    statModifiers: [
      { id: 'temp_mag_up', target: 'self', stat: 'mag', direction: 'up', durationType: 'temp', pct: 38, turns: 3 },
    ],
    tideTurnTag: 'Seraph Guard · 32% HP + +38% MAG',
    description:
      'Shadowmancer T7 (Voidcaller) Signature Fragment [Ward Recovery]: 295% Astral lance, 32% HP mend, 3T Ward & +38% MAG (3T).',
  },
  {
    id: 'echo_shadowmancer_8_sovereign',
    name: 'Void Curse',
    title: 'Absolute Shadow Weakening',
    linkedMilestoneId: 'shadowmancer_8',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T8 · Netherlord',
    flavorCategory: 'armor_break',
    fragmentRole: 'vulnerability',
    element: 'curse',
    tierUnlock: 8,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 3.35,
    shredEnemyDef: true,
    ignoreDefPct: 0.5,
    inflictStatuses: [{ id: 'cursed', chance: 1.0, duration: 4 }],
    statModifiers: [
      { id: 'perm_all_down', target: 'enemy', stat: 'all', direction: 'down', durationType: 'permanent', pct: 30 },
    ],
    tideTurnTag: 'Anathema · Perm -30% ALL Stats ∞',
    description:
      'Shadowmancer T8 (Netherlord) Signature Fragment [Vulnerability]: 335% Curse blast ignoring 50% DEF & Perm -30% ALL Enemy Stats (∞).',
  },
  {
    id: 'echo_shadowmancer_9_archon',
    name: 'Wyrm Breath',
    title: 'Crit Overdrive & Focus Surge',
    linkedMilestoneId: 'shadowmancer_9',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T9 · Archon',
    flavorCategory: 'mana_drain',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 9,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.9,
    guaranteedCrit: true,
    restoreResourcePct: 0.75,
    inflictStatuses: [
      { id: 'suspended', chance: 0.85, duration: 1 },
      { id: 'blind', chance: 1.0, duration: 3 },
    ],
    tideTurnTag: 'Abyssal Crit · 390% DMG + 75% Focus',
    description:
      'Shadowmancer T9 (Archon) Signature Fragment [Heavy Damage]: Guaranteed-Crit 390% Astral surge, 75% Focus recovery, Suspended & Blind.',
  },
  {
    id: 'echo_shadowmancer_10_shadowlord',
    name: 'Astral Shadow',
    title: 'Eternal Night Execution',
    linkedMilestoneId: 'shadowmancer_10',
    sourceArchetype: 'shadowmancer',
    sourceClassTitle: 'Shadowmancer T10 · Phantom',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 10,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 4.55,
    guaranteedCrit: true,
    ignoreDefPct: 0.75,
    cleanseHeroNegativeStatuses: true,
    healPct: 0.35,
    inflictStatuses: [
      { id: 'suspended', chance: 0.9, duration: 1 },
      { id: 'blind', chance: 1.0, duration: 3 },
    ],
    statModifiers: [
      { id: 'temp_all_up', target: 'self', stat: 'all', direction: 'up', durationType: 'temp', pct: 35, turns: 3 },
    ],
    tideTurnTag: 'Shadow Apotheosis · 455% Crit + +35% ALL',
    description:
      'Shadowmancer T10 (Phantom) Signature Fragment [Heavy Damage]: Guaranteed-Crit 455% Astral cataclysm ignoring 75% DEF, inflicting Suspended & Blind, 35% HP mend & +35% All Stats (3T).',
  },
  // === MONK FRAGMENTS (T1-T10) ===
  {
    id: 'echo_monk_1_initiate',
    name: 'Wind Palm',
    title: 'Swift Stance Momentum',
    linkedMilestoneId: 'monk_1',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T1 · Novice',
    flavorCategory: 'speed_buff',
    fragmentRole: 'stun',
    element: 'wind',
    tierUnlock: 1,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'atk',
    powerMultiplier: 1.55,
    restoreResourcePct: 0.28,
    inflictStatuses: [{ id: 'stunned', chance: 0.55, duration: 1 }],
    statModifiers: [
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 22, turns: 3 },
      { id: 'temp_crit_up', target: 'self', stat: 'crit', direction: 'up', durationType: 'temp', pct: 15, turns: 3 },
    ],
    tideTurnTag: 'Free Turn · +22% SPD + Stun',
    description:
      'Monk T1 (Novice) Signature Fragment [Stun]: Free-Turn 155% Air palm strike, 55% Stun, +28% Chi Mana & +22% SPD / +15% CRIT (3T).',
  },
  {
    id: 'echo_monk_2_iron_palm',
    name: 'Thunder Seal',
    title: 'Shattering Knuckle',
    linkedMilestoneId: 'monk_2',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T2 · Disciple',
    flavorCategory: 'armor_break',
    fragmentRole: 'vulnerability',
    element: 'storm',
    tierUnlock: 2,
    usesPerBattle: 1,
    scalingBasis: 'atk',
    powerMultiplier: 1.95,
    shredEnemyDef: true,
    statModifiers: [
      { id: 'temp_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'temp', pct: 32, turns: 3 },
    ],
    tideTurnTag: '195% Storm · Armor Break',
    description:
      'Monk T2 (Disciple) Signature Fragment [Vulnerability]: 195% Lightning knuckle blow shredding DEF and inflicting -32% DEF (3T).',
  },
  {
    id: 'echo_monk_3_jade_acolyte',
    name: 'Wind Lotus',
    title: 'Serene Ward Breath',
    linkedMilestoneId: 'monk_3',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T3 · Iron Palm',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'wind',
    tierUnlock: 3,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 1.45,
    healPct: 0.24,
    guardTurns: 2,
    restoreResourcePct: 0.45,
    tideTurnTag: '24% Heal + Guard + 45% Chi',
    description:
      'Monk T3 (Iron Palm) Signature Fragment [Ward Recovery]: 145% Wind sweep restoring 24% HP, +45% Chi Mana & 2T Guard.',
  },
  {
    id: 'echo_monk_4_tempest_disciple',
    name: 'Gale Steps',
    title: 'Evasive Whirlwind',
    linkedMilestoneId: 'monk_4',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T4 · Windwalker',
    flavorCategory: 'cleanse_dispel',
    fragmentRole: 'cleanse',
    element: 'wind',
    tierUnlock: 4,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'atk',
    powerMultiplier: 1.85,
    cleanseHeroNegativeStatuses: true,
    evadeTurns: 1,
    statModifiers: [
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 28, turns: 3 },
    ],
    tideTurnTag: 'Free Turn · Cleanse + Evade',
    description:
      'Monk T4 (Windwalker) Signature Fragment [Cleanse]: Free-Turn 185% Air cyclone, purges negative statuses, 1T Evade & +28% SPD (3T).',
  },
  {
    id: 'echo_monk_5_storm_arhat',
    name: 'Storm Focus',
    title: 'Lightning Chi Surge',
    linkedMilestoneId: 'monk_5',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T5 · Master',
    flavorCategory: 'heavy_stun',
    fragmentRole: 'stun',
    element: 'storm',
    tierUnlock: 5,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.55,
    inflictStatuses: [{ id: 'stunned', chance: 0.85, duration: 1 }],
    statModifiers: [
      { id: 'perm_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'permanent', pct: 15 },
      { id: 'perm_crit_up', target: 'self', stat: 'crit', direction: 'up', durationType: 'permanent', pct: 12 },
    ],
    tideTurnTag: '255% Storm · 85% Stun + Perm DEX/CRIT',
    description:
      'Monk T5 (Master) Signature Fragment [Stun]: 255% Lightning strike (85% Stun) & Perm +15% SPD / +12% CRIT (∞).',
  },
  {
    id: 'echo_monk_6_thunder_fist',
    name: 'Thunder Fist',
    title: 'Critical Voltage',
    linkedMilestoneId: 'monk_6',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T6 · Thunder Fist',
    flavorCategory: 'crit_multiplier',
    fragmentRole: 'heavy_damage',
    element: 'storm',
    tierUnlock: 6,
    usesPerBattle: 1,
    scalingBasis: 'atk',
    powerMultiplier: 3.1,
    guaranteedCrit: true,
    ignoreDefPct: 0.4,
    tideTurnTag: '310% Guaranteed Crit Storm',
    description:
      'Monk T6 (Thunder Fist) Signature Fragment [Heavy Damage]: Guaranteed-Crit 310% Lightning dragon-fist piercing 40% DEF.',
  },
  {
    id: 'echo_monk_7_vajra_mystic',
    name: 'Wind Breaker',
    title: 'Defense Shatter',
    linkedMilestoneId: 'monk_7',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T7 · Vajra Monk',
    flavorCategory: 'armor_break',
    fragmentRole: 'vulnerability',
    element: 'wind',
    tierUnlock: 7,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.3,
    shredEnemyDef: true,
    statModifiers: [
      { id: 'perm_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'permanent', pct: 35 },
    ],
    tideTurnTag: '330% Wind · Perm -35% DEF',
    description:
      'Monk T7 (Vajra Monk) Signature Fragment [Vulnerability]: 330% Air-Thunder strike inflicting Armor Break & Perm -35% DEF (∞).',
  },
  {
    id: 'echo_monk_8_celestial_sifu',
    name: 'Astral Mend',
    title: 'Pure Meridian Flow',
    linkedMilestoneId: 'monk_8',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T8 · Sifu',
    flavorCategory: 'cleanse_dispel',
    fragmentRole: 'cleanse',
    element: 'astral',
    tierUnlock: 8,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.7,
    cleanseHeroNegativeStatuses: true,
    healPct: 0.35,
    guardTurns: 2,
    restoreResourcePct: 0.65,
    tideTurnTag: 'Free Turn · Cleanse + 35% Heal + 65% Chi',
    description:
      'Monk T8 (Sifu) Signature Fragment [Cleanse]: Free-Turn 270% Astral sweep purging debuffs, +35% HP, +65% Chi Mana & 2T Guard.',
  },
  {
    id: 'echo_monk_9_bodhisattva',
    name: 'Storm Lotus',
    title: 'Thunder-Stun Enlightenment',
    linkedMilestoneId: 'monk_9',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T9 · Bodhisattva',
    flavorCategory: 'heavy_stun',
    fragmentRole: 'stun',
    element: 'storm',
    tierUnlock: 9,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.85,
    guaranteedCrit: true,
    inflictStatuses: [{ id: 'stunned', chance: 1.0, duration: 2 }],
    statModifiers: [
      { id: 'perm_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'permanent', pct: 25 },
      { id: 'perm_crit_up', target: 'self', stat: 'crit', direction: 'up', durationType: 'permanent', pct: 20 },
    ],
    tideTurnTag: 'Free Turn · 385% Crit + 2T Stun',
    description:
      'Monk T9 (Bodhisattva) Signature Fragment [Stun]: Free-Turn Guaranteed-Crit 385% Storm lotus, 2T Stun & Perm +25% SPD / +20% CRIT.',
  },
  {
    id: 'echo_monk_10_nirvana',
    name: 'Astral Flow',
    title: 'Perfected Chi Ascendancy',
    linkedMilestoneId: 'monk_10',
    sourceArchetype: 'monk',
    sourceClassTitle: 'Monk T10 · Grandmaster',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 10,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 4.6,
    guaranteedCrit: true,
    ignoreDefPct: 1.0,
    cleanseHeroNegativeStatuses: true,
    healPct: 0.4,
    statModifiers: [
      { id: 'temp_all_up', target: 'self', stat: 'all', direction: 'up', durationType: 'temp', pct: 35, turns: 3 },
    ],
    tideTurnTag: 'Grandmaster · 460% True-Crit + +35% ALL',
    description:
      'Monk T10 (Grandmaster) Signature Fragment [Heavy Damage]: Guaranteed-Crit 460% True-piercing cataclysm (100% DEF pierce), 40% HP heal & +35% All Stats (3T).',
  },
  {
    id: 'echo_sword_dancer_1_initiate',
    name: 'Star Thrust',
    title: 'First Astral Cadence',
    linkedMilestoneId: 'sword_dancer_1',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T1 · Fencer',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'astral',
    tierUnlock: 1,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'hybrid',
    powerMultiplier: 1.55,
    guardTurns: 1,
    restoreResourcePct: 0.3,
    tideTurnTag: 'Free Turn · 155% Astral + Guard + 30% Mana',
    description:
      'Sword-Dancer T1 (Fencer) Signature Fragment [Ward Recovery]: Free-Turn 155% Astral-blade cut granting 1T Guard and +30% Astral Mana.',
  },
  {
    id: 'echo_sword_dancer_2_sand_blade',
    name: 'Wind Parry',
    title: 'Desert Counterstep',
    linkedMilestoneId: 'sword_dancer_2',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T2 · Duelist',
    flavorCategory: 'speed_buff',
    fragmentRole: 'cleanse',
    element: 'wind',
    tierUnlock: 2,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'hybrid',
    powerMultiplier: 1.75,
    evadeTurns: 1,
    statModifiers: [
      { id: 'temp_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'temp', pct: 25, turns: 3 },
    ],
    tideTurnTag: 'Free Turn · 175% Wind + Evade + +25% SPD',
    description:
      'Sword-Dancer T2 (Duelist) Signature Fragment [Cleanse]: Free-Turn 175% desert mirage strike granting 1T Evade & +25% SPD (3T).',
  },
  {
    id: 'echo_sword_dancer_3_cantor',
    name: 'Star Break',
    title: 'Resonant Blade Hymn',
    linkedMilestoneId: 'sword_dancer_3',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T3 · Dancer',
    flavorCategory: 'armor_break',
    fragmentRole: 'vulnerability',
    element: 'astral',
    tierUnlock: 3,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.1,
    shredEnemyDef: true,
    statModifiers: [
      { id: 'temp_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'temp', pct: 30, turns: 3 },
    ],
    tideTurnTag: '210% Astral · Armor Break',
    description:
      'Sword-Dancer T3 (Dancer) Signature Fragment [Vulnerability]: 210% resonant sword-chant breaking enemy DEF by 30% for 3 turns.',
  },
  {
    id: 'echo_sword_dancer_4_blade_dancer',
    name: 'Blade Orbit',
    title: 'Threefold Spirit-Edge',
    linkedMilestoneId: 'sword_dancer_4',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T4 · Spirit-Fencer',
    flavorCategory: 'heavy_stun',
    fragmentRole: 'stun',
    element: 'astral',
    tierUnlock: 4,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.25,
    inflictStatuses: [{ id: 'stunned', chance: 0.75, duration: 1 }],
    guardTurns: 2,
    tideTurnTag: '225% Astral · 75% Stun + 2T Guard',
    description:
      'Sword-Dancer T4 (Spirit-Fencer) Signature Fragment [Stun]: 225% Shehai manifestation strike (75% Stun) raising 2T Astral Guard.',
  },
  {
    id: 'echo_sword_dancer_5_star_fencer',
    name: 'Star Flurry',
    title: 'Starlight Lunge',
    linkedMilestoneId: 'sword_dancer_5',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T5 · Blademaster',
    flavorCategory: 'crit_multiplier',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 5,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.75,
    guaranteedCrit: true,
    statModifiers: [
      { id: 'perm_crit_up', target: 'self', stat: 'crit', direction: 'up', durationType: 'permanent', pct: 12 },
    ],
    tideTurnTag: '275% Crit Astral + Perm +12% CRIT',
    description:
      'Sword-Dancer T5 (Blademaster) Signature Fragment [Heavy Damage]: Guaranteed-Crit 275% comet thrust granting Perm +12% CRIT (∞).',
  },
  {
    id: 'echo_sword_dancer_6_eclipse',
    name: 'Void Corona',
    title: 'Dusk Shattering Ward',
    linkedMilestoneId: 'sword_dancer_6',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T6 · Sword-Weaver',
    flavorCategory: 'armor_break',
    fragmentRole: 'vulnerability',
    element: 'astral',
    tierUnlock: 6,
    usesPerBattle: 1,
    scalingBasis: 'mag',
    powerMultiplier: 3.0,
    ignoreDefPct: 0.45,
    shredEnemyDef: true,
    statModifiers: [
      { id: 'perm_def_down', target: 'enemy', stat: 'def', direction: 'down', durationType: 'permanent', pct: 28 },
    ],
    tideTurnTag: '300% Void Astral · Perm -28% DEF',
    description:
      'Sword-Dancer T6 (Sword-Weaver) Signature Fragment [Vulnerability]: 300% eclipse slash piercing 45% DEF and inflicting Perm -28% DEF (∞).',
  },
  {
    id: 'echo_sword_dancer_7_duelist',
    name: 'Blade Waltz',
    title: 'Unbroken Precision',
    linkedMilestoneId: 'sword_dancer_7',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T7 · Spellblade',
    flavorCategory: 'cleanse_dispel',
    fragmentRole: 'cleanse',
    element: 'astral',
    tierUnlock: 7,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'hybrid',
    powerMultiplier: 2.55,
    cleanseHeroNegativeStatuses: true,
    evadeTurns: 1,
    restoreResourcePct: 0.55,
    tideTurnTag: 'Free Turn · Cleanse + Evade + 55% Mana',
    description:
      'Sword-Dancer T7 (Spellblade) Signature Fragment [Cleanse]: Free-Turn 255% waltz cleansing all debuffs, granting 1T Evade & +55% Astral Mana.',
  },
  {
    id: 'echo_sword_dancer_8_astral',
    name: 'Star Crown',
    title: 'Sovereign Aegis',
    linkedMilestoneId: 'sword_dancer_8',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T8 · Grand Duelist',
    flavorCategory: 'ward_recovery',
    fragmentRole: 'ward_recovery',
    element: 'astral',
    tierUnlock: 8,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.15,
    healPct: 0.3,
    guardTurns: 3,
    statModifiers: [
      { id: 'temp_all_up', target: 'self', stat: 'all', direction: 'up', durationType: 'temp', pct: 22, turns: 3 },
    ],
    tideTurnTag: '315% Astral · 30% Heal + 3T Guard',
    description:
      'Sword-Dancer T8 (Grand Duelist) Signature Fragment [Ward Recovery]: 315% star-crown cleave restoring 30% HP, 3T Guard & +22% All Stats (3T).',
  },
  {
    id: 'echo_sword_dancer_9_star_forged',
    name: 'Star Parry',
    title: 'Cosmic Interception',
    linkedMilestoneId: 'sword_dancer_9',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T9 · Sword Sovereign',
    flavorCategory: 'heavy_stun',
    fragmentRole: 'stun',
    element: 'astral',
    tierUnlock: 9,
    usesPerBattle: 1,
    freeTurn: true,
    scalingBasis: 'hybrid',
    powerMultiplier: 3.75,
    guaranteedCrit: true,
    inflictStatuses: [{ id: 'stunned', chance: 1.0, duration: 2 }],
    statModifiers: [
      { id: 'perm_spd_up', target: 'self', stat: 'spd', direction: 'up', durationType: 'permanent', pct: 22 },
    ],
    tideTurnTag: 'Free Turn · 375% Crit + 2T Stun',
    description:
      'Sword-Dancer T9 (Sword Sovereign) Signature Fragment [Stun]: Free-Turn Guaranteed-Crit 375% cosmic slash, 2T Stun & Perm +22% SPD (∞).',
  },
  {
    id: 'echo_sword_dancer_10_ansei',
    name: 'Astral Split',
    title: 'Saint of the Shehai',
    linkedMilestoneId: 'sword_dancer_10',
    sourceArchetype: 'sword_dancer',
    sourceClassTitle: 'Sword-Dancer T10 · Sword Saint',
    flavorCategory: 'aoe_detonation',
    fragmentRole: 'heavy_damage',
    element: 'astral',
    tierUnlock: 10,
    usesPerBattle: 1,
    scalingBasis: 'hybrid',
    powerMultiplier: 4.8,
    guaranteedCrit: true,
    ignoreDefPct: 1.0,
    shredEnemyDef: true,
    healPct: 0.35,
    statModifiers: [
      { id: 'temp_all_up', target: 'self', stat: 'all', direction: 'up', durationType: 'temp', pct: 35, turns: 3 },
    ],
    tideTurnTag: 'Sword Saint · 480% True-Crit + Armor Break',
    description:
      'Sword-Dancer T10 (Sword Saint) Signature Fragment [Heavy Damage]: Guaranteed-Crit 480% Pure Shehai Atom Split bypassing 100% DEF, Armor Break, 35% Heal & +35% All Stats.',
  },
];

export const DEFAULT_STARTER_ECHO_IDS: string[] = [
  'echo_rogue_windrunner',
  'echo_solar_zenith',
];

export function isAncestralFragmentUnlocked(
  echo: AncestralEchoDefinition,
  unlockedSubClasses: string[] | undefined
): boolean {
  const unlockedSet = new Set(
    unlockedSubClasses && unlockedSubClasses.length > 0
      ? unlockedSubClasses
      : ['warrior_1', 'mage_1', 'rogue_1', 'warden_1', 'shadowmancer_1', 'monk_1', 'sword_dancer_1']
  );
  return unlockedSet.has(echo.linkedMilestoneId);
}

export function getFragmentByMilestoneId(
  milestoneId: string
): AncestralEchoDefinition | undefined {
  return ANCESTRAL_ECHO_CATALOG.find((e) => e.linkedMilestoneId === milestoneId);
}

export function getAncestralEchoById(echoId: string): AncestralEchoDefinition | undefined {
  return ANCESTRAL_ECHO_CATALOG.find((e) => e.id === echoId);
}

export function sanitizeInheritedEchoIds(
  rawIds: string[] | undefined,
  unlockedSubClassesOrTier?: string[] | number
): string[] {
  const validMap = new Map(ANCESTRAL_ECHO_CATALOG.map((e) => [e.id, e]));
  const hasUnlockList = Array.isArray(unlockedSubClassesOrTier);
  const unlockedSet = new Set(
    Array.isArray(unlockedSubClassesOrTier)
      ? unlockedSubClassesOrTier
      : ['warrior_1', 'mage_1', 'rogue_1', 'warden_1', 'shadowmancer_1', 'monk_1', 'sword_dancer_1']
  );

  const cleaned = Array.isArray(rawIds)
    ? Array.from(new Set(rawIds)).filter((id) => {
        const frag = validMap.get(id);
        if (!frag) return false;
        if (hasUnlockList) {
          return unlockedSet.has(frag.linkedMilestoneId);
        }
        return true;
      })
    : [];

  if (cleaned.length >= 2) {
    return cleaned.slice(0, 2);
  }

  // Fill remaining slots cleanly from unlocked fragments (prioritizing defaults)
  const unlockedPool = ANCESTRAL_ECHO_CATALOG.filter((e) =>
    hasUnlockList ? unlockedSet.has(e.linkedMilestoneId) : e.tierUnlock <= 1
  );
  const next = [...cleaned];
  for (const fallbackId of DEFAULT_STARTER_ECHO_IDS) {
    if (next.length >= 2) break;
    const frag = validMap.get(fallbackId);
    if (frag && (!hasUnlockList || unlockedSet.has(frag.linkedMilestoneId)) && !next.includes(fallbackId)) {
      next.push(fallbackId);
    }
  }
  for (const cand of unlockedPool) {
    if (next.length >= 2) break;
    if (!next.includes(cand.id)) {
      next.push(cand.id);
    }
  }
  return next.slice(0, 2);
}

export function getEchoLineageSynergyBadges(
  echo: AncestralEchoDefinition,
  archetype: ArchetypeId
): string[] {
  const badges: string[] = [];
  const prof = LINEAGE_PROFICIENCIES[archetype];

  if (prof.elementalDmgBonusPct > 0) {
    if (echo.powerMultiplier > 0 && isElementalElement(echo.element)) {
      badges.push(`+${prof.elementalDmgBonusPct}% Elem`);
    }
    if (echo.selfBuff === 'ironwall' || echo.selfBuff === 'eclipse_ward') {
      badges.push('+25% Ward');
    }
  }
  if (prof.astralDmgBonusPct > 0 && echo.powerMultiplier > 0 && echo.element === 'astral') {
    badges.push(`+${prof.astralDmgBonusPct}% Astral`);
  }

  if (prof.physicalBleedDmgBonusPct > 0) {
    if (echo.powerMultiplier > 0 && echo.element === 'physical') {
      badges.push(`+${prof.physicalBleedDmgBonusPct}% Phys`);
    }
    if (echo.inflictStatuses?.some((s) => s.id === 'bleeding')) {
      badges.push(`+${prof.physicalBleedDmgBonusPct}% Bleed`);
    }
    if (echo.selfBuff === 'ironwall' || echo.selfBuff === 'eclipse_ward') {
      badges.push('+25% Ward');
    }
  }

  if (archetype === 'rogue') {
    const hasEnemyDebuff = Boolean(echo.statModifiers?.some((m) => m.target === 'enemy'));
    if (
      (echo.powerMultiplier > 0 && echo.element === 'curse') ||
      echo.inflictStatuses?.some((s) => s.id === 'cursed') ||
      hasEnemyDebuff
    ) {
      badges.push(`+${prof.hexPotencyBonusPct}% Hex`);
    }
    if (echo.inflictStatuses && echo.inflictStatuses.length > 0) {
      badges.push(`+${prof.statusDotPotencyBonusPct}% Status · +${prof.statusDurationBonusTurns}T`);
    }
    if (echo.selfBuff === 'shadow_evade') {
      badges.push('+33% Lineage Dodge');
    }
  }

  if (archetype === 'warden') {
    if (echo.summon) {
      badges.push(`+${prof.summonStrengthBonusPct}% Pact Str`);
    }
    if (echo.selfBuff === 'ironwall' || echo.selfBuff === 'eclipse_ward') {
      badges.push('-33% Ward');
    }
  }

  if (archetype === 'blood_mage') {
    if (echo.selfBuff === 'ironwall' || echo.selfBuff === 'eclipse_ward') {
      badges.push('+45% Ward');
    }
    if (echo.powerMultiplier > 0 && echo.element === 'blood') {
      badges.push(`+${prof.bloodMagicBonusPct}% Blood`);
    }
    if (echo.powerMultiplier > 0 && echo.element === 'curse') {
      badges.push(`+${prof.hexPotencyBonusPct}% Hex`);
    }
    if (echo.healPct) {
      badges.push('Blood Siphon');
    }
  }

  if (archetype === 'shadowmancer') {
    if (echo.powerMultiplier > 0 && echo.element === 'astral') {
      badges.push(`+${prof.astralDmgBonusPct}% Spectral`);
    }
    if (echo.powerMultiplier > 0 && echo.element === 'curse') {
      badges.push(`+${prof.hexPotencyBonusPct}% Shadow Hex`);
    }
    if (echo.guaranteedCrit) {
      badges.push('Shadow Crit');
    }
  }

  if (archetype === 'sword_dancer') {
    if (echo.powerMultiplier > 0 && echo.element === 'astral') {
      badges.push(`+${prof.astralDmgBonusPct}% Astral`);
    }
    if (echo.selfBuff === 'shadow_evade' || echo.evadeTurns) {
      badges.push('+15% Dodge · Counter');
    }
    if (echo.selfBuff === 'ironwall' || echo.guardTurns) {
      badges.push('+15% Ward');
    }
  }

  return badges;
}

// =============================================================================
// TURN-BASED ECHO CHARGE & 100% RESONANCE ULTIMATE LINES + HYBRID FORGING
// =============================================================================

export const ECHO_SURGE_MAX_RESONANCE = 100;
export const ECHO_SURGE_COOLDOWN_TURNS = 0;
export const ECHO_CHARGE_STANDARD_ACTION = 15;
export const ECHO_CHARGE_CRIT_OR_WEAKNESS = 25;

export type EchoResonanceLineId = 'impact' | 'aegis' | 'calamity' | 'harmonic';

export interface EchoResonanceLineGuide {
  id: Exclude<EchoResonanceLineId, 'harmonic'>;
  lineName: string;
  pairingLabel: string;
  ultimateName: string;
  roles: [EchoFragmentRole, EchoFragmentRole];
  element: ElementType;
  accentHex: string;
  partialRule: string;
  peakRule: string;
}

export const RESONANCE_LINE_GUIDES: EchoResonanceLineGuide[] = [
  {
    id: 'impact',
    lineName: 'The Impact Line',
    pairingLabel: 'Stun Fragment + Heavy Damage Fragment',
    ultimateName: 'Shattered Timeline',
    roles: ['stun', 'heavy_damage'],
    element: 'storm',
    accentHex: '#F59E0B',
    partialRule: 'Linearly scaled burst damage + partial armor pierce & Stun chance.',
    peakRule:
      '100%: Devastating damage bypassing 100% Enemy Ward/DEF, inserts an immediate bonus extra turn for you, and skips the target’s next action queue slot.',
  },
  {
    id: 'aegis',
    lineName: 'The Aegis Line',
    pairingLabel: 'Ward Recovery Fragment + Cleanse Fragment',
    ultimateName: 'Ancestral Bulwark',
    roles: ['ward_recovery', 'cleanse'],
    element: 'astral',
    accentHex: '#4BA3C7',
    partialRule: 'Linearly scaled Ward Shield & HP recovery + stabilization Guard.',
    peakRule:
      '100%: Instantly restores 100% Party Ward & companion HP, purges all negative statuses/debuffs, and grants Turn Immunity absorbing the next enemy attack completely.',
  },
  {
    id: 'calamity',
    lineName: 'The Calamity Line',
    pairingLabel: 'Elemental DoT Fragment + Vulnerability Fragment',
    ultimateName: 'Pyre of Ages',
    roles: ['elemental_dot', 'vulnerability'],
    element: 'fire',
    accentHex: '#EF4444',
    partialRule: 'Linearly scaled Calamity eruption, partial DoT burst & temporary DEF down.',
    peakRule:
      '100%: Instantly detonates all active DoTs for 100% of their remaining total damage and inflicts permanent -50% DEF for the rest of combat.',
  },
];

export type ResonanceActionKind =
  | 'strike'
  | 'defend'
  | 'skill'
  | 'echo'
  | 'synergy'
  | 'hit_taken';

export interface EchoSurgeSpec {
  lineId: EchoResonanceLineId;
  lineTitle: string;
  name: string;
  subtitle: string;
  matchedLines: Array<Exclude<EchoResonanceLineId, 'harmonic'>>;
  echoCount: number;
  fusedEchoNames: string[];
  slotFlavors: string[];
  element: ElementType;
  accentHex: string;
  powerMultiplier: number;
  guaranteedCrit: boolean;
  ignoreDefPct: number;
  executeBonusBelow50Pct: number;
  shredEnemyDef: boolean;
  cleanseHeroNegativeStatuses: boolean;
  hasWardComponent: boolean;
  healPct: number;
  restoreResourcePct: number;
  guardTurns: number;
  evadeTurns: number;
  freeTurn: boolean;
  skipEnemyNextQueueSlot: boolean;
  bypassAllWardAndArmor: boolean;
  fullPartyWardAndTurnImmunity: boolean;
  detonateAllDotsAndPermDefDown: boolean;
  inflictStatuses: Array<{ id: StatusEffectId; chance: number; duration?: number }>;
  statModifiers: StatModifierSpec[];
  summon?: SummonCompanionSpec;
  healSummonsPct: number;
  cooldownTurns: number;
  partialSummary: string;
  peak100Summary: string;
  effectSummary: string;
}

export function getResonanceChargeGain(
  opts: { isCrit?: boolean; hitsWeakness?: boolean },
  equippedEchoCount: number
): number {
  if (equippedEchoCount < 1) return 0;
  return opts.isCrit || opts.hitsWeakness
    ? ECHO_CHARGE_CRIT_OR_WEAKNESS
    : ECHO_CHARGE_STANDARD_ACTION;
}

export function getResonanceGainPerAction(
  action: ResonanceActionKind,
  equippedEchoCount: number
): number {
  if (equippedEchoCount < 1) return 0;
  if (action === 'synergy') return 10;
  if (action === 'hit_taken') return 0;
  return ECHO_CHARGE_STANDARD_ACTION;
}

export function getMatchedResonanceLines(
  echoes: AncestralEchoDefinition[]
): Array<Exclude<EchoResonanceLineId, 'harmonic'>> {
  const roleSet = new Set<EchoFragmentRole>(echoes.map((e) => e.fragmentRole));
  const matched: Array<Exclude<EchoResonanceLineId, 'harmonic'>> = [];
  for (const guide of RESONANCE_LINE_GUIDES) {
    if (roleSet.has(guide.roles[0]) && roleSet.has(guide.roles[1])) {
      matched.push(guide.id);
    }
  }
  return matched;
}

const FLAVOR_PREFIX_WORD: Record<EchoFlavorCategory, string> = {
  elemental_burn: 'Solar',
  mana_drain: 'Abyssal',
  aoe_detonation: 'Cataclysm',
  ward_recovery: 'Bastion',
  heavy_stun: 'Thunder',
  armor_break: 'Sundering',
  speed_buff: 'Tempest',
  crit_multiplier: 'Execution',
  cleanse_dispel: 'Sanctuary',
};

const FLAVOR_SUFFIX_WORD: Record<EchoFlavorCategory, string> = {
  elemental_burn: 'Inferno',
  mana_drain: 'Siphon',
  aoe_detonation: 'Supernova',
  ward_recovery: 'Aegis',
  heavy_stun: 'Shockwave',
  armor_break: 'Breach',
  speed_buff: 'Overdrive',
  crit_multiplier: 'Finisher',
  cleanse_dispel: 'Purification',
};

export function synthesizeEchoSurge(
  echoes: AncestralEchoDefinition[],
  archetype: ArchetypeId
): EchoSurgeSpec | null {
  if (echoes.length < 2) return null;

  const slotA = echoes[0];
  const slotB = echoes[1];
  const matchedLines = getMatchedResonanceLines(echoes);
  const matchedPrimary = matchedLines[0];
  const primaryLineId: EchoResonanceLineId = matchedPrimary ?? 'harmonic';
  const primaryGuide = matchedPrimary
    ? RESONANCE_LINE_GUIDES.find((g) => g.id === matchedPrimary) ?? null
    : null;

  const sortedForElement = [...echoes].sort((a, b) => {
    const pDiff = b.powerMultiplier - a.powerMultiplier;
    if (pDiff !== 0) return pDiff;
    const aMult = getLineageElementDamageMultiplier(archetype, a.element).multiplier;
    const bMult = getLineageElementDamageMultiplier(archetype, b.element).multiplier;
    return bMult - aMult;
  });

  const element = primaryGuide?.element ?? sortedForElement[0].element;
  const accentHex = primaryGuide?.accentHex ?? '#C084FC';

  const rawPowerSum = echoes.reduce(
    (sum, e) => sum + (e.powerMultiplier > 0 ? e.powerMultiplier : 1.2),
    0
  );
  const basePower = Number(Math.min(6.4, Math.max(2.6, rawPowerSum * 0.85)).toFixed(2));

  const hasImpact = matchedLines.includes('impact');
  const hasAegis = matchedLines.includes('aegis');
  const hasCalamity = matchedLines.includes('calamity');

  const powerMultiplier = hasImpact
    ? Math.max(5.2, basePower)
    : hasCalamity
      ? Math.max(2.8, basePower)
      : hasAegis
        ? rawPowerSum >= 2.2
          ? Number(Math.min(2.6, basePower * 0.65).toFixed(2))
          : 0
        : basePower;

  const guaranteedCrit = hasImpact || echoes.some((e) => Boolean(e.guaranteedCrit));
  const ignoreDefPct = hasImpact
    ? 1.0
    : Math.max(
        echoes.some((e) => e.flavorCategory === 'armor_break') ? 0.55 : 0,
        ...echoes.map((e) => e.ignoreDefPct ?? 0)
      );
  const executeBonusBelow50Pct = Math.max(
    0,
    ...echoes.map((e) => e.executeBonusBelow50Pct ?? 0)
  );
  const shredEnemyDef =
    hasImpact ||
    hasCalamity ||
    echoes.some((e) => e.flavorCategory === 'armor_break' || Boolean(e.shredEnemyDef));
  const cleanseHeroNegativeStatuses =
    hasAegis ||
    echoes.some((e) => e.flavorCategory === 'cleanse_dispel' || Boolean(e.cleanseHeroNegativeStatuses));
  const hasWardComponent =
    hasAegis ||
    echoes.some(
      (e) =>
        e.flavorCategory === 'ward_recovery' ||
        e.selfBuff === 'ironwall' ||
        e.selfBuff === 'eclipse_ward'
    );
  const healPct = hasAegis
    ? 0.45
    : Number(Math.min(0.75, echoes.reduce((sum, e) => sum + (e.healPct ?? 0), 0)).toFixed(2));
  const restoreResourcePct = Number(
    Math.min(0.9, echoes.reduce((sum, e) => sum + (e.restoreResourcePct ?? 0), 0)).toFixed(2)
  );
  const guardTurns = hasAegis ? 3 : Math.max(0, ...echoes.map((e) => e.guardTurns ?? 0));
  const evadeTurns = Math.max(0, ...echoes.map((e) => e.evadeTurns ?? 0));
  const freeTurn = hasImpact;
  const summon = echoes.find((e) => Boolean(e.summon))?.summon;
  const healSummonsPct = hasAegis ? 1.0 : Math.max(0, ...echoes.map((e) => e.healSummonsPct ?? 0));

  const statusMap = new Map<
    StatusEffectId,
    { id: StatusEffectId; chance: number; duration?: number }
  >();
  for (const e of echoes) {
    for (const st of e.inflictStatuses ?? []) {
      const prev = statusMap.get(st.id);
      if (!prev) {
        statusMap.set(st.id, { ...st });
      } else {
        const nextDur =
          prev.duration !== undefined || st.duration !== undefined
            ? Math.max(prev.duration ?? 2, st.duration ?? 2)
            : undefined;
        statusMap.set(st.id, {
          id: st.id,
          chance: Math.max(prev.chance, st.chance),
          duration: nextDur,
        });
      }
    }
  }
  const inflictStatuses = Array.from(statusMap.values()).slice(0, 4);

  const modMap = new Map<string, StatModifierSpec>();
  for (const e of echoes) {
    for (const mod of e.statModifiers ?? []) {
      const key = `${mod.target}:${mod.stat}:${mod.direction}`;
      const prev = modMap.get(key);
      if (!prev) {
        modMap.set(key, { ...mod });
      } else {
        modMap.set(key, {
          ...prev,
          durationType:
            prev.durationType === 'permanent' || mod.durationType === 'permanent'
              ? 'permanent'
              : 'temp',
          pct: Math.max(prev.pct, mod.pct),
          turns:
            prev.turns !== undefined || mod.turns !== undefined
              ? Math.max(prev.turns ?? 2, mod.turns ?? 2)
              : undefined,
        });
      }
    }
  }
  if (hasCalamity) {
    modMap.set('enemy:def:down', {
      id: 'perm_def_down',
      target: 'enemy',
      stat: 'def',
      direction: 'down',
      durationType: 'permanent',
      pct: 50,
    });
  }
  const statModifiers = Array.from(modMap.values());

  const hybridName = `${FLAVOR_PREFIX_WORD[slotA.flavorCategory]} ${FLAVOR_SUFFIX_WORD[slotB.flavorCategory]}`;
  const slotFlavorA = ECHO_FLAVOR_CATEGORY_LABELS[slotA.flavorCategory];
  const slotFlavorB = ECHO_FLAVOR_CATEGORY_LABELS[slotB.flavorCategory];
  const slotFlavors = [slotFlavorA, slotFlavorB];

  const isCrossClass = slotA.sourceArchetype !== slotB.sourceArchetype;
  const lineTitle = primaryGuide
    ? primaryGuide.lineName
    : isCrossClass
      ? `Cross-Class Hybrid (${slotA.sourceClassTitle.split(' ')[0]} × ${slotB.sourceClassTitle.split(' ')[0]})`
      : 'Single-Lineage Resonance';

  const name = primaryGuide ? primaryGuide.ultimateName : hybridName;

  const hybridFeatureParts: string[] = [];
  if (powerMultiplier > 0) {
    hybridFeatureParts.push(
      `${Math.round(powerMultiplier * 100)}% ${element.toUpperCase()} dmg${guaranteedCrit ? ' (Crit)' : ''}`
    );
  }
  if (hasWardComponent) hybridFeatureParts.push('Party Ward Shield');
  if (healPct > 0) hybridFeatureParts.push(`Heal ${Math.round(healPct * 100)}% HP`);
  if (restoreResourcePct > 0) hybridFeatureParts.push(`Siphon +${Math.round(restoreResourcePct * 100)}% Resource`);
  if (cleanseHeroNegativeStatuses) hybridFeatureParts.push('Purge Debuffs');
  if (shredEnemyDef) hybridFeatureParts.push('Armor Break');
  if (inflictStatuses.length > 0) {
    hybridFeatureParts.push(inflictStatuses.map((s) => s.id.toUpperCase()).join('/'));
  }

  const partialSummary = primaryGuide
    ? primaryGuide.partialRule
    : `Scales linearly with Charge %: ${hybridFeatureParts.join(' + ')}.`;

  const peak100Summary = primaryGuide
    ? primaryGuide.peakRule
    : `100% Hybrid (${slotFlavorA} + ${slotFlavorB}): Unleashes ${hybridFeatureParts.join(' · ')}.`;

  return {
    lineId: primaryLineId,
    lineTitle,
    name,
    subtitle: primaryGuide
      ? `${primaryGuide.lineName} · ${slotFlavorA} + ${slotFlavorB}`
      : `${slotFlavorA} + ${slotFlavorB}`,
    matchedLines,
    echoCount: echoes.length,
    fusedEchoNames: echoes.map((e) => e.name),
    slotFlavors,
    element,
    accentHex,
    powerMultiplier,
    guaranteedCrit,
    ignoreDefPct,
    executeBonusBelow50Pct,
    shredEnemyDef,
    cleanseHeroNegativeStatuses,
    hasWardComponent,
    healPct,
    restoreResourcePct,
    guardTurns,
    evadeTurns,
    freeTurn,
    skipEnemyNextQueueSlot: hasImpact,
    bypassAllWardAndArmor: hasImpact,
    fullPartyWardAndTurnImmunity: hasAegis,
    detonateAllDotsAndPermDefDown: hasCalamity,
    inflictStatuses,
    statModifiers,
    summon,
    healSummonsPct,
    cooldownTurns: ECHO_SURGE_COOLDOWN_TURNS,
    partialSummary,
    peak100Summary,
    effectSummary: peak100Summary,
  };
}
