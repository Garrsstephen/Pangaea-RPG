import type { RoamingEntity } from '../types/game';
import type { SpriteKey } from '../utils/pixelSprites';
import type { BiomeId, MapTileCell } from './worldData';
import { getTierLevelBounds } from './worldData';
import type { CombatWeatherId } from './combatData';
import { ENEMY_BESTIARY, WEATHER_CATALOG } from './combatData';

export const WORLD_EVENT_CURRENCY_NAME = 'Aether Marks';

export interface WorldEventDefinition {
  id: string;
  enemyId: string;
  title: string;
  biome: BiomeId;
  landmarkName: string;
  targetX: number;
  targetY: number;
  requiredWeatherId: CombatWeatherId;
  sprite: SpriteKey;
  currencyReward: number;
  tierBonus: number;
  announcement: string;
}

export interface WorldEventExchangeOffer {
  id: string;
  kind: 'equipment' | 'raid_rune' | 'boss_rune_bundle' | 'provision_coffer';
  name: string;
  subtitle: string;
  costMarks: number;
  templateId?: string;
  raidTier?: 10;
  badgeLabel: string;
}

export const WORLD_EVENTS: WorldEventDefinition[] = [
  {
    id: 'we_crimson_archvampire',
    enemyId: 'event_crimson_archvampire',
    title: 'Blood Eclipse Over Carpathia',
    biome: 'eastern_europe',
    landmarkName: 'Carpathian Blood-Codex Ruins',
    targetX: 402,
    targetY: 74,
    requiredWeatherId: 'blood_eclipse',
    sprite: 'dracul_sovereign_boss',
    currencyReward: 38,
    tierBonus: 1,
    announcement:
      'A Blood Eclipse darkens Eastern Europe! Carmilla manifests near the Carpathian Ruins!',
  },
  {
    id: 'we_abyssal_morrigan',
    enemyId: 'event_abyssal_morrigan',
    title: 'Crimson Moon Over Stonehenge',
    biome: 'uk',
    landmarkName: 'Stonehenge Astral Ring',
    targetX: 271,
    targetY: 79,
    requiredWeatherId: 'blood_eclipse',
    sprite: 'event_abyssal_morrigan',
    currencyReward: 22,
    tierBonus: 1,
    announcement:
      'A Blood Eclipse bathes Stonehenge! The Morrígan circles the sarsen stones!',
  },
  {
    id: 'we_astral_valkyrie',
    enemyId: 'event_astral_valkyrie',
    title: 'Astral Tempest at Jelling',
    biome: 'scandinavia',
    landmarkName: 'Jelling Astral Runestone',
    targetX: 325,
    targetY: 38,
    requiredWeatherId: 'astral_tempest',
    sprite: 'valkyrie_shieldmaiden',
    currencyReward: 28,
    tierBonus: 1,
    announcement:
      'An Astral Tempest tears across Scandinavia! Valkyrie Skuld descends near the Jelling Runestone!',
  },
  {
    id: 'we_thunderbird_sovereign',
    enemyId: 'event_thunderbird_sovereign',
    title: 'Stratosphere Cyclone at Cahokia',
    biome: 'north_america',
    landmarkName: 'Xibalba Sun-Stele',
    targetX: 118,
    targetY: 148,
    requiredWeatherId: 'astral_tempest',
    sprite: 'piasa_thunderbird_boss',
    currencyReward: 32,
    tierBonus: 1,
    announcement:
      'An Astral Tempest gathers over North America! Wakinyan commands the mesa updrafts!',
  },
  {
    id: 'we_solar_ra_phoenix',
    enemyId: 'event_solar_ra_phoenix',
    title: 'Solar Zenith Over the Nile',
    biome: 'mediterranean',
    landmarkName: 'Alexandrian Oasis Horizon',
    targetX: 356,
    targetY: 146,
    requiredWeatherId: 'solar_zenith',
    sprite: 'camazotz_boss',
    currencyReward: 35,
    tierBonus: 1,
    announcement:
      'A Solar Zenith ignites the Mediterranean horizon! Bennu blazes above the sands!',
  },
  {
    id: 'we_sun_serpent_yurlung',
    enemyId: 'event_sun_serpent_yurlung',
    title: 'Zenith Convergence at Uluru',
    biome: 'australia',
    landmarkName: 'Uluru Songline Monolith',
    targetX: 495,
    targetY: 247,
    requiredWeatherId: 'solar_zenith',
    sprite: 'yurlunggur_boss',
    currencyReward: 45,
    tierBonus: 1,
    announcement:
      'A blazing Solar Zenith crowns Australia! Solar Ammit erupts at Uluru!',
  },
];

export const WORLD_EVENT_EXCHANGE_OFFERS: WorldEventExchangeOffer[] = [
  {
    id: 'offer_crimson_eclipse_greatsword',
    kind: 'equipment',
    name: 'Crimson Eclipse Greatsword',
    subtitle: 'Ornate Weapon · +28% Blood/Physical DMG · 50% Bleed on Hit',
    costMarks: 65,
    templateId: 'event_crimson_eclipse_greatsword',
    badgeLabel: 'Ornate Weapon',
  },
  {
    id: 'offer_eclipse_horizon_staff',
    kind: 'equipment',
    name: 'Eclipse Horizon Staff',
    subtitle: 'Ornate Weapon (Mage/Blood/Shadow) · +28% Curse DMG · +16 Res/Atk',
    costMarks: 62,
    templateId: 'event_eclipse_horizon_staff',
    badgeLabel: 'Ornate Staff',
  },
  {
    id: 'offer_astral_tempest_grimoire',
    kind: 'equipment',
    name: 'Astral Tempest Codices',
    subtitle: 'Ornate Off-Hand · +30% Wind DMG · 35% Storm Proc',
    costMarks: 60,
    templateId: 'event_astral_tempest_grimoire',
    badgeLabel: 'Ornate Tome',
  },
  {
    id: 'offer_solar_zenith_crown',
    kind: 'equipment',
    name: 'Diadem of the Solar Zenith',
    subtitle: 'Ornate Helmet · +26% Fire DMG · +24% Boss DMG · +35% Ward',
    costMarks: 55,
    templateId: 'event_solar_zenith_crown',
    badgeLabel: 'Ornate Helm',
  },
  {
    id: 'offer_constellation_legplates',
    kind: 'equipment',
    name: 'Constellation Battle-Greaves',
    subtitle: 'Ornate Legs · +24% Synergy · +20% Boss DMG · +14 Res/Atk',
    costMarks: 52,
    templateId: 'event_constellation_legplates',
    badgeLabel: 'Ornate Legs',
  },
  {
    id: 'offer_aether_pendulum_amulet',
    kind: 'equipment',
    name: 'Aether-Marked Astrolabe',
    subtitle: 'Ornate Amulet · +26% Synergy · +40% Summon Power · +15% Sight',
    costMarks: 50,
    templateId: 'event_aether_pendulum_amulet',
    badgeLabel: 'Ornate Relic',
  },
  {
    id: 'offer_eclipse_sovereign_shroud',
    kind: 'equipment',
    name: 'Sovereign Eclipse Vestment',
    subtitle: 'Ornate Armor · -18% Incoming DMG · +40% Ward Shield',
    costMarks: 40,
    templateId: 'event_eclipse_sovereign_shroud',
    badgeLabel: 'Ornate Mail',
  },
  {
    id: 'offer_twin_comet_blades',
    kind: 'equipment',
    name: 'Twin Comet Edge-Daggers',
    subtitle: 'Ornate Weapon (Rogue/Shadow) · +22% Astral DMG · +18% Crit · Bleed',
    costMarks: 38,
    templateId: 'event_twin_comet_blades',
    badgeLabel: 'Ornate Blades',
  },
  {
    id: 'offer_sunstone_aegis_buckler',
    kind: 'equipment',
    name: 'Sunstone Aegis Buckler',
    subtitle: 'Ornate Off-Hand (Warrior/Warden/Rogue) · -14% DMG Taken · +30% Ward',
    costMarks: 36,
    templateId: 'event_sunstone_aegis_buckler',
    badgeLabel: 'Ornate Shield',
  },
  {
    id: 'offer_gale_thread_treads',
    kind: 'equipment',
    name: 'Slipstream Wind-Weave Greaves',
    subtitle: 'Ornate Boots · +24% Wind DMG · +15% Crit · +28% Summons',
    costMarks: 35,
    templateId: 'event_gale_thread_treads',
    badgeLabel: 'Ornate Boots',
  },
  {
    id: 'offer_starfall_crescent_glaive',
    kind: 'equipment',
    name: 'Starfall Crescent Glaive',
    subtitle: 'Ornate Weapon (Warrior/Warden/Rogue) · +22% Wind DMG · +12% Crit',
    costMarks: 32,
    templateId: 'event_starfall_crescent_glaive',
    badgeLabel: 'Ornate Glaive',
  },
  {
    id: 'offer_comet_scale_brigandine',
    kind: 'equipment',
    name: 'Comet-Scale Brigandine',
    subtitle: 'Legendary Armor · -12% Incoming DMG · +18% Companion Power',
    costMarks: 26,
    templateId: 'event_comet_scale_brigandine',
    badgeLabel: 'Legendary Mail',
  },
  {
    id: 'offer_zenith_mirage_cuisses',
    kind: 'equipment',
    name: 'Zenith Mirage Chausses',
    subtitle: 'Legendary Legs · +15% Fire DMG · +20% Ward Shield',
    costMarks: 24,
    templateId: 'event_zenith_mirage_cuisses',
    badgeLabel: 'Legendary Legs',
  },
  {
    id: 'offer_lunar_veil_cowl',
    kind: 'equipment',
    name: 'Lunar Veil Cowl',
    subtitle: 'Legendary Helmet · +16% Astral DMG · +10% Crit Rate',
    costMarks: 22,
    templateId: 'event_lunar_veil_cowl',
    badgeLabel: 'Legendary Helm',
  },
  {
    id: 'offer_t10_raid_rune',
    kind: 'raid_rune',
    name: 'Tier 10 Pantheon Raid Rune',
    subtitle: 'Manifests an Apex Tier 10 Pantheon Raid Boss on the overworld',
    costMarks: 30,
    raidTier: 10,
    badgeLabel: 'T10 Raid Rune',
  },
  {
    id: 'offer_boss_rune_bundle',
    kind: 'boss_rune_bundle',
    name: 'World Boss Summon Satchel',
    subtitle: '+3 Boss Runes, +2 Torches, +2 View Potions for rapid hunting',
    costMarks: 15,
    badgeLabel: 'Hunter Supply',
  },
  {
    id: 'offer_provision_coffer',
    kind: 'provision_coffer',
    name: 'Celestial Expedition Coffer',
    subtitle: '+4 Health, +3 Mana/Energy, +3 Cleansing, +2 View Potions, +2 Boss Runes',
    costMarks: 18,
    badgeLabel: 'Expedition Supply',
  },
];

function findNearestWalkableBiomeTile(
  mapGrid: MapTileCell[][],
  biome: BiomeId,
  targetX: number,
  targetY: number
): MapTileCell | null {
  const rows = mapGrid.length;
  const cols = mapGrid[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return null;

  const clampedX = Math.max(0, Math.min(cols - 1, Math.round(targetX)));
  const clampedY = Math.max(0, Math.min(rows - 1, Math.round(targetY)));
  const direct = mapGrid[clampedY]?.[clampedX];
  if (direct && direct.walkable && direct.biome === biome) return direct;

  let best: MapTileCell | null = null;
  let bestDist = Infinity;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const cell = mapGrid[y][x];
      if (!cell.walkable || cell.biome !== biome) continue;
      const dist = Math.hypot(x - clampedX, y - clampedY);
      if (dist < bestDist) {
        bestDist = dist;
        best = cell;
      }
    }
  }
  return best;
}

export function syncWorldEventEntitiesForWeather(
  entities: RoamingEntity[],
  biomeWeatherMap: Record<BiomeId, CombatWeatherId>,
  mapGrid: MapTileCell[][],
  heroTier: number,
  defeatedEventIdsThisCycle: string[] = [],
  options?: { isAscended?: boolean }
): {
  nextEntities: RoamingEntity[];
  newlySpawnedEvents: WorldEventDefinition[];
} {
  const defeatedSet = new Set(defeatedEventIdsThisCycle);
  const activeEventById = new Map<string, WorldEventDefinition>();
  for (const ev of WORLD_EVENTS) {
    if (biomeWeatherMap[ev.biome] === ev.requiredWeatherId && !defeatedSet.has(ev.id)) {
      activeEventById.set(ev.id, ev);
    }
  }

  // Keep existing World Event entities only if their rare weather is still active
  const nextEntities = entities.filter((ent) => {
    if (!ent.isWorldEvent) return true;
    const evId = ent.worldEventId ?? ent.id;
    return activeEventById.has(evId);
  });

  const existingIds = new Set(
    nextEntities.filter((e) => e.isWorldEvent).map((e) => e.worldEventId ?? e.id)
  );
  const newlySpawnedEvents: WorldEventDefinition[] = [];

  for (const ev of activeEventById.values()) {
    if (existingIds.has(ev.id)) continue;
    const tpl = ENEMY_BESTIARY[ev.enemyId];
    if (!tpl) continue;
    const tile = findNearestWalkableBiomeTile(mapGrid, ev.biome, ev.targetX, ev.targetY);
    if (!tile) continue;

    const scaledTier = options?.isAscended
      ? 12
      : Math.max(tpl.tier, Math.min(10, Math.max(1, heroTier + ev.tierBonus)));
    const { minLevel, maxLevel } = getTierLevelBounds(scaledTier);
    const level = options?.isAscended ? 300 : Math.round((minLevel + maxLevel) / 2);
    const weatherDef = WEATHER_CATALOG[ev.requiredWeatherId];

    nextEntities.push({
      id: ev.id,
      enemyId: ev.enemyId,
      name: `${tpl.name} ★`,
      sprite: ev.sprite,
      x: tile.x,
      y: tile.y,
      biome: ev.biome,
      terrainTile: tile.tile,
      tier: scaledTier,
      level,
      isBoss: true,
      isWorldEvent: true,
      worldEventId: ev.id,
      worldEventWeather: weatherDef?.name ?? ev.requiredWeatherId,
      worldEventCurrencyReward: ev.currencyReward,
      defeated: false,
      aiStance: 'breathe',
      bobSpeed: 0.72,
      bobPhase: 0,
      idleDelayMs: 900,
    });
    newlySpawnedEvents.push(ev);
  }

  return { nextEntities, newlySpawnedEvents };
}

export interface BloodMoonSpawnSummary {
  biome: BiomeId;
  enemyId: string;
  bossName: string;
  tier: number;
  level: number;
}

/**
 * Increases unique night boss spawn frequency whenever night-only weather events
 * (Blood Moon / Crimson Eclipse) are active during the Night phase.
 */
export function syncBloodMoonNightBossSpawns(params: {
  entities: RoamingEntity[];
  biomeWeatherMap: Partial<Record<BiomeId, { id: CombatWeatherId; nightOnly?: boolean }>>;
  currentBiomeId: BiomeId;
  mapId: 'world' | 'ancient_greece';
  mapGrid: MapTileCell[][];
  heroTier: number;
  heroPos: { x: number; y: number };
  timeOfDay: 'day' | 'night';
  rng?: () => number;
  isAscended?: boolean;
}): {
  nextEntities: RoamingEntity[];
  newlySpawnedBosses: BloodMoonSpawnSummary[];
} {
  const {
    entities,
    biomeWeatherMap,
    currentBiomeId,
    mapId,
    mapGrid,
    heroTier,
    heroPos,
    timeOfDay,
    rng = Math.random,
    isAscended = false,
  } = params;

  if (timeOfDay !== 'night') {
    const filtered = entities.filter((e) => !e.isBloodMoonBossSpawn);
    return { nextEntities: filtered, newlySpawnedBosses: [] };
  }

  const isBloodMoonWeatherActiveInBiome = (biome: BiomeId): boolean =>
    Boolean(biomeWeatherMap[biome]?.nightOnly);

  // Keep undefeated Blood Moon bonus boss spawns only in biomes that still have a night-only weather event active
  const nextEntities = entities.filter((e) => {
    if (!e.isBloodMoonBossSpawn) return true;
    if (e.defeated) return false;
    return isBloodMoonWeatherActiveInBiome(e.biome);
  });

  const allUniqueNightBosses = Object.values(ENEMY_BESTIARY).filter(
    (t) => t.isBoss && t.spawnTime === 'night'
  );
  if (allUniqueNightBosses.length === 0) {
    return { nextEntities, newlySpawnedBosses: [] };
  }

  const occupied = new Set<string>([`${heroPos.x},${heroPos.y}`]);
  for (const e of nextEntities) {
    if (!e.defeated || e.isBoss) occupied.add(`${e.x},${e.y}`);
  }

  const targetBiomes: BiomeId[] =
    mapId === 'ancient_greece'
      ? isBloodMoonWeatherActiveInBiome('ancient_greece')
        ? ['ancient_greece']
        : []
      : (Object.keys(biomeWeatherMap) as BiomeId[]).filter(
          (b) => b !== 'ancient_greece' && b !== 'iceland' && isBloodMoonWeatherActiveInBiome(b)
        );

  // Collect walkable candidate cells grouped by biome in a single pass
  const biomeWalkableCache = new Map<BiomeId, MapTileCell[]>();
  const targetSet = new Set<BiomeId>(targetBiomes);
  if (targetSet.size > 0) {
    for (let y = 0; y < mapGrid.length; y++) {
      const row = mapGrid[y];
      if (!row) continue;
      for (let x = 0; x < row.length; x++) {
        const cell = row[x];
        if (!cell || !cell.walkable || !targetSet.has(cell.biome)) continue;
        if (occupied.has(`${x},${y}`)) continue;
        let list = biomeWalkableCache.get(cell.biome);
        if (!list) {
          list = [];
          biomeWalkableCache.set(cell.biome, list);
        }
        list.push(cell);
      }
    }
  }

  const newlySpawnedBosses: BloodMoonSpawnSummary[] = [];

  for (const biome of targetBiomes) {
    const targetCap = biome === currentBiomeId ? 3 : 1;
    const activeBloodMoonInBiome = nextEntities.filter(
      (e) => e.isBloodMoonBossSpawn && !e.defeated && e.biome === biome
    );
    const needed = targetCap - activeBloodMoonInBiome.length;
    if (needed <= 0) continue;

    const candidates = biomeWalkableCache.get(biome) ?? [];
    if (candidates.length === 0) continue;

    // Prefer nearby walkable tiles (6-28 tiles away) in the active biome so players discover Blood Moon bosses quickly
    const nearby =
      biome === currentBiomeId
        ? candidates.filter((c) => {
            const d = Math.hypot(c.x - heroPos.x, c.y - heroPos.y);
            return d >= 6 && d <= 28;
          })
        : [];
    const poolTiles = nearby.length >= needed ? [...nearby] : [...candidates];
    for (let i = poolTiles.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [poolTiles[i], poolTiles[j]] = [poolTiles[j], poolTiles[i]];
    }

    const aliveEnemyIdsInBiome = new Set(
      nextEntities
        .filter((e) => !e.defeated && e.biome === biome)
        .map((e) => e.enemyId)
    );

    const nativeNightBosses = allUniqueNightBosses.filter(
      (b) => b.biome === biome && !aliveEnemyIdsInBiome.has(b.id)
    );
    const visitingNightBosses = allUniqueNightBosses.filter(
      (b) => b.biome !== biome && !aliveEnemyIdsInBiome.has(b.id)
    );

    for (let i = nativeNightBosses.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [nativeNightBosses[i], nativeNightBosses[j]] = [nativeNightBosses[j], nativeNightBosses[i]];
    }
    for (let i = visitingNightBosses.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [visitingNightBosses[i], visitingNightBosses[j]] = [visitingNightBosses[j], visitingNightBosses[i]];
    }

    const bossRoster = [...nativeNightBosses, ...visitingNightBosses];
    const fallbackRoster = allUniqueNightBosses;

    let tileCursor = 0;
    for (let slot = 0; slot < needed; slot++) {
      const chosenTpl = bossRoster[slot] ?? fallbackRoster[Math.floor(rng() * fallbackRoster.length)];
      if (!chosenTpl) break;

      let chosenTile: MapTileCell | null = null;
      while (tileCursor < poolTiles.length) {
        const candidate = poolTiles[tileCursor++];
        if (!occupied.has(`${candidate.x},${candidate.y}`)) {
          chosenTile = candidate;
          break;
        }
      }
      if (!chosenTile) break;

      occupied.add(`${chosenTile.x},${chosenTile.y}`);
      const scaledTier = isAscended
        ? 12
        : Math.max(1, Math.min(10, chosenTpl.biome === biome ? chosenTpl.tier : Math.max(1, Math.min(10, heroTier))));
      const { minLevel, maxLevel } = getTierLevelBounds(scaledTier);
      const level = isAscended
        ? 300
        : chosenTpl.biome === biome
          ? chosenTpl.level
          : Math.round((minLevel + maxLevel) / 2);

      const weatherDef = biomeWeatherMap[biome]
        ? WEATHER_CATALOG[biomeWeatherMap[biome]!.id]
        : WEATHER_CATALOG.blood_moon;

      nextEntities.push({
        id: `bloodmoon-boss-${biome}-${chosenTpl.id}-${Math.floor(rng() * 100000)}`,
        enemyId: chosenTpl.id,
        name: `${chosenTpl.name} ★`,
        sprite: chosenTpl.id as SpriteKey,
        x: chosenTile.x,
        y: chosenTile.y,
        biome,
        terrainTile: chosenTile.tile,
        tier: scaledTier,
        level,
        isBoss: true,
        isBloodMoonBossSpawn: true,
        spawnTime: 'night',
        worldEventWeather: weatherDef.name,
        defeated: false,
        aiStance: 'breathe',
        bobSpeed: 0.74,
        bobPhase: rng() * Math.PI * 2,
        idleDelayMs: 900 + Math.round(rng() * 900),
      });

      newlySpawnedBosses.push({
        biome,
        enemyId: chosenTpl.id,
        bossName: chosenTpl.name,
        tier: scaledTier,
        level,
      });
    }
  }

  return { nextEntities, newlySpawnedBosses };
}

