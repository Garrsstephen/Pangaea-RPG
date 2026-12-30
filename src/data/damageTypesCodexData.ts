// Complete in-game Encyclopedia reference for all Pangaea RPG Damage Types & Emblem Disciplines.
// Covers icon colors, physical weapon symbols (Hammer/Spear/Scimitar), combat roles, mitigation domains,
// signature classes/skills, associated statuses, elemental/status interactions, and resistances/weaknesses.

import type { StatusEffectId } from './classData';
import type { VfxElementFamily, VfxSpriteArchetype } from '../utils/sprites/elementalVfxAtlas';

export type DamageTypeCodexId =
  | 'physical'
  | 'frost_ice'
  | 'fire_ember'
  | 'earth'
  | 'water'
  | 'wind'
  | 'astral'
  | 'holy'
  | 'storm_lightning'
  | 'hex_curse'
  | 'venom_poison'
  | 'blood';

export interface DamageTypeStatusLink {
  id: StatusEffectId;
  label: string;
  roleNote: string;
}

export interface DamageTypeInteraction {
  title: string;
  detail: string;
}

export interface DamageTypeCodexEntry {
  id: DamageTypeCodexId;
  name: string;
  shortLabel: string;
  mitigationFilter: 'defense' | 'resistance';
  mitigationLabel: string;
  accentHex: string;
  vfxElement: VfxElementFamily;
  vfxPreviewArchetype: VfxSpriteArchetype;
  combatRole: string;
  overview: string;
  signatureSkillsAndArchetypes: string[];
  associatedStatuses: DamageTypeStatusLink[];
  interactions: DamageTypeInteraction[];
  strengths: string;
  weaknesses: string;
  searchKeywords: string[];
}

export const DAMAGE_TYPES_CODEX: DamageTypeCodexEntry[] = [
  {
    id: 'physical',
    name: 'Physical',
    shortLabel: 'Yellow Sorbet · Hammer / Spear / Scimitar',
    mitigationFilter: 'defense',
    mitigationLabel: 'Mitigated by Defense (DEF)',
    accentHex: '#FDE68A',
    vfxElement: 'earth',
    vfxPreviewArchetype: 'melee_cleave',
    combatRole: 'Reliable ATK-scaled weapon strikes: Crushing Hammers (AoE pummel), Piercing Spears (2×/3× Multi-Hit), and Slashing Scimitars (Cleave).',
    overview:
      'Physical Skills strictly scale with Attack (ATK) unless an Ascension or item overrides the rule, and are represented in Yellow Sorbet (#FDE68A). Weapon emblems distinguish subtype at a glance: Hammers signify Crush (+ AoE downward pummel & shockwave), Spears signify Stab/Pierce (+ 2×/3× colored arrowheads), and Scimitars signify Slash (the exclusive host of Cleave swipe arcs). Multi-type physical skills split to show each weapon.',
    signatureSkillsAndArchetypes: [
      'Warrior (Heavy Plate, 2H Greatswords & Poise Cleaves)',
      'Rogue (Bow Volleys, Crossbow Bolts & High-Crit Strikes)',
      'Monk (Tiger/Crane Stance Flurries) & Sword-Dancer (Riposte)',
      'Yule-Runed Greatsword & Glacial Craghammer heavy martial finishers',
    ],
    associatedStatuses: [
      {
        id: 'bleeding',
        label: 'Bleeding',
        roleNote: 'Defense-mitigated physical DoT that stacks pressure across multi-turn duels.',
      },
      {
        id: 'maimed',
        label: 'Maimed',
        roleNote: 'Fractures weapon stance, lowering enemy physical threat and opening weak points.',
      },
      {
        id: 'stunned',
        label: 'Stunned',
        roleNote: 'Skips enemy turn and primes guaranteed-crit Physical shatter finishers.',
      },
    ],
    interactions: [
      {
        title: 'Thunderous Shatter (vs Stunned · 1.90×)',
        detail:
          'Striking a Stunned target with Physical damage consumes Stun for a guaranteed Critical Strike and inflicts 3 turns of Bleeding.',
      },
      {
        title: 'Armor Break & Guard Counterplay',
        detail:
          'High-DEF armored golems and Rime-Plate Bastion shields dampen raw Physical hits—pair Physical finishers with Armor Break, Thermal Steam-Burst, or Fire shatter setups.',
      },
    ],
    strengths: 'Never resisted by elemental barriers; excels at sustained crit damage, multi-hit bows, and Stun execution bursts.',
    weaknesses: 'Heavily blunted by high Defense (DEF) tanks and active physical wards like Rime-Plate Bastion unless armor is cracked first.',
    searchKeywords: ['physical', 'atk', 'def', 'defense', 'martial', 'sword', 'bow', 'crit', 'shatter', 'warrior', 'rogue', 'monk'],
  },
  {
    id: 'frost_ice',
    name: 'Frost / Ice',
    shortLabel: 'Glacial Control & Bastion',
    mitigationFilter: 'resistance',
    mitigationLabel: 'Mitigated by Resistance (RES)',
    accentHex: '#38BDF8',
    vfxElement: 'ice',
    vfxPreviewArchetype: 'ground_aoe',
    combatRole: 'Tempo control, turn-order slowing, crystalline warding, and glacial ground eruptions.',
    overview:
      'Frost / Ice channels Midwinter glacial force to freeze enemy footing and dominate turn order. Ice skills combine crisp crystalline impact bursts with defensive wards and chilling debuffs that cripple fast bosses.',
    signatureSkillsAndArchetypes: [
      'Omnimancer Glacial Spells & Midwinter Frost Arts',
      'Yule Goliath & Rime Bruiser (Glacial Haymaker, Packed Boulder Toss, Permafrost Slam, Rime-Plate Bastion)',
      'Yule-Rimefang Daggers & Hearth-Shard Staff frost-infused strikes',
    ],
    associatedStatuses: [
      {
        id: 'slowed',
        label: 'Slow / Chill',
        roleNote: 'Cuts target Speed (SPD) and Evasion, letting slower heroes act first and land heavy blows.',
      },
      {
        id: 'shielded',
        label: 'Rime Ward',
        roleNote: 'Crystalline frost plating absorbs incoming physical and kinetic punishment.',
      },
    ],
    interactions: [
      {
        title: 'Slow / Chill Tempo Lock',
        detail:
          'Frost / Ice reliably applies Slow / Chill, stripping enemy speed priority and priming Earth’s Tectonic Overdrive (1.75× + 45% Stun + Guard).',
      },
      {
        title: 'Glacial Core & Fire Counterplay',
        detail:
          'Ice constructs such as the Yule Goliath resist cold strikes and rebuild behind Rime-Plate Bastion—counter them with Fire / Ember to melt their coal core.',
      },
    ],
    strengths: 'Dominates fast agile enemies by forcing Slow / Chill and pairs seamlessly with Earth shockwaves and defensive Ward builds.',
    weaknesses: 'Reduced effectiveness against Midwinter frost constructs and cold-immune northern beasts.',
    searchKeywords: ['frost', 'ice', 'chill', 'slow', 'slowed', 'midwinter', 'yule goliath', 'rime', 'permafrost', 'glacial', 'snow'],
  },
  {
    id: 'fire_ember',
    name: 'Fire / Ember',
    shortLabel: 'Solar Burst & Detonation',
    mitigationFilter: 'resistance',
    mitigationLabel: 'Mitigated by Resistance (RES)',
    accentHex: '#F97316',
    vfxElement: 'fire',
    vfxPreviewArchetype: 'projectile',
    combatRole: 'Explosive burst damage, Burn DoT pressure, status detonations, and anti-frost core breaking.',
    overview:
      'Fire / Ember is Pangaea’s premier detonation element. Beyond scorching direct damage and lingering Burn attrition, Fire ignites Oil, Venom, and Curse setups for some of the highest burst multipliers in the game.',
    signatureSkillsAndArchetypes: [
      'Omnimancer (Ember Burst, Inferno Eruption, Phoenix Ward)',
      'Yule-Ember Battleaxe & Hearth-Shard Staff (dual frost-ember forging)',
      'Solar / Forge Specialisations & Firestorm Wind combos',
    ],
    associatedStatuses: [
      {
        id: 'burning',
        label: 'Burning',
        roleNote: 'Resistance-mitigated searing DoT that ticks each turn and fuels Wind, Water, and Blood synergies.',
      },
      {
        id: 'oiled',
        label: 'Oiled (Primer)',
        roleNote: 'Coat foes in pitch or tar first so Fire triggers a devastating 2.0× Aegean Pitch Detonation.',
      },
    ],
    interactions: [
      {
        title: 'Melts Snowman Cores & Shatters Rime-Plate Bastion',
        detail:
          'Fire / Ember deals massive bonus impact against Midwinter snowmen (Yule Goliath & Rime Bruiser), rapidly cracking Rime-Plate Bastion and overloading exposed coal-ember cores during Shatter & Reform.',
      },
      {
        title: 'Aegean Pitch Detonation (vs Oiled · 2.00×)',
        detail:
          'Igniting an Oiled target consumes Oiled for a 2.0× naphtha explosion (+10% HP blast) and 3 turns of Burning.',
      },
      {
        title: 'Blightfire Conflagration & Judgment of Ash (1.85×)',
        detail:
          'Fire detonates Venom for a 1.85× toxic vapor blast (+12% HP) and incinerates Cursed foes for 1.85× damage plus -35% Target DEF.',
      },
    ],
    strengths: 'Highest raw synergy ceiling in Pangaea; melts Midwinter ice constructs, undead, and Oiled/Venomous bosses.',
    weaknesses: 'Dampened by Fire-immune infernal bosses and extinguished by Water if you want to preserve Burning stacks (though Water triggers Steam-Burst).',
    searchKeywords: ['fire', 'ember', 'burn', 'burning', 'oiled', 'naphtha', 'snowman', 'yule', 'core', 'melt', 'inferno', 'phoenix'],
  },
  {
    id: 'earth',
    name: 'Earth',
    shortLabel: 'Tectonic Crush & Aegis',
    mitigationFilter: 'resistance',
    mitigationLabel: 'Mitigated by Resistance (RES)',
    accentHex: '#B45309',
    vfxElement: 'earth',
    vfxPreviewArchetype: 'ground_aoe',
    combatRole: 'Heavy tectonic spikes, stagger/Stun disruption, armor-crushing mudslides, and stone shielding.',
    overview:
      'Earth weapons and geomancy harness bedrock fissures, hurled boulders, and granite aegises. Earth punishes immobilized or Bleeding foes with massive secondary ruptures while reinforcing the caster’s own Guard.',
    signatureSkillsAndArchetypes: [
      'Warden (Primal Totems, Crag Beasts & Stone Wards)',
      'Omnimancer & Warrior Geomancy (Earthquake Slam, Spire Eruption, Stone Aegis)',
      'Glacial Craghammer heavy seismic impacts',
    ],
    associatedStatuses: [
      {
        id: 'stunned',
        label: 'Stunned',
        roleNote: 'Seismic shockwaves interrupt enemy windups and prime Physical Thunderous Shatter.',
      },
      {
        id: 'slowed',
        label: 'Slowed (Primer)',
        roleNote: 'Slowed foes cannot evade collapsing rock spires, enabling Tectonic Overdrive.',
      },
    ],
    interactions: [
      {
        title: 'Tectonic Overdrive (vs Slowed · 1.75×)',
        detail:
          'Consumes Slowed for 1.75× damage, a 45% Stun chance, and 1 turn of Guard (-45% incoming damage) on the caster.',
      },
      {
        title: 'Miasmic Rupture (vs Bleeding · 1.75×) & Mudslide Entombment (vs Drenched · 1.75×)',
        detail:
          'Ruptures Bleeding wounds for 14% current HP + 3T Venom, or turns Drenched terrain into crushing mire that shatters 35% DEF and inflicts 3T Slowed.',
      },
    ],
    strengths: 'Versatile Bruiser element that both deals heavy shockwave damage and builds personal defense/Guard.',
    weaknesses: 'Less effective against airborne or earth-resistant stone colossi unless paired with Drenched or Bleeding primers.',
    searchKeywords: ['earth', 'stone', 'boulder', 'rock', 'quake', 'seismic', 'tectonic', 'mudslide', 'aegis', 'warden'],
  },
  {
    id: 'water',
    name: 'Water',
    shortLabel: 'Tidal Primer & Deluge',
    mitigationFilter: 'resistance',
    mitigationLabel: 'Mitigated by Resistance (RES)',
    accentHex: '#2563EB',
    vfxElement: 'water',
    vfxPreviewArchetype: 'projectile',
    combatRole: 'Battlefield soaking, armor-cracking steam reactions, cleansing flow, and Storm setup.',
    overview:
      'Water governs tidal waves, high-pressure geysers, and aquatic wards. Its signature power is applying Drenched—turning almost every target into a lightning rod for Storm spells or a mudslide victim for Earth.',
    signatureSkillsAndArchetypes: [
      'Omnimancer Tidal & Geyser Spells (Tidal Wave, Geyser Burst, Water Aegis)',
      'Warden Coastal Spirits & Monsoon Companions',
      'Sword-Dancer Flowing Cleaves & Aquatic Specialisations',
    ],
    associatedStatuses: [
      {
        id: 'drenched',
        label: 'Drenched',
        roleNote: 'Soaks the target, priming huge Storm (+95% Deluge Surge), Wind (Typhoon Vortex), and Earth (Mudslide) combos.',
      },
      {
        id: 'slowed',
        label: 'Slowed',
        roleNote: 'Thermal Steam-Burst applies both Drenched and Slowed when dousing Burning targets.',
      },
    ],
    interactions: [
      {
        title: 'Primes Storm / Lightning (+95% Deluge Surge)',
        detail:
          'Soaking an enemy with Drenched sets up Storm’s Deluge Surge (1.95× arc lightning + 75% Stun)—one of the cleanest 2-turn boss lockdowns in Pangaea.',
      },
      {
        title: 'Thermal Steam-Burst (vs Burning · 1.75×)',
        detail:
          'Extinguishes Burning in a scalding steam blast that shatters 35% Target DEF and inflicts both Drenched and Slowed.',
      },
    ],
    strengths: 'Best elemental primer in the game; pairs effortlessly with Storm, Earth, Wind, and defensive Water Aegis wards.',
    weaknesses: 'Lower solo DoT pressure than Fire or Venom—shines brightest when followed by a Storm, Earth, or Wind detonation.',
    searchKeywords: ['water', 'tidal', 'wave', 'geyser', 'drenched', 'soak', 'steam', 'hydro', 'aqua'],
  },
  {
    id: 'wind',
    name: 'Air / Wind',
    shortLabel: 'Light Blue · Gales & Multi-Hit',
    mitigationFilter: 'resistance',
    mitigationLabel: 'Mitigated by Resistance (RES)',
    accentHex: '#7DD3FC',
    vfxElement: 'ice',
    vfxPreviewArchetype: 'dash_lunge',
    combatRole: 'High-tempo cyclones, evasion tempo, Drenched Typhoon reactions, and swift multi-hit combos.',
    overview:
      'Air / Wind is depicted in Light Blue (#7DD3FC) with spiraling cyclone emblems. Air skills amplify Burning flames into sweeping infernos, scatter Drenched foes inside Typhoon Vortices, and pair cleanly with Storm or Physical strikes.',
    signatureSkillsAndArchetypes: [
      'Monk Tempest & Gale Stances (Cyclone Palm, Gale Flurries)',
      'Omnimancer & 5-Part Craftable Wind Cores (Storm-Wind & Fire-Wind hybrids)',
      'High-SPD Skirmisher & Evasion Tempo Loadouts',
    ],
    associatedStatuses: [
      {
        id: 'slowed',
        label: 'Slowed (Gale Shear)',
        roleNote: 'Cyclone gusts disrupt enemy footing and swing turn order in your favor.',
      },
      {
        id: 'drenched',
        label: 'Drenched (Primer)',
        roleNote: 'Gale gusts whipped across Drenched enemies surge into a Typhoon Vortex.',
      },
    ],
    interactions: [
      {
        title: 'Multi-Element Hybrids (Storm-Wind & Fire-Wind)',
        detail:
          'When forged or paired with Storm or Fire, skill icons split cleanly to display both Light Blue Air and the companion element.',
      },
      {
        title: 'Multi-Hit Arrowhead Coloring',
        detail:
          'When Air / Wind contributes to a 2× or 3× Multi-Hit strike, its arrowhead shines Light Blue (#7DD3FC) for that strike.',
      },
    ],
    strengths: 'Fastest tempo coverage; pairs seamlessly with Storm Chain, Water primers, and Burning targets.',
    weaknesses: 'Relies on Resistance penetration or elemental pairings against heavy high-RES stone constructs.',
    searchKeywords: ['air', 'wind', 'cyclone', 'gale', 'tempest', 'typhoon', 'light blue', 'monk'],
  },
  {
    id: 'astral',
    name: 'Astral',
    shortLabel: 'Pink · Cosmic & Starlight Burst',
    mitigationFilter: 'resistance',
    mitigationLabel: 'Mitigated by Resistance (RES)',
    accentHex: '#F472B6',
    vfxElement: 'astral',
    vfxPreviewArchetype: 'nova',
    combatRole: 'High-scaling cosmic nukes, resource recovery synergies, gravity Suspension, and celestial wards.',
    overview:
      'Astral shines in vivid Pink (#F472B6) starlight emblems drawn directly from the Zodiac Astral Loom. Rarely resisted by mortal or elemental foes, Astral strikes cleave through underworld defenses, suspend enemies in zero-gravity rings, and refund hero resources.',
    signatureSkillsAndArchetypes: [
      'Sword-Dancer (Shehai Spirit Blades & Celestial Strikes)',
      'Omnimancer & Zodiac Astral Loom Keystone Skills (Meteor Strike, Starlight Rift, Astral Nova)',
      'Endgame Astral Spire & Realm Guardian celestial encounters',
    ],
    associatedStatuses: [
      {
        id: 'suspended',
        label: 'Suspended',
        roleNote: 'Lifts targets inside a gravity ring, disrupting heavy melee stances and exposing them to follow-ups.',
      },
      {
        id: 'slowed',
        label: 'Slowed',
        roleNote: 'Inflicted automatically when Astral triggers Stygian Eclipse on a Cursed target.',
      },
    ],
    interactions: [
      {
        title: 'Stygian Eclipse (vs Cursed · 1.85×)',
        detail:
          'Consumes Cursed for 1.85× celestial damage while restoring 30% Hero Resource, healing 10% HP, and inflicting Slowed.',
      },
      {
        title: 'Universal Endgame Coverage',
        detail:
          'Because very few standard or seasonal monsters resist Astral, keeping one Astral skill on your bar guarantees reliable damage in multi-element gauntlets.',
      },
    ],
    strengths: 'Rarely resisted; sustains long boss fights via Stygian Eclipse resource/HP recovery and celestial wards.',
    weaknesses: 'High mana/resource costs on Meteor and Nova casts unless paired with Zodiac Astral Loom efficiency nodes.',
    searchKeywords: ['astral', 'star', 'cosmic', 'meteor', 'celestial', 'suspended', 'zodiac', 'shehai', 'eclipse', 'pink'],
  },
  {
    id: 'holy',
    name: 'Holy',
    shortLabel: 'White & Gold · Exorcist & Consecration',
    mitigationFilter: 'resistance',
    mitigationLabel: 'Mitigated by Resistance (RES)',
    accentHex: '#FDE047',
    vfxElement: 'astral',
    vfxPreviewArchetype: 'nova',
    combatRole: 'Radiant banishment spells, Sanctified wards, purification, and anti-undead / anti-curse bursts.',
    overview:
      'Holy magic glows in crisp White & Gold (#FFFBEB / #F59E0B) sunburst emblems distinct from Pink Astral sorcery. Consecrated Exorcist spells and radiant rites scale with Magic (MAG) and Resistance (RES), cleansing afflictions while smiting cursed and underworld foes.',
    signatureSkillsAndArchetypes: [
      'Exorcist (Sanctum, Consecrated Rites, Absolution & Judicator Banishment)',
      'Vessel of Grace & Radiant Ward Support Spells',
      'Anti-Undead, Tartarus & Cursed Realm Purifier Builds',
    ],
    associatedStatuses: [
      {
        id: 'cursed',
        label: 'Banishment vs Cursed',
        roleNote: 'Consecrated rites punish Cursed, Demon, and Undead threats while shielding the caster.',
      },
      {
        id: 'ward_barrier' as unknown as StatusEffectId,
        label: 'Sanctified Ward',
        roleNote: 'Radiant White & Gold wards scale with RES to blunt stepped Boss Ultimates.',
      },
    ],
    interactions: [
      {
        title: 'White & Gold Emblem Distinction',
        detail:
          'Holy skills automatically render a White & Gold sunburst emblem, border, and arrowhead/chain highlights so consecrated spells stand apart from Pink Astral magic.',
      },
      {
        title: 'Cleansing & Sanctum Sustain',
        detail:
          'Radiant heals and wards strip debilitating DoTs and stack Binding Sigils without sacrificing HP.',
      },
    ],
    strengths: 'Dominates undead/cursed encounters while combining MAG/RES ward durability with burst banishment.',
    weaknesses: 'Binding Sigil finishers peak only once early defensive or setup turns build Sigil stacks.',
    searchKeywords: ['holy', 'white', 'gold', 'exorcist', 'sanctum', 'consecrated', 'sacred', 'absolve', 'blessed', 'light'],
  },
  {
    id: 'storm_lightning',
    name: 'Storm / Lightning',
    shortLabel: 'High-Voltage & Stun',
    mitigationFilter: 'resistance',
    mitigationLabel: 'Mitigated by Resistance (RES)',
    accentHex: '#FACC15',
    vfxElement: 'storm',
    vfxPreviewArchetype: 'projectile',
    combatRole: 'High-speed chain arcs, Stun disruption, Drenched amplification, and resource-looping dashes.',
    overview:
      'Storm / Lightning delivers rapid sky-bolts, crackling dashes, and tempest pillars. It excels at interrupting lethal boss skills with Stun and explodes for lethal voltage whenever foes are Drenched or Bleeding.',
    signatureSkillsAndArchetypes: [
      'Omnimancer & Monk Tempest Paths (Lightning Bolt, Volt Dash, Tempest Storm)',
      'Rogue & Sword-Dancer high-speed Thunder Slash & Static Nova builds',
      'Iceland (Thor) & Nordic Storm Pantheon encounters',
    ],
    associatedStatuses: [
      {
        id: 'stunned',
        label: 'Stunned',
        roleNote: 'Electrocutes enemies to cancel turns and open Physical Thunderous Shatter crits.',
      },
      {
        id: 'slowed',
        label: 'Slowed',
        roleNote: 'Applied by Galvanic Hemorrhage when lightning conducts through Bleeding targets.',
      },
    ],
    interactions: [
      {
        title: 'Deluge Surge (vs Drenched · 1.95× + 75% Stun)',
        detail:
          'Storm / Lightning amplifies massively against Drenched targets—consuming Drenched for a 1.95× arc lightning detonation (+10% HP) and a 75% Stun chance.',
      },
      {
        title: 'Galvanic Hemorrhage (vs Bleeding · 1.75×, Keeps Bleed)',
        detail:
          'Conducts voltage through iron-rich Bleeding wounds for 1.75× damage, 2T Slowed, and +20% Hero Resource without consuming the Bleed stack.',
      },
    ],
    strengths: 'Explosive burst vs Drenched foes, repeatable resource sustain vs Bleeding foes, and top-tier Stun control.',
    weaknesses: 'Resisted by storm titans and lightning-attuned guardians; relies on RES penetration or Drenched primers against high-RES mages.',
    searchKeywords: ['storm', 'lightning', 'thunder', 'volt', 'shock', 'stun', 'drenched', 'deluge', 'tempest', 'thor'],
  },
  {
    id: 'hex_curse',
    name: 'Hex / Curse',
    shortLabel: 'Underworld Debuffs & Banes',
    mitigationFilter: 'resistance',
    mitigationLabel: 'Mitigated by Resistance (RES)',
    accentHex: '#A855F7',
    vfxElement: 'curse',
    vfxPreviewArchetype: 'ground_aoe',
    combatRole: 'Debuff amplification, regeneration suppression, spectral summoning, and multi-element banes.',
    overview:
      'Hex / Curse channels spectral Duat and underworld sorcery to erode enemy resistances, suppress healing, and mark foes for catastrophic Fire, Astral, or Blood detonations.',
    signatureSkillsAndArchetypes: [
      'Shadowmancer (Curse Bolt, Malice Cleave, Vile Eruption, Spectral Ghost Hosts)',
      'Blood Mage & Necro-Sovereign hybrid Curse-Bleed combos',
      'Underworld & Gates of Tartarus (Hades) dark incantations',
    ],
    associatedStatuses: [
      {
        id: 'cursed',
        label: 'Cursed',
        roleNote: 'Underworld hex that weakens enemy defenses, suppresses regeneration, and primes 3 major synergies.',
      },
      {
        id: 'bleeding',
        label: 'Bleeding (via Plague Anathema)',
        roleNote: 'Hexing a Venomous enemy converts poison into simultaneous Cursed + Bleeding + HP siphon.',
      },
    ],
    interactions: [
      {
        title: 'Universal Combo Anchor (Fire, Astral & Blood)',
        detail:
          'Active Cursed marks prime Judgment of Ash (Fire · 1.85× & -35% DEF), Stygian Eclipse (Astral · 1.85× & Resource/HP heal), and Sanguine Anathema (Blood · 1.90× & keeps Cursed).',
      },
      {
        title: 'Plague Anathema (vs Venom · 1.80×) & Crimson Malediction (vs Bleeding · 1.85×)',
        detail:
          'Casting Curse onto Venomous or Bleeding targets siphons 8% HP, shatters 35% DEF, and compounds DoT attrition.',
      },
    ],
    strengths: 'Unmatched force multiplier for hybrid builds and prolonged boss battles against regenerating enemies.',
    weaknesses: 'Lower immediate turn-1 raw burst than Fire or Physical until Cursed, Venom, or Bleeding stacks are established.',
    searchKeywords: ['hex', 'curse', 'cursed', 'shadow', 'void', 'shadowmancer', 'bane', 'anathema', 'hades', 'malediction'],
  },
  {
    id: 'venom_poison',
    name: 'Venom / Poison',
    shortLabel: 'Corrosive DoT & Anti-Heal',
    mitigationFilter: 'defense',
    mitigationLabel: 'DoT Mitigated by Defense (DEF)',
    accentHex: '#84CC16',
    vfxElement: 'venom',
    vfxPreviewArchetype: 'projectile',
    combatRole: 'Relentless corrosive attrition, healing suppression, and volatile toxic detonations.',
    overview:
      'Venom / Poison coats blades, fangs, and acid spouts in corrosive bile. Even when bosses shield up or dodge follow-up attacks, active Venom steadily eats through massive HP pools and slashes enemy self-healing.',
    signatureSkillsAndArchetypes: [
      'Rogue Viper & Assassin kits (Venom Spit, Viper Cleave, Toxic Dash)',
      'Warden Serpent & Blight Beasts (Acid Spout, Venom Ward)',
      'Miasmic Rupture (Earth on Bleeding) & Nidhogg toxic encounters',
    ],
    associatedStatuses: [
      {
        id: 'venom',
        label: 'Venom / Poison',
        roleNote: 'Defense-mitigated corrosive DoT that ticks every turn and severely curtails enemy healing.',
      },
      {
        id: 'oiled',
        label: 'Oiled',
        roleNote: 'Frequently paired in alchemical Rogue loadouts to set up explosive Fire turns.',
      },
    ],
    interactions: [
      {
        title: 'Blightfire Conflagration (Triggered by Fire · 1.85×)',
        detail:
          'Striking a Venomous target with Fire ignites the circulating toxin for a 1.85× emerald vapor explosion (+12% HP) and 2 turns of Burning.',
      },
      {
        title: 'Plague Anathema (Triggered by Curse · 1.80×)',
        detail:
          'Combining Venom with Hex / Curse consumes Venom to inflict Cursed + 3T Bleeding while siphoning 8% HP back to the Hero.',
      },
    ],
    strengths: 'Melts high-HP regenerating bosses and infinite-HP Trials over sustained turns; works seamlessly with Fire and Curse.',
    weaknesses: 'Can be cleansed by enemy purifiers or resisted by venom-immune constructs/undead.',
    searchKeywords: ['venom', 'poison', 'toxic', 'acid', 'viper', 'blight', 'dot', 'rogue', 'anti-heal', 'corrosive'],
  },
  {
    id: 'blood',
    name: 'Blood',
    shortLabel: 'Sanguine Drain & Bleed',
    mitigationFilter: 'resistance',
    mitigationLabel: 'RES (Sanguine Magic) · DEF (Bleed DoT)',
    accentHex: '#EF4444',
    vfxElement: 'blood',
    vfxPreviewArchetype: 'melee_cleave',
    combatRole: 'High-risk HP-fueled hemomancy, relentless Bleeding attrition, life drain, and Ward sustain.',
    overview:
      'Blood damage spans both deep arterial Bleeding wounds and Carpathian Sanguine sorcery. Blood Mage specialists spend their own vitality to unleash crimson orbs, fountains, and cleaves that drain huge chunks of health and Ward back on impact.',
    signatureSkillsAndArchetypes: [
      'Blood Mage (T7 Van Helsing Covenant · Blood Orb, Sanguine Cleave, Crimson Fountain, Blood Aegis)',
      'Warrior & Rogue Rend / Hemorrhage bleed-stacking martial combos',
      'Carpathian Vampire Hunt & Crimson Malediction builds',
    ],
    associatedStatuses: [
      {
        id: 'bleeding',
        label: 'Bleeding',
        roleNote: 'Sustained physical hemorrhage DoT that conducts Storm arcs and fuels Earth/Curse ruptures.',
      },
      {
        id: 'cursed',
        label: 'Cursed (Primer)',
        roleNote: 'Blood attacks against Cursed foes trigger Sanguine Anathema without removing the Curse.',
      },
    ],
    interactions: [
      {
        title: 'Sanguine Anathema (vs Cursed · 1.90×, Keeps Curse)',
        detail:
          'Unleashes 1.90× Blood damage without removing Cursed, inflicts 3T Bleeding, heals +10% Max HP, and restores +25% Combat Ward.',
      },
      {
        title: 'Boiling Ichor Burst (vs Burning · 1.80×)',
        detail:
          'Consumes Burning to flash-boil spilled blood for 1.80× damage (+10% HP surge) and 3 turns of Bleeding.',
      },
      {
        title: 'Bleed Enables Storm, Earth & Curse Combos',
        detail:
          'Active Bleeding opens Galvanic Hemorrhage (Storm · keeps Bleed), Crimson Malediction (Curse · keeps Bleed + -35% DEF), and Miasmic Rupture (Earth · +Venom).',
      },
    ],
    strengths: 'Incredible self-sustain via life drain and Ward restoration; chains effortlessly with Curse, Fire, and Storm.',
    weaknesses: 'HP-cost spells require disciplined sustain or Ward buffers against burst bosses and healing-reduction debuffs.',
    searchKeywords: ['blood', 'bleed', 'bleeding', 'sanguine', 'crimson', 'hemorrhage', 'blood mage', 'drain', 'ichor', 'anathema'],
  },
];
