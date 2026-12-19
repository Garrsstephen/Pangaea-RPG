import type {
  AstralConstellationState,
  AstralGlyphId,
  AstralKeystoneId,
  HeroBuildState,
} from '../types/game';
import type { LocalForgeEndgameSave } from './forgeEndgameData';
import { isEndgameAscensionUnlocked } from './ascensionData';

export type ConstellationNodeKind = 'core' | 'minor' | 'rare' | 'glyph_socket' | 'keystone';

export interface ConstellationStatPayload {
  atkPct?: number;
  magPct?: number;
  defPct?: number;
  spdPct?: number;
  hpPct?: number;
  wardPct?: number;
  manaPct?: number;
  critAdd?: number;
  critMultPct?: number;
  elementalPct?: number;
  bleedTruePct?: number;
  summonPowerPct?: number;
  summonSpdPct?: number;
  summonCritAdd?: number;
  parryBlockAdd?: number;
  wardRegenPct?: number;
  statusResistAdd?: number;
  armorPiercePct?: number;
}

export interface ConstellationThresholdReq {
  label: string;
  check: (stats: { atk: number; mag: number; def: number; spd: number; activeSkillCount: number }) => boolean;
}

export interface AstralConstellationNodeDef {
  id: string;
  name: string;
  kind: ConstellationNodeKind;
  quadrant: 'core' | 'nw' | 'ne' | 'sw' | 'se';
  x: number; // SVG 0..1000
  y: number; // SVG 0..640
  shardCost: number;
  accentHex: string;
  summary: string;
  keystoneId?: AstralKeystoneId;
  glyphRadius?: number;
  thresholdReq?: ConstellationThresholdReq;
  stats?: ConstellationStatPayload;
}

export interface AstralGlyphDef {
  id: AstralGlyphId;
  name: string;
  accentHex: string;
  maxLevel: number;
  baseNodeAmplifyPct: number;
  perLevelAmplifyPct: number;
  perInRadiusSummary: string;
  perInRadiusStat: keyof ConstellationStatPayload;
  perInRadiusValue: number;
  lore: string;
}

export const ASTRAL_GLYPHS: AstralGlyphDef[] = [
  {
    id: 'glyph_of_nova',
    name: 'Glyph of Astral Nova',
    accentHex: '#38BDF8',
    maxLevel: 5,
    baseNodeAmplifyPct: 25,
    perLevelAmplifyPct: 10,
    perInRadiusSummary: '+4% Elemental Damage per unlocked node in radius',
    perInRadiusStat: 'elementalPct',
    perInRadiusValue: 4,
    lore: 'Condensed star-prism that magnifies destructive celestial ley-nodes.',
  },
  {
    id: 'glyph_of_bastion',
    name: 'Glyph of the Iron Anchor',
    accentHex: '#FBBF24',
    maxLevel: 5,
    baseNodeAmplifyPct: 25,
    perLevelAmplifyPct: 10,
    perInRadiusSummary: '+4% Max Ward per unlocked node in radius',
    perInRadiusStat: 'wardPct',
    perInRadiusValue: 4,
    lore: 'Heavy obsidian anchor sigil reinforcing defensive constellation arcs.',
  },
  {
    id: 'glyph_of_pack',
    name: 'Glyph of Swarm Conduit',
    accentHex: '#34D399',
    maxLevel: 5,
    baseNodeAmplifyPct: 25,
    perLevelAmplifyPct: 10,
    perInRadiusSummary: '+6% Summon & Spirit Pet Damage per unlocked node in radius',
    perInRadiusStat: 'summonPowerPct',
    perInRadiusValue: 6,
    lore: 'Resonates with tethered beasts, spectral hounds, and abyssal abomination hosts.',
  },
  {
    id: 'glyph_of_hemorrhage',
    name: 'Glyph of Crimson Conduit',
    accentHex: '#FB7185',
    maxLevel: 5,
    baseNodeAmplifyPct: 25,
    perLevelAmplifyPct: 10,
    perInRadiusSummary: '+5% Bleed & True Damage per unlocked node in radius',
    perInRadiusStat: 'bleedTruePct',
    perInRadiusValue: 5,
    lore: 'Turns surrounding astral constellations into crimson blood-tributaries.',
  },
  {
    id: 'glyph_of_chronos',
    name: 'Glyph of the Chrono-Astrolabe',
    accentHex: '#C084FC',
    maxLevel: 5,
    baseNodeAmplifyPct: 30,
    perLevelAmplifyPct: 12,
    perInRadiusSummary: '+3% Speed per unlocked node in radius',
    perInRadiusStat: 'spdPct',
    perInRadiusValue: 3,
    lore: 'Accelerates star-turns and amplifies nearby nodes more aggressively per rank.',
  },
];

export const ASTRAL_GLYPH_BY_ID: Record<AstralGlyphId, AstralGlyphDef> = ASTRAL_GLYPHS.reduce(
  (acc, g) => {
    acc[g.id] = g;
    return acc;
  },
  {} as Record<AstralGlyphId, AstralGlyphDef>
);

export const ALL_ASTRAL_GLYPH_IDS: AstralGlyphId[] = ASTRAL_GLYPHS.map((g) => g.id);

export const ASTRAL_CONSTELLATION_NODES: AstralConstellationNodeDef[] = [
  {
    id: 'core_origin',
    name: 'Pantheon Star-Core',
    kind: 'core',
    quadrant: 'core',
    x: 500,
    y: 320,
    shardCost: 0,
    accentHex: '#FDE68A',
    summary: 'Tier 10 Astral Origin. Grants +5% All Base Stats as your constellation anchor.',
    stats: { atkPct: 5, magPct: 5, defPct: 5, hpPct: 5 },
  },

  // ── NORTH-WEST: GLASS ASTRAL CANNON ───────────────────────────────────────
  {
    id: 'nw_minor_power',
    name: 'Starlight Conduit',
    kind: 'minor',
    quadrant: 'nw',
    x: 390,
    y: 255,
    shardCost: 2,
    accentHex: '#38BDF8',
    summary: '+8% ATK & +8% MAG',
    stats: { atkPct: 8, magPct: 8 },
  },
  {
    id: 'nw_minor_crit',
    name: 'Comet Focus',
    kind: 'minor',
    quadrant: 'nw',
    x: 280,
    y: 225,
    shardCost: 2,
    accentHex: '#38BDF8',
    summary: '+6% Crit Chance & +8% Elemental Damage',
    stats: { critAdd: 6, elementalPct: 8 },
  },
  {
    id: 'nw_glyph_socket',
    name: 'Nova Glyph Socket',
    kind: 'glyph_socket',
    quadrant: 'nw',
    x: 265,
    y: 135,
    shardCost: 5,
    accentHex: '#7DD3FC',
    glyphRadius: 175,
    summary: 'Socket an Astral Glyph to amplify all unlocked nodes within 175px radius.',
  },
  {
    id: 'nw_rare_prism',
    name: 'Supernova Threshold',
    kind: 'rare',
    quadrant: 'nw',
    x: 350,
    y: 135,
    shardCost: 4,
    accentHex: '#A78BFA',
    summary: '+18% Crit Multiplier, +12% Elemental Damage & +10% Max Ward',
    thresholdReq: {
      label: 'Requires 160+ ATK or MAG',
      check: (s) => Math.max(s.atk, s.mag) >= 160,
    },
    stats: { critMultPct: 18, elementalPct: 12, wardPct: 10 },
  },
  {
    id: 'keystone_glass_cannon',
    name: 'Glass Astral Cannon',
    kind: 'keystone',
    quadrant: 'nw',
    x: 135,
    y: 105,
    shardCost: 8,
    accentHex: '#38BDF8',
    keystoneId: 'glass_astral_cannon',
    summary:
      'KEYSTONE: +45% Total Damage & +30% Crit Multiplier. Caps Max HP at 1 and converts 35% of sacrificed HP into Max Ward (relies purely on Ward).',
    stats: { critMultPct: 30, wardPct: 25 },
  },

  // ── NORTH-EAST: IRONCLAD BASTION ──────────────────────────────────────────
  {
    id: 'ne_minor_armor',
    name: 'Obsidian Bulwark',
    kind: 'minor',
    quadrant: 'ne',
    x: 610,
    y: 255,
    shardCost: 2,
    accentHex: '#FBBF24',
    summary: '+12% DEF & +8% Max Ward',
    stats: { defPct: 12, wardPct: 8 },
  },
  {
    id: 'ne_minor_parry',
    name: 'Sentinel Stance',
    kind: 'minor',
    quadrant: 'ne',
    x: 720,
    y: 225,
    shardCost: 2,
    accentHex: '#FBBF24',
    summary: '+7% Parry/Block & +8% Status Resist',
    stats: { parryBlockAdd: 7, statusResistAdd: 8 },
  },
  {
    id: 'ne_glyph_socket',
    name: 'Bastion Glyph Socket',
    kind: 'glyph_socket',
    quadrant: 'ne',
    x: 735,
    y: 135,
    shardCost: 5,
    accentHex: '#FCD34D',
    glyphRadius: 175,
    summary: 'Socket an Astral Glyph to amplify all unlocked nodes within 175px radius.',
  },
  {
    id: 'ne_rare_fortress',
    name: 'Aegis Citadel Threshold',
    kind: 'rare',
    quadrant: 'ne',
    x: 650,
    y: 135,
    shardCost: 4,
    accentHex: '#F59E0B',
    summary: '+15% DEF, +12% Ward Regen/Turn & +10% Parry/Block',
    thresholdReq: {
      label: 'Requires 120+ DEF',
      check: (s) => s.def >= 120,
    },
    stats: { defPct: 15, wardRegenPct: 12, parryBlockAdd: 10 },
  },
  {
    id: 'keystone_ironclad_bastion',
    name: 'Ironclad Bastion',
    kind: 'keystone',
    quadrant: 'ne',
    x: 865,
    y: 105,
    shardCost: 8,
    accentHex: '#FBBF24',
    keystoneId: 'ironclad_bastion',
    summary:
      'KEYSTONE: Disables Dodge completely. Converts 100% of your Dodge Rating into Armor (DEF) and Parry/Block %.',
    stats: { defPct: 15 },
  },

  // ── SOUTH-WEST: AVATAR OF THE SWARM ───────────────────────────────────────
  {
    id: 'sw_minor_pack',
    name: 'Spirit-Bond Tether',
    kind: 'minor',
    quadrant: 'sw',
    x: 390,
    y: 385,
    shardCost: 2,
    accentHex: '#34D399',
    summary: '+18% Summon & Spirit Pet Damage',
    stats: { summonPowerPct: 18 },
  },
  {
    id: 'sw_minor_haste',
    name: 'Pack Cadence',
    kind: 'minor',
    quadrant: 'sw',
    x: 280,
    y: 415,
    shardCost: 2,
    accentHex: '#34D399',
    summary: '+12% Summon/Pet Speed & +10% Max Resource',
    stats: { summonSpdPct: 12, manaPct: 10 },
  },
  {
    id: 'sw_glyph_socket',
    name: 'Swarm Glyph Socket',
    kind: 'glyph_socket',
    quadrant: 'sw',
    x: 265,
    y: 505,
    shardCost: 5,
    accentHex: '#6EE7B7',
    glyphRadius: 175,
    summary: 'Socket an Astral Glyph to amplify all unlocked nodes within 175px radius.',
  },
  {
    id: 'sw_rare_alpha',
    name: 'Alpha Sovereign Threshold',
    kind: 'rare',
    quadrant: 'sw',
    x: 350,
    y: 505,
    shardCost: 4,
    accentHex: '#10B981',
    summary: '+25% Summon & Spirit Pet Damage, +20% Summon Crit & +12% Max Ward',
    thresholdReq: {
      label: 'Requires 3+ Equipped Active Skills',
      check: (s) => s.activeSkillCount >= 3,
    },
    stats: { summonPowerPct: 25, summonCritAdd: 20, wardPct: 12 },
  },
  {
    id: 'keystone_avatar_swarm',
    name: 'Avatar of the Swarm',
    kind: 'keystone',
    quadrant: 'sw',
    x: 135,
    y: 535,
    shardCost: 8,
    accentHex: '#34D399',
    keystoneId: 'avatar_of_the_swarm',
    summary:
      'KEYSTONE: -50% Direct Player Damage. Grants +120% Damage & +50% Speed (bonus extra strike!) to all Summons, Spirit Pets, Shadow Decoys & Abominations.',
    stats: { summonPowerPct: 120, summonSpdPct: 50 },
  },

  // ── SOUTH-EAST: HEMORRHAGIC PACT ──────────────────────────────────────────
  {
    id: 'se_minor_bleed',
    name: 'Arterial Vein',
    kind: 'minor',
    quadrant: 'se',
    x: 610,
    y: 385,
    shardCost: 2,
    accentHex: '#FB7185',
    summary: '+14% Bleed & True Damage',
    stats: { bleedTruePct: 14 },
  },
  {
    id: 'se_minor_vitality',
    name: 'Crimson Pulse',
    kind: 'minor',
    quadrant: 'se',
    x: 720,
    y: 415,
    shardCost: 2,
    accentHex: '#FB7185',
    summary: '+10% Max HP & +6% Crit Chance',
    stats: { hpPct: 10, critAdd: 6 },
  },
  {
    id: 'se_glyph_socket',
    name: 'Blood Glyph Socket',
    kind: 'glyph_socket',
    quadrant: 'se',
    x: 735,
    y: 505,
    shardCost: 5,
    accentHex: '#FDA4AF',
    glyphRadius: 175,
    summary: 'Socket an Astral Glyph to amplify all unlocked nodes within 175px radius.',
  },
  {
    id: 'se_rare_hemorrhage',
    name: 'Exsanguination Threshold',
    kind: 'rare',
    quadrant: 'se',
    x: 650,
    y: 505,
    shardCost: 4,
    accentHex: '#F43F5E',
    summary: '+20% Bleed & True Damage, +10% Armor Pierce & +10% Max HP',
    thresholdReq: {
      label: 'Requires 140+ ATK or MAG',
      check: (s) => Math.max(s.atk, s.mag) >= 140,
    },
    stats: { bleedTruePct: 20, armorPiercePct: 10, hpPct: 10 },
  },
  {
    id: 'keystone_hemorrhagic_pact',
    name: 'Hemorrhagic Pact',
    kind: 'keystone',
    quadrant: 'se',
    x: 865,
    y: 535,
    shardCost: 8,
    accentHex: '#FB7185',
    keystoneId: 'hemorrhagic_pact',
    summary:
      'KEYSTONE: Disables all direct Healing. Converts 40% of Bleed and True Damage dealt into uncapped Blood-Ward.',
    stats: { bleedTruePct: 20 },
  },
];

export const ASTRAL_CONSTELLATION_NODE_MAP: Record<string, AstralConstellationNodeDef> =
  ASTRAL_CONSTELLATION_NODES.reduce((acc, n) => {
    acc[n.id] = n;
    return acc;
  }, {} as Record<string, AstralConstellationNodeDef>);

export const ASTRAL_CONSTELLATION_EDGES: [string, string][] = [
  // Core spokes
  ['core_origin', 'nw_minor_power'],
  ['core_origin', 'ne_minor_armor'],
  ['core_origin', 'sw_minor_pack'],
  ['core_origin', 'se_minor_bleed'],

  // NW quadrant
  ['nw_minor_power', 'nw_minor_crit'],
  ['nw_minor_power', 'nw_rare_prism'],
  ['nw_minor_crit', 'nw_glyph_socket'],
  ['nw_rare_prism', 'nw_glyph_socket'],
  ['nw_glyph_socket', 'keystone_glass_cannon'],
  ['nw_minor_crit', 'keystone_glass_cannon'],

  // NE quadrant
  ['ne_minor_armor', 'ne_minor_parry'],
  ['ne_minor_armor', 'ne_rare_fortress'],
  ['ne_minor_parry', 'ne_glyph_socket'],
  ['ne_rare_fortress', 'ne_glyph_socket'],
  ['ne_glyph_socket', 'keystone_ironclad_bastion'],
  ['ne_minor_parry', 'keystone_ironclad_bastion'],

  // SW quadrant
  ['sw_minor_pack', 'sw_minor_haste'],
  ['sw_minor_pack', 'sw_rare_alpha'],
  ['sw_minor_haste', 'sw_glyph_socket'],
  ['sw_rare_alpha', 'sw_glyph_socket'],
  ['sw_glyph_socket', 'keystone_avatar_swarm'],
  ['sw_minor_haste', 'keystone_avatar_swarm'],

  // SE quadrant
  ['se_minor_bleed', 'se_minor_vitality'],
  ['se_minor_bleed', 'se_rare_hemorrhage'],
  ['se_minor_vitality', 'se_glyph_socket'],
  ['se_rare_hemorrhage', 'se_glyph_socket'],
  ['se_glyph_socket', 'keystone_hemorrhagic_pact'],
  ['se_minor_vitality', 'keystone_hemorrhagic_pact'],
];

export function createDefaultAstralConstellationState(): AstralConstellationState {
  return {
    unlockedNodeIds: ['core_origin'],
    socketedGlyphs: {},
    glyphLevels: {},
    unlockedGlyphIds: [],
  };
}

export function sanitizeAstralConstellationState(
  raw?: Partial<AstralConstellationState> | null
): AstralConstellationState {
  const validNodes = new Set<string>(['core_origin']);
  if (Array.isArray(raw?.unlockedNodeIds)) {
    for (const id of raw.unlockedNodeIds) {
      if (typeof id === 'string' && id in ASTRAL_CONSTELLATION_NODE_MAP) {
        validNodes.add(id);
      }
    }
  }

  const unlockedGlyphs: AstralGlyphId[] = Array.isArray(raw?.unlockedGlyphIds)
    ? Array.from(
        new Set(
          raw.unlockedGlyphIds.filter(
            (id): id is AstralGlyphId => typeof id === 'string' && id in ASTRAL_GLYPH_BY_ID
          )
        )
      )
    : [];

  const glyphLevels: Partial<Record<AstralGlyphId, number>> = {};
  for (const gId of unlockedGlyphs) {
    const rawLv = raw?.glyphLevels?.[gId] ?? 1;
    glyphLevels[gId] = Math.max(1, Math.min(5, Math.floor(rawLv)));
  }

  const socketedGlyphs: Record<string, AstralGlyphId | null> = {};
  const usedGlyphs = new Set<AstralGlyphId>();
  if (raw?.socketedGlyphs && typeof raw.socketedGlyphs === 'object') {
    for (const [nodeId, gId] of Object.entries(raw.socketedGlyphs)) {
      const nodeDef = ASTRAL_CONSTELLATION_NODE_MAP[nodeId];
      if (!nodeDef || nodeDef.kind !== 'glyph_socket' || !validNodes.has(nodeId)) continue;
      if (gId && unlockedGlyphs.includes(gId) && !usedGlyphs.has(gId)) {
        usedGlyphs.add(gId);
        socketedGlyphs[nodeId] = gId;
      } else {
        socketedGlyphs[nodeId] = null;
      }
    }
  }

  return {
    unlockedNodeIds: Array.from(validNodes),
    socketedGlyphs,
    glyphLevels,
    unlockedGlyphIds: unlockedGlyphs,
  };
}

export function isAstralConstellationUnlocked(
  hero: Pick<HeroBuildState, 'tier' | 'unlockedSubClasses' | 'defeatedBossIds'> &
    Partial<Pick<HeroBuildState, 'archetype' | 'gauntletHighestFloor' | 'vanHelsingQuest'>>,
  forgeEndgame?: LocalForgeEndgameSave | null
): boolean {
  return isEndgameAscensionUnlocked(
    {
      ...hero,
      archetype: hero.archetype ?? 'warrior',
    },
    forgeEndgame
  );
}

export function getNeighborsOfNode(nodeId: string): string[] {
  const out: string[] = [];
  for (const [a, b] of ASTRAL_CONSTELLATION_EDGES) {
    if (a === nodeId) out.push(b);
    else if (b === nodeId) out.push(a);
  }
  return out;
}

export function isConstellationConnected(unlockedIds: Set<string>): boolean {
  if (!unlockedIds.has('core_origin')) return false;
  const visited = new Set<string>(['core_origin']);
  const queue = ['core_origin'];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const next of getNeighborsOfNode(cur)) {
      if (unlockedIds.has(next) && !visited.has(next)) {
        visited.add(next);
        queue.push(next);
      }
    }
  }
  return visited.size === unlockedIds.size;
}

export function canUnlockConstellationNode(
  state: AstralConstellationState,
  nodeId: string,
  statsSnapshot: { atk: number; mag: number; def: number; spd: number; activeSkillCount: number }
): { ok: boolean; reason?: string } {
  const def = ASTRAL_CONSTELLATION_NODE_MAP[nodeId];
  if (!def) return { ok: false, reason: 'Unknown node.' };
  const unlocked = new Set(state.unlockedNodeIds);
  if (unlocked.has(nodeId)) return { ok: false, reason: 'Already allocated.' };
  const hasAdjacent = getNeighborsOfNode(nodeId).some((n) => unlocked.has(n));
  if (!hasAdjacent) {
    return { ok: false, reason: 'Must connect to an already allocated star-node.' };
  }
  if (def.thresholdReq && !def.thresholdReq.check(statsSnapshot)) {
    return { ok: false, reason: def.thresholdReq.label };
  }
  return { ok: true };
}

export function canRefundConstellationNode(
  state: AstralConstellationState,
  nodeId: string
): boolean {
  if (nodeId === 'core_origin') return false;
  const unlocked = new Set(state.unlockedNodeIds);
  if (!unlocked.has(nodeId)) return false;
  unlocked.delete(nodeId);
  return isConstellationConnected(unlocked);
}

export function getNodesWithinGlyphRadius(socketNodeId: string): string[] {
  const socketDef = ASTRAL_CONSTELLATION_NODE_MAP[socketNodeId];
  if (!socketDef || socketDef.kind !== 'glyph_socket') return [];
  const radius = socketDef.glyphRadius ?? 175;
  return ASTRAL_CONSTELLATION_NODES.filter((n) => {
    if (n.id === socketNodeId || n.kind === 'core' || n.kind === 'glyph_socket') return false;
    const dx = n.x - socketDef.x;
    const dy = n.y - socketDef.y;
    return Math.hypot(dx, dy) <= radius;
  }).map((n) => n.id);
}

export interface ComputedAstralConstellationBonuses extends Required<ConstellationStatPayload> {
  allocatedCount: number;
  hasGlassAstralCannon: boolean;
  hasIroncladBastion: boolean;
  hasAvatarOfTheSwarm: boolean;
  hasHemorrhagicPact: boolean;
  activeKeystones: AstralKeystoneId[];
  amplifiedNodeIds: Record<string, number>; // nodeId -> total multiplier e.g. 1.35
}

export function computeAstralConstellationBonuses(
  hero: Pick<HeroBuildState, 'tier' | 'unlockedSubClasses' | 'defeatedBossIds' | 'astralConstellation'>,
  forgeEndgame?: LocalForgeEndgameSave | null
): ComputedAstralConstellationBonuses {
  const out: ComputedAstralConstellationBonuses = {
    atkPct: 0,
    magPct: 0,
    defPct: 0,
    spdPct: 0,
    hpPct: 0,
    wardPct: 0,
    manaPct: 0,
    critAdd: 0,
    critMultPct: 0,
    elementalPct: 0,
    bleedTruePct: 0,
    summonPowerPct: 0,
    summonSpdPct: 0,
    summonCritAdd: 0,
    parryBlockAdd: 0,
    wardRegenPct: 0,
    statusResistAdd: 0,
    armorPiercePct: 0,
    allocatedCount: 0,
    hasGlassAstralCannon: false,
    hasIroncladBastion: false,
    hasAvatarOfTheSwarm: false,
    hasHemorrhagicPact: false,
    activeKeystones: [],
    amplifiedNodeIds: {},
  };

  if (!isAstralConstellationUnlocked(hero, forgeEndgame)) {
    return out;
  }

  const state = sanitizeAstralConstellationState(hero.astralConstellation);
  const unlockedSet = new Set(state.unlockedNodeIds);
  out.allocatedCount = unlockedSet.size;

  // Compute Glyph amplification per node in radius + per-node bonus
  const amplifiedNodeIds: Record<string, number> = {};
  for (const [socketId, gId] of Object.entries(state.socketedGlyphs)) {
    if (!gId || !unlockedSet.has(socketId)) continue;
    const glyph = ASTRAL_GLYPH_BY_ID[gId];
    if (!glyph) continue;
    const lv = Math.max(1, Math.min(glyph.maxLevel, state.glyphLevels[gId] ?? 1));
    const ampFraction = (glyph.baseNodeAmplifyPct + (lv - 1) * glyph.perLevelAmplifyPct) / 100;
    const inRadius = getNodesWithinGlyphRadius(socketId).filter((nId) => unlockedSet.has(nId));
    for (const nId of inRadius) {
      amplifiedNodeIds[nId] = (amplifiedNodeIds[nId] ?? 1) + ampFraction;
    }
    if (inRadius.length > 0) {
      out[glyph.perInRadiusStat] += glyph.perInRadiusValue * inRadius.length;
    }
  }
  out.amplifiedNodeIds = amplifiedNodeIds;

  for (const nodeId of unlockedSet) {
    const def = ASTRAL_CONSTELLATION_NODE_MAP[nodeId];
    if (!def) continue;
    const mult = def.kind === 'keystone' || def.kind === 'core' ? 1 : (amplifiedNodeIds[nodeId] ?? 1);
    if (def.stats) {
      for (const [k, v] of Object.entries(def.stats) as [keyof ConstellationStatPayload, number | undefined][]) {
        if (typeof v === 'number' && v !== 0) {
          out[k] += Math.round(v * mult);
        }
      }
    }
    if (def.keystoneId) {
      out.activeKeystones.push(def.keystoneId);
      if (def.keystoneId === 'glass_astral_cannon') out.hasGlassAstralCannon = true;
      if (def.keystoneId === 'ironclad_bastion') out.hasIroncladBastion = true;
      if (def.keystoneId === 'avatar_of_the_swarm') out.hasAvatarOfTheSwarm = true;
      if (def.keystoneId === 'hemorrhagic_pact') out.hasHemorrhagicPact = true;
    }
  }

  return out;
}

export function getGlyphUpgradeCostShards(currentLevel: number): number | null {
  if (currentLevel >= 5) return null;
  return 4 + currentLevel * 3; // Lv1->2: 7, 2->3: 10, 3->4: 13, 4->5: 16
}

export function rollAstralGlyphReward(
  currentUnlocked: AstralGlyphId[],
  guaranteedOnClear = true
): { droppedGlyphId: AstralGlyphId; isLevelUp: boolean } | null {
  if (!guaranteedOnClear && Math.random() > 0.45) return null;
  const missing = ALL_ASTRAL_GLYPH_IDS.filter((id) => !currentUnlocked.includes(id));
  if (missing.length > 0) {
    const pick = missing[Math.floor(Math.random() * missing.length)];
    return { droppedGlyphId: pick, isLevelUp: false };
  }
  const pick = ALL_ASTRAL_GLYPH_IDS[Math.floor(Math.random() * ALL_ASTRAL_GLYPH_IDS.length)];
  return { droppedGlyphId: pick, isLevelUp: true };
}
