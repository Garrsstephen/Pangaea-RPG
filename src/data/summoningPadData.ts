import { ENEMY_BESTIARY } from './combatData';
import type { CampaignZoneDef } from './campaignZonesData';
import {
  RAID_BOSSES,
  RAID_BOSS_LIST,
  clampRaidTier,
  createInitialRaidState,
  scaleRaidBossForTier,
  type RaidBossDefinition,
} from './raidData';
import { getTierLevelBounds, type BiomeId } from './worldData';
import type { SpriteKey } from '../utils/pixelSprites';
import type {
  PersistentRaidState,
  RaidConsumableTier,
  RaidIntensity,
  RoamingEntity,
  SummonedPadOccupant,
} from '../types/game';
import type { GeneratedThemedZone } from '../utils/themedZoneGenerator';

export interface PadBossOption {
  enemyId: string;
  name: string;
  sprite: SpriteKey;
  tier: number;
  level: number;
  biome: BiomeId;
  element: string;
  isZoneNative: boolean;
}

export interface PadRaidOption {
  raid: RaidBossDefinition;
  effectiveTier: RaidConsumableTier;
  effectiveLevel: number;
  isActNative: boolean;
}

export interface ZoneSummonableRoster {
  zoneDef: CampaignZoneDef;
  bosses: PadBossOption[];
  raids: PadRaidOption[];
}

export type FolkloreRegionKey =
  | 'act_1'
  | 'act_2'
  | 'act_3'
  | 'act_4'
  | 'ancient_greece'
  | 'act_5'
  | 'act_6'
  | 'act_7'
  | 'act_8'
  | 'act_9'
  | 'act_10'
  | 'act_11'
  | 'act_12'
  | 'act_13'
  | 'act_14'
  | 'act_15'
  | 'act_16';

export const FOLKLORE_REGION_BOSSES: Record<FolkloreRegionKey, readonly string[]> = {
  act_1: [
    'cernunnos_boss',
    'stonehenge_trilithon_boss',
    'avebury_solstice_boss',
    'black_shuck_boss',
    'balor_boss',
    'event_abyssal_morrigan',
  ],
  act_2: [
    'fenrir_boss',
    'yule_goliath',
    'jormungandr_boss',
    'nattmara_boss',
    'jelling_runestone_boss',
    'event_astral_valkyrie',
    'ymir_vane_glacial_regent',
  ],
  act_3: ['hercynian_boar_boss', 'erlking_boss', 'prague_golem_boss'],
  act_4: ['mars_champion_boss', 'pantheon_forum_boss', 'vulcan_titan_boss', 'striga_noctis_boss'],
  ancient_greece: [
    'greek_boss_t1_antinous',
    'greek_boss_t2_marsyas',
    'greek_boss_t3_palladium',
    'greek_boss_t4_python',
    'greek_boss_t5_leonidas',
    'greek_boss_t6_nemean_lion',
    'greek_boss_t7_asterion',
    'greek_boss_t8_circe',
    'greek_boss_t9_krios',
    'greek_boss_t10_typhon',
    'nyx_erebus_boss',
    'talos_boss',
    'hippocampus_boss',
    'chimera_boss',
    'hades_raid_boss',
  ],
  act_5: ['event_solar_ra_phoenix', 'giza_pyramid_boss', 'apep_boss'],
  act_6: ['apedemak_boss', 'nyaminyami_boss', 'zimbabwe_monolith_boss', 'popobawa_boss'],
  act_7: ['vrtra_boss', 'vetala_boss', 'saraswati_stepwell_boss'],
  act_8: ['jiuding_general_boss', 'haojing_pagoda_boss'],
  act_9: ['shuten_doji_boss', 'yamata_orochi_boss', 'nurarihyon_boss', 'kurama_pagoda_boss'],
  act_10: [
    'dracul_sovereign_boss',
    'carpathian_megalith_boss',
    'event_crimson_archvampire',
    'leshy_nightmare_boss',
    'chernobog_boss',
  ],
  act_11: ['torngarsuk_boss', 'qivittoq_wraith_boss', 'thule_glacier_boss'],
  act_12: ['piasa_thunderbird_boss', 'wendigo_boss', 'event_thunderbird_sovereign'],
  act_13: ['camazotz_boss', 'xibalba_pyramid_boss'],
  act_14: ['soucouyant_boss', 'lusca_caribbean_boss', 'guabancex_boss'],
  act_15: ['inti_sentinel_boss', 'inti_pyramid_boss', 'amaru_sovereign_boss', 'supay_andean_boss'],
  act_16: [
    'baiame_avatar_boss',
    'min_min_wraith_boss',
    'yurlunggur_boss',
    'uluru_pyramid_boss',
    'event_sun_serpent_yurlung',
  ],
};

export const FOLKLORE_REGION_RAIDS: Record<FolkloreRegionKey, readonly string[]> = {
  act_1: ['raid_t5_cernunnos_antler', 'raid_t6_balor_evil_eye', 'caer_bannog_rabbit'],
  act_2: [
    'raid_t7_fenrir_unbound',
    'raid_wealden_furnace_wraith',
    'raid_t8_jormungandr',
    'raid_t9_valkyrie_freyja',
    'raid_t10_odin_allfather',
  ],
  act_3: ['raid_t5_hercynian_boar', 'raid_t6_prague_golem'],
  act_4: ['raid_t5_cacus_aventine', 'raid_t6_vulcan_etna'],
  ancient_greece: [
    'raid_t5_minotaur_knossos',
    'raid_wilmington_longman',
    'raid_t6_talos_cretan',
    'raid_t6_chimera_lycian',
  ],
  act_5: [
    'raid_knucker_lyminster',
    'raid_chanctonbury_hart',
    'raid_t9_apep_apex',
    'raid_t10_duat_herald_osiris',
  ],
  act_6: ['raid_t5_nyaminyami', 'raid_t8_apedemak_kush'],
  act_7: ['raid_t7_vrtra_drought', 'raid_t9_vajra_ascendant'],
  act_8: ['raid_t8_jiuding_general', 'raid_t10_jade_emperor'],
  act_9: ['raid_t7_shuten_doji', 'raid_t8_yamata_orochi'],
  act_10: ['raid_t8_koschei_deathless', 'raid_t10_chernobog_night'],
  act_11: ['raid_t7_torngarsuk_ice'],
  act_12: ['raid_t6_piasa_thunderbird', 'raid_t9_wakinyan_storm'],
  act_13: ['raid_st_leonards_wyrm', 'raid_t7_camazotz_xibalba', 'raid_t10_huitzilopochtli'],
  act_14: ['raid_t9_lusca_bluehole', 'raid_t10_guabancex_storm'],
  act_15: ['raid_t6_inti_colossus', 'raid_t8_amaru_sovereign'],
  act_16: ['raid_t5_bunyip_billabong', 'raid_t9_yurlunggur', 'raid_t10_baiame_allfather'],
};

export function resolveFolkloreRegionKey(zoneDef: CampaignZoneDef): FolkloreRegionKey {
  if (zoneDef.biomeId === 'ancient_greece') return 'ancient_greece';
  const actKey = `act_${zoneDef.act}` as FolkloreRegionKey;
  return actKey in FOLKLORE_REGION_BOSSES ? actKey : 'act_1';
}

export function getZoneSummonableRoster(zoneDef: CampaignZoneDef): ZoneSummonableRoster {
  const regionKey = resolveFolkloreRegionKey(zoneDef);
  const allowedBossIds = FOLKLORE_REGION_BOSSES[regionKey] ?? [];
  const allowedBossSet = new Set<string>(allowedBossIds);
  const allowedRaidIds = FOLKLORE_REGION_RAIDS[regionKey] ?? [];

  const zoneNativeSet = new Set<string>([
    ...zoneDef.bossEnemyIds,
    ...(zoneDef.nightBossEnemyIds ?? []),
  ]);

  const seenBossIds = new Set<string>();
  const bosses: PadBossOption[] = [];

  const pushBossById = (bossId: string, isZoneNative: boolean) => {
    if (!bossId || seenBossIds.has(bossId) || !allowedBossSet.has(bossId)) return;
    const tpl = ENEMY_BESTIARY[bossId];
    if (!tpl || RAID_BOSSES[tpl.id]) return;
    seenBossIds.add(bossId);
    const clampedTier = Math.max(zoneDef.minTier, Math.min(10, Math.max(tpl.tier, zoneDef.minTier)));
    const bounds = getTierLevelBounds(clampedTier);
    const scaledLvl = Math.max(bounds.minLevel, Math.min(bounds.maxLevel, tpl.level));
    bosses.push({
      enemyId: tpl.id,
      name: tpl.name,
      sprite: tpl.id as SpriteKey,
      tier: tpl.tier,
      level: Math.max(tpl.level, scaledLvl),
      biome: tpl.biome,
      element: tpl.signatureSkill.element,
      isZoneNative,
    });
  };

  // List zone-native bosses first, then remaining same-region folklore bosses (zero crossovers)
  for (const id of zoneDef.bossEnemyIds) pushBossById(id, true);
  for (const id of zoneDef.nightBossEnemyIds ?? []) pushBossById(id, true);
  for (const id of allowedBossIds) {
    pushBossById(id, zoneNativeSet.has(id));
  }

  // Strictly only Raids belonging to this region's folklore & pantheon
  const raids: PadRaidOption[] = [];
  for (const raidId of allowedRaidIds) {
    const raid = RAID_BOSSES[raidId];
    if (!raid) continue;
    const effectiveTier = clampRaidTier(raid.baseTier);
    const scaled = scaleRaidBossForTier(raid.id, effectiveTier, 'standard');
    raids.push({
      raid,
      effectiveTier,
      effectiveLevel: scaled.level,
      isActNative: true,
    });
  }
  raids.sort((a, b) => a.effectiveTier - b.effectiveTier);

  return {
    zoneDef,
    bosses,
    raids,
  };
}

export function materializePadOccupantEntity(
  occ: SummonedPadOccupant,
  padPos: { x: number; y: number },
  activeRaids?: Record<string, PersistentRaidState>
): RoamingEntity {
  if (occ.kind === 'raid') {
    const def = RAID_BOSSES[occ.enemyId] ?? RAID_BOSS_LIST[0];
    const intensity: RaidIntensity = occ.raidIntensity ?? 'standard';
    const raidTier = clampRaidTier(occ.tier);
    const savedState = activeRaids?.[def.id];
    const raidState =
      savedState && savedState.currentHp > 0
        ? savedState
        : createInitialRaidState(def.id, raidTier, intensity);
    const scaled = scaleRaidBossForTier(def.id, raidTier, intensity);
    return {
      id: `pad-summon-${occ.zoneId}-${def.id}`,
      enemyId: def.id,
      sprite: def.sprite,
      name: `${def.name} (Pad Summon)`,
      x: padPos.x,
      y: padPos.y,
      biome: occ.biome,
      tier: raidTier,
      level: scaled.level,
      isBoss: true,
      isRaid: true,
      raidTier,
      raidIntensity: intensity,
      raidState,
      isPadSummon: true,
      summoningPadZoneId: occ.zoneId,
      aiStance: 'static',
      defeated: false,
      emergedAtMs: occ.summonedAt,
    };
  }

  return {
    id: `pad-summon-${occ.zoneId}-${occ.enemyId}`,
    enemyId: occ.enemyId,
    sprite: occ.sprite,
    name: `${occ.name} (Summoned)`,
    x: padPos.x,
    y: padPos.y,
    biome: occ.biome,
    tier: occ.tier,
    level: occ.level,
    isBoss: true,
    isBossRuneSpawn: true,
    isPadSummon: true,
    summoningPadZoneId: occ.zoneId,
    aiStance: 'static',
    defeated: false,
    emergedAtMs: occ.summonedAt,
  };
}

/**
 * Ensures the zone's Summoning Pad reflects `summoningPads[zone.zoneId]`:
 * removes stale pad-summoned entities if killed and materializes any active pad occupant
 * right on the Summoning Pad tile.
 */
export function reconcileZoneSummoningPad(
  zone: GeneratedThemedZone,
  summoningPads?: Record<string, SummonedPadOccupant>,
  activeRaids?: Record<string, PersistentRaidState>
): GeneratedThemedZone {
  const padNode = zone.nodes.find((n) => n.kind === 'summoning_pad');
  const padPos = padNode ? { x: padNode.x, y: padNode.y } : zone.summoningPadPos;
  const occ = summoningPads?.[zone.zoneId];

  const nonPadEntities = zone.entities.filter(
    (e) => !e.isPadSummon && !e.id.startsWith(`pad-summon-${zone.zoneId}-`)
  );

  if (!occ || !padPos) {
    if (nonPadEntities.length === zone.entities.length) return zone;
    return {
      ...zone,
      entities: nonPadEntities,
    };
  }

  const nextPadEntity = materializePadOccupantEntity(occ, padPos, activeRaids);
  return {
    ...zone,
    entities: [nextPadEntity, ...nonPadEntities],
  };
}
