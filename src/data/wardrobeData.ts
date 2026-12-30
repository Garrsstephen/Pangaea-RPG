import {
  ACHIEVEMENTS_CATALOG,
  getTieredMilestoneTarget,
  TIERED_ACHIEVEMENT_TRACKS,
} from './achievementData';
import { ArchetypeId, ARCHETYPE_TREES, getAllArchetypeMilestones } from './classData';
import { CrownAccessoryId, HeroBuildState, HeroSpriteSkinId } from '../types/game';

export interface ClassSkinEntry {
  skinId: HeroSpriteSkinId;
  tier: number;
  title: string;
  milestoneId: string;
  archetype: ArchetypeId;
}

export interface RegaliaSkinDefinition {
  skinId: HeroSpriteSkinId;
  tier: number;
  name: string;
  subtitle: string;
  unlockRequirementLabel: string;
  checkUnlocked: (hero: HeroBuildState) => boolean;
  progressText: (hero: HeroBuildState) => string;
}

export interface CrownAccessoryDefinition {
  id: CrownAccessoryId;
  tier: number;
  name: string;
  subtitle: string;
  accentHex: string;
  unlockRequirementLabel: string;
  checkUnlocked: (hero: HeroBuildState) => boolean;
  progressText: (hero: HeroBuildState) => string;
}

export const LINEAGE_SKIN_MAP: Record<ArchetypeId, { skinId: HeroSpriteSkinId; tier: number; milestoneId: string }[]> = {
  warrior: [
    { tier: 1, skinId: 'warrior_t1_conscript', milestoneId: 'warrior_1' },
    { tier: 2, skinId: 'warrior_t2_hoplite', milestoneId: 'warrior_2' },
    { tier: 3, skinId: 'warrior_t3_vanguard', milestoneId: 'warrior_3' },
    { tier: 4, skinId: 'warrior_t4_centurion', milestoneId: 'warrior_4' },
    { tier: 5, skinId: 'warrior_t5_mandate', milestoneId: 'warrior_5' },
    { tier: 6, skinId: 'warrior_t6_spartan', milestoneId: 'warrior_6' },
    { tier: 7, skinId: 'warrior_t7_berserker', milestoneId: 'warrior_7' },
    { tier: 8, skinId: 'warrior_t8_paladin', milestoneId: 'warrior_8' },
    { tier: 9, skinId: 'warrior_t9_conqueror', milestoneId: 'warrior_9' },
    { tier: 10, skinId: 'warrior_t10_deicide', milestoneId: 'warrior_10' },
  ],
  mage: [
    { tier: 1, skinId: 'mage_t1_scribe', milestoneId: 'mage_1' },
    { tier: 2, skinId: 'mage_t2_starreader', milestoneId: 'mage_2' },
    { tier: 3, skinId: 'mage_t3_hierophant', milestoneId: 'mage_3' },
    { tier: 4, skinId: 'mage_t4_invoker', milestoneId: 'mage_4' },
    { tier: 5, skinId: 'mage_t5_archon', milestoneId: 'mage_5' },
    { tier: 6, skinId: 'mage_t6_chronomancer', milestoneId: 'mage_6' },
    { tier: 7, skinId: 'mage_t7_astral_weaver', milestoneId: 'mage_7' },
    { tier: 8, skinId: 'mage_t8_calamity', milestoneId: 'mage_8' },
    { tier: 9, skinId: 'mage_t9_celestial', milestoneId: 'mage_9' },
    { tier: 10, skinId: 'mage_t10_pangaean', milestoneId: 'mage_10' },
  ],
  rogue: [
    { tier: 1, skinId: 'rogue_t1_pathfinder', milestoneId: 'rogue_1' },
    { tier: 2, skinId: 'rogue_t2_jaguar', milestoneId: 'rogue_2' },
    { tier: 3, skinId: 'rogue_t3_hashashin', milestoneId: 'rogue_3' },
    { tier: 4, skinId: 'rogue_t4_runner', milestoneId: 'rogue_4' },
    { tier: 5, skinId: 'rogue_t5_nightblade', milestoneId: 'rogue_5' },
    { tier: 6, skinId: 'rogue_t6_shinobi', milestoneId: 'rogue_6' },
    { tier: 7, skinId: 'rogue_t7_corsair', milestoneId: 'rogue_7' },
    { tier: 8, skinId: 'rogue_t8_phantom', milestoneId: 'rogue_8' },
    { tier: 9, skinId: 'rogue_t9_reaper', milestoneId: 'rogue_9' },
    { tier: 10, skinId: 'rogue_t10_eclipse', milestoneId: 'rogue_10' },
  ],
  warden: [
    { tier: 1, skinId: 'warden_t1_grovekeeper', milestoneId: 'warden_1' },
    { tier: 2, skinId: 'warden_t2_beastcaller', milestoneId: 'warden_2' },
    { tier: 3, skinId: 'warden_t3_spiritbinder', milestoneId: 'warden_3' },
    { tier: 4, skinId: 'warden_t4_packlord', milestoneId: 'warden_4' },
    { tier: 5, skinId: 'warden_t5_worldtree', milestoneId: 'warden_5' },
    { tier: 6, skinId: 'warden_t6_hydra_tamer', milestoneId: 'warden_6' },
    { tier: 7, skinId: 'warden_t7_dragon_bonded', milestoneId: 'warden_7' },
    { tier: 8, skinId: 'warden_t8_titan_caller', milestoneId: 'warden_8' },
    { tier: 9, skinId: 'warden_t9_primordial_druid', milestoneId: 'warden_9' },
    { tier: 10, skinId: 'warden_t10_gaia_avatar', milestoneId: 'warden_10' },
  ],
  blood_mage: [
    { tier: 1, skinId: 'blood_mage_t1_acolyte', milestoneId: 'blood_mage_1' },
    { tier: 2, skinId: 'blood_mage_t2_initiate', milestoneId: 'blood_mage_2' },
    { tier: 3, skinId: 'blood_mage_t3_crimson_adept', milestoneId: 'blood_mage_3' },
    { tier: 4, skinId: 'blood_mage_t4_sanguine_scholar', milestoneId: 'blood_mage_4' },
    { tier: 5, skinId: 'blood_mage_t5_hematic_binder', milestoneId: 'blood_mage_5' },
    { tier: 6, skinId: 'blood_mage_t6_vesper_mage', milestoneId: 'blood_mage_6' },
    { tier: 7, skinId: 'blood_mage_t7_sanguimancer', milestoneId: 'blood_mage_7' },
    { tier: 8, skinId: 'blood_mage_t8_hemomancer', milestoneId: 'blood_mage_8' },
    { tier: 9, skinId: 'blood_mage_t9_revenant_lord', milestoneId: 'blood_mage_9' },
    { tier: 10, skinId: 'blood_mage_t10_nosferatu_archon', milestoneId: 'blood_mage_10' },
  ],
  exorcist: [
    { tier: 1, skinId: 'exorcist_t1_hedge_initiate', milestoneId: 'exorcist_1' },
    { tier: 2, skinId: 'exorcist_t2_salt_circle_acolyte', milestoneId: 'exorcist_2' },
    { tier: 3, skinId: 'exorcist_t3_reliquary_binder', milestoneId: 'exorcist_3' },
    { tier: 4, skinId: 'exorcist_t4_hexbreaker', milestoneId: 'exorcist_4' },
    { tier: 5, skinId: 'exorcist_t5_sigil_warden', milestoneId: 'exorcist_5' },
    { tier: 6, skinId: 'exorcist_t6_inquisitor_of_ash', milestoneId: 'exorcist_6' },
    { tier: 7, skinId: 'exorcist_t7_hellfire_exorcist', milestoneId: 'exorcist_7' },
    { tier: 8, skinId: 'exorcist_t8_covenant_arbiter', milestoneId: 'exorcist_8' },
    { tier: 9, skinId: 'exorcist_t9_arch_banisher', milestoneId: 'exorcist_9' },
    { tier: 10, skinId: 'exorcist_t10_sovereign_of_the_veil', milestoneId: 'exorcist_10' },
  ],
  skald: [
    { tier: 1, skinId: 'skald_t1_rhymer', milestoneId: 'skald_1' },
    { tier: 2, skinId: 'skald_t2_chanter', milestoneId: 'skald_2' },
    { tier: 3, skinId: 'skald_t3_skald', milestoneId: 'skald_3' },
    { tier: 4, skinId: 'skald_t4_drum_bearer', milestoneId: 'skald_4' },
    { tier: 5, skinId: 'skald_t5_runesinger', milestoneId: 'skald_5' },
    { tier: 6, skinId: 'skald_t6_battle_skald', milestoneId: 'skald_6' },
    { tier: 7, skinId: 'skald_t7_saga_weaver', milestoneId: 'skald_7' },
    { tier: 8, skinId: 'skald_t8_storm_chanter', milestoneId: 'skald_8' },
    { tier: 9, skinId: 'skald_t9_high_skald', milestoneId: 'skald_9' },
    { tier: 10, skinId: 'skald_t10_master_skald', milestoneId: 'skald_10' },
  ],
  shadowmancer: [
    { tier: 1, skinId: 'shadowmancer_t1_acolyte', milestoneId: 'shadowmancer_1' },
    { tier: 2, skinId: 'shadowmancer_t2_spectral_adept', milestoneId: 'shadowmancer_2' },
    { tier: 3, skinId: 'shadowmancer_t3_wraithblade', milestoneId: 'shadowmancer_3' },
    { tier: 4, skinId: 'shadowmancer_t4_umbral_conjurer', milestoneId: 'shadowmancer_4' },
    { tier: 5, skinId: 'shadowmancer_t5_duskweaver', milestoneId: 'shadowmancer_5' },
    { tier: 6, skinId: 'shadowmancer_t6_phantom_reaver', milestoneId: 'shadowmancer_6' },
    { tier: 7, skinId: 'shadowmancer_t7_voidcaller', milestoneId: 'shadowmancer_7' },
    { tier: 8, skinId: 'shadowmancer_t8_nether_sovereign', milestoneId: 'shadowmancer_8' },
    { tier: 9, skinId: 'shadowmancer_t9_abyssal_archon', milestoneId: 'shadowmancer_9' },
    { tier: 10, skinId: 'shadowmancer_t10_astral_shadowlord', milestoneId: 'shadowmancer_10' },
  ],
  monk: [
    { tier: 1, skinId: 'monk_t1_initiate', milestoneId: 'monk_1' },
    { tier: 2, skinId: 'monk_t2_iron_palm', milestoneId: 'monk_2' },
    { tier: 3, skinId: 'monk_t3_jade_acolyte', milestoneId: 'monk_3' },
    { tier: 4, skinId: 'monk_t4_tempest_disciple', milestoneId: 'monk_4' },
    { tier: 5, skinId: 'monk_t5_storm_arhat', milestoneId: 'monk_5' },
    { tier: 6, skinId: 'monk_t6_thunder_fist', milestoneId: 'monk_6' },
    { tier: 7, skinId: 'monk_t7_vajra_mystic', milestoneId: 'monk_7' },
    { tier: 8, skinId: 'monk_t8_celestial_sifu', milestoneId: 'monk_8' },
    { tier: 9, skinId: 'monk_t9_astral_bodhisattva', milestoneId: 'monk_9' },
    { tier: 10, skinId: 'monk_t10_nirvana_sovereign', milestoneId: 'monk_10' },
  ],
  sword_dancer: [
    { tier: 1, skinId: 'sword_dancer_t1_initiate', milestoneId: 'sword_dancer_1' },
    { tier: 2, skinId: 'sword_dancer_t2_sand_blade', milestoneId: 'sword_dancer_2' },
    { tier: 3, skinId: 'sword_dancer_t3_cantor', milestoneId: 'sword_dancer_3' },
    { tier: 4, skinId: 'sword_dancer_t4_blade_dancer', milestoneId: 'sword_dancer_4' },
    { tier: 5, skinId: 'sword_dancer_t5_star_fencer', milestoneId: 'sword_dancer_5' },
    { tier: 6, skinId: 'sword_dancer_t6_eclipse', milestoneId: 'sword_dancer_6' },
    { tier: 7, skinId: 'sword_dancer_t7_duelist', milestoneId: 'sword_dancer_7' },
    { tier: 8, skinId: 'sword_dancer_t8_astral', milestoneId: 'sword_dancer_8' },
    { tier: 9, skinId: 'sword_dancer_t9_star_forged', milestoneId: 'sword_dancer_9' },
    { tier: 10, skinId: 'sword_dancer_t10_ansei', milestoneId: 'sword_dancer_10' },
  ],
};

export function getLineageSkinEntries(archetype: ArchetypeId): ClassSkinEntry[] {
  const milestones = getAllArchetypeMilestones(archetype);
  return LINEAGE_SKIN_MAP[archetype].map((entry) => {
    const m = milestones.find((item) => item.milestoneId === entry.milestoneId);
    return {
      skinId: entry.skinId,
      tier: entry.tier,
      title: m?.name ?? `${ARCHETYPE_TREES[archetype].title} T${entry.tier}`,
      milestoneId: entry.milestoneId,
      archetype,
    };
  });
}

function getRaidClearsAtMinTier(hero: HeroBuildState, minTier: number): number {
  let clears = 0;
  for (const r of Object.values(hero.activeRaids ?? {})) {
    if (r && r.tier >= minTier && (r.defeatedCount ?? 0) > 0) {
      clears += r.defeatedCount;
    }
  }
  return clears;
}

function hasAnySubClassAtMinTier(hero: HeroBuildState, minTier: number): boolean {
  for (const id of hero.unlockedSubClasses ?? []) {
    const parts = id.split('_');
    const t = parseInt(parts[parts.length - 1] ?? '0', 10);
    if (!isNaN(t) && t >= minTier) return true;
  }
  return false;
}

function getTrackMaxCompletedTier(hero: HeroBuildState, trackId: string): number {
  const track = TIERED_ACHIEVEMENT_TRACKS.find((t) => t.id === trackId);
  if (!track) return 0;
  const val = track.getValue(hero);
  let tierCount = 0;
  for (let tier = 1; tier <= track.maxTier; tier++) {
    if (val >= getTieredMilestoneTarget(track.baseMilestone, tier)) {
      tierCount += 1;
    }
  }
  return tierCount;
}

export const REGALIA_SKINS_T6_TO_T10: RegaliaSkinDefinition[] = [
  {
    skinId: 'regalia_t6_starforged_diadem',
    tier: 6,
    name: 'Starforged Astral Regent',
    subtitle: 'Cosmic Sapphire Diadem & Star-Plate',
    unlockRequirementLabel: 'Unlock any Tier 6 Lineage OR Slay 250+ Foes (Track Tier IV)',
    checkUnlocked: (hero) =>
      hasAnySubClassAtMinTier(hero, 6) ||
      getTrackMaxCompletedTier(hero, 'tier_slain') >= 3,
    progressText: (hero) =>
      `Kills ${hero.grind?.enemiesSlain ?? 0}/160 · T6 Lineage ${hasAnySubClassAtMinTier(hero, 6) ? 'Unlocked' : 'Locked'}`,
  },
  {
    skinId: 'regalia_t7_wyrmscale_sovereign',
    tier: 7,
    name: 'St. Leonard Wyrmscale Sovereign',
    subtitle: 'Crimson Horned Wyrm Helm & Fire-Mantle',
    unlockRequirementLabel: 'Defeat a Tier 7+ Global Raid OR Unlock any Tier 7 Lineage',
    checkUnlocked: (hero) =>
      getRaidClearsAtMinTier(hero, 7) > 0 || hasAnySubClassAtMinTier(hero, 7),
    progressText: (hero) =>
      `T7+ Raid Clears: ${getRaidClearsAtMinTier(hero, 7)} · T7 Lineage ${hasAnySubClassAtMinTier(hero, 7) ? 'Unlocked' : 'Locked'}`,
  },
  {
    skinId: 'regalia_t8_forge_lord',
    tier: 8,
    name: 'Wealden Furnace Crownlord',
    subtitle: 'Molten Bronze Laurel & Anvil-Forged Cuirass',
    unlockRequirementLabel: 'Defeat a Tier 8+ Global Raid OR Unlock any Tier 8 Lineage',
    checkUnlocked: (hero) =>
      getRaidClearsAtMinTier(hero, 8) > 0 || hasAnySubClassAtMinTier(hero, 8),
    progressText: (hero) =>
      `T8+ Raid Clears: ${getRaidClearsAtMinTier(hero, 8)} · T8 Lineage ${hasAnySubClassAtMinTier(hero, 8) ? 'Unlocked' : 'Locked'}`,
  },
  {
    skinId: 'regalia_t9_chancton_stag',
    tier: 9,
    name: 'Chanctonbury Silver-Hart',
    subtitle: 'Gleaming Silver Antler Crown & Chalk Mantle',
    unlockRequirementLabel: 'Defeat a Tier 9+ Global Raid OR Unlock any Tier 9 Lineage',
    checkUnlocked: (hero) =>
      getRaidClearsAtMinTier(hero, 9) > 0 || hasAnySubClassAtMinTier(hero, 9),
    progressText: (hero) =>
      `T9+ Raid Clears: ${getRaidClearsAtMinTier(hero, 9)} · T9 Lineage ${hasAnySubClassAtMinTier(hero, 9) ? 'Unlocked' : 'Locked'}`,
  },
  {
    skinId: 'regalia_t10_pendragon_aureole',
    tier: 10,
    name: 'Pendragon Twin-Crown Sovereign',
    subtitle: 'Imperial Dual-Wyrm Gold Crown & Royal Cloak',
    unlockRequirementLabel: 'Defeat a Tier 10 Global Raid OR Unlock any Tier 10 Lineage',
    checkUnlocked: (hero) =>
      getRaidClearsAtMinTier(hero, 10) > 0 || hasAnySubClassAtMinTier(hero, 10),
    progressText: (hero) =>
      `T10 Raid Clears: ${getRaidClearsAtMinTier(hero, 10)} · T10 Lineage ${hasAnySubClassAtMinTier(hero, 10) ? 'Unlocked' : 'Locked'}`,
  },
  {
    skinId: 'regalia_t10_pangaea_ascendant',
    tier: 10,
    name: 'Pangaea Eternal Ascendant',
    subtitle: 'World-Orb Aureole & Supercontinent Prism Regalia',
    unlockRequirementLabel: 'Unlock 4+ Mythic Achievements OR Reach Level 225+',
    checkUnlocked: (hero) =>
      hero.level >= 225 ||
      (hero.unlockedAchievementIds ?? []).length >= 4,
    progressText: (hero) =>
      `Lv.${hero.level}/225 · ${(hero.unlockedAchievementIds ?? []).length}/${ACHIEVEMENTS_CATALOG.length} Mythic Achievements`,
  },
];

export const CROWN_ACCESSORIES_CATALOG: CrownAccessoryDefinition[] = [
  {
    id: 'vfx_cape_crimson',
    tier: 1,
    name: 'Crimson War-Cape',
    subtitle: 'Billowing Scarlet Battle-Cloak VFX Behind Sprite',
    accentHex: '#EF4444',
    unlockRequirementLabel: 'Starter Wardrobe VFX — Apply anytime',
    checkUnlocked: () => true,
    progressText: () => 'Unlocked · Starter Cape VFX',
  },
  {
    id: 'vfx_cape_shadow',
    tier: 1,
    name: 'Shadow-Silk Cloak',
    subtitle: 'Flowing Indigo Midnight Cape VFX Behind Sprite',
    accentHex: '#818CF8',
    unlockRequirementLabel: 'Starter Wardrobe VFX — Apply anytime',
    checkUnlocked: () => true,
    progressText: () => 'Unlocked · Starter Cape VFX',
  },
  {
    id: 'vfx_cape_sovereign',
    tier: 1,
    name: 'Azure Sovereign Mantle',
    subtitle: 'Royal Sapphire & Gold-Trimmed Cape VFX Behind Sprite',
    accentHex: '#FACC15',
    unlockRequirementLabel: 'Starter Wardrobe VFX — Apply anytime',
    checkUnlocked: () => true,
    progressText: () => 'Unlocked · Starter Cape VFX',
  },
  {
    id: 'vfx_particles_stardust',
    tier: 1,
    name: 'Astral Stardust Particles',
    subtitle: 'Drifting Arcane Azure & Violet Particle Motes VFX',
    accentHex: '#38BDF8',
    unlockRequirementLabel: 'Starter Wardrobe VFX — Apply anytime',
    checkUnlocked: () => true,
    progressText: () => 'Unlocked · Starter Particle VFX',
  },
  {
    id: 'vfx_particles_ember',
    tier: 1,
    name: 'Crimson Ember Motes',
    subtitle: 'Rising Forge-Fire & Ember Sparks Particle VFX',
    accentHex: '#F97316',
    unlockRequirementLabel: 'Starter Wardrobe VFX — Apply anytime',
    checkUnlocked: () => true,
    progressText: () => 'Unlocked · Starter Particle VFX',
  },
  {
    id: 'vfx_particles_awakening',
    tier: 1,
    name: 'Golden Halo & Spark Motes',
    subtitle: 'Orbiting Solar Halo Ring & Luminous Particle VFX',
    accentHex: '#FDE047',
    unlockRequirementLabel: 'Starter Wardrobe VFX — Apply anytime',
    checkUnlocked: () => true,
    progressText: () => 'Unlocked · Starter Particle VFX',
  },
  {
    id: 't6_starforged_circlet',
    tier: 6,
    name: 'Starforged Astral Aura',
    subtitle: 'Sapphire-Gold 6-Point Star Mandala Back Aura',
    accentHex: '#38BDF8',
    unlockRequirementLabel: 'Unlock any Tier 6 Lineage OR Detonate 160+ Synergies',
    checkUnlocked: (hero) =>
      hasAnySubClassAtMinTier(hero, 6) ||
      getTrackMaxCompletedTier(hero, 'tier_synergies') >= 3,
    progressText: (hero) =>
      `Synergies ${hero.grind?.synergiesDetonated ?? 0}/160 · T6 Lineage ${hasAnySubClassAtMinTier(hero, 6) ? 'Unlocked' : 'Locked'}`,
  },
  {
    id: 't7_wyrmcrest_horns',
    tier: 7,
    name: 'Wyrmcrest Inferno Aura',
    subtitle: 'Crimson & Ember Dragon-Wing Flame Aura',
    accentHex: '#EF4444',
    unlockRequirementLabel: 'Defeat a Tier 7+ Raid OR Unlock any Tier 7 Lineage',
    checkUnlocked: (hero) =>
      getRaidClearsAtMinTier(hero, 7) > 0 || hasAnySubClassAtMinTier(hero, 7),
    progressText: (hero) =>
      `T7+ Raids: ${getRaidClearsAtMinTier(hero, 7)} · T7 Lineage ${hasAnySubClassAtMinTier(hero, 7) ? 'Unlocked' : 'Locked'}`,
  },
  {
    id: 't8_forge_laurel',
    tier: 8,
    name: 'Furnace Solar Aura',
    subtitle: 'Molten Gold Radiating Sun-Corona Back Aura',
    accentHex: '#F97316',
    unlockRequirementLabel: 'Defeat a Tier 8+ Raid OR Unlock any Tier 8 Lineage',
    checkUnlocked: (hero) =>
      getRaidClearsAtMinTier(hero, 8) > 0 || hasAnySubClassAtMinTier(hero, 8),
    progressText: (hero) =>
      `T8+ Raids: ${getRaidClearsAtMinTier(hero, 8)} · T8 Lineage ${hasAnySubClassAtMinTier(hero, 8) ? 'Unlocked' : 'Locked'}`,
  },
  {
    id: 't9_chancton_antlers',
    tier: 9,
    name: 'Silver-Hart Spirit Aura',
    subtitle: 'Chanctonbury Jade-Mist Crescent Arc Aura',
    accentHex: '#2DD4BF',
    unlockRequirementLabel: 'Defeat a Tier 9+ Raid OR Unlock any Tier 9 Lineage',
    checkUnlocked: (hero) =>
      getRaidClearsAtMinTier(hero, 9) > 0 || hasAnySubClassAtMinTier(hero, 9),
    progressText: (hero) =>
      `T9+ Raids: ${getRaidClearsAtMinTier(hero, 9)} · T9 Lineage ${hasAnySubClassAtMinTier(hero, 9) ? 'Unlocked' : 'Locked'}`,
  },
  {
    id: 't10_pendragon_crown',
    tier: 10,
    name: 'Pendragon Sovereign Aura',
    subtitle: 'Imperial Twin-Wing & Rune Halo Back Aura',
    accentHex: '#FBBF24',
    unlockRequirementLabel: 'Defeat a Tier 10 Raid OR Unlock any Tier 10 Lineage',
    checkUnlocked: (hero) =>
      getRaidClearsAtMinTier(hero, 10) > 0 || hasAnySubClassAtMinTier(hero, 10),
    progressText: (hero) =>
      `T10 Raids: ${getRaidClearsAtMinTier(hero, 10)} · T10 Lineage ${hasAnySubClassAtMinTier(hero, 10) ? 'Unlocked' : 'Locked'}`,
  },
  {
    id: 't10_gaia_halo',
    tier: 10,
    name: 'Pangaea World-Orbit Aura',
    subtitle: 'Celestial Dual Planetary Orbit Back Aura',
    accentHex: '#34D399',
    unlockRequirementLabel: 'Slay 8+ Bosses OR Trigger 80+ Ancestral Echoes',
    checkUnlocked: (hero) =>
      (hero.defeatedBossIds ?? []).length >= 8 ||
      getTrackMaxCompletedTier(hero, 'tier_echoes') >= 3 ||
      hero.level >= 225,
    progressText: (hero) =>
      `Bosses ${(hero.defeatedBossIds ?? []).length}/8 · Echoes ${hero.grind?.ancestralEchoesTriggered ?? 0}/80`,
  },
  {
    id: 'duelist_card_crest',
    tier: 1,
    name: 'Avalon Ace Aura',
    subtitle: 'Emerald & Gold Orbital Seal Back Aura',
    accentHex: '#10B981',
    unlockRequirementLabel: 'Defeat NPC Duelist Rowena in Albion (UK)',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_card_crest'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_card_crest')
        ? 'Unlocked via Albion Card Duel'
        : 'Win Card Duel in Albion & the British Isles',
  },
  {
    id: 'duelist_crimson_beret',
    tier: 3,
    name: 'Lugdunum Imperial Aura',
    subtitle: 'Scarlet & Gold Legion Flame-Wing Back Aura',
    accentHex: '#EF4444',
    unlockRequirementLabel: 'Defeat NPC Duelist Aurelius in Continental Europe',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_crimson_beret'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_crimson_beret')
        ? 'Unlocked via European Card Duel'
        : 'Win Card Duel in Continental Europe',
  },
  {
    id: 'duelist_jade_plume',
    tier: 4,
    name: 'Cahokia Thunderbird Aura',
    subtitle: 'Turquoise & Gold Gale-Arc Back Aura',
    accentHex: '#2DD4BF',
    unlockRequirementLabel: 'Defeat NPC Duelist Tecumseh in North America',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_jade_plume'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_jade_plume')
        ? 'Unlocked via North American Card Duel'
        : 'Win Card Duel in North America',
  },
  {
    id: 'duelist_scarab_circlet',
    tier: 6,
    name: 'Alexandrian Scarab Aura',
    subtitle: 'Lapis & Sun-Gold Solar Rays Back Aura',
    accentHex: '#38BDF8',
    unlockRequirementLabel: 'Defeat NPC Duelist Hypatia in Mediterranean & Nile',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_scarab_circlet'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_scarab_circlet')
        ? 'Unlocked via Mediterranean Card Duel'
        : 'Win Card Duel in Mediterranean & Nile',
  },
  {
    id: 'duelist_tengu_crest',
    tier: 8,
    name: 'Kurama Kitsune Aura',
    subtitle: 'Sakura & Vermilion Onmyō Halo Back Aura',
    accentHex: '#F472B6',
    unlockRequirementLabel: 'Defeat NPC Duelist Seimei in Japan',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_tengu_crest'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_tengu_crest')
        ? 'Unlocked via Japanese Card Duel'
        : 'Win Card Duel in Japan',
  },
  {
    id: 'duelist_astral_tiara',
    tier: 9,
    name: 'Songline Horizon Aura',
    subtitle: 'Ochre & Starlight Astral Mandala Back Aura',
    accentHex: '#FB923C',
    unlockRequirementLabel: 'Defeat NPC Duelist Kaelen in Australia',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_astral_tiara'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_astral_tiara')
        ? 'Unlocked via Outback Card Duel'
        : 'Win Card Duel in Australia',
  },
];

export const DUELIST_COSMETIC_SKINS: RegaliaSkinDefinition[] = [
  {
    skinId: 'duelist_avalon_herald',
    tier: 2,
    name: 'Skald-Herald Mantle',
    subtitle: 'Emerald & Gold Nordic Card-Duelist Attire',
    unlockRequirementLabel: 'Defeat NPC Duelist Astrid in Scandinavia OR Thule Duelist in Greenland',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_avalon_herald'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_avalon_herald')
        ? 'Unlocked via Northern Card Duel'
        : 'Defeat NPC Duelist in Greenland or Scandinavia',
  },
  {
    skinId: 'duelist_imperial_tactician',
    tier: 8,
    name: 'Boyar Crimson Tactician',
    subtitle: 'Carpathian Silver & Scarlet Duelist Coat',
    unlockRequirementLabel: 'Defeat NPC Duelist Mirela in Eastern Europe',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_imperial_tactician'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_imperial_tactician')
        ? 'Unlocked via Carpathian Card Duel'
        : 'Defeat NPC Duelist in Eastern Europe',
  },
  {
    skinId: 'duelist_obsidian_oracle',
    tier: 5,
    name: 'Qorikancha Star-Oracle',
    subtitle: 'Andean Turquoise & Obsidian Seer Regalia',
    unlockRequirementLabel: 'Defeat NPC Duelist Inti-Killa in South America',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_obsidian_oracle'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_obsidian_oracle')
        ? 'Unlocked via Andean Card Duel'
        : 'Defeat NPC Duelist in South America',
  },
  {
    skinId: 'duelist_duat_croupier',
    tier: 7,
    name: 'Sankoré Gold-Weave Duelist',
    subtitle: 'Trans-Saharan Lapis & Sun-Gold Robes',
    unlockRequirementLabel: 'Defeat NPC Duelist Mansa Tariq in Sub-Saharan Africa',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_duat_croupier'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_duat_croupier')
        ? 'Unlocked via African Card Duel'
        : 'Defeat NPC Duelist in Sub-Saharan Africa',
  },
  {
    skinId: 'duelist_celestial_master',
    tier: 7,
    name: 'Nalanda Lotus Cardmaster',
    subtitle: 'Silk-Road Crimson & Jade Duelist Vestments',
    unlockRequirementLabel: 'Defeat NPC Duelist Aryabhata in India & Mainland Asia',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_celestial_master'),
    progressText: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_celestial_master')
        ? 'Unlocked via Asian Card Duel'
        : 'Defeat NPC Duelist in India & Mainland Asia',
  },
  {
    skinId: 'duelist_dreamtime_sovereign',
    tier: 10,
    name: 'Dreamtime Grand Champion',
    subtitle: 'Ultimate Astral Ochre & Sky-Prism Duelist Mantle',
    unlockRequirementLabel: 'Defeat 6+ Regional NPC Duelists OR Win in Australia',
    checkUnlocked: (hero) =>
      (hero.unlockedDuelistCosmetics ?? []).includes('duelist_dreamtime_sovereign') ||
      Object.values(hero.duelistWins ?? {}).filter((v) => v > 0).length >= 6,
    progressText: (hero) => {
      const uniqueWins = Object.values(hero.duelistWins ?? {}).filter((v) => v > 0).length;
      return `Regional Duelists Beaten: ${uniqueWins}/6`;
    },
  },
];

export const GREECE_COSMETIC_SKINS: RegaliaSkinDefinition[] = [
  {
    skinId: 'greece_athenian_strategos',
    tier: 3,
    name: 'Athenian Strategos',
    subtitle: 'Azure-Crested Bronze Corinthian Helm, Chiton & Owl Aegis',
    unlockRequirementLabel: 'Defeat the Palladium Sentinel (T3 Athens), finish Eurycleia Quest, OR defeat Nikias in Soulbound Chronicles',
    checkUnlocked: (hero) =>
      (hero.defeatedBossIds ?? []).includes('greek_boss_t3_palladium') ||
      (hero.unlockedDuelistCosmetics ?? []).includes('greece_athenian_strategos') ||
      Boolean(hero.zoneQuests?.zq_greece_eurycleia?.completed),
    progressText: (hero) =>
      (hero.defeatedBossIds ?? []).includes('greek_boss_t3_palladium') ||
      (hero.unlockedDuelistCosmetics ?? []).includes('greece_athenian_strategos') ||
      Boolean(hero.zoneQuests?.zq_greece_eurycleia?.completed)
        ? 'Unlocked via Athens Victory'
        : 'Defeat Palladium Sentinel on Athens (T3 Isle), defeat Nikias, or finish Eurycleia Quest',
  },
  {
    skinId: 'greece_delphic_oracle',
    tier: 4,
    name: 'Delphic Pythia',
    subtitle: 'Golden Laurel Diadem, Ivory-Teal Prophetic Veil & Tripod Staff',
    unlockRequirementLabel: 'Defeat Python of the Omphalos on T4 Delphi',
    checkUnlocked: (hero) =>
      (hero.defeatedBossIds ?? []).includes('greek_boss_t4_python'),
    progressText: (hero) =>
      (hero.defeatedBossIds ?? []).includes('greek_boss_t4_python')
        ? 'Unlocked via Delphi Victory'
        : 'Defeat Python of the Omphalos on Delphi (T4 Isle)',
  },
  {
    skinId: 'greece_spartan_hoplite',
    tier: 5,
    name: 'Spartan Agema',
    subtitle: 'Scarlet Horsehair Plume, Lacedaemonian Bronze & Lambda Aspis',
    unlockRequirementLabel: 'Defeat Agema Champion Leonidas on T5 Sparta',
    checkUnlocked: (hero) =>
      (hero.defeatedBossIds ?? []).includes('greek_boss_t5_leonidas'),
    progressText: (hero) =>
      (hero.defeatedBossIds ?? []).includes('greek_boss_t5_leonidas')
        ? 'Unlocked via Sparta Victory'
        : 'Defeat Leonidas Champion on Sparta (T5 Isle)',
  },
  {
    skinId: 'greece_nemean_champion',
    tier: 6,
    name: 'Nemean Champion',
    subtitle: 'Golden Nemean Lion-Pelt Mantle, War-Greaves & Heroic Olive Wreath',
    unlockRequirementLabel: 'Defeat the Nemean Lion on T6 Peloponnese OR complete Chiron Quest',
    checkUnlocked: (hero) =>
      (hero.defeatedBossIds ?? []).includes('greek_boss_t6_nemean_lion') ||
      Boolean(hero.zoneQuests?.zq_greece_chiron?.completed),
    progressText: (hero) =>
      (hero.defeatedBossIds ?? []).includes('greek_boss_t6_nemean_lion')
        ? 'Unlocked via Nemean Victory'
        : 'Defeat the Nemean Lion on Nemea (T6 Isle) or finish Chiron Quest',
  },
];

export const PEDDLER_COSMETIC_SKINS: RegaliaSkinDefinition[] = [
  {
    skinId: 'peddler_highland_ranger',
    tier: 1,
    name: 'Highland Stag-Cloak',
    subtitle: 'Weathered Tartan Cape, Antler Clasp & Brass Longbow Bracer',
    unlockRequirementLabel: 'Purchased from a Wandering Relic Peddler in Europe (350 G)',
    checkUnlocked: (hero) => (hero.unlockedMerchantSkins ?? []).includes('peddler_highland_ranger'),
    progressText: (hero) =>
      (hero.unlockedMerchantSkins ?? []).includes('peddler_highland_ranger')
        ? 'Unlocked via Wandering Relic Peddler'
        : 'Seek the Wandering Relic Peddler in Europe (350 G)',
  },
  {
    skinId: 'peddler_valkyrie_skald',
    tier: 2,
    name: 'Fjord Skald-Mail',
    subtitle: 'Frost-Silver Ringmail, Raven Winged Helm & Turquoise Cloak',
    unlockRequirementLabel: 'Purchased from a Wandering Relic Peddler in Europe (650 G)',
    checkUnlocked: (hero) => (hero.unlockedMerchantSkins ?? []).includes('peddler_valkyrie_skald'),
    progressText: (hero) =>
      (hero.unlockedMerchantSkins ?? []).includes('peddler_valkyrie_skald')
        ? 'Unlocked via Wandering Relic Peddler'
        : 'Seek the Wandering Relic Peddler in Europe (650 G)',
  },
  {
    skinId: 'peddler_alpine_templar',
    tier: 3,
    name: 'Alpine Gilded Surcoat',
    subtitle: 'Sunburst Heraldic Tabard, Rhine Steel & Crimson Mantel',
    unlockRequirementLabel: 'Purchased from a Wandering Relic Peddler in Europe (1,100 G)',
    checkUnlocked: (hero) => (hero.unlockedMerchantSkins ?? []).includes('peddler_alpine_templar'),
    progressText: (hero) =>
      (hero.unlockedMerchantSkins ?? []).includes('peddler_alpine_templar')
        ? 'Unlocked via Wandering Relic Peddler'
        : 'Seek the Wandering Relic Peddler in Europe (1,100 G)',
  },
  {
    skinId: 'peddler_venetian_masquerade',
    tier: 5,
    name: 'Adriatic Velvet Domino',
    subtitle: 'Gold-Filigree Domino Mask & Venetian Crimson Silk Cape',
    unlockRequirementLabel: 'Purchased from a Wandering Relic Peddler in Europe (1,650 G)',
    checkUnlocked: (hero) => (hero.unlockedMerchantSkins ?? []).includes('peddler_venetian_masquerade'),
    progressText: (hero) =>
      (hero.unlockedMerchantSkins ?? []).includes('peddler_venetian_masquerade')
        ? 'Unlocked via Wandering Relic Peddler'
        : 'Seek the Wandering Relic Peddler in Europe (1,650 G)',
  },
  {
    skinId: 'peddler_wallachian_voivode',
    tier: 7,
    name: 'Carpathian Silver-Hunter',
    subtitle: 'Obsidian Greatcoat, Consecrated Silver Pauldrons & Scarlet Lining',
    unlockRequirementLabel: 'Purchased from a Wandering Relic Peddler in Europe (2,600 G)',
    checkUnlocked: (hero) => (hero.unlockedMerchantSkins ?? []).includes('peddler_wallachian_voivode'),
    progressText: (hero) =>
      (hero.unlockedMerchantSkins ?? []).includes('peddler_wallachian_voivode')
        ? 'Unlocked via Wandering Relic Peddler'
        : 'Seek the Wandering Relic Peddler in Europe (2,600 G)',
  },
];

export const ENDGAME_COSMETIC_SKINS: RegaliaSkinDefinition[] = [
  {
    skinId: 'hades_pale_reaper',
    tier: 10,
    name: 'Pale Rider’s Sovereign Vestment',
    subtitle: 'Asphodel Obsidian Cuirass, Gilded Reaper Crest & Stygian Mantle',
    unlockRequirementLabel: 'Defeat Hades at the Gates of Tartarus',
    checkUnlocked: (hero) => (hero.unlockedMerchantSkins ?? []).includes('hades_pale_reaper'),
    progressText: (hero) =>
      (hero.unlockedMerchantSkins ?? []).includes('hades_pale_reaper')
        ? 'Claimed at the Gates of Tartarus'
        : 'Reap 500 Souls & defeat Hades at the Gates of Tartarus',
  },
  {
    skinId: 'rift_stygian_harbinger',
    tier: 10,
    name: 'Stygian Rift-Harbinger Plate',
    subtitle: 'Violet-Crimson Portal Shroud & Echo-Forged Rift Pauldrons',
    unlockRequirementLabel: 'Close a Post-Hades Stygian Soul-Rift in Europe',
    checkUnlocked: (hero) => (hero.unlockedMerchantSkins ?? []).includes('rift_stygian_harbinger'),
    progressText: (hero) =>
      (hero.unlockedMerchantSkins ?? []).includes('rift_stygian_harbinger')
        ? 'Unlocked from a Stygian Soul-Rift'
        : 'Defeat Hades & close a European Stygian Soul-Rift',
  },
];

export const STORE_EXCLUSIVE_SKINS: RegaliaSkinDefinition[] = [
  {
    skinId: 'store_gilded_sovereign',
    tier: 10,
    name: 'Gilded Sovereign',
    subtitle: 'Imperial Black-and-Gold Fluted Plate, Laurel Crown & Crimson Mantle',
    unlockRequirementLabel: 'Pangaea Store · Exclusive Cosmetic or Founder’s Pack',
    checkUnlocked: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_gilded_sovereign') ||
      (hero.unlockedMerchantSkins ?? []).includes('store_gilded_sovereign'),
    progressText: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_gilded_sovereign')
        ? 'Unlocked via Pangaea Store'
        : 'Available in Pangaea Store (Exclusive Skins or Founder’s Pack)',
  },
  {
    skinId: 'store_astral_starknight',
    tier: 10,
    name: 'Astral Star-Knight',
    subtitle: 'Midnight-Indigo Celestial Plate, Cyan Constellation Runes & Starlight Blade',
    unlockRequirementLabel: 'Pangaea Store · Exclusive Cosmetic or Wayfarer Bundle',
    checkUnlocked: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_astral_starknight') ||
      (hero.unlockedMerchantSkins ?? []).includes('store_astral_starknight'),
    progressText: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_astral_starknight')
        ? 'Unlocked via Pangaea Store'
        : 'Available in Pangaea Store (Exclusive Skins or Wayfarer Bundle)',
  },
  {
    skinId: 'store_crimson_eclipse_warlord',
    tier: 10,
    name: 'Crimson Eclipse Warlord',
    subtitle: 'Obsidian Gothic Plate, Horned Eclipse Helm & Blood-Iron War-Axe',
    unlockRequirementLabel: 'Pangaea Store · Exclusive Cosmetic or Twin Eclipse Bundle',
    checkUnlocked: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_crimson_eclipse_warlord') ||
      (hero.unlockedMerchantSkins ?? []).includes('store_crimson_eclipse_warlord'),
    progressText: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_crimson_eclipse_warlord')
        ? 'Unlocked via Pangaea Store'
        : 'Available in Pangaea Store (Exclusive Skins or Twin Eclipse Bundle)',
  },
  {
    skinId: 'store_celestial_archsage',
    tier: 10,
    name: 'Celestial Arch-Sage',
    subtitle: 'Sapphire-and-Ivory Star Vestments, Golden Zodiac Halo & Astrolabe Staff',
    unlockRequirementLabel: 'Pangaea Store · Exclusive Cosmetic Skin',
    checkUnlocked: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_celestial_archsage') ||
      (hero.unlockedMerchantSkins ?? []).includes('store_celestial_archsage'),
    progressText: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_celestial_archsage')
        ? 'Unlocked via Pangaea Store'
        : 'Available in Pangaea Store (Exclusive Skins)',
  },
  {
    skinId: 'store_obsidian_voidstrider',
    tier: 10,
    name: 'Obsidian Void-Strider',
    subtitle: 'Hooded Abyssal Coat, Silver Pauldrons & Twin Amethyst Void-Daggers',
    unlockRequirementLabel: 'Pangaea Store · Exclusive Cosmetic or Twin Eclipse Bundle',
    checkUnlocked: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_obsidian_voidstrider') ||
      (hero.unlockedMerchantSkins ?? []).includes('store_obsidian_voidstrider'),
    progressText: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_obsidian_voidstrider')
        ? 'Unlocked via Pangaea Store'
        : 'Available in Pangaea Store (Exclusive Skins or Twin Eclipse Bundle)',
  },
  {
    skinId: 'store_sunforged_valkyrie',
    tier: 10,
    name: 'Sun-Forged Valkyrie',
    subtitle: 'Solar Bronze Plate, Feathered Winged Helm, Ivory Mantle & Sun-Spear',
    unlockRequirementLabel: 'Pangaea Store · Exclusive Cosmetic Skin',
    checkUnlocked: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_sunforged_valkyrie') ||
      (hero.unlockedMerchantSkins ?? []).includes('store_sunforged_valkyrie'),
    progressText: (hero) =>
      (hero.premiumStore?.unlockedStoreSkinIds ?? []).includes('store_sunforged_valkyrie')
        ? 'Unlocked via Pangaea Store'
        : 'Available in Pangaea Store (Exclusive Skins)',
  },
];

export function formatSkinDisplayName(skinId: HeroSpriteSkinId): string {
  if (skinId === 'class_default') return 'Auto-Match Active Tier';
  if (skinId === 'blood_mage_t10_count') return 'T10 Count';
  const regalia = REGALIA_SKINS_T6_TO_T10.find((r) => r.skinId === skinId);
  if (regalia) return regalia.name;
  const duelistSkin = DUELIST_COSMETIC_SKINS.find((d) => d.skinId === skinId);
  if (duelistSkin) return duelistSkin.name;
  const greeceSkin = GREECE_COSMETIC_SKINS.find((g) => g.skinId === skinId);
  if (greeceSkin) return greeceSkin.name;
  const peddlerSkin = PEDDLER_COSMETIC_SKINS.find((p) => p.skinId === skinId);
  if (peddlerSkin) return peddlerSkin.name;
  const endgameSkin = ENDGAME_COSMETIC_SKINS.find((e) => e.skinId === skinId);
  if (endgameSkin) return endgameSkin.name;
  const storeSkin = STORE_EXCLUSIVE_SKINS.find((s) => s.skinId === skinId);
  if (storeSkin) return storeSkin.name;
  const ach = ACHIEVEMENTS_CATALOG.find((a) => a.spriteId === skinId);
  if (ach) return ach.spriteName;
  for (const arch of ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer', 'monk', 'sword_dancer', 'blood_mage', 'exorcist', 'skald'] as ArchetypeId[]) {
    const match = getLineageSkinEntries(arch).find((e) => e.skinId === skinId);
    if (match) return `T${match.tier} ${match.title}`;
  }
  return skinId.replace(/_/g, ' ');
}