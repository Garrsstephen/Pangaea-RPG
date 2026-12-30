import type { ClassAscensionId, HeroBuildState, LootItemInstance, RiftMutatorId } from '../types/game';
import type { LocalForgeEndgameSave } from './forgeEndgameData';
import { getLootTemplate } from './lootData';
import { getEffectiveAscensionId } from './ascensionData';

export interface StygianMasteryNodeDef {
  id: string;
  ascensionId: ClassAscensionId;
  order: 1 | 2 | 3 | 4;
  tierSpanLabel: 'Tier 10' | 'Tier 11–12' | 'Tier 13–14' | 'Tier 15 Apex';
  name: string;
  summary: string;
  mechanicLabel: string;
  maxRank: 3;
  shardCosts: [number, number, number];
  statPerRank?: {
    atkPct?: number;
    magPct?: number;
    defPct?: number;
    spdPct?: number;
    hpPct?: number;
    wardPct?: number;
    manaPct?: number;
    critBonus?: number;
    dodgeBonus?: number;
    parryBonus?: number;
    lifestealPct?: number;
    bossDmgBonusPct?: number;
    summonPowerPct?: number;
    wardRegenPct?: number;
    incomingDmgReducePct?: number;
    wardPiercePct?: number;
  };
  mechanicPerRankPct: number;
}

export const MASTERY_SHARD_COSTS: [number, number, number] = [8, 16, 28];

const node = (
  ascensionId: ClassAscensionId,
  order: 1 | 2 | 3 | 4,
  id: string,
  name: string,
  summary: string,
  mechanicLabel: string,
  mechanicPerRankPct: number,
  statPerRank?: StygianMasteryNodeDef['statPerRank']
): StygianMasteryNodeDef => ({
  id,
  ascensionId,
  order,
  tierSpanLabel:
    order === 1 ? 'Tier 10' : order === 2 ? 'Tier 11–12' : order === 3 ? 'Tier 13–14' : 'Tier 15 Apex',
  name,
  summary,
  mechanicLabel,
  maxRank: 3,
  shardCosts: MASTERY_SHARD_COSTS,
  statPerRank,
  mechanicPerRankPct,
});

export const STYGIAN_MASTERY_NODES_BY_ASCENSION: Record<ClassAscensionId, [
  StygianMasteryNodeDef,
  StygianMasteryNodeDef,
  StygianMasteryNodeDef,
  StygianMasteryNodeDef
]> = {
  warden_spirit: [
    node(
      'warden_spirit',
      1,
      'ws_pack_bond',
      'Verdant Pack Bond',
      '+1 Max Active Summon at Rank 1 and +18% Summon Power per rank.',
      'Summon Power',
      18,
      { summonPowerPct: 18, hpPct: 6 }
    ),
    node(
      'warden_spirit',
      2,
      'ws_astral_bark',
      'Astral Bark Aegis',
      '+14% Max Ward and +5% extra Ward restored on every Warden skill per rank.',
      'Skill Ward Restore',
      5,
      { wardPct: 14, defPct: 8 }
    ),
    node(
      'warden_spirit',
      3,
      'ws_grove_pulse',
      'Grove Pulse Harmony',
      '+10% MAG & ATK and +4% extra Max HP healed per Warden skill per rank.',
      'Skill Heal & Stat Surge',
      4,
      { magPct: 10, atkPct: 10 }
    ),
    node(
      'warden_spirit',
      4,
      'ws_elder_stag',
      'Elder Stag Sovereign',
      'Eternal Spirit Companion deals +35% damage per rank and +15% Boss Damage per rank.',
      'Spirit Stag Power',
      35,
      { bossDmgBonusPct: 15, critBonus: 4 }
    ),
  ],
  warden_druid: [
    node(
      'warden_druid',
      1,
      'wd_aspect_surge',
      'Primordial Aspect Surge',
      '+12% Max HP and +10% extra Ward surged whenever shifting forms in combat per rank.',
      'Shift Ward Surge',
      10,
      { hpPct: 12, wardPct: 8 }
    ),
    node(
      'warden_druid',
      2,
      'wd_claw_horn',
      'Apex Claw & Horn',
      '+12% DEF in Bear, +8% Crit in Wolf, +8% Dodge in Eagle, plus +10% ATK/MAG per rank.',
      'Form Potency',
      12,
      { atkPct: 10, magPct: 10, defPct: 8 }
    ),
    node(
      'warden_druid',
      3,
      'wd_totem_confluence',
      'Totem Aspect Confluence',
      'Primal Aspect Surge skills gain +18% power and +5% Lifesteal per rank.',
      'Primal Surge Power',
      18,
      { lifestealPct: 5, spdPct: 8 }
    ),
    node(
      'warden_druid',
      4,
      'wd_gaia_heart',
      'Gaia Avatar Heart',
      '+18% Boss Damage and +12% dual-inactive form resonance per rank.',
      'Form Resonance',
      12,
      { bossDmgBonusPct: 18, critBonus: 5 }
    ),
  ],
  warrior_dreadnought: [
    node(
      'warrior_dreadnought',
      1,
      'dn_imperium_bulwark',
      'Imperium Bulwark',
      'Adds +15% more DEF-to-ATK conversion and +12% DEF per rank while wielding a Shield.',
      'DEF-to-ATK Conversion',
      15,
      { defPct: 12, hpPct: 8 }
    ),
    node(
      'warrior_dreadnought',
      2,
      'dn_seismic_bastion',
      'Seismic Bastion',
      '+16% Max Ward and +20% Shield Defend counter-riposte damage per rank.',
      'Counter-Riposte Power',
      20,
      { wardPct: 16, atkPct: 6 }
    ),
    node(
      'warrior_dreadnought',
      3,
      'dn_unbreakable_phalanx',
      'Unbreakable Phalanx',
      '+5% Incoming Damage Reduction and +12% Max HP per rank.',
      'Damage Mitigation',
      5,
      { incomingDmgReducePct: 5, hpPct: 12 }
    ),
    node(
      'warrior_dreadnought',
      4,
      'dn_tartarus_siege',
      'Tartarus Siegebreaker',
      '+18% Boss Damage and +15% Mitigated Hit Seismic Reflection per rank.',
      'Seismic Reflection',
      15,
      { bossDmgBonusPct: 18, critBonus: 4 }
    ),
  ],
  warrior_berserker: [
    node(
      'warrior_berserker',
      1,
      'bz_dual_grip',
      'Relentless Dual-Grip',
      '+8% Off-Hand 2H weapon strike scaling and +12% ATK per rank.',
      'Off-Hand Scaling',
      8,
      { atkPct: 12, spdPct: 6 }
    ),
    node(
      'warrior_berserker',
      2,
      'bz_crimson_adrenaline',
      'Crimson Adrenaline',
      'Increases missing-HP fury damage ramp by +15% per rank (maintaining 0 Ward pact).',
      'Fury Damage Ramp',
      15,
      { critBonus: 5, atkPct: 8 }
    ),
    node(
      'warrior_berserker',
      3,
      'bz_blood_velocity',
      'Blood-Fury Velocity',
      '+14% Missing-HP SPD scaling and +5% Life-on-Hit per rank.',
      'Blood-Fury Speed',
      14,
      { spdPct: 10, lifestealPct: 5 }
    ),
    node(
      'warrior_berserker',
      4,
      'bz_deathless_warlord',
      'Deathless Warlord',
      '+18% Boss Damage and +20% Execution Power below 50% HP per rank.',
      'Low-HP Execution',
      20,
      { bossDmgBonusPct: 18, critBonus: 6 }
    ),
  ],
  mage_astral_omnimancer: [
    node(
      'mage_astral_omnimancer',
      1,
      'ao_triad_orbit',
      'Harmonic Triad Orbit',
      '+12% MAG & +14% Max Mana per rank to sustain rapid tri-element rotations.',
      'Triad Resonance',
      12,
      { magPct: 12, manaPct: 14 }
    ),
    node(
      'mage_astral_omnimancer',
      2,
      'ao_mana_lattice',
      'Celestial Mana Lattice',
      '+25% Mana-to-Ward conversion ratio and +12% Max Ward per rank.',
      'Mana-to-Ward Conversion',
      25,
      { wardPct: 12, wardRegenPct: 4 }
    ),
    node(
      'mage_astral_omnimancer',
      3,
      'ao_convergence_echo',
      'Convergence Echo',
      '+25% Astral Echo Surge damage and +10% Ward Pierce per rank.',
      'Astral Echo Surge',
      25,
      { wardPiercePct: 10, critBonus: 4 }
    ),
    node(
      'mage_astral_omnimancer',
      4,
      'ao_astrolabe_singularity',
      'Astrolabe Singularity',
      '+18% Boss Damage and +8% Free Skill Echo chance per rank.',
      'Echo Free-Cast',
      8,
      { bossDmgBonusPct: 18, magPct: 10 }
    ),
  ],
  mage_shadow_weaver: [
    node(
      'mage_shadow_weaver',
      1,
      'sw_runeblade_tempo',
      'Runeblade Tempo',
      '+12% SPD-to-Strike scaling and +10% MAG & SPD per rank.',
      'SPD Strike Ratio',
      12,
      { magPct: 10, spdPct: 10 }
    ),
    node(
      'mage_shadow_weaver',
      2,
      'sw_blink_recoup',
      'Phantom Blink Recoup',
      '+6% Dodge Ward/Mana restore and +4% Dodge chance per rank.',
      'Blink Recoup',
      6,
      { dodgeBonus: 4, wardPct: 10 }
    ),
    node(
      'mage_shadow_weaver',
      3,
      'sw_umbral_edge',
      'Umbral Affliction Edge',
      '+18% Curse/Affliction spell damage and +6% Crit per rank.',
      'Affliction Edge',
      18,
      { critBonus: 6, wardPiercePct: 10 }
    ),
    node(
      'mage_shadow_weaver',
      4,
      'sw_nocturnal_blade',
      'Nocturnal Spellblade',
      '+18% Boss Damage and +15% Echo Strike damage on melee crits per rank.',
      'Twilight Echo',
      15,
      { bossDmgBonusPct: 18, lifestealPct: 4 }
    ),
  ],
  rogue_nightblade: [
    node(
      'rogue_nightblade',
      1,
      'nb_phantom_refract',
      'Phantom Refraction',
      '+12% Shadow Decoy mirrored strike damage and +4% Dodge per rank.',
      'Decoy Mirror Power',
      12,
      { dodgeBonus: 4, spdPct: 10 }
    ),
    node(
      'rogue_nightblade',
      2,
      'nb_venom_afterimage',
      'Venomous Afterimage',
      '+20% Poison & Bleed potency and +10% ATK per rank.',
      'Venom/Bleed Potency',
      20,
      { atkPct: 10, critBonus: 5 }
    ),
    node(
      'rogue_nightblade',
      3,
      'nb_dusk_reflex',
      'Dusk Assassin Reflex',
      '+12% Decoy detonation damage and +10% Max Ward & Dodge per rank.',
      'Decoy Detonation',
      12,
      { wardPct: 10, dodgeBonus: 3 }
    ),
    node(
      'rogue_nightblade',
      4,
      'nb_thousand_mirage',
      'Thousand-Mirage Finale',
      '+18% Boss Damage and +15% Damage vs afflicted enemies per rank.',
      'Afflicted Execution',
      15,
      { bossDmgBonusPct: 18, atkPct: 10 }
    ),
  ],
  rogue_crimson_duelist: [
    node(
      'rogue_crimson_duelist',
      1,
      'cd_velvet_edge',
      'Velvet Steel Edge',
      '+12% ATK and +6% Crit Chance per rank.',
      'Rapier Precision',
      12,
      { atkPct: 12, critBonus: 6 }
    ),
    node(
      'rogue_crimson_duelist',
      2,
      'cd_rose_parry',
      'Rose-Petal Parry',
      '+5% Parry Chance and +25% Rose Parry Bleed detonation damage per rank.',
      'Parry Detonation',
      25,
      { parryBonus: 5, defPct: 10 }
    ),
    node(
      'rogue_crimson_duelist',
      3,
      'cd_overflow_riposte',
      'Overflow Riposte',
      '+18% Double/Triple-Strike damage when Crit exceeds 100% per rank.',
      'Overflow Multi-Strike',
      18,
      { spdPct: 10, critBonus: 5 }
    ),
    node(
      'rogue_crimson_duelist',
      4,
      'cd_aristocrat_finale',
      'Aristocrat Finale',
      '+18% Boss Damage and +15% Bleed stack scaling per rank.',
      'Crimson Bleed Scale',
      15,
      { bossDmgBonusPct: 18, lifestealPct: 4 }
    ),
  ],
  shadowmancer_necro_sovereign: [
    node(
      'shadowmancer_necro_sovereign',
      1,
      'ns_ossuary_phalanx',
      'Ossuary Phalanx',
      '+20% Undead Summon Power and +2% Summon HP Siphon per rank.',
      'Undead Power',
      20,
      { summonPowerPct: 20, hpPct: 8 }
    ),
    node(
      'shadowmancer_necro_sovereign',
      2,
      'ns_marrow_link',
      'Abyssal Marrow Link',
      'Abyssal Abomination gains +22% bonus inherited stats & damage per rank.',
      'Abomination Heritage',
      22,
      { magPct: 10, defPct: 10 }
    ),
    node(
      'shadowmancer_necro_sovereign',
      3,
      'ns_lich_crown',
      'Lich-Lord Crown',
      '+14% Max Ward & +12% Max Mana per rank for relentless summoning.',
      'Necrotic Sovereignty',
      14,
      { wardPct: 14, manaPct: 12 }
    ),
    node(
      'shadowmancer_necro_sovereign',
      4,
      'ns_grave_dominion',
      'Graveyard Dominion',
      '+18% Boss Damage and +15% Curse Pact Burst damage per rank.',
      'Grave Dominion',
      15,
      { bossDmgBonusPct: 18, summonPowerPct: 15 }
    ),
  ],
  shadowmancer_void_channeler: [
    node(
      'shadowmancer_void_channeler',
      1,
      'vc_singularity_aperture',
      'Singularity Aperture',
      '+14% bonus True Damage added to every attack & Shadowmancer spell per rank.',
      'Bonus True Damage',
      14,
      { magPct: 10, wardPiercePct: 12 }
    ),
    node(
      'shadowmancer_void_channeler',
      2,
      'vc_hex_siphon',
      'Hex Siphon Rupture',
      '+5% extra HP & Ward restored on Cursed Hex Siphon detonations per rank.',
      'Hex Siphon Restore',
      5,
      { wardPct: 12, lifestealPct: 4 }
    ),
    node(
      'shadowmancer_void_channeler',
      3,
      'vc_void_focus',
      'Void-Scarred Focus',
      '+12% MAG and +7% Abyssal Crit Chance per rank.',
      'Abyssal Crit',
      12,
      { magPct: 12, critBonus: 7 }
    ),
    node(
      'shadowmancer_void_channeler',
      4,
      'vc_event_horizon',
      'Event Horizon',
      '+20% Boss Damage and +15% Singularity Hex Cascade damage per rank.',
      'Cascade Power',
      15,
      { bossDmgBonusPct: 20, wardPiercePct: 15 }
    ),
  ],
  monk_eight_limb: [
    node(
      'monk_eight_limb',
      1,
      'el_asura_harmony',
      'Asura Flow Harmony',
      '+12% ATK & SPD per rank across Tiger, Crane, and Turtle stances.',
      'Multi-Stance Tempo',
      12,
      { atkPct: 12, spdPct: 12 }
    ),
    node(
      'monk_eight_limb',
      2,
      'el_solar_meditate',
      'Solar Meditate Burst',
      '+20% Meditate Hyper-Burst next-strike amplification per rank.',
      'Hyper-Burst Amp',
      20,
      { hpPct: 10, wardPct: 10 }
    ),
    node(
      'monk_eight_limb',
      3,
      'el_eight_barrage',
      'Eight-Limb Barrage',
      '+18% Spectral Palm Shockwave damage and +5% Crit Chance per rank.',
      'Spectral Shockwave',
      18,
      { critBonus: 5, parryBonus: 4 }
    ),
    node(
      'monk_eight_limb',
      4,
      'el_sovereign_cycle',
      'Sovereign Strike Cycle',
      '+18% Boss Damage and +20% Chi Finisher damage per rank.',
      'Chi Finisher Scale',
      20,
      { bossDmgBonusPct: 18, lifestealPct: 4 }
    ),
  ],
  monk_astral: [
    node(
      'monk_astral',
      1,
      'am_firmament_fold',
      'Firmament Ward Fold',
      '+25% Astral Ward Multiplier and +6% Turn-End Ward Regen per rank.',
      'Astral Ward Scaling',
      25,
      { wardPct: 20, wardRegenPct: 6 }
    ),
    node(
      'monk_astral',
      2,
      'am_cosmic_resonance',
      'Cosmic Resonance',
      '+14% MAG and +15% Armor-Ignoring Celestial Spell Damage per rank.',
      'Celestial Spell Power',
      15,
      { magPct: 14, manaPct: 10 }
    ),
    node(
      'monk_astral',
      3,
      'am_constellation_shield',
      'Constellation Shield',
      '+5% Incoming Damage Reduction and +12% Max Mana per rank.',
      'Astral Mitigation',
      5,
      { incomingDmgReducePct: 5, manaPct: 12 }
    ),
    node(
      'monk_astral',
      4,
      'am_starlight_enlightenment',
      'Starlight Enlightenment',
      '+20% Boss Damage and +20% Celestial Echo True Damage per rank.',
      'Celestial Echo',
      20,
      { bossDmgBonusPct: 20, critBonus: 5 }
    ),
  ],
  sword_dancer_master_ansei: [
    node(
      'sword_dancer_master_ansei',
      1,
      'ma_shehai_orbit',
      'Shehai Orbit Mastery',
      '+18% Spirit Blade follow-up damage and +10% ATK per rank.',
      'Spirit Blade Power',
      18,
      { atkPct: 10, spdPct: 8 }
    ),
    node(
      'sword_dancer_master_ansei',
      2,
      'ma_auto_reflection',
      'Autonomous Reflection',
      '+14% Spirit Blade Parry reflection and +4% Parry Chance per rank.',
      'Parry Reflection',
      14,
      { parryBonus: 4, defPct: 10 }
    ),
    node(
      'sword_dancer_master_ansei',
      3,
      'ma_desert_saint',
      'Desert Blade-Saint',
      '+15% Sword-Form damage and +6% Crit Chance per rank.',
      'Sword-Form Mastery',
      15,
      { critBonus: 6, atkPct: 8 }
    ),
    node(
      'sword_dancer_master_ansei',
      4,
      'ma_sixfold_hoonding',
      'Sixfold HoonDing',
      '+18% Boss Damage and +20% Multi-Blade Volley burst per rank.',
      'Blade Volley Scale',
      20,
      { bossDmgBonusPct: 18, wardPct: 10 }
    ),
  ],
  sword_dancer_astral: [
    node(
      'sword_dancer_astral',
      1,
      'as_nebula_conduit',
      'Nebula Shehai Conduit',
      '+12% MAG & +15% Max Mana per rank to fuel Starlight Sword-Forms.',
      'Mana-Blade Conduit',
      12,
      { magPct: 12, manaPct: 15 }
    ),
    node(
      'sword_dancer_astral',
      2,
      'as_starlight_volley',
      'Starlight Spell-Volley',
      '+20% Ranged Astral Spirit Blade damage and +6% Mana restore on hit per rank.',
      'Astral Volley Power',
      20,
      { spdPct: 8, wardPct: 10 }
    ),
    node(
      'sword_dancer_astral',
      3,
      'as_celestial_pierce',
      'Celestial Piercing Edge',
      '+14% Resistance Pierce and +6% Crit Chance per rank.',
      'Astral Pierce',
      14,
      { wardPiercePct: 14, critBonus: 6 }
    ),
    node(
      'sword_dancer_astral',
      4,
      'as_astral_horizon',
      'Astral Horizon',
      '+20% Boss Damage and +8% Free Astral Volley chance per rank.',
      'Free Volley Chance',
      8,
      { bossDmgBonusPct: 20, magPct: 10 }
    ),
  ],
  blood_mage_elder: [
    node(
      'blood_mage_elder',
      1,
      'ebm_sanguine_overflow',
      'Sanguine Overflow',
      '+12% Bleed-to-Ward & Crimson Charge overflow burst potency and +6% Max HP per rank.',
      'Crimson Overflow',
      12,
      { hpPct: 6, wardPct: 8 }
    ),
    node(
      'blood_mage_elder',
      2,
      'ebm_deep_mist',
      'Deep Mist Resonance',
      '+6% Mist Form incoming DMG mitigation cap & +12% MAG per rank.',
      'Deep Mist Cap',
      6,
      { magPct: 12, incomingDmgReducePct: 4 }
    ),
    node(
      'blood_mage_elder',
      3,
      'ebm_blood_bound_grace',
      'Blood-Bound Grace',
      '+15% Thin Veil low-HP Spell Power / Crit scaling & Turn-1 Mist drain reduction per rank.',
      'Low-HP Amplification',
      15,
      { critBonus: 6, wardPiercePct: 10 }
    ),
    node(
      'blood_mage_elder',
      4,
      'ebm_crimson_rupture',
      'Crimson Rupture Mastery',
      '+20% Boss Damage and +12% Exsanguinate / Siphon Pulse burst scaling per rank.',
      'Rupture Scaling',
      12,
      { bossDmgBonusPct: 20 }
    ),
  ],
  blood_mage_crimson_lord: [
    node(
      'blood_mage_elder',
      1,
      'ebm_sanguine_overflow',
      'Sanguine Overflow',
      '+12% Bleed-to-Ward & Crimson Charge overflow burst potency and +6% Max HP per rank.',
      'Crimson Overflow',
      12,
      { hpPct: 6, wardPct: 8 }
    ),
    node(
      'blood_mage_elder',
      2,
      'ebm_deep_mist',
      'Deep Mist Resonance',
      '+6% Mist Form incoming DMG mitigation cap & +12% MAG per rank.',
      'Deep Mist Cap',
      6,
      { magPct: 12, incomingDmgReducePct: 4 }
    ),
    node(
      'blood_mage_elder',
      3,
      'ebm_blood_bound_grace',
      'Blood-Bound Grace',
      '+15% Thin Veil low-HP Spell Power / Crit scaling & Turn-1 Mist drain reduction per rank.',
      'Low-HP Amplification',
      15,
      { critBonus: 6, wardPiercePct: 10 }
    ),
    node(
      'blood_mage_elder',
      4,
      'ebm_crimson_rupture',
      'Crimson Rupture Mastery',
      '+20% Boss Damage and +12% Exsanguinate / Siphon Pulse burst scaling per rank.',
      'Rupture Scaling',
      12,
      { bossDmgBonusPct: 20 }
    ),
  ],
  exorcist_grace: [
    node(
      'exorcist_grace',
      1,
      'eg_sanctified_vessel',
      'Sanctified Vessel',
      '+8% Max HP and +10% Max Sanctified Ward per rank with strictly 0 HP cost.',
      'Sanctified Ward Scaling',
      10,
      { hpPct: 8, wardPct: 10 }
    ),
    node(
      'exorcist_grace',
      2,
      'eg_absolution_chorus',
      'Chorus of Absolution',
      '+12% MAG & Ward and +10% Ward Pierce per rank against Anathema and Cursed targets.',
      'Absolution Ward Pierce',
      10,
      { magPct: 12, wardPct: 8, wardPiercePct: 10 }
    ),
    node(
      'exorcist_grace',
      3,
      'eg_choir_aegis',
      'Pale Choir Aegis',
      '+6% Crit Chance, +8% DEF, and +4% incoming damage mitigation per rank.',
      'Sanctified Mitigation',
      4,
      { critBonus: 6, defPct: 8, incomingDmgReducePct: 4 }
    ),
    node(
      'exorcist_grace',
      4,
      'eg_seraphic_decree',
      'Seraphic Decree',
      '+20% Boss Damage and +15% Decree of Absolution & Sigil potency per rank.',
      'Decree Potency',
      15,
      { bossDmgBonusPct: 20, manaPct: 10 }
    ),
  ],
  exorcist_damnation: [
    node(
      'exorcist_damnation',
      1,
      'ed_hellbrand_covenant',
      'Hellbrand Covenant',
      '+10% MAG and +10% Binding Mana pool per rank to fuel relentless Hex & Fire rotations.',
      'Infernal Pact Potency',
      10,
      { magPct: 10, manaPct: 10 }
    ),
    node(
      'exorcist_damnation',
      2,
      'ed_brimstone_sigils',
      'Brimstone Sigilcraft',
      '+12% MAG & ATK and +12% Ward Pierce per rank across Fire and Curse executions.',
      'Infernal Ward Pierce',
      12,
      { magPct: 12, atkPct: 8, wardPiercePct: 12 }
    ),
    node(
      'exorcist_damnation',
      3,
      'ed_condemnation_crit',
      'Verdict of Embers',
      '+8% Crit Chance and +15% Condemnation Engine Crit scaling per rank.',
      'Condemnation Crit',
      15,
      { critBonus: 8, wardPiercePct: 10 }
    ),
    node(
      'exorcist_damnation',
      4,
      'ed_sovereign_hellfire',
      'Sovereign Hellbrand',
      '+22% Boss Damage and +16% Infernal Sigil detonation damage per rank.',
      'Infernal Execution',
      16,
      { bossDmgBonusPct: 22, magPct: 8 }
    ),
  ],
  blood_mage_ward_mage: [
    node(
      'blood_mage_ward_mage',
      1,
      'bwm_universal_hemorrhage',
      'Universal Hemorrhage',
      '+18% Hemorrhage Bleed potency and +10% MAG per rank.',
      'Bleed Potency',
      18,
      { magPct: 10, manaPct: 8 }
    ),
    node(
      'blood_mage_ward_mage',
      2,
      'bwm_crimson_bloodward',
      'Crimson Bloodward Absorb',
      '+15% Bloodward Bleed absorption rate, +10% Ward cap, and +2% Incoming Damage Reduction per rank.',
      'Bloodward Absorb',
      15,
      { wardPct: 10, incomingDmgReducePct: 2 }
    ),
    node(
      'blood_mage_ward_mage',
      3,
      'bwm_thin_veil_poise',
      'Thin Veil Poise',
      '+15% Low-HP Thin Veil Crit & Spell Power and +8% Max MP per rank.',
      'Thin Veil Bonus',
      15,
      { critBonus: 6, manaPct: 8, spdPct: 6 }
    ),
    node(
      'blood_mage_ward_mage',
      4,
      'bwm_exsanguinate_harvest',
      'Attritional Harvest',
      '+18% Boss Damage and +15% Siphon Pulse & Exsanguinate Bleed-stack scaling per rank.',
      'Stack Cashout Scale',
      15,
      { bossDmgBonusPct: 18, wardPiercePct: 12 }
    ),
  ],
  blood_mage_reaver: [
    node(
      'blood_mage_ward_mage',
      1,
      'bwm_universal_hemorrhage',
      'Universal Hemorrhage',
      '+18% Hemorrhage Bleed potency and +10% MAG per rank.',
      'Bleed Potency',
      18,
      { magPct: 10, manaPct: 8 }
    ),
    node(
      'blood_mage_ward_mage',
      2,
      'bwm_crimson_bloodward',
      'Crimson Bloodward Absorb',
      '+15% Bloodward Bleed absorption rate & +10% Ward cap per rank.',
      'Bloodward Absorb',
      15,
      { wardPct: 10 }
    ),
    node(
      'blood_mage_ward_mage',
      3,
      'bwm_thin_veil_poise',
      'Thin Veil Poise',
      '+15% Low-HP Thin Veil Crit & Spell Power and +8% Max MP per rank.',
      'Thin Veil Bonus',
      15,
      { critBonus: 6, manaPct: 8, spdPct: 6 }
    ),
    node(
      'blood_mage_ward_mage',
      4,
      'bwm_exsanguinate_harvest',
      'Attritional Harvest',
      '+18% Boss Damage and +15% Siphon Pulse & Exsanguinate Bleed-stack scaling per rank.',
      'Stack Cashout Scale',
      15,
      { bossDmgBonusPct: 18, wardPiercePct: 12 }
    ),
  ],
  skald_harmonic: [
    node(
      'skald_harmonic',
      1,
      'hs_dual_voice_resonance',
      'Dual-Voice Harmony',
      '+16% Harmonic Echo 5th-interval bonus damage and +10% ATK per rank.',
      'Harmonic Echo',
      16,
      { atkPct: 10, magPct: 8 }
    ),
    node(
      'skald_harmonic',
      2,
      'hs_polyphony_chords',
      'Polyphony Chord-Trigger',
      '+18% Overlapping Song payoff damage and +10% Max Ward per rank.',
      'Chord Overlap',
      18,
      { wardPct: 10, manaPct: 8 }
    ),
    node(
      'skald_harmonic',
      3,
      'hs_endless_chorus',
      'Endless Resonance',
      '+14% Twin-Tongue Saga & Endless Chorus potency and +6% Crit Chance per rank.',
      'Chorus Potency',
      14,
      { critBonus: 6, spdPct: 6 }
    ),
    node(
      'skald_harmonic',
      4,
      'hs_symphony_blood_iron',
      'Symphony of Blood & Iron',
      '+20% Boss Damage and +15% Symphony cascade Crescendo multiplier per rank.',
      'Symphony Finale',
      15,
      { bossDmgBonusPct: 20, wardPiercePct: 10 }
    ),
  ],
  skald_iron_horn: [
    node(
      'skald_iron_horn',
      1,
      'ih_reverse_tempo',
      'Reverse Tempo Brass',
      '+18% Counter-Chant brass retaliation damage and +12% DEF per rank.',
      'Counter-Chant DMG',
      18,
      { defPct: 12, hpPct: 8 }
    ),
    node(
      'skald_iron_horn',
      2,
      'ih_war_banner_bulwark',
      'War-Banner Bastion',
      '+16% War-Hymn damage multiplier per Dirge hit absorbed and +3% Incoming DR per rank.',
      'Banner Multiplier',
      16,
      { wardPct: 10, incomingDmgReducePct: 3 }
    ),
    node(
      'skald_iron_horn',
      3,
      'ih_horn_shattering',
      'Horn of Shattering Force',
      '+15% Enemy Echo shockwave potency and +12% Ward/Armor Pierce per rank.',
      'Shatter Shockwave',
      15,
      { atkPct: 10, wardPiercePct: 12 }
    ),
    node(
      'skald_iron_horn',
      4,
      'ih_death_horn_dominion',
      'Death-Horn Sub-Bass',
      '+20% Boss Damage and +15% Death-Horn Crescendo devastation per rank.',
      'Death-Horn Impact',
      15,
      { bossDmgBonusPct: 20, critBonus: 5 }
    ),
  ],
};

export interface AscensionMasteryBonuses {
  totalRanksInvested: number;
  maxRanksPossible: number;
  nodeRanks: Record<string, number>;
  atkPct: number;
  magPct: number;
  defPct: number;
  spdPct: number;
  hpPct: number;
  wardPct: number;
  manaPct: number;
  critBonus: number;
  dodgeBonus: number;
  parryBonus: number;
  lifestealPct: number;
  bossDmgBonusPct: number;
  summonPowerPct: number;
  wardRegenPct: number;
  incomingDmgReducePct: number;
  wardPiercePct: number;
  bonusSummonSlot: number;
  mechanicPctByOrder: { 1: number; 2: number; 3: number; 4: number };
}

export function getHeroMasteryRanksForAscension(
  hero: Pick<HeroBuildState, 'archetype' | 'ascensionId' | 'classAscensions' | 'classMasteryNodes'>,
  targetAscensionId?: ClassAscensionId | null
): Record<string, number> {
  const ascId = targetAscensionId ?? getEffectiveAscensionId(hero);
  if (!ascId) return {};
  const archMap = hero.classMasteryNodes?.[hero.archetype];
  if (!archMap) return {};
  if (archMap[ascId]) return archMap[ascId]!;
  if (ascId === 'blood_mage_elder' && archMap.blood_mage_crimson_lord) {
    return archMap.blood_mage_crimson_lord;
  }
  if (ascId === 'blood_mage_ward_mage' && archMap.blood_mage_reaver) {
    return archMap.blood_mage_reaver;
  }
  return {};
}

export function isMasteryNodeUnlockedForInvest(
  nodes: StygianMasteryNodeDef[],
  nodeDef: StygianMasteryNodeDef,
  ranks: Record<string, number>
): boolean {
  if (nodeDef.order === 1) return true;
  const prevNode = nodes.find((n) => n.order === nodeDef.order - 1);
  if (!prevNode) return true;
  return (ranks[prevNode.id] ?? 0) >= 1;
}

export function computeAscensionMasteryBonuses(
  hero: Pick<HeroBuildState, 'archetype' | 'ascensionId' | 'classAscensions' | 'classMasteryNodes'>,
  targetAscensionId?: ClassAscensionId | null
): AscensionMasteryBonuses {
  const ascId = targetAscensionId ?? getEffectiveAscensionId(hero);
  const empty: AscensionMasteryBonuses = {
    totalRanksInvested: 0,
    maxRanksPossible: 12,
    nodeRanks: {},
    atkPct: 0,
    magPct: 0,
    defPct: 0,
    spdPct: 0,
    hpPct: 0,
    wardPct: 0,
    manaPct: 0,
    critBonus: 0,
    dodgeBonus: 0,
    parryBonus: 0,
    lifestealPct: 0,
    bossDmgBonusPct: 0,
    summonPowerPct: 0,
    wardRegenPct: 0,
    incomingDmgReducePct: 0,
    wardPiercePct: 0,
    bonusSummonSlot: 0,
    mechanicPctByOrder: { 1: 0, 2: 0, 3: 0, 4: 0 },
  };
  if (!ascId) return empty;
  const nodes = STYGIAN_MASTERY_NODES_BY_ASCENSION[ascId];
  if (!nodes) return empty;

  const ranks = getHeroMasteryRanksForAscension(hero, ascId);
  const out: AscensionMasteryBonuses = {
    ...empty,
    nodeRanks: { ...ranks },
    mechanicPctByOrder: { 1: 0, 2: 0, 3: 0, 4: 0 },
  };

  for (const n of nodes) {
    const r = Math.max(0, Math.min(n.maxRank, Math.floor(ranks[n.id] ?? 0)));
    if (r <= 0) continue;
    out.totalRanksInvested += r;
    out.mechanicPctByOrder[n.order] += n.mechanicPerRankPct * r;
    if (n.id === 'ws_pack_bond' && r >= 1) {
      out.bonusSummonSlot += 1;
    }
    const s = n.statPerRank;
    if (s) {
      out.atkPct += (s.atkPct ?? 0) * r;
      out.magPct += (s.magPct ?? 0) * r;
      out.defPct += (s.defPct ?? 0) * r;
      out.spdPct += (s.spdPct ?? 0) * r;
      out.hpPct += (s.hpPct ?? 0) * r;
      out.wardPct += (s.wardPct ?? 0) * r;
      out.manaPct += (s.manaPct ?? 0) * r;
      out.critBonus += (s.critBonus ?? 0) * r;
      out.dodgeBonus += (s.dodgeBonus ?? 0) * r;
      out.parryBonus += (s.parryBonus ?? 0) * r;
      out.lifestealPct += (s.lifestealPct ?? 0) * r;
      out.bossDmgBonusPct += (s.bossDmgBonusPct ?? 0) * r;
      out.summonPowerPct += (s.summonPowerPct ?? 0) * r;
      out.wardRegenPct += (s.wardRegenPct ?? 0) * r;
      out.incomingDmgReducePct += (s.incomingDmgReducePct ?? 0) * r;
      out.wardPiercePct += (s.wardPiercePct ?? 0) * r;
    }
  }
  return out;
}

// =============================================================================
// PALE BASTION ULTRA-MYTHIC AWAKENING (+1 .. +3)
// =============================================================================

export const ULTRA_MYTHIC_MAX_AWAKENING = 3;

export interface UltraMythicAwakeningCost {
  nextRank: 1 | 2 | 3;
  duplicateMythics: number;
  stygianShards: number;
  perkBonusPct: number;
}

export function getUltraMythicAwakeningCost(currentRank: number): UltraMythicAwakeningCost | null {
  if (currentRank >= ULTRA_MYTHIC_MAX_AWAKENING) return null;
  if (currentRank <= 0) {
    return { nextRank: 1, duplicateMythics: 1, stygianShards: 12, perkBonusPct: 10 };
  }
  if (currentRank === 1) {
    return { nextRank: 2, duplicateMythics: 1, stygianShards: 24, perkBonusPct: 20 };
  }
  return { nextRank: 3, duplicateMythics: 2, stygianShards: 40, perkBonusPct: 30 };
}

export function getUltraMythicAwakeningRank(
  forgeEndgame: Pick<LocalForgeEndgameSave, 'ultraMythicAwakeningRanks'> | null | undefined,
  templateId?: string | null
): number {
  if (!templateId || !forgeEndgame?.ultraMythicAwakeningRanks) return 0;
  const raw = forgeEndgame.ultraMythicAwakeningRanks[templateId] ?? 0;
  return Math.max(0, Math.min(ULTRA_MYTHIC_MAX_AWAKENING, Math.floor(raw)));
}

export function getUltraMythicPerkMultiplier(rank: number): number {
  const clamped = Math.max(0, Math.min(ULTRA_MYTHIC_MAX_AWAKENING, Math.floor(rank)));
  return 1 + clamped * 0.1;
}

export function getHeroEquippedUltraMythicAwakeningRank(
  hero: Pick<HeroBuildState, 'equippedSlots' | 'lootInventory'>,
  forgeEndgame?: Pick<LocalForgeEndgameSave, 'ultraMythicAwakeningRanks'> | null
): number {
  if (!forgeEndgame?.ultraMythicAwakeningRanks) return 0;
  let best = 0;
  const equippedIds = new Set(Object.values(hero.equippedSlots ?? {}).filter(Boolean) as string[]);
  for (const item of hero.lootInventory ?? []) {
    if (!equippedIds.has(item.instanceId)) continue;
    const tpl = getLootTemplate(item.templateId);
    if (!tpl?.isUltraMythic) continue;
    const rank = getUltraMythicAwakeningRank(forgeEndgame, tpl.templateId);
    if (rank > best) best = rank;
  }
  return best;
}

export function getAwakeningDuplicateCandidates(
  hero: Pick<HeroBuildState, 'equippedSlots' | 'lootInventory' | 'classEquipmentLoadouts'>,
  targetTemplateId?: string
): LootItemInstance[] {
  const lockedIds = new Set<string>(
    Object.values(hero.equippedSlots ?? {}).filter((v): v is string => Boolean(v))
  );
  if (hero.classEquipmentLoadouts) {
    for (const loadout of Object.values(hero.classEquipmentLoadouts)) {
      if (!loadout) continue;
      for (const instId of Object.values(loadout)) {
        if (instId) lockedIds.add(instId);
      }
    }
  }

  const candidates = (hero.lootInventory ?? []).filter((inst) => {
    if (lockedIds.has(inst.instanceId)) return false;
    const tpl = getLootTemplate(inst.templateId);
    if (!tpl) return false;
    const rarity = inst.rarity ?? tpl.rarity;
    const isT10RaidMythic = rarity === 'Mythic' && Boolean(tpl.isRaidMythic || tpl.isUltraMythic) && (tpl.minTier ?? 0) >= 10;
    return isT10RaidMythic;
  });

  // Sort exact template duplicates first, then any other unequipped T10+ Raid Mythic duplicates
  return candidates.sort((a, b) => {
    const aSame = targetTemplateId && a.templateId === targetTemplateId ? 0 : 1;
    const bSame = targetTemplateId && b.templateId === targetTemplateId ? 0 : 1;
    if (aSame !== bSame) return aSame - bSame;
    return a.acquiredAtTurnOrTime - b.acquiredAtTurnOrTime;
  });
}

// =============================================================================
// ENCOUNTER MUTATORS (SHATTERED GAUNTLET & STYGIAN SOUL-RIFTS)
// =============================================================================

export const MAX_ACTIVE_RIFT_MUTATORS = 3;

export interface RiftMutatorDef {
  id: RiftMutatorId;
  name: string;
  shortLabel: string;
  accentHex: string;
  penaltySummary: string;
  rewardSummary: string;
  incomingBleedTrueMult: number;
  enemyWardDefMult: number;
  bossApexTempoReduction: number;
  enemyAtkMagMult: number;
  healingWardRegenMult: number;
  soulDropBonusPct: number;
  ultraMythicDropBonusPct: number;
  stygianShardBonusPct: number;
  salvageLedgerBonusPct: number;
  goldXpBonusPct: number;
}

export const RIFT_MUTATORS: RiftMutatorDef[] = [
  {
    id: 'crimson_tithe',
    name: 'Crimson Tithe',
    shortLabel: 'Crimson Tithe',
    accentHex: '#FB7185',
    penaltySummary: '+30% incoming Bleed & True Damage',
    rewardSummary: '+25% Soul-Reaping & Ultra-Mythic drop rate',
    incomingBleedTrueMult: 1.3,
    enemyWardDefMult: 1,
    bossApexTempoReduction: 0,
    enemyAtkMagMult: 1,
    healingWardRegenMult: 1,
    soulDropBonusPct: 25,
    ultraMythicDropBonusPct: 25,
    stygianShardBonusPct: 0,
    salvageLedgerBonusPct: 0,
    goldXpBonusPct: 0,
  },
  {
    id: 'iron_bastion',
    name: 'Iron Bastion',
    shortLabel: 'Iron Bastion',
    accentHex: '#94A3B8',
    penaltySummary: '+40% Enemy Ward & DEF',
    rewardSummary: '+30% Stygian Shard yield',
    incomingBleedTrueMult: 1,
    enemyWardDefMult: 1.4,
    bossApexTempoReduction: 0,
    enemyAtkMagMult: 1,
    healingWardRegenMult: 1,
    soulDropBonusPct: 0,
    ultraMythicDropBonusPct: 0,
    stygianShardBonusPct: 30,
    salvageLedgerBonusPct: 0,
    goldXpBonusPct: 0,
  },
  {
    id: 'accelerated_tempo',
    name: 'Accelerated Tempo',
    shortLabel: 'Accel Tempo',
    accentHex: '#FBBF24',
    penaltySummary: 'Bosses charge telegraphed Apex Strikes 1 turn faster',
    rewardSummary: '+35% Salvage & Ledger progress',
    incomingBleedTrueMult: 1,
    enemyWardDefMult: 1,
    bossApexTempoReduction: 1,
    enemyAtkMagMult: 1,
    healingWardRegenMult: 1,
    soulDropBonusPct: 0,
    ultraMythicDropBonusPct: 0,
    stygianShardBonusPct: 0,
    salvageLedgerBonusPct: 35,
    goldXpBonusPct: 0,
  },
  {
    id: 'sanguine_frenzy',
    name: 'Sanguine Frenzy',
    shortLabel: 'Sanguine Frenzy',
    accentHex: '#F97316',
    penaltySummary: '+25% Enemy ATK & MAG',
    rewardSummary: '+30% Gold & XP yield',
    incomingBleedTrueMult: 1,
    enemyWardDefMult: 1,
    bossApexTempoReduction: 0,
    enemyAtkMagMult: 1.25,
    healingWardRegenMult: 1,
    soulDropBonusPct: 0,
    ultraMythicDropBonusPct: 0,
    stygianShardBonusPct: 0,
    salvageLedgerBonusPct: 0,
    goldXpBonusPct: 30,
  },
  {
    id: 'void_decay',
    name: 'Void Decay',
    shortLabel: 'Void Decay',
    accentHex: '#A78BFA',
    penaltySummary: '-20% Hero Healing & Ward Regeneration',
    rewardSummary: '+25% Tier 10+ Mythic & Ultra drop chance',
    incomingBleedTrueMult: 1,
    enemyWardDefMult: 1,
    bossApexTempoReduction: 0,
    enemyAtkMagMult: 1,
    healingWardRegenMult: 0.8,
    soulDropBonusPct: 0,
    ultraMythicDropBonusPct: 25,
    stygianShardBonusPct: 0,
    salvageLedgerBonusPct: 0,
    goldXpBonusPct: 0,
  },
];

export const RIFT_MUTATORS_BY_ID: Record<RiftMutatorId, RiftMutatorDef> = RIFT_MUTATORS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<RiftMutatorId, RiftMutatorDef>
);

export interface CombinedMutatorModifiers {
  activeDefs: RiftMutatorDef[];
  incomingBleedTrueMult: number;
  enemyWardDefMult: number;
  bossApexTempoReduction: number;
  enemyAtkMagMult: number;
  healingWardRegenMult: number;
  soulDropMult: number;
  ultraMythicDropMult: number;
  stygianShardMult: number;
  salvageLedgerMult: number;
  goldXpMult: number;
}

export function computeRiftMutatorModifiers(mutatorIds?: RiftMutatorId[] | null): CombinedMutatorModifiers {
  const unique = Array.from(new Set(mutatorIds ?? []))
    .slice(0, MAX_ACTIVE_RIFT_MUTATORS)
    .map((id) => RIFT_MUTATORS_BY_ID[id])
    .filter(Boolean);

  let incomingBleedTrueMult = 1;
  let enemyWardDefMult = 1;
  let bossApexTempoReduction = 0;
  let enemyAtkMagMult = 1;
  let healingWardRegenMult = 1;
  let soulBonus = 0;
  let ultraBonus = 0;
  let shardBonus = 0;
  let salvageBonus = 0;
  let goldXpBonus = 0;

  for (const m of unique) {
    incomingBleedTrueMult *= m.incomingBleedTrueMult;
    enemyWardDefMult *= m.enemyWardDefMult;
    bossApexTempoReduction = Math.max(bossApexTempoReduction, m.bossApexTempoReduction);
    enemyAtkMagMult *= m.enemyAtkMagMult;
    healingWardRegenMult *= m.healingWardRegenMult;
    soulBonus += m.soulDropBonusPct;
    ultraBonus += m.ultraMythicDropBonusPct;
    shardBonus += m.stygianShardBonusPct;
    salvageBonus += m.salvageLedgerBonusPct;
    goldXpBonus += m.goldXpBonusPct;
  }

  return {
    activeDefs: unique,
    incomingBleedTrueMult,
    enemyWardDefMult,
    bossApexTempoReduction,
    enemyAtkMagMult,
    healingWardRegenMult,
    soulDropMult: 1 + soulBonus / 100,
    ultraMythicDropMult: 1 + ultraBonus / 100,
    stygianShardMult: 1 + shardBonus / 100,
    salvageLedgerMult: 1 + salvageBonus / 100,
    goldXpMult: 1 + goldXpBonus / 100,
  };
}
