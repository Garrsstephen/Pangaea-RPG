import { CSSProperties, useEffect, useMemo, useState } from 'react';
import { BiomeId, TileType } from '../data/worldData';
import { CombatWeatherId, WeatherDefinition } from '../data/combatData';
import {
  getHdEnvDataUrl,
  HdEnvPropKey,
  subscribeHdEnvLoad,
} from '../utils/sprites/hdEnvironmentSprites';
import type { VfxQuality } from '../utils/performanceSettings';

interface CombatArenaDynamicBackdropProps {
  biome: BiomeId;
  weather: WeatherDefinition;
  terrainTile?: TileType;
  isRaid?: boolean;
  isHellThemed?: boolean;
  reduceAnimations?: boolean;
  vfxQuality?: VfxQuality;
  disableWeatherOverlays?: boolean;
}

interface HorizonPropSpec {
  id: string;
  spriteKey: HdEnvPropKey;
  leftPct: number;
  sizePx: number;
  animKind: 'tree' | 'reed' | 'ship';
  delaySec: number;
  speedMult?: number;
  opacity?: number;
  flipX?: boolean;
  yOffsetPx?: number;
}

interface WindProfile {
  swayDurationSec: number;
  swayDeg: number;
  swaySkewDeg: number;
  cloudDurationSec: number;
}

const MONUMENT_CENTER_TILES = new Set<TileType>([
  'stone_circle',
  'labyrinth',
  'forum',
  'ziggurat',
  'sun_temple',
  'pagoda',
  'stepwell',
  'clay_ruin',
  'obelisk',
  'shrine',
  'spell_shop',
  'portal',
  'town',
  'building',
  'astral_spire',
  'pale_bastion',
  'gates_tartarus',
  'colosseum',
]);

function getWindProfile(weatherId: CombatWeatherId): WindProfile {
  switch (weatherId) {
    case 'thunderstorm':
      return { swayDurationSec: 1.65, swayDeg: 6.8, swaySkewDeg: 2.6, cloudDurationSec: 14 };
    case 'astral_tempest':
      return { swayDurationSec: 1.8, swayDeg: 6.4, swaySkewDeg: 2.4, cloudDurationSec: 15 };
    case 'blizzard':
      return { swayDurationSec: 1.95, swayDeg: 5.6, swaySkewDeg: 2.1, cloudDurationSec: 18 };
    case 'sandstorm':
      return { swayDurationSec: 2.1, swayDeg: 5.2, swaySkewDeg: 2.0, cloudDurationSec: 17 };
    case 'rain':
      return { swayDurationSec: 2.45, swayDeg: 4.4, swaySkewDeg: 1.7, cloudDurationSec: 22 };
    case 'mist':
      return { swayDurationSec: 4.3, swayDeg: 2.2, swaySkewDeg: 0.9, cloudDurationSec: 36 };
    case 'blood_moon':
    case 'blood_eclipse':
      return { swayDurationSec: 3.9, swayDeg: 2.6, swaySkewDeg: 1.0, cloudDurationSec: 32 };
    case 'heatwave':
    case 'solar_zenith':
    default:
      return { swayDurationSec: 4.9, swayDeg: 1.8, swaySkewDeg: 0.7, cloudDurationSec: 42 };
  }
}

function buildBiomeHorizonProps(
  biome: BiomeId,
  terrainTile?: TileType
): HorizonPropSpec[] {
  const hasCenterMonument = terrainTile ? MONUMENT_CENTER_TILES.has(terrainTile) : false;

  if (terrainTile === 'port') {
    return [
      { id: 'port-ship', spriteKey: 'prop_ship_galleon', leftPct: 68, sizePx: 102, animKind: 'ship', delaySec: 0, yOffsetPx: -8 },
      { id: 'port-reeds-l', spriteKey: 'prop_reeds_marsh', leftPct: 33, sizePx: 54, animKind: 'reed', delaySec: -0.7, speedMult: 0.95 },
      { id: 'port-reeds-r', spriteKey: 'prop_reeds_marsh', leftPct: 89, sizePx: 50, animKind: 'reed', delaySec: -1.6, flipX: true },
    ];
  }

  if (biome === 'ancient_greece') {
    const props: HorizonPropSpec[] = [
      { id: 'gr-ship', spriteKey: 'prop_ship_galleon', leftPct: 79, sizePx: 54, animKind: 'ship', delaySec: -0.8, opacity: 0.85, yOffsetPx: -4 },
      { id: 'gr-oak-l', spriteKey: 'tree_oak', leftPct: 10, sizePx: 76, animKind: 'tree', delaySec: -0.5 },
      { id: 'gr-pine-l', spriteKey: 'tree_pine', leftPct: 19, sizePx: 68, animKind: 'tree', delaySec: -1.7, opacity: 0.92 },
    ];
    if (!hasCenterMonument) {
      props.push(
        { id: 'gr-reed-m', spriteKey: 'prop_reeds_marsh', leftPct: 63, sizePx: 46, animKind: 'reed', delaySec: -1.1 },
        { id: 'gr-oak-r', spriteKey: 'tree_oak', leftPct: 91, sizePx: 74, animKind: 'tree', delaySec: -2.2, flipX: true }
      );
    } else {
      props.push({ id: 'gr-oak-r', spriteKey: 'tree_oak', leftPct: 90, sizePx: 72, animKind: 'tree', delaySec: -2.1, flipX: true });
    }
    return props;
  }

  if (biome === 'japan' || terrainTile === 'cherry_grove' || terrainTile === 'pagoda') {
    const props: HorizonPropSpec[] = [
      { id: 'jp-cherry-l1', spriteKey: 'tree_cherry', leftPct: 9, sizePx: 84, animKind: 'tree', delaySec: -0.4 },
      { id: 'jp-cherry-l2', spriteKey: 'tree_cherry', leftPct: 21, sizePx: 70, animKind: 'tree', delaySec: -1.6, opacity: 0.9, flipX: true },
      { id: 'jp-cherry-r1', spriteKey: 'tree_cherry', leftPct: 88, sizePx: 82, animKind: 'tree', delaySec: -2.1, flipX: true },
    ];
    if (!hasCenterMonument) {
      props.push(
        { id: 'jp-cherry-c', spriteKey: 'tree_cherry', leftPct: 74, sizePx: 72, animKind: 'tree', delaySec: -1.1, opacity: 0.92 },
        { id: 'jp-flower', spriteKey: 'prop_wildflowers', leftPct: 36, sizePx: 44, animKind: 'reed', delaySec: -0.9 }
      );
    }
    return props;
  }

  if (biome === 'scandinavia' || biome === 'greenland' || terrainTile === 'tundra') {
    if (biome === 'greenland' || terrainTile === 'tundra') {
      return [
        { id: 'gl-pine-l', spriteKey: 'tree_pine', leftPct: 11, sizePx: 66, animKind: 'tree', delaySec: -0.6, opacity: 0.88 },
        { id: 'gl-pine-r', spriteKey: 'tree_pine', leftPct: 89, sizePx: 64, animKind: 'tree', delaySec: -1.9, flipX: true, opacity: 0.86 },
      ];
    }
    return [
      { id: 'sc-pine-1', spriteKey: 'tree_pine', leftPct: 8, sizePx: 80, animKind: 'tree', delaySec: -0.3 },
      { id: 'sc-pine-2', spriteKey: 'tree_pine', leftPct: 19, sizePx: 68, animKind: 'tree', delaySec: -1.5, opacity: 0.9 },
      ...(hasCenterMonument
        ? []
        : [
            { id: 'sc-pine-3', spriteKey: 'tree_pine' as HdEnvPropKey, leftPct: 76, sizePx: 70, animKind: 'tree' as const, delaySec: -2.3, opacity: 0.9 },
          ]),
      { id: 'sc-pine-4', spriteKey: 'tree_pine', leftPct: 90, sizePx: 82, animKind: 'tree', delaySec: -1.1, flipX: true },
    ];
  }

  if (biome === 'eastern_europe') {
    return [
      { id: 'ee-pine-1', spriteKey: 'tree_pine', leftPct: 8, sizePx: 82, animKind: 'tree', delaySec: -0.5 },
      { id: 'ee-pine-2', spriteKey: 'tree_pine', leftPct: 18, sizePx: 66, animKind: 'tree', delaySec: -1.8, opacity: 0.88 },
      ...(hasCenterMonument
        ? []
        : [{ id: 'ee-pine-3', spriteKey: 'tree_pine' as HdEnvPropKey, leftPct: 80, sizePx: 68, animKind: 'tree' as const, delaySec: -2.6, opacity: 0.9 }]),
      { id: 'ee-pine-4', spriteKey: 'tree_pine', leftPct: 91, sizePx: 84, animKind: 'tree', delaySec: -1.2, flipX: true },
    ];
  }

  if (biome === 'asia') {
    const key: HdEnvPropKey = terrainTile === 'jungle' ? 'tree_jungle' : 'tree_pine';
    return [
      { id: 'as-tree-l', spriteKey: key, leftPct: 10, sizePx: 80, animKind: 'tree', delaySec: -0.4 },
      { id: 'as-reed-l', spriteKey: 'prop_reeds_marsh', leftPct: 22, sizePx: 48, animKind: 'reed', delaySec: -1.5, opacity: 0.88 },
      { id: 'as-tree-r', spriteKey: key, leftPct: 89, sizePx: 82, animKind: 'tree', delaySec: -2.0, flipX: true },
    ];
  }

  if (biome === 'north_america') {
    const key: HdEnvPropKey = terrainTile === 'jungle' ? 'tree_jungle' : 'tree_pine';
    return [
      { id: 'na-tree-l', spriteKey: key, leftPct: 11, sizePx: 78, animKind: 'tree', delaySec: -0.7 },
      { id: 'na-flower', spriteKey: 'prop_wildflowers', leftPct: 35, sizePx: 44, animKind: 'reed', delaySec: -1.6 },
      { id: 'na-tree-r', spriteKey: key, leftPct: 89, sizePx: 78, animKind: 'tree', delaySec: -2.2, flipX: true },
    ];
  }

  if (biome === 'south_america' || terrainTile === 'jungle') {
    return [
      { id: 'sa-j-1', spriteKey: 'tree_jungle', leftPct: 8, sizePx: 84, animKind: 'tree', delaySec: -0.4 },
      { id: 'sa-j-2', spriteKey: 'tree_jungle', leftPct: 20, sizePx: 74, animKind: 'tree', delaySec: -1.5, flipX: true, opacity: 0.92 },
      ...(hasCenterMonument
        ? []
        : [{ id: 'sa-j-3', spriteKey: 'tree_jungle' as HdEnvPropKey, leftPct: 76, sizePx: 72, animKind: 'tree' as const, delaySec: -2.2, opacity: 0.9 }]),
      { id: 'sa-j-4', spriteKey: 'tree_jungle', leftPct: 90, sizePx: 86, animKind: 'tree', delaySec: -0.9, flipX: true },
    ];
  }

  if (biome === 'mediterranean' || terrainTile === 'reed') {
    return [
      { id: 'med-reed-1', spriteKey: 'prop_reeds_marsh', leftPct: 13, sizePx: 58, animKind: 'reed', delaySec: -0.3 },
      { id: 'med-acacia-l', spriteKey: 'tree_acacia', leftPct: 22, sizePx: 76, animKind: 'tree', delaySec: -1.4, opacity: 0.92 },
      { id: 'med-reed-2', spriteKey: 'prop_reeds_marsh', leftPct: 79, sizePx: 54, animKind: 'reed', delaySec: -1.9, flipX: true },
      { id: 'med-reed-3', spriteKey: 'prop_reeds_marsh', leftPct: 90, sizePx: 60, animKind: 'reed', delaySec: -0.8 },
    ];
  }

  if (biome === 'africa' || biome === 'australia') {
    return [
      { id: 'af-acacia-l', spriteKey: 'tree_acacia', leftPct: 15, sizePx: 86, animKind: 'tree', delaySec: -0.6 },
      { id: 'af-acacia-r', spriteKey: 'tree_acacia', leftPct: 86, sizePx: 88, animKind: 'tree', delaySec: -2.1, flipX: true },
      ...(hasCenterMonument
        ? []
        : [{ id: 'af-reed-m', spriteKey: 'prop_reeds_marsh' as HdEnvPropKey, leftPct: 68, sizePx: 44, animKind: 'reed' as const, delaySec: -1.2, opacity: 0.85 }]),
    ];
  }

  if (biome === 'southern_europe') {
    return [
      { id: 'se-oak-l', spriteKey: 'tree_oak', leftPct: 11, sizePx: 78, animKind: 'tree', delaySec: -0.5 },
      { id: 'se-cypress-l', spriteKey: 'tree_pine', leftPct: 20, sizePx: 70, animKind: 'tree', delaySec: -1.8, opacity: 0.9 },
      ...(hasCenterMonument
        ? []
        : [{ id: 'se-flower', spriteKey: 'prop_wildflowers' as HdEnvPropKey, leftPct: 40, sizePx: 44, animKind: 'reed' as const, delaySec: -1.1 }]),
      { id: 'se-cypress-r', spriteKey: 'tree_pine', leftPct: 82, sizePx: 72, animKind: 'tree', delaySec: -2.4, opacity: 0.9 },
      { id: 'se-oak-r', spriteKey: 'tree_oak', leftPct: 91, sizePx: 76, animKind: 'tree', delaySec: -1.3, flipX: true },
    ];
  }

  // UK & Continental Europe default
  return [
    { id: 'eu-oak-l', spriteKey: 'tree_oak', leftPct: 12, sizePx: 80, animKind: 'tree', delaySec: -0.5 },
    { id: 'eu-flower-l', spriteKey: 'prop_wildflowers', leftPct: 24, sizePx: 44, animKind: 'reed', delaySec: -1.4 },
    ...(hasCenterMonument
      ? []
      : [{ id: 'eu-flower-r', spriteKey: 'prop_wildflowers' as HdEnvPropKey, leftPct: 74, sizePx: 42, animKind: 'reed' as const, delaySec: -2.1, flipX: true }]),
    { id: 'eu-oak-r', spriteKey: biome === 'europe' && terrainTile === 'pine' ? 'tree_pine' : 'tree_oak', leftPct: 88, sizePx: 78, animKind: 'tree', delaySec: -1.7, flipX: true },
  ];
}

export function CombatArenaDynamicBackdrop({
  biome,
  weather,
  terrainTile,
  isRaid = false,
  isHellThemed = false,
  reduceAnimations = false,
  vfxQuality = 'high',
  disableWeatherOverlays = false,
}: CombatArenaDynamicBackdropProps) {
  const [, setSpriteTick] = useState(0);

  useEffect(() => {
    return subscribeHdEnvLoad(() => setSpriteTick((t) => t + 1));
  }, []);

  const wind = useMemo(() => getWindProfile(weather.id), [weather.id]);
  const horizonProps = useMemo(
    () => (isHellThemed ? [] : buildBiomeHorizonProps(biome, terrainTile)),
    [biome, terrainTile, isHellThemed]
  );

  const isBalanced = vfxQuality === 'balanced';
  const isMinimal = vfxQuality === 'minimal';
  const showParticles = !reduceAnimations && !isMinimal;
  const showWeatherLayer = !disableWeatherOverlays && !isMinimal;

  const isColdBiome =
    !isHellThemed &&
    (biome === 'scandinavia' || biome === 'greenland' || terrainTile === 'tundra');
  const isJapan =
    !isHellThemed &&
    (biome === 'japan' || terrainTile === 'cherry_grove' || terrainTile === 'pagoda');
  const isGothic = isHellThemed || biome === 'eastern_europe' || isRaid;
  const isMaritime = !isHellThemed && (terrainTile === 'port' || biome === 'ancient_greece');
  const isFireflyBiome =
    !isHellThemed &&
    (biome === 'uk' ||
      biome === 'europe' ||
      biome === 'southern_europe' ||
      biome === 'north_america' ||
      biome === 'south_america' ||
      biome === 'asia');

  const densityDiv = isBalanced ? 2 : 1;

  const snowParticles = useMemo(
    () =>
      Array.from({ length: Math.round(30 / densityDiv) }, (_, i) => ({
        id: i,
        leftPct: (i * 31 + 7) % 100,
        sizePx: 3 + (i % 4) * 1.5,
        durationSec: 3.4 + ((i * 7) % 28) / 10,
        delaySec: -((i * 13) % 60) / 10,
        driftPx: -20 - (i % 5) * 9,
        opacity: 0.45 + (i % 4) * 0.14,
      })),
    [densityDiv]
  );

  const rainParticles = useMemo(() => {
    const isStorm = weather.id === 'thunderstorm';
    const count = Math.round((isStorm ? 36 : 26) / densityDiv);
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      leftPct: (i * 29 + 3) % 102,
      heightPx: isStorm ? 26 + (i % 4) * 6 : 18 + (i % 4) * 5,
      durationSec: isStorm ? 0.48 + (i % 5) * 0.06 : 0.68 + (i % 5) * 0.08,
      delaySec: -((i * 9) % 25) / 10,
      opacity: isStorm ? 0.48 + (i % 3) * 0.14 : 0.34 + (i % 3) * 0.12,
    }));
  }, [weather.id, densityDiv]);

  const rainSplashes = useMemo(
    () =>
      Array.from({ length: Math.round(10 / densityDiv) }, (_, i) => ({
        id: i,
        leftPct: 8 + ((i * 23) % 84),
        topPct: 66 + ((i * 11) % 26),
        durationSec: 1.1 + (i % 4) * 0.28,
        delaySec: -((i * 7) % 18) / 10,
      })),
    [densityDiv]
  );

  const sandParticles = useMemo(
    () =>
      Array.from({ length: Math.round(22 / densityDiv) }, (_, i) => ({
        id: i,
        topPct: 16 + ((i * 19) % 74),
        widthPx: i % 3 === 0 ? 48 + (i % 4) * 18 : 6 + (i % 3) * 3,
        heightPx: i % 3 === 0 ? 2 : 3,
        durationSec: 1.35 + (i % 6) * 0.25,
        delaySec: -((i * 11) % 30) / 10,
        dyPx: 8 + (i % 4) * 6,
        opacity: i % 3 === 0 ? 0.26 : 0.56,
      })),
    [densityDiv]
  );

  const emberParticles = useMemo(
    () =>
      Array.from({ length: Math.round(16 / densityDiv) }, (_, i) => ({
        id: i,
        leftPct: 6 + ((i * 37) % 88),
        topPct: 62 + ((i * 13) % 30),
        sizePx: 3 + (i % 3) * 1.5,
        durationSec: 3.4 + (i % 5) * 0.65,
        delaySec: -((i * 17) % 45) / 10,
        dxPx: ((i % 5) - 2) * 14,
      })),
    [densityDiv]
  );

  const sakuraPetals = useMemo(
    () =>
      Array.from({ length: Math.round(16 / densityDiv) }, (_, i) => ({
        id: i,
        leftPct: (i * 29 + 11) % 100,
        sizePx: 5 + (i % 3) * 2,
        durationSec:
          weather.id === 'thunderstorm' || weather.id === 'blizzard'
            ? 4.2 + (i % 4) * 0.6
            : 6.4 + (i % 5) * 0.8,
        delaySec: -((i * 19) % 70) / 10,
        driftPx: -26 - (i % 5) * 14,
      })),
    [weather.id, densityDiv]
  );

  const fireflies = useMemo(
    () =>
      Array.from({ length: Math.round(14 / densityDiv) }, (_, i) => ({
        id: i,
        leftPct: 8 + ((i * 41) % 84),
        topPct: 48 + ((i * 17) % 36),
        sizePx: 3 + (i % 2) * 1.5,
        durationSec: 4.2 + (i % 4) * 0.85,
        delaySec: -((i * 13) % 42) / 10,
        dxPx: ((i % 3) - 1) * 18,
        dyPx: -12 - (i % 3) * 8,
      })),
    [densityDiv]
  );

  const astralShards = useMemo(
    () =>
      Array.from({ length: Math.round(18 / densityDiv) }, (_, i) => ({
        id: i,
        leftPct: (i * 33 + 8) % 98,
        durationSec: 1.9 + (i % 5) * 0.36,
        delaySec: -((i * 11) % 28) / 10,
        heightPx: 18 + (i % 4) * 7,
      })),
    [densityDiv]
  );

  const fireflyColor =
    biome === 'south_america'
      ? '#4ADE80'
      : biome === 'asia'
        ? '#FBBF24'
        : biome === 'southern_europe'
          ? '#FDE68A'
          : '#A7F3D0';

  const treeWeatherFilter =
    weather.id === 'blizzard'
      ? 'brightness(1.06) saturate(0.72) drop-shadow(0 -1px 4px rgba(224,242,254,0.42))'
      : weather.id === 'blood_eclipse' || weather.id === 'blood_moon'
        ? 'brightness(0.84) sepia(0.32) hue-rotate(-26deg)'
        : weather.id === 'thunderstorm'
          ? 'brightness(0.84) contrast(1.08)'
          : weather.id === 'solar_zenith'
            ? 'brightness(1.08) saturate(1.12) drop-shadow(0 0 6px rgba(250,204,21,0.28))'
            : undefined;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[1]"
    >
      {/* 1. Dynamic Biome Sky Phenomena (Northern Lights, Drifting Cloud Strata, Aegean Waves) */}
      {isColdBiome && !isRaid && !reduceAnimations && (
        <div className="absolute inset-x-0 top-0 h-[24%] overflow-hidden opacity-85">
          <div
            className="arena-bg-aurora absolute -left-[8%] top-[4%] w-[68%] h-[42px] rounded-full blur-xl"
            style={
              {
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(45,212,191,0.28) 32%, rgba(167,243,208,0.24) 64%, transparent 100%)',
                '--aurora-duration': '9.5s',
              } as CSSProperties
            }
          />
          <div
            className="arena-bg-aurora absolute left-[24%] top-[10%] w-[72%] h-[34px] rounded-full blur-xl"
            style={
              {
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.22) 38%, rgba(168,85,247,0.18) 72%, transparent 100%)',
                animationDelay: '-3.6s',
                '--aurora-duration': '11.5s',
              } as CSSProperties
            }
          />
        </div>
      )}

      {!reduceAnimations && (
        <div className="absolute inset-x-0 top-0 h-[22%] overflow-hidden">
          {[0, 1, 2].map((idx) => (
            <div
              key={idx}
              className="arena-bg-cloud-drift absolute rounded-full blur-md"
              style={
                {
                  top: `${3 + idx * 5}%`,
                  left: 0,
                  width: `${110 + idx * 36}px`,
                  height: `${14 + idx * 4}px`,
                  background: isHellThemed
                    ? 'rgba(185, 28, 28, 0.28)'
                    : isGothic
                      ? 'rgba(136, 19, 55, 0.22)'
                      : weather.id === 'blizzard' || weather.id === 'thunderstorm'
                        ? 'rgba(148, 163, 184, 0.22)'
                        : 'rgba(226, 232, 240, 0.11)',
                  animationDelay: `${-idx * 11}s`,
                  '--cloud-duration': `${wind.cloudDurationSec + idx * 6}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {isHellThemed && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-x-[-10%] top-[16%] h-[22%] blur-xl"
            style={{
              background:
                'radial-gradient(ellipse 80% 55% at 50% 60%, rgba(239,68,68,0.38) 0%, rgba(249,115,22,0.18) 45%, transparent 78%)',
            }}
          />
          {showParticles &&
            emberParticles.map((e) => (
              <span
                key={`hell-ember-${e.id}`}
                className="arena-bg-ember absolute rounded-full"
                style={
                  {
                    left: `${e.leftPct}%`,
                    top: `${e.topPct}%`,
                    width: `${e.sizePx + 0.5}px`,
                    height: `${e.sizePx + 0.5}px`,
                    backgroundColor: e.id % 2 === 0 ? '#FB923C' : '#F87171',
                    boxShadow: e.id % 2 === 0 ? '0 0 9px #F97316' : '0 0 9px #EF4444',
                    animationDelay: `${e.delaySec}s`,
                    '--ember-duration': `${Math.max(2.1, e.durationSec - 0.8)}s`,
                    '--ember-dx': `${e.dxPx}px`,
                  } as CSSProperties
                }
              />
            ))}
        </div>
      )}

      {isMaritime && (
        <div
          className="absolute inset-x-0 top-[23%] h-[11%] overflow-hidden"
          style={{
            background:
              biome === 'ancient_greece'
                ? 'linear-gradient(180deg, rgba(14,116,144,0.20) 0%, rgba(2,132,199,0.30) 100%)'
                : undefined,
          }}
        >
          <div
            className="arena-bg-wave-shimmer absolute inset-x-[-8%] top-[36%] h-[2px]"
            style={{
              background:
                'repeating-linear-gradient(90deg, transparent 0px, rgba(186,230,253,0.42) 14px, transparent 28px, transparent 54px)',
            }}
          />
          <div
            className="arena-bg-wave-shimmer absolute inset-x-[-6%] top-[68%] h-[2px]"
            style={{
              animationDelay: '-2.2s',
              background:
                'repeating-linear-gradient(90deg, transparent 0px, rgba(125,211,252,0.34) 18px, transparent 32px, transparent 62px)',
            }}
          />
        </div>
      )}

      {/* 2. Swaying 64-Bit Horizon Foliage, Reeds & Ships Anchored at the 34% Horizon */}
      {horizonProps.map((prop) => {
        const dataUrl = getHdEnvDataUrl(prop.spriteKey);
        if (!dataUrl) return null;

        const animClass =
          prop.animKind === 'ship'
            ? 'arena-bg-ship-rock'
            : prop.animKind === 'reed'
              ? 'arena-bg-reed-sway'
              : 'arena-bg-tree-sway';

        const dur = wind.swayDurationSec * (prop.speedMult ?? 1);
        const scaledSize = Math.round(prop.sizePx * 0.92);

        return (
          <div
            key={prop.id}
            style={{
              position: 'absolute',
              left: `${prop.leftPct}%`,
              top: '34%',
              width: `${scaledSize}px`,
              height: `${scaledSize}px`,
              transform: `translate(-50%, calc(-92% + ${prop.yOffsetPx ?? 0}px))`,
              opacity: prop.opacity ?? 0.94,
            }}
          >
            <div
              className={`w-full h-full ${reduceAnimations ? '' : animClass}`}
              style={
                {
                  animationDelay: `${prop.delaySec}s`,
                  '--sway-duration': `${dur.toFixed(2)}s`,
                  '--sway-deg': `${wind.swayDeg}deg`,
                  '--sway-skew': `${wind.swaySkewDeg}deg`,
                } as CSSProperties
              }
            >
              <img
                src={dataUrl}
                alt=""
                draggable={false}
                className="w-full h-full object-contain select-none"
                style={{
                  transform: prop.flipX ? 'scaleX(-1)' : undefined,
                  filter: treeWeatherFilter,
                }}
              />
            </div>
          </div>
        );
      })}

      {/* 3. Biome-Specific Ambient Living Motes (Sakura Petals, Jungle Fireflies, Carpathian Bats) */}
      {showParticles && isJapan && (
        <div className="absolute inset-0 overflow-hidden">
          {sakuraPetals.map((petal) => (
            <span
              key={petal.id}
              className="arena-bg-sakura absolute top-0 rounded-[2px_6px_2px_6px]"
              style={
                {
                  left: `${petal.leftPct}%`,
                  width: `${petal.sizePx}px`,
                  height: `${Math.max(3, Math.round(petal.sizePx * 0.72))}px`,
                  background:
                    petal.id % 2 === 0
                      ? 'linear-gradient(135deg, #FBCFE8, #F472B6)'
                      : 'linear-gradient(135deg, #FCE7F3, #F9A8D4)',
                  boxShadow: '0 0 6px rgba(244, 114, 182, 0.45)',
                  animationDelay: `${petal.delaySec}s`,
                  '--petal-duration': `${petal.durationSec}s`,
                  '--petal-drift': `${petal.driftPx}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {showParticles && isFireflyBiome && weather.id !== 'blizzard' && weather.id !== 'sandstorm' && (
        <div className="absolute inset-0 overflow-hidden">
          {fireflies.map((fly) => (
            <span
              key={fly.id}
              className="arena-bg-firefly absolute rounded-full"
              style={
                {
                  left: `${fly.leftPct}%`,
                  top: `${fly.topPct}%`,
                  width: `${fly.sizePx}px`,
                  height: `${fly.sizePx}px`,
                  backgroundColor: fireflyColor,
                  boxShadow: `0 0 8px ${fireflyColor}`,
                  animationDelay: `${fly.delaySec}s`,
                  '--fly-duration': `${fly.durationSec}s`,
                  '--fly-dx': `${fly.dxPx}px`,
                  '--fly-dy': `${fly.dyPx}px`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {showParticles && (isGothic || weather.id === 'blood_eclipse' || weather.id === 'blood_moon') && (
        <div className="absolute inset-x-0 top-[10%] h-[34%] overflow-hidden">
          {[0, 1, 2].map((b) => (
            <div
              key={b}
              className="arena-bg-bat absolute"
              style={
                {
                  top: `${16 + b * 24}%`,
                  left: 0,
                  animationDelay: `${-b * 4.5}s`,
                  '--bat-duration': `${12 + b * 3}s`,
                } as CSSProperties
              }
            >
              <svg width="20" height="10" viewBox="0 0 20 10" fill="none">
                <path
                  d="M1 7 C4 1, 7 2, 10 5 C13 2, 16 1, 19 7 C15 5, 13 6, 10 8 C7 6, 5 5, 1 7 Z"
                  fill="#09060E"
                  opacity="0.82"
                />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* 4. Dynamic CSS-Keyframed Weather Atmosphere Layer */}
      {showWeatherLayer && weather.id === 'blizzard' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="arena-bg-mist-a absolute inset-x-[-10%] top-[44%] h-[28%] blur-xl"
            style={{
              background:
                'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(224,242,254,0.22) 0%, transparent 72%)',
            }}
          />
          {showParticles &&
            snowParticles.map((flake) => (
              <span
                key={flake.id}
                className="arena-bg-snow absolute top-0 rounded-full bg-[#F0F9FF]"
                style={
                  {
                    left: `${flake.leftPct}%`,
                    width: `${flake.sizePx}px`,
                    height: `${flake.sizePx}px`,
                    boxShadow:
                      flake.sizePx >= 6
                        ? '0 0 6px rgba(186,230,253,0.75)'
                        : undefined,
                    animationDelay: `${flake.delaySec}s`,
                    '--snow-duration': `${flake.durationSec}s`,
                    '--snow-drift': `${flake.driftPx}px`,
                    '--snow-opacity': flake.opacity,
                  } as CSSProperties
                }
              />
            ))}
        </div>
      )}

      {showWeatherLayer && (weather.id === 'rain' || weather.id === 'thunderstorm') && (
        <div className="absolute inset-0 overflow-hidden">
          {weather.id === 'thunderstorm' && !reduceAnimations && (
            <>
              <div
                className="arena-bg-lightning-flash absolute inset-0"
                style={{
                  background:
                    'radial-gradient(circle at 68% 18%, rgba(224,242,254,0.85) 0%, rgba(147,197,253,0.34) 45%, transparent 78%)',
                }}
              />
              <svg
                viewBox="0 0 64 120"
                className="arena-bg-lightning-bolt absolute top-[4%] right-[22%] w-[64px] h-[46%] drop-shadow-[0_0_12px_#93C5FD]"
                fill="none"
              >
                <polyline
                  points="36,0 24,38 35,42 18,86 30,88 14,120"
                  stroke="#E0F2FE"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
            </>
          )}
          {showParticles &&
            rainParticles.map((drop) => (
              <span
                key={drop.id}
                className="arena-bg-rain absolute top-0 rounded-full"
                style={
                  {
                    left: `${drop.leftPct}%`,
                    width: weather.id === 'thunderstorm' ? '2px' : '1.5px',
                    height: `${drop.heightPx}px`,
                    background:
                      'linear-gradient(180deg, transparent 0%, rgba(186,230,253,0.85) 85%, #E0F2FE 100%)',
                    animationDelay: `${drop.delaySec}s`,
                    '--rain-duration': `${drop.durationSec}s`,
                    '--rain-angle': weather.id === 'thunderstorm' ? '18deg' : '12deg',
                    '--rain-drift': weather.id === 'thunderstorm' ? '-120px' : '-76px',
                    '--rain-opacity': drop.opacity,
                  } as CSSProperties
                }
              />
            ))}
          {showParticles &&
            rainSplashes.map((sp) => (
              <span
                key={sp.id}
                className="arena-bg-rain-splash absolute w-4 h-1.5 rounded-full border border-[#BAE6FD]/55"
                style={
                  {
                    left: `${sp.leftPct}%`,
                    top: `${sp.topPct}%`,
                    animationDelay: `${sp.delaySec}s`,
                    '--splash-duration': `${sp.durationSec}s`,
                  } as CSSProperties
                }
              />
            ))}
        </div>
      )}

      {showWeatherLayer && weather.id === 'sandstorm' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="arena-bg-mist-a absolute inset-x-[-10%] top-[46%] h-[34%] blur-xl"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(217,119,6,0.22) 38%, rgba(245,158,11,0.18) 72%, transparent 100%)',
            }}
          />
          {showParticles &&
            sandParticles.map((s) => (
              <span
                key={s.id}
                className="arena-bg-sand absolute left-0 rounded-full"
                style={
                  {
                    top: `${s.topPct}%`,
                    width: `${s.widthPx}px`,
                    height: `${s.heightPx}px`,
                    background:
                      s.widthPx > 12
                        ? 'linear-gradient(90deg, transparent, rgba(251,191,36,0.52), transparent)'
                        : '#FCD34D',
                    animationDelay: `${s.delaySec}s`,
                    '--sand-duration': `${s.durationSec}s`,
                    '--sand-dy': `${s.dyPx}px`,
                    '--sand-opacity': s.opacity,
                  } as CSSProperties
                }
              />
            ))}
        </div>
      )}

      {showWeatherLayer && weather.id === 'heatwave' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="arena-bg-heat-wave absolute inset-x-[-8%] top-[51%] h-[14%] blur-md"
            style={{
              background:
                'repeating-linear-gradient(180deg, rgba(251,191,36,0.14) 0px, rgba(249,115,22,0.08) 6px, transparent 14px)',
            }}
          />
          {showParticles &&
            emberParticles.map((e) => (
              <span
                key={e.id}
                className="arena-bg-ember absolute rounded-full bg-[#FBBF24]"
                style={
                  {
                    left: `${e.leftPct}%`,
                    top: `${e.topPct}%`,
                    width: `${e.sizePx}px`,
                    height: `${e.sizePx}px`,
                    boxShadow: '0 0 8px #F59E0B',
                    animationDelay: `${e.delaySec}s`,
                    '--ember-duration': `${e.durationSec}s`,
                    '--ember-dx': `${e.dxPx}px`,
                  } as CSSProperties
                }
              />
            ))}
        </div>
      )}

      {showWeatherLayer && weather.id === 'mist' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="arena-bg-mist-a absolute inset-x-[-12%] top-[14%] h-[22%] blur-xl"
            style={{
              background:
                'radial-gradient(ellipse 75% 60% at 38% 50%, rgba(203,213,225,0.28) 0%, rgba(148,163,184,0.12) 55%, transparent 80%)',
            }}
          />
          <div
            className="arena-bg-mist-b absolute inset-x-[-12%] top-[25%] h-[26%] blur-xl"
            style={{
              background:
                'radial-gradient(ellipse 80% 60% at 64% 50%, rgba(226,232,240,0.22) 0%, rgba(148,163,184,0.10) 58%, transparent 82%)',
            }}
          />
        </div>
      )}

      {showWeatherLayer && (weather.id === 'blood_eclipse' || weather.id === 'blood_moon') && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="arena-bg-eclipse-corona absolute w-[104px] h-[104px] rounded-full blur-md"
            style={{
              left: '78%',
              top: '10%',
              transform: 'translate(-50%, -50%)',
              background:
                'radial-gradient(circle, transparent 34%, rgba(244,63,94,0.44) 54%, rgba(190,18,60,0.16) 72%, transparent 85%)',
            }}
          />
          {showParticles &&
            emberParticles.map((e) => (
              <span
                key={e.id}
                className="arena-bg-ember absolute rounded-full bg-[#FB7185]"
                style={
                  {
                    left: `${e.leftPct}%`,
                    top: `${e.topPct}%`,
                    width: `${e.sizePx}px`,
                    height: `${e.sizePx}px`,
                    boxShadow: '0 0 9px #F43F5E',
                    animationDelay: `${e.delaySec}s`,
                    '--ember-duration': `${e.durationSec}s`,
                    '--ember-dx': `${e.dxPx}px`,
                  } as CSSProperties
                }
              />
            ))}
        </div>
      )}

      {showWeatherLayer && weather.id === 'astral_tempest' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="arena-bg-aurora absolute inset-x-[-8%] top-[10%] h-[78px] blur-xl"
            style={
              {
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(168,85,247,0.34) 34%, rgba(56,189,248,0.28) 68%, transparent 100%)',
                '--aurora-duration': '7.2s',
              } as CSSProperties
            }
          />
          {showParticles &&
            astralShards.map((shard) => (
              <span
                key={shard.id}
                className="arena-bg-astral-shard absolute top-0 rounded-full"
                style={
                  {
                    left: `${shard.leftPct}%`,
                    width: '2.5px',
                    height: `${shard.heightPx}px`,
                    background:
                      shard.id % 2 === 0
                        ? 'linear-gradient(180deg, transparent 0%, #C084FC 65%, #F3E8FF 100%)'
                        : 'linear-gradient(180deg, transparent 0%, #38BDF8 65%, #E0F2FE 100%)',
                    boxShadow: '0 0 8px rgba(192,132,252,0.72)',
                    animationDelay: `${shard.delaySec}s`,
                    '--astral-duration': `${shard.durationSec}s`,
                  } as CSSProperties
                }
              />
            ))}
        </div>
      )}

      {showWeatherLayer && weather.id === 'solar_zenith' && (
        <div className="absolute inset-0 overflow-hidden">
          <div
            className="arena-bg-zenith-rays absolute w-[260px] h-[260px] rounded-full opacity-45 blur-[1px]"
            style={{
              left: '78%',
              top: '19%',
              background:
                'repeating-conic-gradient(from 0deg, rgba(253,224,71,0.26) 0deg 10deg, transparent 10deg 30deg)',
              WebkitMaskImage:
                'radial-gradient(circle, rgba(0,0,0,0.95) 12%, rgba(0,0,0,0.4) 48%, transparent 74%)',
              maskImage:
                'radial-gradient(circle, rgba(0,0,0,0.95) 12%, rgba(0,0,0,0.4) 48%, transparent 74%)',
            }}
          />
          {showParticles &&
            emberParticles.map((e) => (
              <span
                key={e.id}
                className="arena-bg-ember absolute rounded-full bg-[#FEF08A]"
                style={
                  {
                    left: `${e.leftPct}%`,
                    top: `${e.topPct}%`,
                    width: `${e.sizePx}px`,
                    height: `${e.sizePx}px`,
                    boxShadow: '0 0 9px #FACC15',
                    animationDelay: `${e.delaySec}s`,
                    '--ember-duration': `${e.durationSec}s`,
                    '--ember-dx': `${e.dxPx}px`,
                  } as CSSProperties
                }
              />
            ))}
        </div>
      )}
    </div>
  );
}
