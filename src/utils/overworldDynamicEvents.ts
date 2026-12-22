import {
  BIOMES,
  isCoordInSafeTown,
  type BiomeId,
  type MapTileCell,
} from '../data/worldData';
import type { Direction4 } from '../data/artSpecData';
import type {
  CombatInitiativeMode,
  RoamingEntity,
  ShrineBuffId,
} from '../types/game';
import { getTerrainTravelProfile } from './overworldLandmarksAndTerrain';
import { directionToVector } from './overworldMonsterAI';
import { rollVerifiedMobAtTile } from './spawnEngine';

export type DynamicEventArchetype =
  | 'ambush'
  | 'hazard'
  | 'cursed_shrine'
  | 'warband'
  | 'vanguard_rescue'
  | 'dilemma'
  | 'roaming_threat';

export type OverworldLiveEventKind =
  | 'ambush'
  | 'cursed_shrine'
  | 'warband'
  | 'vanguard_rescue';

export interface OverworldLiveEvent {
  id: string;
  kind: OverworldLiveEventKind;
  title: string;
  objectiveLabel: string;
  accentHex: string;
  wave: number;
  totalWaves: number;
  totalFoesInWave: number;
  entityIds: string[];
  biome: BiomeId;
  anchorPos: { x: number; y: number };
  shrineNodeId?: string;
  rewardGold: number;
  rewardSouls: number;
  rewardXp: number;
  shrineBuffId?: ShrineBuffId;
  shrineBuffDurationSec?: number;
  startedAtMs: number;
}

export type WorldHazardKind = 'tempest_squall' | 'volcanic_ashfall' | 'astral_surge' | 'mire_fog';

export interface ActiveOverworldHazard {
  id: string;
  kind: WorldHazardKind;
  name: string;
  shortTag: string;
  description: string;
  accentHex: string;
  startedAtMs: number;
  expiresAtMs: number;
  speedMult: number;
  visibilityDeltaTiles: number;
  combatDamageBonusPct: number;
  combatModifierLabel: string;
  /** Steps moved while inside the hazard; moving 10 steps can also escape it early */
  escapeStepsRequired: number;
  escapeStepsTaken: number;
}

export interface OverworldTelegraphBanner {
  id: string;
  archetype: DynamicEventArchetype;
  badge: string;
  title: string;
  subtitle: string;
  accentHex: string;
  createdAtMs: number;
  durationMs: number;
}

export interface DilemmaChoiceOption {
  id: string;
  label: string;
  riskRewardTag: string;
  tone: 'gold' | 'crimson' | 'emerald' | 'slate';
}

export interface ActiveOverworldDilemma {
  id: string;
  dilemmaKind:
    | 'wounded_wayfarer'
    | 'wandering_trickster'
    | 'cursed_shrine_pulse'
    | 'toll_collector'
    | 'ancient_relic_cache';
  title: string;
  badge: string;
  prompt: string;
  accentHex: string;
  biome: BiomeId;
  x: number;
  y: number;
  goldCost: number;
  options: DilemmaChoiceOption[];
}

export interface DilemmaResolutionOutcome {
  headline: string;
  detail: string;
  accentHex: string;
  goldDelta?: number;
  soulsDelta?: number;
  xpDelta?: number;
  hpDeltaPct?: number;
  resourceDeltaPct?: number;
  potionDrop?: 'health' | 'mana' | 'energy';
  shrineBuffId?: ShrineBuffId;
  shrineBuffDurationSec?: number;
  triggerCombatEntity?: RoamingEntity;
  combatInitiative?: CombatInitiativeMode;
}

export interface DynamicEventDirectorState {
  lastEventStep: number;
  lastEventAtMs: number;
  stepsSinceEvent: number;
  lastArchetype: DynamicEventArchetype | null;
}

export function createDynamicEventDirectorState(): DynamicEventDirectorState {
  return {
    lastEventStep: 0,
    lastEventAtMs: Date.now() - 18000,
    stepsSinceEvent: 0,
    lastArchetype: null,
  };
}

/** Balanced anti-spam cooldowns so events feel dramatic and memorable, never spammy. */
const MIN_STEPS_BETWEEN_EVENTS = 18;
const MIN_MS_BETWEEN_EVENTS = 30_000;

/**
 * Scales total ambush horde enemy count by tier so standard play regularly exceeds 6 foes
 * and Tier 10 ambushes can unleash up to 20 enemies in a single encounter.
 */
export function rollTierScaledHordeCount(effectiveTier: number, rng: () => number = Math.random): number {
  const t = Math.max(1, Math.min(10, Math.round(effectiveTier)));
  const ranges: Record<number, [number, number]> = {
    1: [2, 3],
    2: [3, 4],
    3: [4, 6],
    4: [5, 8],
    5: [7, 10],
    6: [8, 12],
    7: [10, 14],
    8: [12, 16],
    9: [14, 18],
    10: [16, 20],
  };
  const [minCount, maxCount] = ranges[t] ?? [16, 20];
  return minCount + Math.floor(rng() * (maxCount - minCount + 1));
}

export interface RollDynamicEventParams {
  director: DynamicEventDirectorState;
  mapGrid: MapTileCell[][];
  heroPos: { x: number; y: number };
  heroDir: Direction4;
  heroTier: number;
  heroLevel: number;
  heroGold: number;
  timeOfDay: 'day' | 'night';
  totalSteps: number;
  nowMs: number;
  hasActiveHazard: boolean;
  hasActiveLiveEvent?: boolean;
  hasNearbyChampion: boolean;
  isSafeZone: boolean;
  isTownMap: boolean;
  isModalOrCombatOpen: boolean;
  isMultiplayerGuest: boolean;
}

export type DynamicEventRollResult =
  | {
      kind: 'live_spawn_event';
      liveEvent: OverworldLiveEvent;
      spawnedEntities: RoamingEntity[];
      banner: OverworldTelegraphBanner;
    }
  | {
      kind: 'hazard';
      banner: OverworldTelegraphBanner;
      hazard: ActiveOverworldHazard;
    }
  | null;

const HAZARD_PRESETS: Record<
  WorldHazardKind,
  Omit<ActiveOverworldHazard, 'id' | 'startedAtMs' | 'expiresAtMs' | 'escapeStepsTaken'>
> = {
  tempest_squall: {
    kind: 'tempest_squall',
    name: 'Tempest Squall',
    shortTag: 'Storm',
    description: 'Driving rain & lightning gusts slow travel and supercharge elemental strikes.',
    accentHex: '#38BDF8',
    speedMult: 0.88,
    visibilityDeltaTiles: -1.4,
    combatDamageBonusPct: 14,
    combatModifierLabel: '+14% Storm Surge DMG',
    escapeStepsRequired: 12,
  },
  volcanic_ashfall: {
    kind: 'volcanic_ashfall',
    name: 'Ashfall Squall',
    shortTag: 'Ashfall',
    description: 'Smoldering cinders shroud sightlines and kindle burning ferocity in combat.',
    accentHex: '#F97316',
    speedMult: 0.9,
    visibilityDeltaTiles: -1.7,
    combatDamageBonusPct: 16,
    combatModifierLabel: '+16% Ember Fury DMG',
    escapeStepsRequired: 12,
  },
  astral_surge: {
    kind: 'astral_surge',
    name: 'Astral Surge',
    shortTag: 'Astral',
    description: 'Celestial ley-currents quicken your stride and amplify critical arcane power.',
    accentHex: '#C084FC',
    speedMult: 1.12,
    visibilityDeltaTiles: 0.6,
    combatDamageBonusPct: 15,
    combatModifierLabel: '+15% Astral Surge DMG',
    escapeStepsRequired: 14,
  },
  mire_fog: {
    kind: 'mire_fog',
    name: 'Creeping Mist',
    shortTag: 'Mist',
    description: 'Dense low-lying mist tightens visibility while sharpening ambush danger and loot luck.',
    accentHex: '#5EEAD4',
    speedMult: 0.87,
    visibilityDeltaTiles: -1.9,
    combatDamageBonusPct: 10,
    combatModifierLabel: '+10% Mist Strike DMG',
    escapeStepsRequired: 11,
  },
};

function pickBiomeHazardKind(biome: BiomeId, isOffRoad: boolean, timeOfDay: 'day' | 'night'): WorldHazardKind {
  if (biome === 'iceland' || biome === 'australia' || biome === 'mediterranean' || biome === 'africa') {
    return Math.random() < 0.6 ? 'volcanic_ashfall' : 'tempest_squall';
  }
  if (timeOfDay === 'night' && Math.random() < 0.45) {
    return 'astral_surge';
  }
  if (isOffRoad && Math.random() < 0.52) {
    return 'mire_fog';
  }
  const pool: WorldHazardKind[] = ['tempest_squall', 'astral_surge', 'mire_fog'];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function buildAmbushEncounterGroup(
  mapGrid: MapTileCell[][],
  heroPos: { x: number; y: number },
  heroTier: number,
  heroLevel: number,
  timeOfDay: 'day' | 'night',
  isRoad: boolean,
  forcedTotalCount?: number
): { entity: RoamingEntity; ambushAdds: RoamingEntity[]; totalCount: number; title: string; subtitle: string } {
  const rolled = rollVerifiedMobAtTile(
    mapGrid,
    heroPos.x,
    heroPos.y,
    heroTier,
    heroPos,
    Math.random,
    heroLevel,
    timeOfDay
  );
  const cell = mapGrid[heroPos.y]?.[heroPos.x];
  const biomeName = BIOMES[rolled.biome]?.countryLabel ?? 'Pangaea';
  const effectiveTier = Math.max(rolled.tier, heroTier);
  const totalCount = Math.max(
    1,
    Math.min(20, forcedTotalCount ?? rollTierScaledHordeCount(effectiveTier))
  );
  const batchId = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const packId = `dyn-ambush-pack-${batchId}`;

  const title =
    totalCount >= 7
      ? `Ambush! A Horde of ${totalCount} Surrounds You!`
      : isRoad
        ? 'Roadblock Ambush!'
        : timeOfDay === 'night'
          ? 'Midnight Encirclement!'
          : 'Wilderness Ambush!';
  const subtitle =
    totalCount >= 7
      ? `${rolled.name} leads ${totalCount - 1} ambushers across ${biomeName} — Hold the line (+35% Loot)!`
      : totalCount > 1
        ? `${rolled.name} and ${totalCount - 1} raiders strike from cover in ${biomeName} (+35% Loot)!`
        : `${rolled.name} erupts from cover in ${biomeName} — Ambushed (+35% Loot)!`;

  const entity: RoamingEntity = {
    id: `dyn-ambush-lead-${batchId}`,
    enemyId: rolled.enemyId,
    sprite: rolled.sprite,
    name: `${rolled.name} (Ambush)`,
    x: heroPos.x,
    y: heroPos.y,
    biome: rolled.biome,
    terrainTile: cell?.tile ?? rolled.terrainTile,
    tier: rolled.tier,
    level: Math.min(250, rolled.level + 1),
    isBoss: false,
    defeated: false,
    isAmbushSpawn: true,
    packId,
    bonusLootMult: 1.35,
    combatInitiative: 'ambushed',
    combatEngagementSource: 'enemy_rush',
    spawnTime: rolled.spawnTime,
  };

  const ambushAdds: RoamingEntity[] = [];
  for (let i = 1; i < totalCount; i++) {
    const addRoll = rollVerifiedMobAtTile(
      mapGrid,
      heroPos.x,
      heroPos.y,
      heroTier,
      heroPos,
      Math.random,
      heroLevel,
      timeOfDay
    );
    ambushAdds.push({
      id: `dyn-ambush-add-${batchId}-${i}`,
      enemyId: addRoll.enemyId,
      sprite: addRoll.sprite,
      name: addRoll.name,
      x: heroPos.x,
      y: heroPos.y,
      biome: addRoll.biome,
      terrainTile: cell?.tile ?? addRoll.terrainTile,
      tier: addRoll.tier,
      level: Math.max(1, Math.min(250, addRoll.level)),
      isBoss: false,
      defeated: false,
      isAmbushSpawn: true,
      packId,
      bonusLootMult: 1.25,
      combatInitiative: 'ambushed',
      combatEngagementSource: 'enemy_rush',
      spawnTime: addRoll.spawnTime,
    });
  }

  return { entity, ambushAdds, totalCount, title, subtitle };
}

function buildRoamingChampion(
  mapGrid: MapTileCell[][],
  heroPos: { x: number; y: number },
  heroDir: Direction4,
  heroTier: number,
  heroLevel: number,
  timeOfDay: 'day' | 'night'
): RoamingEntity | null {
  const rows = mapGrid.length;
  const cols = mapGrid[0]?.length ?? 0;
  const dirVec = directionToVector(heroDir);
  const heroBiome = mapGrid[heroPos.y]?.[heroPos.x]?.biome;

  // Try spawning 4-6 tiles ahead of hero's travel path so it visibly intercepts!
  let spawnCell: MapTileCell | null = null;
  const offsets: Array<[number, number]> = [
    [dirVec.x * 5, dirVec.y * 5],
    [dirVec.x * 5 + dirVec.y * 2, dirVec.y * 5 - dirVec.x * 2],
    [dirVec.x * 5 - dirVec.y * 2, dirVec.y * 5 + dirVec.x * 2],
    [dirVec.x * 4, dirVec.y * 4],
    [4, 2],
    [-4, 2],
    [2, -4],
    [-2, -4],
  ];

  for (const [ox, oy] of offsets) {
    const cx = heroPos.x + Math.round(ox);
    const cy = heroPos.y + Math.round(oy);
    if (cx < 1 || cy < 1 || cx >= cols - 1 || cy >= rows - 1) continue;
    const cell = mapGrid[cy]?.[cx];
    if (!cell || !cell.walkable || cell.tile === 'water' || cell.tile === 'town') continue;
    if (heroBiome && cell.biome !== heroBiome) continue;
    if (isCoordInSafeTown(cx, cy, cell.biome)) continue;
    spawnCell = cell;
    break;
  }

  if (!spawnCell) return null;

  const rolled = rollVerifiedMobAtTile(
    mapGrid,
    spawnCell.x,
    spawnCell.y,
    Math.min(10, heroTier + 1),
    heroPos,
    Math.random,
    heroLevel + 2,
    timeOfDay
  );

  return {
    id: `dyn-champ-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    enemyId: rolled.enemyId,
    sprite: rolled.sprite,
    name: `Champion ${rolled.name}`,
    x: spawnCell.x,
    y: spawnCell.y,
    biome: rolled.biome,
    terrainTile: spawnCell.tile,
    tier: Math.min(10, Math.max(rolled.tier, heroTier)),
    level: Math.min(250, Math.max(rolled.level, heroLevel + 3)),
    isBoss: false,
    defeated: false,
    isRoamingChampion: true,
    bonusLootMult: 1.75,
    aiStance: 'prowl',
    bobSpeed: 1.15,
    bobPhase: Math.random() * Math.PI * 2,
    emergedAtMs: Date.now(),
    spawnTime: rolled.spawnTime,
  };
}

function buildDilemma(
  biome: BiomeId,
  x: number,
  y: number,
  heroTier: number,
  heroGold: number,
  isRoad: boolean,
  isOffRoadRich: boolean
): ActiveOverworldDilemma {
  const goldCost = Math.max(25, Math.min(Math.max(40, Math.floor(heroGold * 0.12)), 35 + heroTier * 45));
  const pool: ActiveOverworldDilemma['dilemmaKind'][] = isRoad
    ? ['toll_collector', 'wounded_wayfarer', 'wandering_trickster']
    : isOffRoadRich
      ? ['ancient_relic_cache', 'cursed_shrine_pulse', 'wandering_trickster']
      : ['wounded_wayfarer', 'wandering_trickster', 'cursed_shrine_pulse', 'toll_collector'];
  const kind = pool[Math.floor(Math.random() * pool.length)];
  const id = `dyn-dilemma-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

  switch (kind) {
    case 'wounded_wayfarer':
      return {
        id,
        dilemmaKind: kind,
        badge: 'FORCED ENCOUNTER',
        title: 'Wounded Wayfarer',
        prompt: 'A battered scout collapses across your path clutching a sealed pouch of souls.',
        accentHex: '#4ADE80',
        biome,
        x,
        y,
        goldCost,
        options: [
          {
            id: 'tend',
            label: 'Bind Their Wounds',
            riskRewardTag: '-12% HP · High Souls + Shrine Boon',
            tone: 'emerald',
          },
          {
            id: 'supply',
            label: `Share Supplies (${goldCost}g)`,
            riskRewardTag: 'Safe · XP + Wayfarer Speed',
            tone: 'gold',
          },
          {
            id: 'leave',
            label: 'Press On Alone',
            riskRewardTag: 'No Cost · Depart',
            tone: 'slate',
          },
        ],
      };

    case 'wandering_trickster':
      return {
        id,
        dilemmaKind: kind,
        badge: 'STRANGE ENCOUNTER',
        title: 'Wandering Trickster',
        prompt: 'A masked peddler steps from the shadows, flipping an ancient bronze die.',
        accentHex: '#C084FC',
        biome,
        x,
        y,
        goldCost,
        options: [
          {
            id: 'wager',
            label: `Take the Wager (${goldCost}g)`,
            riskRewardTag: 'High Risk · 2.5× Gold & Potion or Curse',
            tone: 'gold',
          },
          {
            id: 'challenge',
            label: 'Call Out the Ruse',
            riskRewardTag: 'First-Strike Duel · Bonus Loot',
            tone: 'crimson',
          },
          {
            id: 'decline',
            label: 'Step Past Warped Mist',
            riskRewardTag: 'Safe · Small Insight XP',
            tone: 'slate',
          },
        ],
      };

    case 'cursed_shrine_pulse':
      return {
        id,
        dilemmaKind: kind,
        badge: 'MYSTICAL ANOMALY',
        title: 'Cursed Shrine Pulse',
        prompt: 'A cracked obelisk snaps alive with violet pressure, locking the ground beneath your boots.',
        accentHex: '#38BDF8',
        biome,
        x,
        y,
        goldCost,
        options: [
          {
            id: 'channel',
            label: 'Absorb the Pulse',
            riskRewardTag: '-14% HP · Aegis Ward (120s) + Souls',
            tone: 'gold',
          },
          {
            id: 'shatter',
            label: 'Shatter the Seal',
            riskRewardTag: 'Guardian Battle · Rich Souls & Gold',
            tone: 'crimson',
          },
          {
            id: 'resist',
            label: 'Brace & Break Free',
            riskRewardTag: '-10% Resource · Clean Escape',
            tone: 'slate',
          },
        ],
      };

    case 'toll_collector':
      return {
        id,
        dilemmaKind: kind,
        badge: 'ROADBLOCK',
        title: 'Armed Toll Collector',
        prompt: 'Steel-clad roadwardens lower a spiked barrier and demand passage coin.',
        accentHex: '#F59E0B',
        biome,
        x,
        y,
        goldCost,
        options: [
          {
            id: 'pay',
            label: `Pay Passage (${goldCost}g)`,
            riskRewardTag: 'Safe · +15% Road Speed Boon',
            tone: 'gold',
          },
          {
            id: 'fight',
            label: 'Break the Barricade',
            riskRewardTag: 'Combat · 1.5× Bounty Gold',
            tone: 'crimson',
          },
          {
            id: 'intimidate',
            label: 'Stand Your Ground',
            riskRewardTag: 'Tier Check · Free Loot or Fight',
            tone: 'emerald',
          },
        ],
      };

    case 'ancient_relic_cache':
    default:
      return {
        id,
        dilemmaKind: 'ancient_relic_cache',
        badge: 'OFF-ROAD DISCOVERY',
        title: 'Warded Relic Cache',
        prompt: 'Roots part beneath your boots, exposing an iron-bound reliquary humming with ward-runes.',
        accentHex: '#FBBF24',
        biome,
        x,
        y,
        goldCost,
        options: [
          {
            id: 'pry',
            label: 'Pry the Runic Lock',
            riskRewardTag: 'Risk Recoil · Major Gold + Potion',
            tone: 'gold',
          },
          {
            id: 'trigger_guard',
            label: 'Break the Ward & Fight',
            riskRewardTag: 'First Strike · Elite Spoils',
            tone: 'crimson',
          },
          {
            id: 'skim',
            label: 'Take Loose Coins Only',
            riskRewardTag: 'Safe · Modest Gold & Souls',
            tone: 'slate',
          },
        ],
      };
  }
}

/**
 * Resolves a player's choice inside a Forced Dilemma encounter immediately.
 */
export function resolveOverworldDilemmaChoice(
  dilemma: ActiveOverworldDilemma,
  choiceId: string,
  mapGrid: MapTileCell[][],
  heroTier: number,
  heroLevel: number,
  heroGold: number,
  timeOfDay: 'day' | 'night'
): DilemmaResolutionOutcome {
  const t = Math.max(1, heroTier);
  const lvl = Math.max(1, heroLevel);
  const baseGold = Math.round(45 + t * 48 + lvl * 2.4);
  const baseSouls = Math.round(12 + t * 8);
  const baseXp = Math.round(32 + lvl * 4.2);

  const spawnDilemmaFoe = (
    suffix: string,
    initiative: CombatInitiativeMode,
    lootMult: number
  ): RoamingEntity => {
    const rolled = rollVerifiedMobAtTile(
      mapGrid,
      dilemma.x,
      dilemma.y,
      heroTier,
      { x: dilemma.x, y: dilemma.y },
      Math.random,
      heroLevel,
      timeOfDay
    );
    return {
      id: `dyn-dilemma-foe-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      enemyId: rolled.enemyId,
      sprite: rolled.sprite,
      name: `${rolled.name} (${suffix})`,
      x: dilemma.x,
      y: dilemma.y,
      biome: rolled.biome,
      terrainTile: rolled.terrainTile,
      tier: rolled.tier,
      level: rolled.level,
      isBoss: false,
      defeated: false,
      bonusLootMult: lootMult,
      combatInitiative: initiative,
      spawnTime: rolled.spawnTime,
    };
  };

  switch (dilemma.dilemmaKind) {
    case 'wounded_wayfarer':
      if (choiceId === 'tend') {
        return {
          headline: 'Wayfarer Saved',
          detail: `Grateful for your aid, they gift +${Math.round(baseSouls * 1.4)} Souls, +${baseXp} XP & Ancient Insight (120s).`,
          accentHex: '#4ADE80',
          hpDeltaPct: -12,
          soulsDelta: Math.round(baseSouls * 1.4),
          xpDelta: baseXp,
          shrineBuffId: 'ancients',
          shrineBuffDurationSec: 120,
        };
      }
      if (choiceId === 'supply') {
        const spent = Math.min(heroGold, dilemma.goldCost);
        return {
          headline: 'Supplies Shared',
          detail: `Spent ${spent}g · Gained +${baseXp} XP & Wayfarer Stride (120s).`,
          accentHex: '#FBBF24',
          goldDelta: -spent,
          xpDelta: baseXp,
          shrineBuffId: 'wayfarer',
          shrineBuffDurationSec: 120,
        };
      }
      return {
        headline: 'Journey Continues',
        detail: 'You leave the crossroads behind without slowing your march.',
        accentHex: '#94A3B8',
      };

    case 'wandering_trickster':
      if (choiceId === 'wager') {
        const spent = Math.min(heroGold, dilemma.goldCost);
        if (Math.random() < 0.56) {
          const winnings = Math.round(spent * 2.5 + baseGold * 0.6);
          return {
            headline: 'Fortune Favors You!',
            detail: `The bronze die lands gold-up! Won +${winnings} Gold & 1 Health Potion.`,
            accentHex: '#FBBF24',
            goldDelta: winnings - spent,
            potionDrop: 'health',
          };
        }
        return {
          headline: 'Loaded Die!',
          detail: `The trickster vanishes in purple smoke — lost ${spent}g & 10% Resource, but learned +${Math.round(baseXp * 0.7)} XP.`,
          accentHex: '#C084FC',
          goldDelta: -spent,
          resourceDeltaPct: -10,
          xpDelta: Math.round(baseXp * 0.7),
        };
      }
      if (choiceId === 'challenge') {
        return {
          headline: 'Ruse Exposed — First Strike!',
          detail: 'You strike before the trickster’s bodyguard can draw steel!',
          accentHex: '#F87171',
          triggerCombatEntity: spawnDilemmaFoe('Trickster Guard', 'first_strike', 1.45),
          combatInitiative: 'first_strike',
        };
      }
      return {
        headline: 'Sharp Instincts',
        detail: `You sidestep the trickster’s parlor game (+${Math.round(baseXp * 0.45)} XP).`,
        accentHex: '#94A3B8',
        xpDelta: Math.round(baseXp * 0.45),
      };

    case 'cursed_shrine_pulse':
      if (choiceId === 'channel') {
        return {
          headline: 'Pulse Absorbed',
          detail: `Endured -14% HP recoil · Claimed Aegis Ward (120s) & +${baseSouls} Souls.`,
          accentHex: '#38BDF8',
          hpDeltaPct: -14,
          soulsDelta: baseSouls,
          shrineBuffId: 'astral_aegis',
          shrineBuffDurationSec: 120,
        };
      }
      if (choiceId === 'shatter') {
        return {
          headline: 'Seal Shattered!',
          detail: 'A bound shrine sentinel manifests — defeat it for heightened spoils!',
          accentHex: '#F87171',
          triggerCombatEntity: spawnDilemmaFoe('Shrine Sentinel', 'neutral', 1.6),
          combatInitiative: 'neutral',
        };
      }
      return {
        headline: 'Shrine Resisted',
        detail: 'You brace against the pressure (-10% Resource) and move clear.',
        accentHex: '#94A3B8',
        resourceDeltaPct: -10,
      };

    case 'toll_collector':
      if (choiceId === 'pay') {
        const spent = Math.min(heroGold, dilemma.goldCost);
        return {
          headline: 'Clear Passage',
          detail: `Paid ${spent}g toll · Roadwardens grant Wayfarer Stride (105s).`,
          accentHex: '#F59E0B',
          goldDelta: -spent,
          shrineBuffId: 'wayfarer',
          shrineBuffDurationSec: 105,
        };
      }
      if (choiceId === 'intimidate') {
        const biomeMinTier = BIOMES[dilemma.biome]?.minTier ?? 1;
        if (heroTier >= biomeMinTier + 1 || Math.random() < 0.48) {
          return {
            headline: 'Barricade Yielded!',
            detail: `The toll collectors back down and drop +${Math.round(baseGold * 0.75)} Gold!`,
            accentHex: '#4ADE80',
            goldDelta: Math.round(baseGold * 0.75),
            xpDelta: Math.round(baseXp * 0.65),
          };
        }
        return {
          headline: 'Toll Warden Attacks!',
          detail: 'They refuse to budge and raise blades — prepare for combat!',
          accentHex: '#F87171',
          triggerCombatEntity: spawnDilemmaFoe('Toll Enforcer', 'neutral', 1.5),
          combatInitiative: 'neutral',
        };
      }
      return {
        headline: 'Barricade Breached!',
        detail: 'You charge the roadblock — +50% Bounty Gold on victory!',
        accentHex: '#F87171',
        triggerCombatEntity: spawnDilemmaFoe('Roadblock Captain', 'neutral', 1.5),
        combatInitiative: 'neutral',
      };

    case 'ancient_relic_cache':
    default:
      if (choiceId === 'pry') {
        if (Math.random() < 0.65) {
          return {
            headline: 'Relic Cache Opened!',
            detail: `Claimed +${Math.round(baseGold * 1.35)} Gold, +${baseSouls} Souls & 1 Mana Potion!`,
            accentHex: '#FBBF24',
            goldDelta: Math.round(baseGold * 1.35),
            soulsDelta: baseSouls,
            potionDrop: 'mana',
          };
        }
        return {
          headline: 'Ward Snapped!',
          detail: `Took -12% HP shock, still salvaged +${baseGold} Gold & +${Math.round(baseSouls * 0.8)} Souls.`,
          accentHex: '#F97316',
          hpDeltaPct: -12,
          goldDelta: baseGold,
          soulsDelta: Math.round(baseSouls * 0.8),
        };
      }
      if (choiceId === 'trigger_guard') {
        return {
          headline: 'Ward Broken — First Strike!',
          detail: 'You ambush the cache’s guardian before it finishes forming!',
          accentHex: '#F87171',
          triggerCombatEntity: spawnDilemmaFoe('Relic Guardian', 'first_strike', 1.65),
          combatInitiative: 'first_strike',
        };
      }
      return {
        headline: 'Modest Salvage',
        detail: `Pocketed +${Math.round(baseGold * 0.55)} Gold & +${Math.round(baseSouls * 0.5)} Souls safely.`,
        accentHex: '#94A3B8',
        goldDelta: Math.round(baseGold * 0.55),
        soulsDelta: Math.round(baseSouls * 0.5),
      };
  }
}

function collectNearbyWalkableTiles(
  mapGrid: MapTileCell[][],
  centerPos: { x: number; y: number },
  count: number,
  minRadius = 2.6,
  maxRadius = 6.5,
  restrictBiome?: BiomeId
): Array<{ x: number; y: number }> {
  const rows = mapGrid.length;
  const cols = mapGrid[0]?.length ?? 0;
  const candidates: Array<{ x: number; y: number; score: number }> = [];
  const rCeil = Math.ceil(maxRadius);

  for (let dy = -rCeil; dy <= rCeil; dy++) {
    for (let dx = -rCeil; dx <= rCeil; dx++) {
      const dist = Math.hypot(dx, dy);
      if (dist < minRadius || dist > maxRadius) continue;
      const cx = centerPos.x + dx;
      const cy = centerPos.y + dy;
      if (cx < 1 || cy < 1 || cx >= cols - 1 || cy >= rows - 1) continue;
      const cell = mapGrid[cy]?.[cx];
      if (!cell || !cell.walkable || cell.obstacle) continue;
      if (
        cell.tile === 'water' ||
        cell.tile === 'town' ||
        cell.tile === 'port' ||
        cell.tile === 'portal' ||
        cell.tile === 'building'
      ) {
        continue;
      }
      if (restrictBiome && cell.biome !== restrictBiome) continue;
      if (isCoordInSafeTown(cx, cy, cell.biome)) continue;
      candidates.push({
        x: cx,
        y: cy,
        score: Math.abs(dist - (minRadius + maxRadius) * 0.48) + Math.random() * 1.8,
      });
    }
  }

  candidates.sort((a, b) => a.score - b.score);
  const picked: Array<{ x: number; y: number }> = [];
  const used = new Set<string>();
  for (const cand of candidates) {
    if (picked.length >= count) break;
    const key = `${cand.x},${cand.y}`;
    if (used.has(key)) continue;
    used.add(key);
    picked.push({ x: cand.x, y: cand.y });
  }
  return picked;
}

/**
 * Generates physical overworld monsters for a wave of a live event (Ambush, Cursed Shrine 3-Wave,
 * Warband Patrol, or Vanguard Rescue), scattered organically around `anchorPos`.
 */
export function buildLiveEventWaveEntities(params: {
  eventId: string;
  kind: OverworldLiveEventKind;
  wave: number;
  count: number;
  mapGrid: MapTileCell[][];
  anchorPos: { x: number; y: number };
  heroTier: number;
  heroLevel: number;
  timeOfDay: 'day' | 'night';
  nowMs: number;
  minRadius?: number;
  maxRadius?: number;
}): RoamingEntity[] {
  const {
    eventId,
    kind,
    wave,
    count,
    mapGrid,
    anchorPos,
    heroTier,
    heroLevel,
    timeOfDay,
    nowMs,
    minRadius = 2.6,
    maxRadius = 6.2,
  } = params;
  const anchorBiome = mapGrid[anchorPos.y]?.[anchorPos.x]?.biome;
  const tiles = collectNearbyWalkableTiles(
    mapGrid,
    anchorPos,
    count,
    minRadius,
    maxRadius,
    anchorBiome
  );
  if (tiles.length === 0) return [];

  const packId = `live-event-${eventId}-w${wave}`;
  const isPatrolWarband = kind === 'warband';
  const result: RoamingEntity[] = [];

  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    const isLeader =
      i === 0 && (kind === 'warband' || kind === 'ambush' || (kind === 'cursed_shrine' && wave >= 2) || kind === 'vanguard_rescue');
    const rolled = rollVerifiedMobAtTile(
      mapGrid,
      t.x,
      t.y,
      isLeader ? Math.min(10, heroTier + 1) : heroTier,
      anchorPos,
      Math.random,
      isLeader ? heroLevel + 2 : heroLevel,
      timeOfDay
    );
    const cell = mapGrid[t.y]?.[t.x];
    const prefix =
      kind === 'cursed_shrine' && isLeader
        ? `Shrine Warden`
        : kind === 'warband' && isLeader
          ? `Warband Captain`
          : kind === 'ambush' && isLeader
            ? `Ambush Alpha`
            : kind === 'vanguard_rescue' && isLeader
              ? `Raider Chief`
              : null;

    result.push({
      id: `live-ev-${eventId}-w${wave}-m${i}-${Math.random().toString(36).slice(2, 5)}`,
      enemyId: rolled.enemyId,
      sprite: rolled.sprite,
      name: prefix ? `${prefix} (${rolled.name})` : rolled.name,
      x: t.x,
      y: t.y,
      biome: rolled.biome,
      terrainTile: cell?.tile ?? rolled.terrainTile,
      tier: isLeader ? Math.min(10, Math.max(rolled.tier, heroTier)) : rolled.tier,
      level: isLeader ? Math.min(250, Math.max(rolled.level + 1, heroLevel + 2)) : Math.max(1, Math.min(250, rolled.level)),
      isBoss: false,
      isRoamingChampion: isLeader,
      isWorldEvent: true,
      isAmbushSpawn: !isPatrolWarband,
      worldEventId: eventId,
      packId,
      aiStance: isPatrolWarband ? 'patrol' : 'prowl',
      bobSpeed: 0.96 + Math.random() * 0.25,
      bobPhase: Math.random() * Math.PI * 2,
      jitterX: Number(((Math.random() - 0.5) * 0.2).toFixed(3)),
      jitterY: Number(((Math.random() - 0.5) * 0.18).toFixed(3)),
      emergedAtMs: nowMs,
      defeated: false,
      bonusLootMult: kind === 'cursed_shrine' ? 1.55 : kind === 'warband' ? 1.6 : 1.35,
      spawnTime: rolled.spawnTime,
    });
  }

  return result;
}

export function buildOverworldLiveEvent(params: {
  kind: OverworldLiveEventKind;
  mapGrid: MapTileCell[][];
  heroPos: { x: number; y: number };
  heroDir: Direction4;
  heroTier: number;
  heroLevel: number;
  timeOfDay: 'day' | 'night';
  nowMs: number;
  shrineNodeId?: string;
}): { liveEvent: OverworldLiveEvent; spawnedEntities: RoamingEntity[]; banner: OverworldTelegraphBanner } | null {
  const { kind, mapGrid, heroPos, heroDir, heroTier, heroLevel, timeOfDay, nowMs, shrineNodeId } = params;
  const eventId = `${kind}-${nowMs}-${Math.random().toString(36).slice(2, 5)}`;
  const cell = mapGrid[heroPos.y]?.[heroPos.x];
  const biome = cell?.biome ?? 'uk';
  const dirVec = directionToVector(heroDir);
  const cols = mapGrid[0]?.length ?? 0;
  const rows = mapGrid.length;

  let anchorPos = { ...heroPos };
  if (kind === 'warband' || kind === 'vanguard_rescue') {
    const candX = Math.max(2, Math.min(cols - 3, heroPos.x + dirVec.x * 5));
    const candY = Math.max(2, Math.min(rows - 3, heroPos.y + dirVec.y * 5));
    if (mapGrid[candY]?.[candX]?.walkable && !mapGrid[candY]?.[candX]?.obstacle) {
      anchorPos = { x: candX, y: candY };
    }
  }

  const tierScale = Math.max(1, heroTier);
  const rewardGold = Math.round((85 + tierScale * 95 + heroLevel * 6) * (kind === 'cursed_shrine' ? 1.65 : 1.15));
  const rewardSouls = Math.round(14 + tierScale * 10);
  const rewardXp = Math.round(110 + heroLevel * 22);

  if (kind === 'ambush') {
    const mobCount = Math.min(8, Math.max(5, 4 + Math.floor(tierScale / 2)));
    const spawned = buildLiveEventWaveEntities({
      eventId,
      kind,
      wave: 1,
      count: mobCount,
      mapGrid,
      anchorPos: heroPos,
      heroTier,
      heroLevel,
      timeOfDay,
      nowMs,
      minRadius: 2.5,
      maxRadius: 5.6,
    });
    if (spawned.length === 0) return null;
    const liveEvent: OverworldLiveEvent = {
      id: eventId,
      kind,
      title: 'EVENT: AMBUSH!',
      objectiveLabel: 'DEFEAT THE SWARM',
      accentHex: '#EF4444',
      wave: 1,
      totalWaves: 1,
      totalFoesInWave: spawned.length,
      entityIds: spawned.map((e) => e.id),
      biome,
      anchorPos,
      rewardGold,
      rewardSouls,
      rewardXp,
      startedAtMs: nowMs,
    };
    return {
      liveEvent,
      spawnedEntities: spawned,
      banner: {
        id: `banner-${nowMs}`,
        archetype: 'ambush',
        badge: 'LIVE OVERWORLD AMBUSH',
        title: `Ambush! ${spawned.length} Raiders Emerge!`,
        subtitle: 'Foes surge from cover around you — engage and purge the swarm in real time!',
        accentHex: '#EF4444',
        createdAtMs: nowMs,
        durationMs: 2600,
      },
    };
  }

  if (kind === 'cursed_shrine') {
    const mobCount = Math.min(6, Math.max(4, 3 + Math.floor(tierScale / 3)));
    const spawned = buildLiveEventWaveEntities({
      eventId,
      kind,
      wave: 1,
      count: mobCount,
      mapGrid,
      anchorPos,
      heroTier,
      heroLevel,
      timeOfDay,
      nowMs,
      minRadius: 2.5,
      maxRadius: 6.0,
    });
    if (spawned.length === 0) return null;
    const liveEvent: OverworldLiveEvent = {
      id: eventId,
      kind,
      title: 'CURSED SHRINE',
      objectiveLabel: 'PURGE THE WAVES',
      accentHex: '#38BDF8',
      wave: 1,
      totalWaves: 3,
      totalFoesInWave: spawned.length,
      entityIds: spawned.map((e) => e.id),
      biome,
      anchorPos,
      shrineNodeId,
      rewardGold: Math.round(rewardGold * 1.35),
      rewardSouls: Math.round(rewardSouls * 1.6),
      rewardXp: Math.round(rewardXp * 1.45),
      shrineBuffId: 'astral_aegis',
      shrineBuffDurationSec: 120,
      startedAtMs: nowMs,
    };
    return {
      liveEvent,
      spawnedEntities: spawned,
      banner: {
        id: `banner-${nowMs}`,
        archetype: 'cursed_shrine',
        badge: 'CURSED MONOLITH · WAVE 1/3',
        title: 'The Shrine Awakens Hostile Guardians!',
        subtitle: 'Survive 3 escalating waves in the overworld to claim the Shrine Blessing & Spoils!',
        accentHex: '#38BDF8',
        createdAtMs: nowMs,
        durationMs: 2800,
      },
    };
  }

  if (kind === 'warband') {
    const mobCount = 5;
    const spawned = buildLiveEventWaveEntities({
      eventId,
      kind,
      wave: 1,
      count: mobCount,
      mapGrid,
      anchorPos,
      heroTier,
      heroLevel,
      timeOfDay,
      nowMs,
      minRadius: 1.0,
      maxRadius: 3.6,
    });
    if (spawned.length === 0) return null;
    const liveEvent: OverworldLiveEvent = {
      id: eventId,
      kind,
      title: 'WARBAND PATROL',
      objectiveLabel: 'ROUT THE WARBAND',
      accentHex: '#F59E0B',
      wave: 1,
      totalWaves: 1,
      totalFoesInWave: spawned.length,
      entityIds: spawned.map((e) => e.id),
      biome,
      anchorPos,
      rewardGold,
      rewardSouls,
      rewardXp,
      startedAtMs: nowMs,
    };
    return {
      liveEvent,
      spawnedEntities: spawned,
      banner: {
        id: `banner-${nowMs}`,
        archetype: 'warband',
        badge: 'ROVING WARBAND',
        title: `A Warband of ${spawned.length} Prowls Ahead!`,
        subtitle: 'An Elite Captain leads raiders along this path — crush them for bonus bounty!',
        accentHex: '#F59E0B',
        createdAtMs: nowMs,
        durationMs: 2600,
      },
    };
  }

  // 'vanguard_rescue'
  const mobCount = Math.min(7, Math.max(5, 4 + Math.floor(tierScale / 3)));
  const spawned = buildLiveEventWaveEntities({
    eventId,
    kind: 'vanguard_rescue',
    wave: 1,
    count: mobCount,
    mapGrid,
    anchorPos,
    heroTier,
    heroLevel,
    timeOfDay,
    nowMs,
    minRadius: 1.4,
    maxRadius: 4.2,
  });
  if (spawned.length === 0) return null;
  const liveEvent: OverworldLiveEvent = {
    id: eventId,
    kind: 'vanguard_rescue',
    title: 'VANGUARD RESCUE',
    objectiveLabel: 'SAVE THE WAYFARER',
    accentHex: '#34D399',
    wave: 1,
    totalWaves: 1,
    totalFoesInWave: spawned.length,
    entityIds: spawned.map((e) => e.id),
    biome,
    anchorPos,
    rewardGold: Math.round(rewardGold * 0.9),
    rewardSouls: Math.round(rewardSouls * 1.4),
    rewardXp: Math.round(rewardXp * 1.25),
    shrineBuffId: 'wayfarer',
    shrineBuffDurationSec: 120,
    startedAtMs: nowMs,
  };
  return {
    liveEvent,
    spawnedEntities: spawned,
    banner: {
      id: `banner-${nowMs}`,
      archetype: 'vanguard_rescue',
      badge: 'OVERWORLD RESCUE',
      title: 'A Wayfarer Is Besieged Ahead!',
      subtitle: `Slay all ${spawned.length} encircling monsters to rescue them and claim Souls + Wayfarer Boon!`,
      accentHex: '#34D399',
      createdAtMs: nowMs,
      durationMs: 2800,
    },
  };
}

/**
 * Evaluates on each overworld step whether a live dynamic overworld event triggers.
 * Eliminates blocking text-only popups: every event spawns physically in the live overworld canvas.
 */
export function evaluateStepDynamicEvent(params: RollDynamicEventParams): DynamicEventRollResult {
  const {
    director,
    mapGrid,
    heroPos,
    heroDir,
    heroTier,
    heroLevel,
    timeOfDay,
    totalSteps,
    nowMs,
    hasActiveHazard,
    hasActiveLiveEvent,
    hasNearbyChampion,
    isSafeZone,
    isTownMap,
    isModalOrCombatOpen,
    isMultiplayerGuest,
  } = params;

  if (isTownMap || isSafeZone || isModalOrCombatOpen || isMultiplayerGuest) {
    return null;
  }

  director.stepsSinceEvent += 1;

  // Cooldown gate: never fire back-to-back or stack two live overworld events
  if (
    hasActiveLiveEvent ||
    director.stepsSinceEvent < MIN_STEPS_BETWEEN_EVENTS ||
    nowMs - director.lastEventAtMs < MIN_MS_BETWEEN_EVENTS
  ) {
    return null;
  }

  const cell = mapGrid[heroPos.y]?.[heroPos.x];
  if (!cell || !cell.walkable || cell.tile === 'water' || cell.tile === 'town') {
    return null;
  }

  const terrain = getTerrainTravelProfile(cell);
  const stepsPastMin = director.stepsSinceEvent - MIN_STEPS_BETWEEN_EVENTS;

  const baseChance = (0.048 + Math.min(0.11, stepsPastMin * 0.0055)) * terrain.rareEventMult;
  if (Math.random() > baseChance) {
    return null;
  }

  const rawWeighted: Array<{ type: DynamicEventArchetype; weight: number }> = [
    { type: 'ambush', weight: terrain.isOffRoadRich ? 34 : 28 },
    { type: 'cursed_shrine', weight: 24 },
    { type: 'warband', weight: hasNearbyChampion ? 12 : terrain.kind === 'road' ? 30 : 22 },
    { type: 'vanguard_rescue', weight: terrain.kind === 'road' ? 28 : 22 },
    { type: 'hazard', weight: hasActiveHazard ? 0 : 16 },
  ];
  const weighted = rawWeighted.filter((item) => item.weight > 0);

  const filtered =
    weighted.length > 1 && director.lastArchetype
      ? weighted.filter((w) => w.type !== director.lastArchetype)
      : weighted;
  const totalWeight = filtered.reduce((acc, w) => acc + w.weight, 0);
  let r = Math.random() * totalWeight;
  let picked: DynamicEventArchetype = filtered[0]?.type ?? 'ambush';
  for (const item of filtered) {
    r -= item.weight;
    if (r <= 0) {
      picked = item.type;
      break;
    }
  }

  director.lastEventStep = totalSteps;
  director.lastEventAtMs = nowMs;
  director.stepsSinceEvent = 0;
  director.lastArchetype = picked;

  if (picked === 'hazard') {
    const hKind = pickBiomeHazardKind(cell.biome, terrain.isOffRoadRich, timeOfDay);
    const preset = HAZARD_PRESETS[hKind];
    const durationMs = hKind === 'astral_surge' ? 30_000 : 26_000;
    const hazard: ActiveOverworldHazard = {
      ...preset,
      id: `hazard-${nowMs}`,
      startedAtMs: nowMs,
      expiresAtMs: nowMs + durationMs,
      escapeStepsTaken: 0,
    };
    return {
      kind: 'hazard',
      hazard,
      banner: {
        id: `banner-${nowMs}`,
        archetype: 'hazard',
        badge: 'WORLD HAZARD',
        title: hazard.name,
        subtitle: `${hazard.description} (${hazard.combatModifierLabel})`,
        accentHex: hazard.accentHex,
        createdAtMs: nowMs,
        durationMs: 2800,
      },
    };
  }

  const liveKind: OverworldLiveEventKind =
    picked === 'cursed_shrine' || picked === 'warband' || picked === 'vanguard_rescue'
      ? picked
      : 'ambush';

  const built = buildOverworldLiveEvent({
    kind: liveKind,
    mapGrid,
    heroPos,
    heroDir,
    heroTier,
    heroLevel,
    timeOfDay,
    nowMs,
  });

  if (!built) return null;

  return {
    kind: 'live_spawn_event',
    liveEvent: built.liveEvent,
    spawnedEntities: built.spawnedEntities,
    banner: built.banner,
  };
}

/**
 * Lightweight canvas overlay for active Dynamic World Hazards (Tempest Squall, Ashfall,
 * Astral Surge, Creeping Mist) rendered above the overworld and cleanly beneath unexplored fog.
 */
export function renderDynamicHazardOverlay(
  ctx: CanvasRenderingContext2D,
  hazard: ActiveOverworldHazard | null | undefined,
  viewW: number,
  viewH: number,
  nowMs: number,
  reducedMotion: boolean
): void {
  if (!hazard || nowMs >= hazard.expiresAtMs) return;

  const t = reducedMotion ? 0 : nowMs / 1000;
  ctx.save();

  if (hazard.kind === 'tempest_squall') {
    ctx.fillStyle = reducedMotion ? 'rgba(14, 30, 56, 0.16)' : 'rgba(14, 30, 56, 0.2)';
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.strokeStyle = reducedMotion ? 'rgba(125, 211, 252, 0.18)' : 'rgba(125, 211, 252, 0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    const streaks = reducedMotion ? 14 : 24;
    for (let i = 0; i < streaks; i++) {
      const sx = ((i * 97 + t * 240) % (viewW + 60)) - 30;
      const sy = ((i * 61 + t * 440) % (viewH + 60)) - 30;
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 8, sy + 18);
    }
    ctx.stroke();
  } else if (hazard.kind === 'volcanic_ashfall') {
    ctx.fillStyle = 'rgba(42, 16, 8, 0.18)';
    ctx.fillRect(0, 0, viewW, viewH);
    const count = reducedMotion ? 14 : 24;
    for (let i = 0; i < count; i++) {
      const sx = ((i * 83 + t * 48 + Math.sin(t * 1.4 + i) * 14) % viewW + viewW) % viewW;
      const sy = ((i * 59 + t * 76) % viewH + viewH) % viewH;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(251, 146, 60, 0.55)' : 'rgba(203, 213, 225, 0.38)';
      ctx.fillRect(Math.round(sx), Math.round(sy), i % 3 === 0 ? 2.5 : 2, 2);
    }
  } else if (hazard.kind === 'astral_surge') {
    const pulse = reducedMotion ? 0.1 : 0.08 + 0.03 * Math.sin(t * 1.4);
    ctx.fillStyle = `rgba(139, 92, 246, ${pulse.toFixed(3)})`;
    ctx.fillRect(0, 0, viewW, viewH);
    const count = reducedMotion ? 10 : 18;
    for (let i = 0; i < count; i++) {
      const sx = ((i * 113 + Math.cos(t * 0.8 + i) * 20) % viewW + viewW) % viewW;
      const sy = ((i * 71 - t * 38) % viewH + viewH) % viewH;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(216, 180, 254, 0.6)' : 'rgba(103, 232, 249, 0.55)';
      ctx.fillRect(Math.round(sx), Math.round(sy), 2, 2);
    }
  } else if (hazard.kind === 'mire_fog') {
    const mistGrad = ctx.createRadialGradient(
      viewW * 0.5,
      viewH * 0.5,
      Math.min(viewW, viewH) * 0.16,
      viewW * 0.5,
      viewH * 0.5,
      Math.max(viewW, viewH) * 0.68
    );
    mistGrad.addColorStop(0, 'rgba(15, 34, 34, 0.04)');
    mistGrad.addColorStop(1, 'rgba(15, 42, 40, 0.42)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  ctx.restore();
}
