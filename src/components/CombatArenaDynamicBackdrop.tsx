import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { BiomeId, TileType } from '../data/worldData';
import { CombatWeatherId, WeatherDefinition } from '../data/combatData';
import {
  getHdEnvDataUrl,
  HdEnvPropKey,
  subscribeHdEnvLoad,
} from '../utils/sprites/hdEnvironmentSprites';
import type { VfxQuality } from '../utils/performanceSettings';
import {
  renderWhisperingBarrowsBackdrop,
  WHISPERING_BARROWS_DIMS,
} from '../utils/sprites/whisperingBarrowsArt';

import type { ImmortalEncounterDef } from '../data/realmImmortalData';
import type { DungeonBackdropKind } from '../data/dungeonData';

export type RealmLandscapeKey = ImmortalEncounterDef['realmKey'];

export interface RealmLandscapeSpec {
  skyStops: [string, string, string, string];
  floorStops: [string, string, string];
  orbCoreHex: string;
  orbMidHex: string;
  orbEdgeHex: string;
  haloRgba: string;
  particleColor: string;
  accentHex: string;
  landmarkKey?: HdEnvPropKey;
  horizonProps?: HorizonPropSpec[];
  hasAurora?: boolean;
  hasMagmaGlow?: boolean;
  hasPrismaticArc?: boolean;
  hasCavernVault?: boolean;
  hasUnderwaterRays?: boolean;
  hasAstralRings?: boolean;
  isEclipseOrb?: boolean;
  isStarry?: boolean;
}

export const OUTER_REALM_LANDSCAPES: Record<RealmLandscapeKey, RealmLandscapeSpec> = {
  hell: {
    skyStops: ['#070102', '#260409', '#5E0D15', '#991B1B'],
    floorStops: ['#3A1115', '#21070A', '#0E0305'],
    orbCoreHex: '#FEF08A',
    orbMidHex: '#FB923C',
    orbEdgeHex: '#DC2626',
    haloRgba: 'rgba(249, 115, 22, 0.34)',
    particleColor: '#FB923C',
    accentHex: '#EF4444',
    landmarkKey: 'struct_portal_hell',
    hasMagmaGlow: true,
    isStarry: false,
  },
  niflheim: {
    skyStops: ['#020A12', '#091A2B', '#113342', '#265F7A'],
    floorStops: ['#122B3B', '#0B1B26', '#050C12'],
    orbCoreHex: '#E2E8F0',
    orbMidHex: '#7BA9C4',
    orbEdgeHex: '#1E4E6E',
    haloRgba: 'rgba(56, 140, 184, 0.24)',
    particleColor: '#94B8CE',
    accentHex: '#38BDF8',
    horizonProps: [
      { id: 'nifl-pk-l', spriteKey: 'prop_mountain_peak', leftPct: 14, sizePx: 94, animKind: 'reed', delaySec: 0, speedMult: 4, opacity: 0.9 },
      { id: 'nifl-bld-r', spriteKey: 'prop_boulder_snow', leftPct: 86, sizePx: 66, animKind: 'reed', delaySec: -1, speedMult: 4, opacity: 0.9 },
    ],
    hasAurora: true,
    isStarry: true,
  },
  valhalla: {
    skyStops: ['#120A03', '#2B1606', '#54330B', '#9E6D18'],
    floorStops: ['#2E2312', '#1C150B', '#0E0A05'],
    orbCoreHex: '#FEF3C7',
    orbMidHex: '#D4A24C',
    orbEdgeHex: '#92400E',
    haloRgba: 'rgba(217, 152, 36, 0.24)',
    particleColor: '#D4A24C',
    accentHex: '#FBBF24',
    landmarkKey: 'bldg_civic_keep',
    hasPrismaticArc: true,
    isStarry: false,
  },
  winter_dark: {
    skyStops: ['#07040B', '#1F0817', '#4C0D26', '#881337'],
    floorStops: ['#201424', '#140B18', '#09050B'],
    orbCoreHex: '#FFE4E6',
    orbMidHex: '#FB7185',
    orbEdgeHex: '#9F1239',
    haloRgba: 'rgba(225, 29, 72, 0.28)',
    particleColor: '#FDA4AF',
    accentHex: '#E11D48',
    horizonProps: [
      { id: 'wd-pine-l', spriteKey: 'tree_pine', leftPct: 12, sizePx: 84, animKind: 'tree', delaySec: -0.4, opacity: 0.92 },
      { id: 'wd-pine-r', spriteKey: 'tree_pine', leftPct: 88, sizePx: 84, animKind: 'tree', delaySec: -1.7, flipX: true, opacity: 0.92 },
    ],
    isStarry: true,
  },
  astral_archive: {
    skyStops: ['#07051A', '#1E1145', '#4C1D95', '#6D28D9'],
    floorStops: ['#241744', '#160E2B', '#0B0617'],
    orbCoreHex: '#F5F3FF',
    orbMidHex: '#C084FC',
    orbEdgeHex: '#6366F1',
    haloRgba: 'rgba(168, 85, 247, 0.34)',
    particleColor: '#C084FC',
    accentHex: '#A855F7',
    landmarkKey: 'struct_astral_spire',
    hasAstralRings: true,
    isStarry: true,
  },
  pale_bastion: {
    skyStops: ['#0C1018', '#1E293B', '#334155', '#64748B'],
    floorStops: ['#363D49', '#232833', '#12151C'],
    orbCoreHex: '#FFFBEB',
    orbMidHex: '#E2E8F0',
    orbEdgeHex: '#94A3B8',
    haloRgba: 'rgba(245, 158, 11, 0.26)',
    particleColor: '#FDE68A',
    accentHex: '#F59E0B',
    landmarkKey: 'struct_pale_bastion',
    isStarry: true,
  },
  the_jade: {
    skyStops: ['#03110F', '#063329', '#0B4D3C', '#1D785B'],
    floorStops: ['#112E26', '#0A1E18', '#05100D'],
    orbCoreHex: '#D1FAE5',
    orbMidHex: '#4FA886',
    orbEdgeHex: '#0F6B4E',
    haloRgba: 'rgba(16, 148, 108, 0.24)',
    particleColor: '#78B89D',
    accentHex: '#10B981',
    landmarkKey: 'struct_pagoda',
    horizonProps: [
      { id: 'jade-ch-l', spriteKey: 'tree_cherry', leftPct: 12, sizePx: 76, animKind: 'tree', delaySec: -0.5, opacity: 0.9 },
      { id: 'jade-ch-r', spriteKey: 'tree_cherry', leftPct: 88, sizePx: 76, animKind: 'tree', delaySec: -1.8, flipX: true, opacity: 0.9 },
    ],
    isStarry: false,
  },
  sanctum: {
    skyStops: ['#150524', '#3B0764', '#7E22CE', '#F97316'],
    floorStops: ['#33193E', '#1F0E26', '#100714'],
    orbCoreHex: '#FEF08A',
    orbMidHex: '#F97316',
    orbEdgeHex: '#9333EA',
    haloRgba: 'rgba(249, 115, 22, 0.32)',
    particleColor: '#FDBA74',
    accentHex: '#F97316',
    landmarkKey: 'struct_stepwell',
    hasAstralRings: true,
    isStarry: true,
  },
  uluru: {
    skyStops: ['#1C0906', '#5C1E12', '#B45309', '#EC4899'],
    floorStops: ['#6B2B1B', '#4A1D12', '#260E08'],
    orbCoreHex: '#FEF3C7',
    orbMidHex: '#F472B6',
    orbEdgeHex: '#D97706',
    haloRgba: 'rgba(236, 72, 153, 0.28)',
    particleColor: '#22D3EE',
    accentHex: '#EC4899',
    horizonProps: [
      { id: 'ulu-mesa-l', spriteKey: 'prop_mesa_cliff', leftPct: 17, sizePx: 88, animKind: 'reed', delaySec: 0, speedMult: 4, opacity: 0.9 },
      { id: 'ulu-acacia-r', spriteKey: 'tree_acacia', leftPct: 86, sizePx: 82, animKind: 'tree', delaySec: -1.4, flipX: true, opacity: 0.92 },
    ],
    hasPrismaticArc: true,
    isStarry: true,
  },
  overvoid: {
    skyStops: ['#03040A', '#0F172A', '#1E293B', '#475569'],
    floorStops: ['#1E2638', '#121824', '#090C12'],
    orbCoreHex: '#F8FAFC',
    orbMidHex: '#CBD5E1',
    orbEdgeHex: '#475569',
    haloRgba: 'rgba(226, 232, 240, 0.28)',
    particleColor: '#E2E8F0',
    accentHex: '#E2E8F0',
    landmarkKey: 'struct_obelisk',
    isEclipseOrb: true,
    isStarry: true,
  },
  caverns: {
    skyStops: ['#05020C', '#1A0A2E', '#3B0764', '#581C87'],
    floorStops: ['#201033', '#130820', '#080310'],
    orbCoreHex: '#FAE8FF',
    orbMidHex: '#E879F9',
    orbEdgeHex: '#7C3AED',
    haloRgba: 'rgba(124, 58, 237, 0.34)',
    particleColor: '#E879F9',
    accentHex: '#7C3AED',
    hasCavernVault: true,
    isStarry: false,
  },
  xibalba: {
    skyStops: ['#041A14', '#065F46', '#0F766E', '#F59E0B'],
    floorStops: ['#1B3B2B', '#11261C', '#08140E'],
    orbCoreHex: '#FEF3C7',
    orbMidHex: '#F59E0B',
    orbEdgeHex: '#10B981',
    haloRgba: 'rgba(245, 158, 11, 0.30)',
    particleColor: '#34D399',
    accentHex: '#10B981',
    landmarkKey: 'struct_ziggurat',
    horizonProps: [
      { id: 'xib-j-l', spriteKey: 'tree_jungle', leftPct: 11, sizePx: 84, animKind: 'tree', delaySec: -0.6, opacity: 0.92 },
      { id: 'xib-j-r', spriteKey: 'tree_jungle', leftPct: 89, sizePx: 84, animKind: 'tree', delaySec: -1.9, flipX: true, opacity: 0.92 },
    ],
    isStarry: false,
  },
  hunting_grounds: {
    skyStops: ['#0B0407', '#2D0A14', '#5C111C', '#7F1D1D'],
    floorStops: ['#241418', '#170B0E', '#0B0507'],
    orbCoreHex: '#FCA5A5',
    orbMidHex: '#EF4444',
    orbEdgeHex: '#7F1D1D',
    haloRgba: 'rgba(220, 38, 38, 0.32)',
    particleColor: '#FCA5A5',
    accentHex: '#DC2626',
    horizonProps: [
      { id: 'hg-pine-l', spriteKey: 'tree_pine', leftPct: 10, sizePx: 84, animKind: 'tree', delaySec: -0.3, opacity: 0.92 },
      { id: 'hg-pine-r', spriteKey: 'tree_pine', leftPct: 90, sizePx: 84, animKind: 'tree', delaySec: -1.6, flipX: true, opacity: 0.92 },
    ],
    isStarry: true,
  },
  stonehenge: {
    skyStops: ['#04110E', '#083026', '#105C44', '#7D6A3B'],
    floorStops: ['#182920', '#0F1B15', '#070E0B'],
    orbCoreHex: '#D1FAE5',
    orbMidHex: '#5EA384',
    orbEdgeHex: '#8C7038',
    haloRgba: 'rgba(34, 132, 98, 0.22)',
    particleColor: '#6BA38A',
    accentHex: '#10B981',
    landmarkKey: 'struct_stone_circle',
    horizonProps: [
      { id: 'sh-oak-l', spriteKey: 'tree_oak', leftPct: 12, sizePx: 78, animKind: 'tree', delaySec: -0.5, opacity: 0.9 },
      { id: 'sh-oak-r', spriteKey: 'tree_oak', leftPct: 88, sizePx: 78, animKind: 'tree', delaySec: -1.8, flipX: true, opacity: 0.9 },
    ],
    isStarry: false,
  },
  iron_wood: {
    skyStops: ['#160604', '#45120A', '#7C2D12', '#B45309'],
    floorStops: ['#381C14', '#24110C', '#120806'],
    orbCoreHex: '#FDE68A',
    orbMidHex: '#EA580C',
    orbEdgeHex: '#991B1B',
    haloRgba: 'rgba(180, 83, 9, 0.30)',
    particleColor: '#FCD34D',
    accentHex: '#DC2626',
    horizonProps: [
      { id: 'iw-pine-l', spriteKey: 'tree_pine', leftPct: 12, sizePx: 80, animKind: 'tree', delaySec: -0.6, opacity: 0.9 },
      { id: 'iw-oak-r', spriteKey: 'tree_oak', leftPct: 88, sizePx: 80, animKind: 'tree', delaySec: -1.7, flipX: true, opacity: 0.9 },
    ],
    hasMagmaGlow: true,
    isStarry: false,
  },
  marble_pantheon: {
    skyStops: ['#070F24', '#142554', '#1E3C73', '#96863E'],
    floorStops: ['#293140', '#1A202B', '#0D1017'],
    orbCoreHex: '#FEF3C7',
    orbMidHex: '#C9A23F',
    orbEdgeHex: '#1E40AF',
    haloRgba: 'rgba(202, 162, 48, 0.24)',
    particleColor: '#C9A23F',
    accentHex: '#D4A24C',
    landmarkKey: 'struct_colosseum',
    isStarry: true,
  },
  atlantis: {
    skyStops: ['#02121E', '#072C42', '#0C4D61', '#187B8C'],
    floorStops: ['#10313D', '#0A2029', '#051015'],
    orbCoreHex: '#CFFAFE',
    orbMidHex: '#4E9FB0',
    orbEdgeHex: '#0E5B75',
    haloRgba: 'rgba(34, 152, 178, 0.24)',
    particleColor: '#5DAEC0',
    accentHex: '#0EA5E9',
    landmarkKey: 'struct_forum',
    horizonProps: [
      { id: 'atl-reed-l', spriteKey: 'prop_reeds_marsh', leftPct: 13, sizePx: 58, animKind: 'reed', delaySec: -0.4 },
      { id: 'atl-reed-r', spriteKey: 'prop_reeds_marsh', leftPct: 87, sizePx: 58, animKind: 'reed', delaySec: -1.5, flipX: true },
    ],
    hasUnderwaterRays: true,
    isStarry: false,
  },
  iceland: {
    skyStops: ['#040C1C', '#0C2446', '#164E63', '#0F766E'],
    floorStops: ['#1B2B3F', '#111C2B', '#090F1A'],
    orbCoreHex: '#FEF3C7',
    orbMidHex: '#38BDF8',
    orbEdgeHex: '#F59E0B',
    haloRgba: 'rgba(56, 189, 248, 0.34)',
    particleColor: '#7DD3FC',
    accentHex: '#38BDF8',
    horizonProps: [
      { id: 'ice-pk-l', spriteKey: 'prop_mountain_peak', leftPct: 14, sizePx: 96, animKind: 'reed', delaySec: 0, speedMult: 4, opacity: 0.92 },
      { id: 'ice-bld-r', spriteKey: 'prop_boulder_snow', leftPct: 86, sizePx: 68, animKind: 'reed', delaySec: -1, speedMult: 4, opacity: 0.9 },
    ],
    hasAurora: true,
    hasMagmaGlow: true,
    isStarry: true,
  },
  eye_of_the_tempest: {
    skyStops: ['#050614', '#16143D', '#3B1E6E', '#7C3AED'],
    floorStops: ['#182638', '#0E1926', '#060B12'],
    orbCoreHex: '#FEF08A',
    orbMidHex: '#C084FC',
    orbEdgeHex: '#4F46E5',
    haloRgba: 'rgba(168, 85, 247, 0.34)',
    particleColor: '#C084FC',
    accentHex: '#A855F7',
    horizonProps: [
      { id: 'eot-reed-l', spriteKey: 'prop_reeds_marsh', leftPct: 12, sizePx: 62, animKind: 'reed', delaySec: -0.3 },
      { id: 'eot-reed-r', spriteKey: 'prop_reeds_marsh', leftPct: 88, sizePx: 62, animKind: 'reed', delaySec: -1.4, flipX: true },
    ],
    hasAstralRings: true,
    isStarry: true,
  },
  solar_observatory: {
    skyStops: ['#1A0B03', '#522509', '#B45309', '#F59E0B'],
    floorStops: ['#47311B', '#2E1F10', '#170E06'],
    orbCoreHex: '#FEFCE8',
    orbMidHex: '#FDE047',
    orbEdgeHex: '#EA580C',
    haloRgba: 'rgba(250, 204, 21, 0.36)',
    particleColor: '#FDE047',
    accentHex: '#FACC15',
    landmarkKey: 'struct_ziggurat',
    horizonProps: [
      { id: 'sol-pk-l', spriteKey: 'prop_mountain_peak', leftPct: 14, sizePx: 92, animKind: 'reed', delaySec: 0, speedMult: 4, opacity: 0.9 },
      { id: 'sol-mesa-r', spriteKey: 'prop_mesa_cliff', leftPct: 86, sizePx: 84, animKind: 'reed', delaySec: -1.2, speedMult: 4, opacity: 0.9 },
    ],
    hasAstralRings: true,
    isStarry: false,
  },
};

interface CombatArenaDynamicBackdropProps {
  biome: BiomeId;
  weather: WeatherDefinition;
  terrainTile?: TileType;
  realmKey?: RealmLandscapeKey;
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
  'summoning_pad',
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
        { id: 'jp-reeds', spriteKey: 'prop_reeds_marsh', leftPct: 36, sizePx: 44, animKind: 'reed', delaySec: -0.9 }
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
      { id: 'na-reeds', spriteKey: 'prop_reeds_marsh', leftPct: 35, sizePx: 46, animKind: 'reed', delaySec: -1.6 },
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
        : [{ id: 'se-reeds', spriteKey: 'prop_reeds_marsh' as HdEnvPropKey, leftPct: 40, sizePx: 44, animKind: 'reed' as const, delaySec: -1.1 }]),
      { id: 'se-cypress-r', spriteKey: 'tree_pine', leftPct: 82, sizePx: 72, animKind: 'tree', delaySec: -2.4, opacity: 0.9 },
      { id: 'se-oak-r', spriteKey: 'tree_oak', leftPct: 91, sizePx: 76, animKind: 'tree', delaySec: -1.3, flipX: true },
    ];
  }

  // UK & Continental Europe default
  return [
    { id: 'eu-oak-l', spriteKey: 'tree_oak', leftPct: 12, sizePx: 80, animKind: 'tree', delaySec: -0.5 },
    { id: 'eu-reed-l', spriteKey: 'prop_reeds_marsh', leftPct: 24, sizePx: 44, animKind: 'reed', delaySec: -1.4 },
    ...(hasCenterMonument
      ? []
      : [{ id: 'eu-cairn-r', spriteKey: 'prop_bone_cairn' as HdEnvPropKey, leftPct: 74, sizePx: 44, animKind: 'reed' as const, speedMult: 4, delaySec: -2.1, flipX: true }]),
    { id: 'eu-oak-r', spriteKey: biome === 'europe' && terrainTile === 'pine' ? 'tree_pine' : 'tree_oak', leftPct: 88, sizePx: 78, animKind: 'tree', delaySec: -1.7, flipX: true },
  ];
}

interface CombatArenaDynamicBackdropPropsWithDungeon {
  biome: BiomeId;
  weather: WeatherDefinition;
  terrainTile?: TileType;
  realmKey?: RealmLandscapeKey;
  dungeonBackdrop?: DungeonBackdropKind;
  dungeonAccentHex?: string;
  isRaid?: boolean;
  isHellThemed?: boolean;
  reduceAnimations?: boolean;
  vfxQuality?: VfxQuality;
  disableWeatherOverlays?: boolean;
}

export function CombatArenaDynamicBackdrop({
  biome,
  weather,
  terrainTile,
  realmKey,
  dungeonBackdrop,
  dungeonAccentHex,
  isRaid = false,
  isHellThemed = false,
  reduceAnimations = false,
  vfxQuality = 'high',
  disableWeatherOverlays = false,
}: CombatArenaDynamicBackdropPropsWithDungeon) {
  const [, setSpriteTick] = useState(0);

  useEffect(() => {
    return subscribeHdEnvLoad(() => setSpriteTick((t) => t + 1));
  }, []);

  const realmSpec = realmKey ? OUTER_REALM_LANDSCAPES[realmKey] : undefined;
  const wind = useMemo(() => getWindProfile(weather.id), [weather.id]);
  const horizonProps = useMemo(
    () =>
      realmSpec
        ? (realmSpec.horizonProps ?? [])
        : isHellThemed
          ? []
          : buildBiomeHorizonProps(biome, terrainTile),
    [biome, terrainTile, isHellThemed, realmSpec]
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
      ? '#6D8C72'
      : biome === 'asia'
        ? '#9E8A58'
        : biome === 'southern_europe'
          ? '#A89A78'
          : '#889E90';

  const treeWeatherFilter =
    weather.id === 'blizzard'
      ? 'brightness(0.96) saturate(0.76) contrast(1.10)'
      : weather.id === 'blood_eclipse'
        ? 'brightness(0.84) saturate(0.86) hue-rotate(-14deg)'
        : weather.id === 'thunderstorm'
          ? 'brightness(0.82) saturate(0.74) contrast(1.14)'
          : weather.id === 'solar_zenith'
            ? 'brightness(1.02) saturate(0.90) contrast(1.10)'
            : 'saturate(0.86) brightness(0.95) contrast(1.12)';

  const isWhisperingBarrows =
    (dungeonBackdrop === 'whispering_barrows' ||
      (!dungeonBackdrop && biome === 'uk' && terrainTile === 'stone_circle')) &&
    !realmKey &&
    !isRaid;
  const isDungeonCavern =
    !isWhisperingBarrows &&
    !realmKey &&
    (dungeonBackdrop === 'flooded_mine' ||
      dungeonBackdrop === 'waterfall_cavern' ||
      dungeonBackdrop === 'crystal_cavern' ||
      dungeonBackdrop === 'basalt_caves' ||
      dungeonBackdrop === 'obsidian_rift' ||
      dungeonBackdrop === 'gold_mine' ||
      dungeonBackdrop === 'foundry_forge');
  const isDungeonWatery =
    !isWhisperingBarrows &&
    !realmKey &&
    (dungeonBackdrop === 'flooded_cistern' ||
      dungeonBackdrop === 'sunken_galleon' ||
      dungeonBackdrop === 'basalt_causeway' ||
      dungeonBackdrop === 'fjord_seacave' ||
      dungeonBackdrop === 'coral_fortress');
  const isDungeonVolcanic = !isWhisperingBarrows && !realmKey && dungeonBackdrop === 'volcanic_caldera';
  const isDungeonFrost =
    !isWhisperingBarrows &&
    !realmKey &&
    (dungeonBackdrop === 'glacial_vault' || dungeonBackdrop === 'royal_barrow');
  const isDungeonSanctum =
    !isWhisperingBarrows &&
    !realmKey &&
    (dungeonBackdrop === 'catacombs_ossuary' ||
      dungeonBackdrop === 'ring_fortress' ||
      dungeonBackdrop === 'mountain_keep' ||
      dungeonBackdrop === 'marble_pantheon' ||
      dungeonBackdrop === 'step_pyramid' ||
      dungeonBackdrop === 'minoan_labyrinth' ||
      dungeonBackdrop === 'stepwell_labyrinth' ||
      dungeonBackdrop === 'torii_cedar' ||
      dungeonBackdrop === 'stone_circle' ||
      dungeonBackdrop === 'granite_quarry' ||
      dungeonBackdrop === 'brine_works');
  const barrowCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isWhisperingBarrows) return;
    const canvas = barrowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let tick = 0;
    let lastDraw = 0;

    const draw = (now: number) => {
      if (reduceAnimations) {
        renderWhisperingBarrowsBackdrop(ctx, 0, true);
        return;
      }
      if (now - lastDraw >= 95) {
        lastDraw = now;
        tick += 1;
        renderWhisperingBarrowsBackdrop(ctx, tick, false);
      }
      rafId = window.requestAnimationFrame(draw);
    };

    renderWhisperingBarrowsBackdrop(ctx, 0, Boolean(reduceAnimations));
    if (!reduceAnimations) {
      rafId = window.requestAnimationFrame(draw);
    }
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isWhisperingBarrows, reduceAnimations]);

  if (isWhisperingBarrows) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden z-[1]"
      >
        <canvas
          ref={barrowCanvasRef}
          width={WHISPERING_BARROWS_DIMS.width}
          height={WHISPERING_BARROWS_DIMS.height}
          className="absolute inset-0 w-full h-full object-cover"
          style={{ imageRendering: 'pixelated' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(4,8,15,0.16) 0%, rgba(4,8,15,0.04) 52%, rgba(4,8,15,0.26) 100%)',
          }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[1]"
    >
      {/* 0. Location-Specific Dungeon Atmospheric Canopy / Horizon Lighting */}
      {dungeonBackdrop && !realmSpec && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: isDungeonCavern
              ? `radial-gradient(ellipse 90% 56% at 50% 0%, rgba(5, 8, 15, 0.72) 0%, rgba(8, 12, 22, 0.34) 55%, transparent 100%)`
              : isDungeonWatery
                ? `radial-gradient(ellipse 85% 50% at 50% 24%, ${dungeonAccentHex ?? '#22D3EE'}26 0%, rgba(8, 47, 73, 0.18) 55%, transparent 100%)`
                : isDungeonVolcanic
                  ? `radial-gradient(ellipse 90% 54% at 50% 42%, rgba(234, 88, 12, 0.24) 0%, rgba(69, 10, 10, 0.22) 55%, transparent 100%)`
                  : isDungeonFrost
                    ? `radial-gradient(ellipse 86% 48% at 50% 18%, rgba(125, 211, 252, 0.22) 0%, rgba(15, 23, 42, 0.12) 58%, transparent 100%)`
                    : isDungeonSanctum
                      ? `radial-gradient(ellipse 88% 54% at 50% 30%, ${dungeonAccentHex ?? '#FBBF24'}28 0%, rgba(9, 13, 22, 0.24) 60%, transparent 100%)`
                      : `radial-gradient(ellipse 85% 52% at 50% 34%, ${dungeonAccentHex ?? '#FBBF24'}1E 0%, transparent 72%)`,
          }}
        />
      )}
      {(isDungeonWatery || isDungeonCavern) && !reduceAnimations && (
        <div
          className="absolute inset-x-0 top-0 h-[44%] opacity-45"
          style={{
            background: isDungeonWatery
              ? 'repeating-linear-gradient(108deg, rgba(103,232,249,0.12) 0px, transparent 36px, rgba(56,189,248,0.08) 72px)'
              : 'linear-gradient(180deg, rgba(2,6,14,0.68) 0%, rgba(2,6,14,0.18) 65%, transparent 100%)',
          }}
        />
      )}

      {/* 1. Dynamic Biome Sky Phenomena (Northern Lights, Drifting Cloud Strata, Aegean Waves) */}
      {(isColdBiome || isDungeonFrost) && !isRaid && !reduceAnimations && (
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
              className="arena-bg-cloud-drift absolute"
              style={
                {
                  top: `${3 + idx * 5}%`,
                  left: 0,
                  width: `${96 + idx * 32}px`,
                  height: `${10 + idx * 3}px`,
                  borderRadius: '2px',
                  background: isHellThemed
                    ? 'rgba(185, 28, 28, 0.28)'
                    : isGothic
                      ? 'rgba(136, 19, 55, 0.22)'
                      : weather.id === 'blizzard' || weather.id === 'thunderstorm'
                        ? 'rgba(148, 163, 184, 0.24)'
                        : 'rgba(148, 163, 184, 0.16)',
                  animationDelay: `${-idx * 11}s`,
                  '--cloud-duration': `${wind.cloudDurationSec + idx * 6}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}

      {realmSpec && (
        <div className="absolute inset-0 overflow-hidden">
          {realmSpec.hasAstralRings && (
            <div
              className="absolute inset-x-[-10%] top-[6%] h-[28%] blur-xl"
              style={{
                background: `radial-gradient(ellipse 75% 58% at 50% 45%, ${realmSpec.accentHex}38 0%, transparent 74%)`,
              }}
            />
          )}
          {realmSpec.hasPrismaticArc && (
            <div
              className="absolute inset-x-[6%] top-[6%] h-[20%] rounded-full opacity-55 blur-lg"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(236,72,153,0.28) 25%, rgba(250,204,21,0.3) 50%, rgba(34,211,238,0.28) 75%, transparent 100%)',
              }}
            />
          )}
          {realmSpec.hasUnderwaterRays && (
            <div
              className="absolute inset-x-0 top-0 h-[36%]"
              style={{
                background:
                  'repeating-linear-gradient(112deg, transparent 0px, rgba(103,232,249,0.08) 18px, transparent 42px)',
              }}
            />
          )}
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
                  imageRendering: 'pixelated',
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
                      ? 'linear-gradient(135deg, #B88B9D, #8E5B71)'
                      : 'linear-gradient(135deg, #C9A6B4, #9E7385)',
                  boxShadow: '0 0 4px rgba(158, 115, 133, 0.35)',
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

      {showParticles && (isGothic || weather.id === 'blood_eclipse') && (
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
                className="arena-bg-snow absolute top-0 bg-[#F8FAFC]"
                style={
                  {
                    left: `${flake.leftPct}%`,
                    width: `${Math.max(2, Math.round(flake.sizePx * 0.65))}px`,
                    height: `${Math.max(2, Math.round(flake.sizePx * 0.65))}px`,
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

      {showWeatherLayer && weather.id === 'blood_eclipse' && (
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
            className="arena-bg-zenith-rays absolute w-[260px] h-[260px] rounded-full opacity-26 blur-[1px]"
            style={{
              left: '78%',
              top: '19%',
              background:
                'repeating-conic-gradient(from 0deg, rgba(212, 178, 96, 0.20) 0deg 10deg, transparent 10deg 30deg)',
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
                className="arena-bg-ember absolute rounded-full bg-[#C9AE6A]"
                style={
                  {
                    left: `${e.leftPct}%`,
                    top: `${e.topPct}%`,
                    width: `${e.sizePx}px`,
                    height: `${e.sizePx}px`,
                    boxShadow: '0 0 6px #A68A45',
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
