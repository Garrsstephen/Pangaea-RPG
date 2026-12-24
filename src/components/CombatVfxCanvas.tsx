import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import { ElementType, StatusEffectId } from '../data/classData';
import { ActiveStatusEffect } from '../data/combatData';
import { VfxSkillVariant } from '../utils/combatVfxTypes';
import { VfxQuality } from '../utils/performanceSettings';
import {
  resolveVfxElementFamily,
  type VfxElementFamily,
} from '../utils/sprites/elementalVfxAtlas';
import {
  type CasterFaction,
  type CombatReactionTag,
  type SkillTravelArchetype,
} from '../utils/unifiedSkillTravel';

export type VfxCastArchetype =
  | 'spell'
  | 'martial'
  | 'heal'
  | 'ward'
  | 'buff'
  | 'debuff'
  | 'summon'
  | 'synergy';

export type VfxImpactKind =
  | 'physical'
  | 'magic'
  | 'status'
  | 'synergy'
  | 'wave'
  | 'kelp';

export type VfxActorSlot =
  | 'hero'
  | 'enemy'
  | 'heroPet'
  | 'enemyPet'
  | 'heroSummon'
  | 'enemySummon';

export interface CombatVfxCanvasHandle {
  emitCast: (opts: {
    actor: 'hero' | 'enemy';
    archetype: VfxCastArchetype;
    element: ElementType;
    color: string;
    variant?: VfxSkillVariant;
    secondaryElement?: ElementType;
    hitCount?: number;
  }) => void;
  emitProjectile: (opts: {
    direction: 'to-enemy' | 'to-hero';
    element: ElementType;
    color: string;
    fromSlot?: VfxActorSlot;
    variant?: VfxSkillVariant;
    secondaryElement?: ElementType;
    hitCount?: number;
    /** Optional specific enemy target ID ('lead' or add ID) to anchor destination in multi-enemy formations */
    targetId?: string;
    /** Optional source enemy target ID when bouncing or firing from an add */
    fromTargetId?: string;
  }) => void;
  emitImpact: (opts: {
    target: 'hero' | 'enemy';
    kind: VfxImpactKind;
    element?: ElementType;
    color: string;
    variant?: VfxSkillVariant;
    secondaryElement?: ElementType;
    hitCount?: number;
    /** Optional specific enemy target ID ('lead' or add ID) in multi-enemy formations */
    targetId?: string;
    /** Visual intensity multiplier (e.g. 1.0 primary/AoE, 0.72 cleave splash, 0.8 chain hop, 0.78 barrage hit) */
    intensityScale?: number;
  }) => void;
  emitChainHop: (opts: {
    fromTargetId: string;
    toTargetId: string;
    element: ElementType;
    color?: string;
    hopIndex?: number;
  }) => void;
  emitUnitAction: (opts: {
    actor: VfxActorSlot;
    kind: string;
    color?: string;
    targetId?: string;
  }) => void;
  emitDodge: (actor: 'hero' | 'enemy', color?: string, targetId?: string) => void;
  emitPetBarrier: (actor: 'hero' | 'enemy', color: string) => void;
  emitTravelSkill: (opts: {
    casterFaction: CasterFaction;
    element: ElementType;
    skillName?: string;
    archetype: SkillTravelArchetype;
    vfxVariant?: 'ward' | 'nova';
    isSnowmanHit?: boolean;
    color?: string;
    /** Dynamic intensity multiplier derived from spell power / damage / crit (0.7..2.0) */
    powerScale?: number;
    /** Dynamic AoE / sweep radius multiplier (0.75..1.8) */
    areaRadius?: number;
    /** Dynamic projectile / dash travel speed multiplier (0.75..1.6) */
    velocity?: number;
    /** Status payloads carried by the skill to drive procedural status accents */
    statusPayload?: StatusEffectId[];
    /** Deterministic elemental/status reaction tag for signature procedural bursts */
    reactionTag?: CombatReactionTag;
    /** Optional wind-up telegraph duration in ms before the strike executes */
    telegraphMs?: number;
    isCrit?: boolean;
    /** Optional specific enemy target ID ('lead' or add ID) */
    targetId?: string;
  }) => void;
  emitGroundDecal: (opts: {
    target: 'hero' | 'enemy';
    targetId?: string;
    kind: 'scorch' | 'crack' | 'blood' | 'frost' | 'astral';
    color?: string;
    scale?: number;
  }) => void;
  clearAll: () => void;
}

interface CombatVfxCanvasProps {
  stageRef: React.RefObject<HTMLElement | null>;
  heroBoxRef: React.RefObject<HTMLElement | null>;
  enemyBoxRef: React.RefObject<HTMLElement | null>;
  /** Optional map of rendered DOM nodes keyed by enemy targetId ('lead' and each add ID) */
  enemyTargetRefs?: React.RefObject<Map<string, HTMLElement | null>>;
  heroPetBoxRef?: React.RefObject<HTMLElement | null>;
  enemyPetBoxRef?: React.RefObject<HTMLElement | null>;
  heroSummonsBoxRef?: React.RefObject<HTMLElement | null>;
  enemySummonsBoxRef?: React.RefObject<HTMLElement | null>;
  vfxQuality: VfxQuality;
  reduceAnimations: boolean;
  reduceCameraShake: boolean;
  heroStatuses: ActiveStatusEffect[];
  enemyStatuses: ActiveStatusEffect[];
  additionalEnemyStatuses?: Array<{
    id: string;
    statuses: ActiveStatusEffect[];
    alive: boolean;
  }>;
  windEvadeActive: boolean;
  heroAlive: boolean;
  enemyAlive: boolean;
  heroHasBuffs?: boolean;
  heroHasDebuffs?: boolean;
  heroHasRegen?: boolean;
  heroHasWard?: boolean;
  enemyHasBuffs?: boolean;
  enemyHasDebuffs?: boolean;
  enemyHasRegen?: boolean;
  enemyHasWard?: boolean;
  enemyHasRimePlateBastion?: boolean;
  enemyCoreCollapsed?: boolean;
}

interface AnchorBox {
  cx: number;
  cy: number;
  feetY: number;
  w: number;
  h: number;
}

interface RgbColor {
  r: number;
  g: number;
  b: number;
}

const DEFAULT_ELEMENT_COLORS: Record<ElementType, { core: string; mid: string; glow: string; dark: string }> = {
  physical: { core: '#FFFBEB', mid: '#FDE68A', glow: '#F59E0B', dark: '#78350F' },
  fire: { core: '#FFFBEB', mid: '#FACC15', glow: '#F97316', dark: '#7F1D1D' },
  water: { core: '#F0F9FF', mid: '#7DD3FC', glow: '#0EA5E9', dark: '#0C4A6E' },
  storm: { core: '#EFF6FF', mid: '#93C5FD', glow: '#3B82F6', dark: '#1E3A8A' },
  earth: { core: '#ECFDF5', mid: '#6EE7B7', glow: '#10B981', dark: '#064E3B' },
  wind: { core: '#F0FDFA', mid: '#99F6E4', glow: '#14B8A6', dark: '#115E59' },
  blood: { core: '#FFE4E6', mid: '#FB7185', glow: '#E11D48', dark: '#881337' },
  curse: { core: '#F5F3FF', mid: '#C084FC', glow: '#9333EA', dark: '#3B0764' },
  astral: { core: '#FFFFFF', mid: '#FDE047', glow: '#7DD3FC', dark: '#0C4A6E' },
};

function parseHexRgb(hex: string | undefined, fallback: RgbColor = { r: 251, g: 191, b: 36 }): RgbColor {
  if (!hex) return fallback;
  const clean = hex.trim().replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) return { r, g, b };
  }
  if (clean.length === 6) {
    const n = parseInt(clean, 16);
    if (!Number.isNaN(n)) return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }
  return fallback;
}

function rgbaStr(c: RgbColor, a: number): string {
  return `rgba(${c.r},${c.g},${c.b},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  drag: number;
  size: number;
  endSize: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  coreColor: RgbColor;
  alpha: number;
  additive: boolean;
  kind:
    | 'ember'
    | 'smoke'
    | 'droplet'
    | 'spark'
    | 'shard'
    | 'star'
    | 'bubble'
    | 'ribbon'
    | 'dust'
    | 'blood'
    | 'wisp'
    | 'pixel_rune'
    | 'pixel_plus'
    | 'pixel_frost';
  angle: number;
  vAngle: number;
  stretch?: number;
  seed: number;
}

interface LightningBranch {
  points: Array<{ x: number; y: number }>;
  width: number;
  alpha: number;
}

interface LightningEffect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  coreColor: RgbColor;
  branches: LightningBranch[];
  rejitterAccum: number;
  forkCount: number;
  spread: number;
}

interface SlashArcEffect {
  x: number;
  y: number;
  radius: number;
  startAngle: number;
  endAngle: number;
  tiltAngle: number;
  thickness: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  coreColor: RgbColor;
  direction: 1 | -1;
}

interface ShockRingEffect {
  x: number;
  y: number;
  r0: number;
  r1: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  coreColor: RgbColor;
  lineWidth: number;
  perspectiveY: number;
  dashed?: boolean;
  rotSpeed?: number;
}

interface FloorSealEffect {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  archetype: VfxCastArchetype;
  element: ElementType;
  rotation: number;
  pillarHeight: number;
}

interface FlareBloomEffect {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  coreColor: RgbColor;
  rays: number;
  spin: number;
}

interface HexBarrierEffect {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: RgbColor;
}

interface RockSpireEffect {
  x: number;
  y: number;
  baseY: number;
  width: number;
  height: number;
  tilt: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  variant: 'spire' | 'boulder' | 'orbiter';
  orbitOffsetX?: number;
  orbitOffsetY?: number;
}

interface GroundFissureEffect {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  cracks: Array<Array<{ x: number; y: number }>>;
}

interface GroundDecalEffect {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  kind: 'scorch' | 'crack' | 'blood' | 'frost' | 'astral';
  color: RgbColor;
  brightColor: RgbColor;
  life: number;
  maxLife: number;
  seed: number;
}

interface FlamePlumeEffect {
  x: number;
  baseY: number;
  width: number;
  height: number;
  tilt: number;
  swayPhase: number;
  swayFreq: number;
  life: number;
  maxLife: number;
  outerColor: RgbColor;
  midColor: RgbColor;
  coreColor: RgbColor;
  additive: boolean;
}

interface WaterJetEffect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  coreColor: RgbColor;
  sprayAccum: number;
}

interface MeteorCometEffect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  radius: number;
  life: number;
  maxLife: number;
  blueColor: RgbColor;
  goldColor: RgbColor;
  coreColor: RgbColor;
  trailAccum: number;
  impactTriggered: boolean;
}

interface HexSigilEffect {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  darkColor: RgbColor;
  perspectiveY: number;
  showChains: boolean;
  showEye: boolean;
}

interface WindCycloneEffect {
  x: number;
  feetY: number;
  height: number;
  baseRadius: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  coreColor: RgbColor;
}

interface ProjectileEffect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  life: number;
  maxLife: number;
  element: ElementType;
  secondaryElement?: ElementType;
  color: RgbColor;
  brightColor: RgbColor;
  coreColor: RgbColor;
  darkColor: RgbColor;
  secColor?: RgbColor;
  secBrightColor?: RgbColor;
  isHybridWave?: boolean;
  variant?: VfxSkillVariant;
  trailAccum: number;
}

interface DashGhostEffect {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  life: number;
  maxLife: number;
  color: RgbColor;
}

interface BeamRayEffect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  width: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  coreColor: RgbColor;
  secColor?: RgbColor;
  sparkAccum: number;
}

interface ArrowEffect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  coreColor: RgbColor;
  isBolt: boolean;
  length: number;
  trailAccum: number;
}

interface SpiritSwordEffect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  coreColor: RgbColor;
  length: number;
  trailAccum: number;
}

interface SiphonOrbEffect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: RgbColor;
  coreColor: RgbColor;
}

interface SkyPortalEffect {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: RgbColor;
  brightColor: RgbColor;
  coreColor: RgbColor;
}

interface TravelSpriteAfterimage {
  x: number;
  y: number;
  rotation: number;
  scale: number;
  alpha: number;
  stretch: number;
}

interface TravelSpriteVfxEffect {
  element: VfxElementFamily;
  archetype: SkillTravelArchetype | 'projectile_impact';
  vfxVariant: 'ward' | 'nova';
  casterFaction: CasterFaction;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  x: number;
  y: number;
  anchorX: number;
  anchorY: number;
  targetFeetY: number;
  elapsedTime: number;
  duration: number;
  telegraphRatio: number;
  scale: number;
  powerScale: number;
  areaScale: number;
  velocityScale: number;
  alpha: number;
  rotation: number;
  isSnowmanHit?: boolean;
  isCrit?: boolean;
  colorHex?: string;
  statusPayload: StatusEffectId[];
  reactionTag?: CombatReactionTag;
  trailAccum: number;
  afterimageAccum: number;
  afterimages: TravelSpriteAfterimage[];
  impactBurstDone: boolean;
  reactionBurstDone: boolean;
  seed: number;
}

function buildJaggedBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  displace: number,
  iterations = 4
): Array<{ x: number; y: number }> {
  let pts: Array<{ x: number; y: number }> = [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];
  let disp = displace;
  for (let iter = 0; iter < iterations; iter++) {
    const next: Array<{ x: number; y: number }> = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const mx = (p0.x + p1.x) * 0.5;
      const my = (p0.y + p1.y) * 0.5;
      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const offset = (Math.random() - 0.5) * 2 * disp;
      next.push({ x: mx + nx * offset, y: my + ny * offset });
      next.push(p1);
    }
    pts = next;
    disp *= 0.52;
  }
  return pts;
}

function generateLightningBranches(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  spread: number,
  forkCount: number
): LightningBranch[] {
  const main = buildJaggedBolt(x1, y1, x2, y2, spread, 4);
  const branches: LightningBranch[] = [{ points: main, width: 3.4, alpha: 1 }];
  const dx = x2 - x1;
  const dy = y2 - y1;
  for (let f = 0; f < forkCount; f++) {
    const idx = Math.max(2, Math.min(main.length - 3, Math.floor(randRange(0.18, 0.78) * main.length)));
    const origin = main[idx];
    const side = f % 2 === 0 ? 1 : -1;
    const tx = origin.x + dx * randRange(0.18, 0.36) + side * randRange(22, 62);
    const ty = origin.y + dy * randRange(0.22, 0.42) + randRange(-24, 34);
    branches.push({
      points: buildJaggedBolt(origin.x, origin.y, tx, ty, spread * 0.55, 3),
      width: randRange(1.3, 2.1),
      alpha: randRange(0.58, 0.85),
    });
  }
  return branches;
}

function generateFloorCracks(radius: number, rayCount: number): Array<Array<{ x: number; y: number }>> {
  const cracks: Array<Array<{ x: number; y: number }>> = [];
  for (let r = 0; r < rayCount; r++) {
    const baseAngle = (r / rayCount) * Math.PI * 2 + randRange(-0.22, 0.22);
    const segs = 4;
    const pts: Array<{ x: number; y: number }> = [{ x: 0, y: 0 }];
    for (let s = 1; s <= segs; s++) {
      const dist = (s / segs) * radius * randRange(0.78, 1.15);
      const jitterAng = baseAngle + randRange(-0.28, 0.28);
      pts.push({
        x: Math.cos(jitterAng) * dist,
        y: Math.sin(jitterAng) * dist * 0.42,
      });
    }
    cracks.push(pts);
  }
  return cracks;
}

export const CombatVfxCanvas = forwardRef<CombatVfxCanvasHandle, CombatVfxCanvasProps>(
  function CombatVfxCanvas(
    {
      stageRef,
      heroBoxRef,
      enemyBoxRef,
      enemyTargetRefs,
      heroPetBoxRef,
      enemyPetBoxRef,
      heroSummonsBoxRef,
      enemySummonsBoxRef,
      vfxQuality,
      reduceAnimations,
      reduceCameraShake,
      heroStatuses,
      enemyStatuses,
      additionalEnemyStatuses = [],
      windEvadeActive,
      heroAlive,
      enemyAlive,
      heroHasBuffs = false,
      heroHasDebuffs = false,
      heroHasRegen = false,
      heroHasWard = false,
      enemyHasBuffs = false,
      enemyHasDebuffs = false,
      enemyHasRegen = false,
      enemyHasWard = false,
      enemyHasRimePlateBastion = false,
      enemyCoreCollapsed = false,
    },
    ref
  ) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const qualityRef = useRef<VfxQuality>(vfxQuality);
    const reduceAnimRef = useRef<boolean>(reduceAnimations);
    const reduceShakeRef = useRef<boolean>(reduceCameraShake);
    const heroStatusRef = useRef<ActiveStatusEffect[]>(heroStatuses);
    const enemyStatusRef = useRef<ActiveStatusEffect[]>(enemyStatuses);
    const additionalEnemyStatusesRef = useRef<
      Array<{ id: string; statuses: ActiveStatusEffect[]; alive: boolean }>
    >(additionalEnemyStatuses);
    const windEvadeRef = useRef<boolean>(windEvadeActive);
    const heroAliveRef = useRef<boolean>(heroAlive);
    const enemyAliveRef = useRef<boolean>(enemyAlive);
    const enemyBastionRef = useRef<boolean>(enemyHasRimePlateBastion);
    const enemyCoreCollapsedRef = useRef<boolean>(enemyCoreCollapsed);
    const heroAuraFlagsRef = useRef({
      hasBuffs: heroHasBuffs,
      hasDebuffs: heroHasDebuffs,
      hasRegen: heroHasRegen,
      hasWard: heroHasWard,
    });
    const enemyAuraFlagsRef = useRef({
      hasBuffs: enemyHasBuffs,
      hasDebuffs: enemyHasDebuffs,
      hasRegen: enemyHasRegen,
      hasWard: enemyHasWard,
    });

    qualityRef.current = vfxQuality;
    reduceAnimRef.current = reduceAnimations;
    reduceShakeRef.current = reduceCameraShake;
    heroStatusRef.current = heroStatuses;
    enemyStatusRef.current = enemyStatuses;
    additionalEnemyStatusesRef.current = additionalEnemyStatuses;
    windEvadeRef.current = windEvadeActive;
    heroAliveRef.current = heroAlive;
    enemyAliveRef.current = enemyAlive;
    enemyBastionRef.current = enemyHasRimePlateBastion;
    enemyCoreCollapsedRef.current = enemyCoreCollapsed;
    heroAuraFlagsRef.current = {
      hasBuffs: heroHasBuffs,
      hasDebuffs: heroHasDebuffs,
      hasRegen: heroHasRegen,
      hasWard: heroHasWard,
    };
    enemyAuraFlagsRef.current = {
      hasBuffs: enemyHasBuffs,
      hasDebuffs: enemyHasDebuffs,
      hasRegen: enemyHasRegen,
      hasWard: enemyHasWard,
    };

    // Imperative effect pools
    const particlesRef = useRef<Particle[]>([]);
    const lightningRef = useRef<LightningEffect[]>([]);
    const slashesRef = useRef<SlashArcEffect[]>([]);
    const ringsRef = useRef<ShockRingEffect[]>([]);
    const sealsRef = useRef<FloorSealEffect[]>([]);
    const flaresRef = useRef<FlareBloomEffect[]>([]);
    const hexBarriersRef = useRef<HexBarrierEffect[]>([]);
    const spiresRef = useRef<RockSpireEffect[]>([]);
    const fissuresRef = useRef<GroundFissureEffect[]>([]);
    const groundDecalsRef = useRef<GroundDecalEffect[]>([]);
    const flamesRef = useRef<FlamePlumeEffect[]>([]);
    const waterJetsRef = useRef<WaterJetEffect[]>([]);
    const meteorsRef = useRef<MeteorCometEffect[]>([]);
    const hexSigilsRef = useRef<HexSigilEffect[]>([]);
    const cyclonesRef = useRef<WindCycloneEffect[]>([]);
    const projectilesRef = useRef<ProjectileEffect[]>([]);
    const ghostsRef = useRef<DashGhostEffect[]>([]);
    const beamRaysRef = useRef<BeamRayEffect[]>([]);
    const arrowsRef = useRef<ArrowEffect[]>([]);
    const spiritSwordsRef = useRef<SpiritSwordEffect[]>([]);
    const siphonOrbsRef = useRef<SiphonOrbEffect[]>([]);
    const skyPortalsRef = useRef<SkyPortalEffect[]>([]);
    const travelSpritesRef = useRef<TravelSpriteVfxEffect[]>([]);

    const anchorCacheRef = useRef<Partial<Record<VfxActorSlot, { box: AnchorBox; ts: number }>>>({});
    const targetAnchorCacheRef = useRef<Map<string, { box: AnchorBox; ts: number }>>(new Map());

    const getAnchor = (slot: VfxActorSlot, forceRefresh = false): AnchorBox => {
      const nowMs = performance.now();
      const cached = anchorCacheRef.current[slot];
      if (!forceRefresh && cached && nowMs - cached.ts < 250) {
        return cached.box;
      }

      const stageEl = stageRef.current;
      const stageRect = stageEl?.getBoundingClientRect();
      const targetEl =
        slot === 'hero'
          ? heroBoxRef.current
          : slot === 'enemy'
            ? enemyBoxRef.current
            : slot === 'heroPet'
              ? heroPetBoxRef?.current ?? heroBoxRef.current
              : slot === 'enemyPet'
                ? enemyPetBoxRef?.current ?? enemyBoxRef.current
                : slot === 'heroSummon'
                  ? heroSummonsBoxRef?.current ?? heroBoxRef.current
                  : enemySummonsBoxRef?.current ?? enemyBoxRef.current;

      if (stageRect && targetEl) {
        const r = targetEl.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          const box: AnchorBox = {
            cx: r.left - stageRect.left + r.width * 0.5,
            cy: r.top - stageRect.top + r.height * 0.46,
            feetY: r.bottom - stageRect.top - 4,
            w: r.width,
            h: r.height,
          };
          anchorCacheRef.current[slot] = { box, ts: nowMs };
          return box;
        }
      }

      const fallbackW = stageRect?.width ?? 760;
      const fallbackH = stageRect?.height ?? 340;
      const isLeft = slot === 'hero' || slot === 'heroPet' || slot === 'heroSummon';
      return {
        cx: fallbackW * (isLeft ? 0.23 : 0.77),
        cy: fallbackH * (slot === 'heroPet' || slot === 'enemyPet' ? 0.34 : 0.54),
        feetY: fallbackH * 0.72,
        w: 112,
        h: 112,
      };
    };

    /**
     * Resolves the exact live rendered DOM bounding box for any enemy in a multi-enemy formation
     * ('lead' or any individual add instance ID), falling back cleanly to the lead enemy anchor.
     */
    const getEnemyTargetAnchor = (targetId?: string, forceRefresh = false): AnchorBox => {
      if (!targetId || targetId === 'lead') {
        const leadMapEl = enemyTargetRefs?.current?.get('lead');
        const stageRect = stageRef.current?.getBoundingClientRect();
        if (stageRect && leadMapEl) {
          const r = leadMapEl.getBoundingClientRect();
          if (r.width > 0 && r.height > 0) {
            return {
              cx: r.left - stageRect.left + r.width * 0.5,
              cy: r.top - stageRect.top + r.height * 0.44,
              feetY: r.bottom - stageRect.top - 4,
              w: r.width,
              h: r.height,
            };
          }
        }
        return getAnchor('enemy', forceRefresh);
      }

      const nowMs = performance.now();
      const cached = targetAnchorCacheRef.current.get(targetId);
      if (!forceRefresh && cached && nowMs - cached.ts < 120) {
        return cached.box;
      }

      const stageRect = stageRef.current?.getBoundingClientRect();
      const targetEl = enemyTargetRefs?.current?.get(targetId);
      if (stageRect && targetEl) {
        const r = targetEl.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          const box: AnchorBox = {
            cx: r.left - stageRect.left + r.width * 0.5,
            cy: r.top - stageRect.top + r.height * 0.44,
            feetY: r.bottom - stageRect.top - 4,
            w: r.width,
            h: r.height,
          };
          targetAnchorCacheRef.current.set(targetId, { box, ts: nowMs });
          return box;
        }
      }

      return getAnchor('enemy', forceRefresh);
    };

    const getDensityMult = (): number => {
      if (reduceAnimRef.current || qualityRef.current === 'minimal') return 0;
      return qualityRef.current === 'high' ? 1 : 0.62;
    };

    const spawnParticles = (count: number, factory: (i: number) => Particle) => {
      const mult = getDensityMult();
      if (mult <= 0) return;
      const actual = Math.max(1, Math.round(count * mult));
      const pool = particlesRef.current;
      for (let i = 0; i < actual; i++) {
        if (pool.length >= 720) pool.shift();
        pool.push(factory(i));
      }
    };

    useImperativeHandle(
      ref,
      () => ({
        emitCast({ actor, archetype, element, color, variant, secondaryElement, hitCount = 1 }) {
          const mult = getDensityMult();
          if (mult <= 0) return;
          const anchor = getAnchor(actor);
          const oppAnchor = getAnchor(actor === 'hero' ? 'enemy' : 'hero');
          const ramp = DEFAULT_ELEMENT_COLORS[element] ?? DEFAULT_ELEMENT_COLORS.astral;
          const isAstral = element === 'astral';
          const isCurse = element === 'curse';
          const cMain = isAstral
            ? parseHexRgb('#7DD3FC')
            : isCurse
              ? parseHexRgb('#9333EA')
              : parseHexRgb(color || ramp.glow);
          const cBright = isAstral
            ? parseHexRgb('#FDE047')
            : isCurse
              ? parseHexRgb('#C084FC')
              : parseHexRgb(ramp.mid);
          const cCore = parseHexRgb(ramp.core);
          const cDark = parseHexRgb(ramp.dark);
          const secRamp = secondaryElement ? DEFAULT_ELEMENT_COLORS[secondaryElement] : null;
          const cSec = secRamp ? parseHexRgb(secRamp.glow) : cBright;
          const isEnemy = actor === 'enemy';
          const dirSign: 1 | -1 = isEnemy ? -1 : 1;

          // Skill/Spell variant cast preambles
          if (variant === 'arrow_volley') {
            ringsRef.current.push({
              x: anchor.cx + dirSign * 14,
              y: anchor.cy - 6,
              r0: 54,
              r1: 10,
              life: 0,
              maxLife: 0.28,
              color: cMain,
              coreColor: cCore,
              lineWidth: 2.2,
              perspectiveY: 0.88,
            });
            slashesRef.current.push({
              x: anchor.cx + dirSign * 22,
              y: anchor.cy - 6,
              radius: 34,
              startAngle: isEnemy ? Math.PI * 0.65 : -Math.PI * 0.35,
              endAngle: isEnemy ? Math.PI * 1.35 : Math.PI * 0.35,
              tiltAngle: 0,
              thickness: 6,
              life: 0,
              maxLife: 0.26,
              color: cBright,
              coreColor: cCore,
              direction: dirSign,
            });
            spawnParticles(Math.min(18, 10 + hitCount * 3), () => ({
              x: anchor.cx + dirSign * 12,
              y: anchor.cy - 6 + randRange(-14, 14),
              vx: dirSign * randRange(90, 210),
              vy: randRange(-35, 35),
              ax: 0,
              ay: 0,
              drag: 0.94,
              size: randRange(1.8, 3.2),
              endSize: 0.2,
              life: 0,
              maxLife: 0.26,
              color: cBright,
              coreColor: cCore,
              alpha: 0.92,
              additive: true,
              kind: 'ribbon',
              angle: isEnemy ? Math.PI : 0,
              vAngle: 0,
              stretch: 2.6,
              seed: Math.random() * 10,
            }));
            if (archetype === 'martial') return;
          } else if (variant === 'chi_palm') {
            for (let r = 0; r < 3; r++) {
              ringsRef.current.push({
                x: anchor.cx + dirSign * (8 + r * 6),
                y: anchor.cy - 4,
                r0: 10,
                r1: Math.max(46, anchor.w * 0.62) + r * 14,
                life: -r * 0.045,
                maxLife: 0.36,
                color: r % 2 === 0 ? cMain : cBright,
                coreColor: cCore,
                lineWidth: 2.4,
                perspectiveY: 0.85,
              });
            }
            spawnParticles(14, (i) => {
              const ang = (i / 14) * Math.PI * 2;
              return {
                x: anchor.cx + Math.cos(ang) * 26,
                y: anchor.cy + Math.sin(ang) * 20,
                vx: -Math.sin(ang) * 110 + dirSign * 35,
                vy: Math.cos(ang) * 85 - 15,
                ax: 0,
                ay: 0,
                drag: 0.93,
                size: randRange(2.2, 4.0),
                endSize: 0.3,
                life: 0,
                maxLife: 0.38,
                color: i % 2 === 0 ? cBright : cMain,
                coreColor: cCore,
                alpha: 0.92,
                additive: true,
                kind: 'ribbon',
                angle: ang,
                vAngle: 5,
                stretch: 2.4,
                seed: Math.random() * 10,
              };
            });
            if (archetype === 'martial') return;
          } else if (variant === 'spirit_blade') {
            const bladeOrbCount = Math.min(4, Math.max(2, hitCount + 1));
            for (let b = 0; b < bladeOrbCount; b++) {
              const offsetY = (b - (bladeOrbCount - 1) * 0.5) * 18;
              spiritSwordsRef.current.push({
                x0: anchor.cx - dirSign * 18,
                y0: anchor.cy - 22 + offsetY,
                x1: anchor.cx + dirSign * 34,
                y1: anchor.cy - 10 + offsetY * 0.6,
                cx: anchor.cx + dirSign * 12,
                cy: anchor.cy - 36 + offsetY,
                life: -b * 0.035,
                maxLife: 0.28,
                color: cMain,
                brightColor: cBright,
                coreColor: cCore,
                length: 26,
                trailAccum: 0,
              });
            }
          } else if (variant === 'shadow_strike') {
            for (let g = 0; g < 2; g++) {
              ghostsRef.current.push({
                x: anchor.cx - dirSign * (10 + g * 12),
                y: anchor.cy,
                w: anchor.w * 0.72,
                h: anchor.h * 0.8,
                vx: -dirSign * 60,
                life: -g * 0.03,
                maxLife: 0.32,
                color: parseHexRgb('#7E22CE'),
              });
            }
            spawnParticles(14, () => ({
              x: anchor.cx + randRange(-26, 26),
              y: anchor.cy + randRange(-24, 24),
              vx: randRange(-40, 40),
              vy: -randRange(16, 52),
              ax: 0,
              ay: 0,
              drag: 0.94,
              size: randRange(6, 12),
              endSize: 1.5,
              life: 0,
              maxLife: 0.42,
              color: parseHexRgb('#581C87'),
              coreColor: cBright,
              alpha: 0.68,
              additive: false,
              kind: 'wisp',
              angle: randRange(0, Math.PI * 2),
              vAngle: randRange(-3, 3),
              seed: Math.random() * 10,
            }));
          } else if (variant === 'sky_bombard') {
            skyPortalsRef.current.push({
              x: oppAnchor.cx,
              y: Math.max(22, oppAnchor.cy - 185),
              radius: Math.max(48, oppAnchor.w * 0.56),
              life: 0,
              maxLife: 0.62,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
            });
          } else if (variant === 'beam_ray') {
            ringsRef.current.push({
              x: anchor.cx + dirSign * 20,
              y: anchor.cy - 6,
              r0: 62,
              r1: 8,
              life: 0,
              maxLife: 0.3,
              color: cMain,
              coreColor: cCore,
              lineWidth: 2.6,
              perspectiveY: 0.78,
            });
            flaresRef.current.push({
              x: anchor.cx + dirSign * 22,
              y: anchor.cy - 6,
              radius: 42,
              life: 0,
              maxLife: 0.3,
              color: cMain,
              coreColor: cCore,
              rays: 6,
              spin: 2.2,
            });
          } else if (variant === 'siphon_drain') {
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 76,
              r1: 12,
              life: 0,
              maxLife: 0.38,
              color: cMain,
              coreColor: cCore,
              lineWidth: 2.6,
              perspectiveY: 0.82,
            });
          } else if (variant === 'heavy_cleave') {
            fissuresRef.current.push({
              x: anchor.cx,
              y: anchor.feetY,
              radius: Math.max(44, anchor.w * 0.52),
              life: 0,
              maxLife: 0.42,
              color: parseHexRgb('#44403C'),
              brightColor: cBright,
              cracks: generateFloorCracks(Math.max(44, anchor.w * 0.52), 5),
            });
            flaresRef.current.push({
              x: anchor.cx + dirSign * 16,
              y: anchor.cy - 22,
              radius: 46,
              life: 0,
              maxLife: 0.32,
              color: cMain,
              coreColor: cCore,
              rays: 4,
              spin: 0.8,
            });
          } else if (variant === 'pack_command') {
            for (let c = 0; c < 3; c++) {
              slashesRef.current.push({
                x: anchor.cx + dirSign * 14,
                y: anchor.cy - 14 + c * 10,
                radius: Math.max(40, anchor.w * 0.48),
                startAngle: isEnemy ? Math.PI * 0.72 : -Math.PI * 0.28,
                endAngle: isEnemy ? Math.PI * 1.32 : Math.PI * 0.32,
                tiltAngle: dirSign * -0.24,
                thickness: 7,
                life: -c * 0.03,
                maxLife: 0.3,
                color: cMain,
                coreColor: cCore,
                direction: dirSign,
              });
            }
          }

          if (archetype === 'martial') {
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.feetY,
              r0: 14,
              r1: Math.max(58, anchor.w * 0.68),
              life: 0,
              maxLife: 0.34,
              color: cMain,
              coreColor: cCore,
              lineWidth: 2.4,
              perspectiveY: 0.32,
            });
            slashesRef.current.push({
              x: anchor.cx + (isEnemy ? -14 : 14),
              y: anchor.cy - 6,
              radius: Math.max(46, anchor.w * 0.54),
              startAngle: isEnemy ? Math.PI * 0.68 : -Math.PI * 0.32,
              endAngle: isEnemy ? Math.PI * 1.48 : Math.PI * 0.48,
              tiltAngle: isEnemy ? 0.18 : -0.18,
              thickness: variant === 'heavy_cleave' ? 14 : 10,
              life: 0,
              maxLife: 0.32,
              color: cMain,
              coreColor: cCore,
              direction: isEnemy ? -1 : 1,
            });
            if (element === 'fire') {
              for (let f = 0; f < 3; f++) {
                flamesRef.current.push({
                  x: anchor.cx + (f - 1) * 18,
                  baseY: anchor.feetY,
                  width: randRange(18, 26),
                  height: randRange(44, 62),
                  tilt: (f - 1) * 0.14,
                  swayPhase: randRange(0, Math.PI * 2),
                  swayFreq: randRange(12, 18),
                  life: -f * 0.03,
                  maxLife: 0.44,
                  outerColor: parseHexRgb('#DC2626'),
                  midColor: parseHexRgb('#F97316'),
                  coreColor: parseHexRgb('#FEF08A'),
                  additive: true,
                });
              }
            } else if (element === 'earth') {
              fissuresRef.current.push({
                x: anchor.cx,
                y: anchor.feetY,
                radius: Math.max(48, anchor.w * 0.55),
                life: 0,
                maxLife: 0.48,
                color: cMain,
                brightColor: cBright,
                cracks: generateFloorCracks(Math.max(48, anchor.w * 0.55), 5),
              });
            }
            spawnParticles(14, () => {
              const ang = randRange(0, Math.PI * 2);
              const spd = randRange(50, 155);
              return {
                x: anchor.cx + randRange(-14, 14),
                y: anchor.feetY - randRange(0, 12),
                vx: Math.cos(ang) * spd + (isEnemy ? -45 : 45),
                vy: -randRange(18, 85),
                ax: 0,
                ay: 160,
                drag: 0.94,
                size: randRange(1.8, 3.8),
                endSize: 0.3,
                life: 0,
                maxLife: randRange(0.28, 0.5),
                color: cBright,
                coreColor: cCore,
                alpha: 0.92,
                additive: true,
                kind: element === 'fire' ? 'ember' : 'spark',
                angle: ang,
                vAngle: 0,
                stretch: 2.2,
                seed: Math.random() * 10,
              };
            });
            return;
          }

          // Floor arcane circle / seal
          sealsRef.current.push({
            x: anchor.cx,
            y: anchor.feetY + 2,
            radius: Math.max(58, anchor.w * 0.68),
            life: 0,
            maxLife: archetype === 'summon' || archetype === 'synergy' ? 0.74 : 0.6,
            color: cMain,
            brightColor: cBright,
            archetype,
            element,
            rotation: randRange(0, Math.PI),
            pillarHeight:
              archetype === 'heal' || archetype === 'buff' || archetype === 'summon' || archetype === 'synergy'
                ? Math.max(135, anchor.h * 1.48)
                : Math.max(96, anchor.h * 1.1),
          });

          // Element-signature cast flair!
          if (element === 'fire') {
            const count = Math.max(3, Math.round(5 * mult));
            for (let f = 0; f < count; f++) {
              const offX = randRange(-anchor.w * 0.36, anchor.w * 0.36);
              flamesRef.current.push({
                x: anchor.cx + offX,
                baseY: anchor.feetY + 2,
                width: randRange(20, 32),
                height: randRange(52, 86),
                tilt: offX * 0.004,
                swayPhase: randRange(0, Math.PI * 2),
                swayFreq: randRange(14, 21),
                life: -f * 0.035,
                maxLife: randRange(0.46, 0.62),
                outerColor: parseHexRgb('#DC2626'),
                midColor: parseHexRgb('#F97316'),
                coreColor: parseHexRgb('#FEF08A'),
                additive: true,
              });
            }
          } else if (element === 'water') {
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.feetY,
              r0: 12,
              r1: Math.max(78, anchor.w * 0.85),
              life: 0,
              maxLife: 0.48,
              color: parseHexRgb('#38BDF8'),
              coreColor: cCore,
              lineWidth: 2.5,
              perspectiveY: 0.34,
            });
            spawnParticles(18, (i) => {
              const ang = (i / 18) * Math.PI * 2;
              return {
                x: anchor.cx + Math.cos(ang) * 34,
                y: anchor.cy + Math.sin(ang) * 14,
                vx: -Math.sin(ang) * 115,
                vy: -randRange(25, 70),
                ax: 0,
                ay: 140,
                drag: 0.95,
                size: randRange(2.4, 4.4),
                endSize: 0.8,
                life: 0,
                maxLife: randRange(0.35, 0.54),
                color: cBright,
                coreColor: cCore,
                alpha: 0.92,
                additive: true,
                kind: 'droplet',
                angle: ang,
                vAngle: 0,
                stretch: 2.1,
                seed: Math.random() * 10,
              };
            });
          } else if (element === 'earth') {
            // Crack the ground & levitate summoned rocks around the caster!
            fissuresRef.current.push({
              x: anchor.cx,
              y: anchor.feetY + 2,
              radius: Math.max(60, anchor.w * 0.65),
              life: 0,
              maxLife: 0.68,
              color: parseHexRgb('#78716C'),
              brightColor: cBright,
              cracks: generateFloorCracks(Math.max(60, anchor.w * 0.65), 7),
            });
            const orbiterCount = Math.max(2, Math.round(4 * mult));
            for (let b = 0; b < orbiterCount; b++) {
              const side = b % 2 === 0 ? -1 : 1;
              spiresRef.current.push({
                x: anchor.cx + side * randRange(26, 48),
                y: anchor.cy - randRange(4, 24),
                baseY: anchor.feetY,
                width: randRange(14, 20),
                height: randRange(18, 26),
                tilt: randRange(-0.4, 0.4),
                life: -b * 0.04,
                maxLife: 0.56,
                color: parseHexRgb('#78716C'),
                brightColor: cBright,
                variant: 'orbiter',
                orbitOffsetX: side * randRange(28, 46),
                orbitOffsetY: randRange(-26, 6),
              });
            }
          } else if (element === 'curse' || archetype === 'debuff') {
            hexSigilsRef.current.push({
              x: anchor.cx,
              y: anchor.feetY,
              radius: Math.max(58, anchor.w * 0.68),
              life: 0,
              maxLife: 0.64,
              color: parseHexRgb('#9333EA'),
              brightColor: parseHexRgb('#E9D5FF'),
              darkColor: parseHexRgb('#2E1065'),
              perspectiveY: 0.36,
              showChains: false,
              showEye: true,
            });
            // Purple occult flames curling around caster
            for (let f = 0; f < 3; f++) {
              flamesRef.current.push({
                x: anchor.cx + (f - 1) * 20,
                baseY: anchor.feetY,
                width: randRange(16, 24),
                height: randRange(42, 66),
                tilt: (f - 1) * 0.12,
                swayPhase: randRange(0, Math.PI * 2),
                swayFreq: randRange(10, 15),
                life: -f * 0.04,
                maxLife: 0.54,
                outerColor: parseHexRgb('#4C1D95'),
                midColor: parseHexRgb('#9333EA'),
                coreColor: parseHexRgb('#F3E8FF'),
                additive: true,
              });
            }
          } else if (element === 'astral') {
            // Spacy light-blue & gold celestial astrolabe burst + gold star motes
            flaresRef.current.push({
              x: anchor.cx,
              y: anchor.cy - 10,
              radius: Math.max(66, anchor.w * 0.78),
              life: 0,
              maxLife: 0.52,
              color: parseHexRgb('#7DD3FC'),
              coreColor: parseHexRgb('#FDE047'),
              rays: 8,
              spin: 1.4,
            });
          } else if (element === 'storm') {
            // Crackling cast arcs around caster
            for (let i = 0; i < 2; i++) {
              const rx = anchor.cx + randRange(-34, 34);
              const ry = anchor.feetY - randRange(6, 18);
              lightningRef.current.push({
                x1: rx,
                y1: ry,
                x2: anchor.cx,
                y2: anchor.cy - 16,
                life: 0,
                maxLife: 0.3,
                color: cMain,
                coreColor: cCore,
                branches: generateLightningBranches(rx, ry, anchor.cx, anchor.cy - 16, 16, 2),
                rejitterAccum: 0,
                forkCount: 2,
                spread: 16,
              });
            }
          } else if (element === 'wind') {
            cyclonesRef.current.push({
              x: anchor.cx,
              feetY: anchor.feetY,
              height: Math.max(76, anchor.h * 0.9),
              baseRadius: Math.max(30, anchor.w * 0.36),
              life: 0,
              maxLife: 0.5,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
            });
          } else if (element === 'blood') {
            for (let f = 0; f < 3; f++) {
              flamesRef.current.push({
                x: anchor.cx + (f - 1) * 16,
                baseY: anchor.feetY,
                width: randRange(14, 22),
                height: randRange(40, 62),
                tilt: (f - 1) * 0.14,
                swayPhase: randRange(0, Math.PI * 2),
                swayFreq: randRange(11, 16),
                life: -f * 0.03,
                maxLife: 0.48,
                outerColor: parseHexRgb('#881337'),
                midColor: parseHexRgb('#E11D48'),
                coreColor: parseHexRgb('#FFE4E6'),
                additive: false,
              });
            }
          }

          if (archetype === 'ward') {
            hexBarriersRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              radius: Math.max(56, anchor.w * 0.62),
              life: 0,
              maxLife: 0.62,
              color: cMain,
            });
          }

          if (archetype === 'synergy' || archetype === 'summon' || variant === 'convergence_ult') {
            flaresRef.current.push({
              x: anchor.cx,
              y: anchor.cy - 8,
              radius: Math.max(78, anchor.w * 0.88),
              life: 0,
              maxLife: 0.6,
              color: variant === 'convergence_ult' ? cSec : cMain,
              coreColor: cCore,
              rays: variant === 'convergence_ult' ? 10 : 8,
              spin: randRange(0.7, 1.5),
            });
          }

          const moteCount = archetype === 'synergy' || archetype === 'summon' || variant === 'convergence_ult' ? 24 : 16;
          spawnParticles(moteCount, (i) => {
            const isAscending = archetype === 'heal' || archetype === 'buff' || i % 2 === 0;
            const particleColor =
              variant === 'convergence_ult' && i % 2 === 1
                ? cSec
                : element === 'astral'
                  ? i % 2 === 0
                    ? cBright
                    : cMain
                  : cBright;
            if (isAscending) {
              return {
                x: anchor.cx + randRange(-anchor.w * 0.42, anchor.w * 0.42),
                y: anchor.feetY - randRange(0, 18),
                vx: randRange(-18, 18),
                vy: -randRange(75, 165),
                ax: 0,
                ay: -18,
                drag: 0.97,
                size: randRange(2.2, 4.6),
                endSize: 0.4,
                life: 0,
                maxLife: randRange(0.42, 0.72),
                color: particleColor,
                coreColor: cCore,
                alpha: 0.9,
                additive: true,
                kind:
                  element === 'fire'
                    ? 'ember'
                    : element === 'astral' || archetype === 'heal' || variant === 'convergence_ult'
                      ? 'star'
                      : element === 'water'
                        ? 'droplet'
                        : 'wisp',
                angle: randRange(0, Math.PI * 2),
                vAngle: randRange(-3, 3),
                seed: Math.random() * 10,
              };
            }
            const ang = (i / moteCount) * Math.PI * 2 + randRange(-0.2, 0.2);
            const dist = randRange(44, 88);
            return {
              x: anchor.cx + Math.cos(ang) * dist,
              y: anchor.cy + Math.sin(ang) * dist * 0.65,
              vx: -Math.cos(ang) * randRange(95, 160),
              vy: -Math.sin(ang) * randRange(75, 130) - 18,
              ax: 0,
              ay: 0,
              drag: 0.95,
              size: randRange(2, 4.2),
              endSize: 0.2,
              life: 0,
              maxLife: randRange(0.32, 0.52),
              color: variant === 'convergence_ult' && i % 2 === 1 ? cSec : cMain,
              coreColor: cCore,
              alpha: 0.95,
              additive: element !== 'curse',
              kind: element === 'astral' ? 'star' : element === 'curse' ? 'wisp' : 'spark',
              angle: ang,
              vAngle: 0,
              stretch: 2.0,
              seed: Math.random() * 10,
            };
          });
          void cDark;
        },

        emitProjectile({
          direction,
          element,
          color,
          fromSlot,
          variant,
          secondaryElement,
          hitCount = 1,
          targetId,
          fromTargetId,
        }) {
          const mult = getDensityMult();
          if (mult <= 0) return;
          const ramp = DEFAULT_ELEMENT_COLORS[element] ?? DEFAULT_ELEMENT_COLORS.astral;
          const isAstral = element === 'astral';
          const isCurse = element === 'curse';
          const cMain = isAstral
            ? parseHexRgb('#7DD3FC')
            : isCurse
              ? parseHexRgb('#9333EA')
              : parseHexRgb(color || ramp.glow);
          const cBright = isAstral
            ? parseHexRgb('#FDE047')
            : isCurse
              ? parseHexRgb('#C084FC')
              : parseHexRgb(ramp.mid);
          const cCore = parseHexRgb(ramp.core);
          const cDark = parseHexRgb(ramp.dark);
          const secRamp =
            secondaryElement && secondaryElement !== element
              ? DEFAULT_ELEMENT_COLORS[secondaryElement]
              : null;
          const cSec = secRamp
            ? secondaryElement === 'astral'
              ? parseHexRgb('#7DD3FC')
              : parseHexRgb(secRamp.glow)
            : undefined;
          const cSecBright = secRamp
            ? secondaryElement === 'astral'
              ? parseHexRgb('#FDE047')
              : parseHexRgb(secRamp.mid)
            : undefined;

          const startSlot: VfxActorSlot =
            fromSlot ?? (direction === 'to-enemy' ? 'hero' : 'enemy');
          const endSlot: VfxActorSlot = direction === 'to-enemy' ? 'enemy' : 'hero';
          const a0 = fromTargetId
            ? getEnemyTargetAnchor(fromTargetId, true)
            : startSlot === 'enemy' && targetId
              ? getEnemyTargetAnchor(targetId, true)
              : getAnchor(startSlot);
          const a1 =
            endSlot === 'enemy'
              ? getEnemyTargetAnchor(targetId, true)
              : getAnchor(endSlot);

          const x0 = fromTargetId
            ? a0.cx
            : a0.cx + (direction === 'to-enemy' ? a0.w * 0.22 : -a0.w * 0.22);
          const y0 = a0.cy - a0.h * 0.06;
          const x1 = a1.cx + (direction === 'to-enemy' ? -a1.w * 0.08 : a1.w * 0.1);
          const y1 = a1.cy - a1.h * 0.04;
          const dirSign: 1 | -1 = direction === 'to-enemy' ? 1 : -1;

          // 1. Bow & Crossbow Arrow/Bolt Volleys
          if (variant === 'arrow_volley') {
            const volleyCount = Math.min(4, Math.max(1, hitCount));
            for (let i = 0; i < volleyCount; i++) {
              const fanY = volleyCount === 1 ? 0 : (i / (volleyCount - 1) - 0.5) * 26;
              arrowsRef.current.push({
                x0,
                y0: y0 + fanY * 0.45,
                x1,
                y1: y1 + fanY * 0.65,
                cx: (x0 + x1) * 0.5,
                cy: Math.min(y0, y1) - 18 + fanY * 0.3,
                life: -i * 0.038,
                maxLife: 0.22,
                color: cMain,
                brightColor: cBright,
                coreColor: cCore,
                isBolt: element !== 'physical' && element !== 'wind',
                length: 34,
                trailAccum: 0,
              });
            }
            return;
          }

          // 2. Continuous Piercing Rays / Solar Beams / Void Lances / Hydro Jets
          if (variant === 'beam_ray') {
            if (element === 'water') {
              waterJetsRef.current.push({
                x0,
                y0,
                x1,
                y1,
                width: 26,
                life: 0,
                maxLife: 0.4,
                color: parseHexRgb('#0284C7'),
                brightColor: parseHexRgb('#7DD3FC'),
                coreColor: parseHexRgb('#FFFFFF'),
                sprayAccum: 0,
              });
            } else if (element === 'storm') {
              lightningRef.current.push({
                x1: x0,
                y1: y0,
                x2: x1,
                y2: y1,
                life: 0,
                maxLife: 0.38,
                color: cMain,
                coreColor: cCore,
                branches: generateLightningBranches(x0, y0, x1, y1, 34, 6),
                rejitterAccum: 0,
                forkCount: 6,
                spread: 34,
              });
            } else {
              beamRaysRef.current.push({
                x0,
                y0,
                x1,
                y1,
                width: 17,
                life: 0,
                maxLife: 0.36,
                color: cMain,
                brightColor: cBright,
                coreColor: cCore,
                secColor: cSec,
                sparkAccum: 0,
              });
            }
            ringsRef.current.push({
              x: x0,
              y: y0,
              r0: 6,
              r1: 32,
              life: 0,
              maxLife: 0.24,
              color: cMain,
              coreColor: cCore,
              lineWidth: 2.4,
              perspectiveY: 0.72,
            });
            return;
          }

          // 3. Life-Drain / Blood Siphon (tether + returning essence orbs target -> caster!)
          if (variant === 'siphon_drain') {
            beamRaysRef.current.push({
              x0,
              y0,
              x1,
              y1,
              width: 10,
              life: 0,
              maxLife: 0.32,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
              secColor: parseHexRgb('#FDA4AF'),
              sparkAccum: 0,
            });
            const orbCount = Math.max(4, Math.round(6 * mult));
            for (let o = 0; o < orbCount; o++) {
              const arc = (o % 2 === 0 ? -1 : 1) * (28 + o * 8);
              siphonOrbsRef.current.push({
                x0: x1,
                y0: y1,
                x1: x0,
                y1: y0,
                cx: (x0 + x1) * 0.5,
                cy: (y0 + y1) * 0.5 + arc,
                life: -0.09 - o * 0.036,
                maxLife: 0.34,
                radius: 5.5,
                color: cMain,
                coreColor: parseHexRgb('#FFE4E6'),
              });
            }
            return;
          }

          // 4. Overhead Sky Bombardments (Comets, Meteors, Sky Thunderbolts, Celestial Spears)
          if (variant === 'sky_bombard') {
            const skyX = a1.cx + (direction === 'to-enemy' ? -95 : 95);
            const skyY = Math.max(-36, a1.cy - 235);
            skyPortalsRef.current.push({
              x: a1.cx,
              y: Math.max(18, a1.cy - 180),
              radius: Math.max(46, a1.w * 0.54),
              life: 0,
              maxLife: 0.52,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
            });
            if (element === 'storm') {
              lightningRef.current.push({
                x1: a1.cx + randRange(-20, 20),
                y1: Math.max(12, a1.cy - 190),
                x2: a1.cx,
                y2: a1.feetY - 6,
                life: 0,
                maxLife: 0.42,
                color: cMain,
                coreColor: cCore,
                branches: generateLightningBranches(a1.cx, Math.max(12, a1.cy - 190), a1.cx, a1.feetY - 6, 36, 5),
                rejitterAccum: 0,
                forkCount: 5,
                spread: 36,
              });
            } else {
              const dropCount = Math.min(3, Math.max(1, hitCount));
              for (let d = 0; d < dropCount; d++) {
                meteorsRef.current.push({
                  x0: skyX + (d - 0.5) * 42,
                  y0: skyY - d * 18,
                  x1: a1.cx + (d === 0 ? 0 : randRange(-24, 24)),
                  y1: a1.cy + 4,
                  radius: d === 0 ? 20 : 13,
                  life: -d * 0.06,
                  maxLife: 0.32,
                  blueColor: element === 'astral' ? parseHexRgb('#38BDF8') : cMain,
                  goldColor: element === 'astral' ? parseHexRgb('#FDE047') : cBright,
                  coreColor: cCore,
                  trailAccum: 0,
                  impactTriggered: false,
                });
              }
            }
            return;
          }

          // 5. Spectral Spirit Swords (Sword Dancer / Shehai)
          if (variant === 'spirit_blade') {
            const swordCount = Math.min(5, Math.max(2, hitCount + 1));
            for (let s = 0; s < swordCount; s++) {
              const curve = (s % 2 === 0 ? -1 : 1) * (34 + s * 10);
              spiritSwordsRef.current.push({
                x0: x0 - dirSign * 10,
                y0: y0 + (s - (swordCount - 1) * 0.5) * 12,
                x1,
                y1: y1 + randRange(-14, 14),
                cx: (x0 + x1) * 0.5,
                cy: (y0 + y1) * 0.5 + curve,
                life: -s * 0.036,
                maxLife: 0.28,
                color: cMain,
                brightColor: cBright,
                coreColor: cCore,
                length: 34,
                trailAccum: 0,
              });
            }
            return;
          }

          // 6. Ground-Skimming Nova Eruptions & Earthquakes
          if (variant === 'nova_eruption') {
            projectilesRef.current.push({
              x0: a0.cx + dirSign * 14,
              y0: a0.feetY - 6,
              x1: a1.cx,
              y1: a1.feetY - 6,
              cx: (a0.cx + a1.cx) * 0.5,
              cy: Math.max(a0.feetY, a1.feetY) - 4,
              x: a0.cx,
              y: a0.feetY - 6,
              prevX: a0.cx,
              prevY: a0.feetY - 6,
              life: 0,
              maxLife: 0.24,
              element,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
              darkColor: cDark,
              trailAccum: 0,
            });
            return;
          }

          // 7. Heavy Melee Cleaves (fast kinetic rush crescent, no slow floating fireball)
          if (variant === 'heavy_cleave') {
            ghostsRef.current.push({
              x: (a0.cx + a1.cx) * 0.5,
              y: a0.cy,
              w: a0.w * 0.68,
              h: a0.h * 0.72,
              vx: dirSign * 260,
              life: 0,
              maxLife: 0.2,
              color: cMain,
            });
            projectilesRef.current.push({
              x0,
              y0,
              x1,
              y1,
              cx: (x0 + x1) * 0.5,
              cy: Math.min(y0, y1) - 10,
              x: x0,
              y: y0,
              prevX: x0,
              prevY: y0,
              life: 0,
              maxLife: 0.19,
              element: element === 'fire' || element === 'blood' ? element : 'physical',
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
              darkColor: cDark,
              trailAccum: 0,
            });
            return;
          }

          // 8. Monk Chi Pressure Wave
          if (variant === 'chi_palm') {
            beamRaysRef.current.push({
              x0,
              y0,
              x1,
              y1,
              width: 14,
              life: 0,
              maxLife: 0.24,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
              sparkAccum: 0,
            });
            ringsRef.current.push({
              x: (x0 + x1) * 0.5,
              y: (y0 + y1) * 0.5,
              r0: 8,
              r1: 42,
              life: -0.04,
              maxLife: 0.26,
              color: cBright,
              coreColor: cCore,
              lineWidth: 2.2,
              perspectiveY: 0.85,
            });
            return;
          }

          // 9. Multi-Flurry Rapid Barrage (tight synchronized crescent arcs, never cluttered scatter)
          if (variant === 'multi_flurry') {
            const flurryCount = Math.min(3, Math.max(2, Math.min(hitCount, 3)));
            for (let f = 0; f < flurryCount; f++) {
              const offset = (f - (flurryCount - 1) * 0.5);
              const curve = offset * 28;
              projectilesRef.current.push({
                x0,
                y0: y0 + offset * 6,
                x1,
                y1: y1 + offset * 8,
                cx: (x0 + x1) * 0.5,
                cy: (y0 + y1) * 0.5 + curve,
                x: x0,
                y: y0,
                prevX: x0,
                prevY: y0,
                life: -f * 0.036,
                maxLife: 0.23,
                element,
                secondaryElement,
                color: cMain,
                brightColor: cBright,
                coreColor: cCore,
                darkColor: cDark,
                secColor: cSec,
                secBrightColor: cSecBright,
                variant,
                trailAccum: 0,
              });
            }
            return;
          }

          // 10. Shadow Strike & Pack Command (unified high-contrast razor arc or cohesive twin pincer)
          if (variant === 'shadow_strike' || variant === 'pack_command') {
            projectilesRef.current.push({
              x0,
              y0,
              x1,
              y1,
              cx: (x0 + x1) * 0.5,
              cy: (y0 + y1) * 0.5 - 22,
              x: x0,
              y: y0,
              prevX: x0,
              prevY: y0,
              life: 0,
              maxLife: 0.24,
              element: variant === 'shadow_strike' && !cSec ? 'curse' : element,
              secondaryElement,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
              darkColor: cDark,
              secColor: cSec,
              secBrightColor: cSecBright,
              isHybridWave: Boolean(cSec),
              variant,
              trailAccum: 0,
            });
            return;
          }

          // 11. Cohesive Multi-Element Hybrid Projectile / Spell Wave
          // Launches ONE unmistakable fused spell wave combining both elemental palettes
          // via an outer mantle, contrasting inner core, swirling dual-helix ribbons, and engraved rune ring!
          if (variant === 'convergence_ult' || Boolean(cSec)) {
            const hybridMidX = (x0 + x1) * 0.5;
            const hybridMidY = Math.min(y0, y1) - 20;
            projectilesRef.current.push({
              x0,
              y0,
              x1,
              y1,
              cx: hybridMidX,
              cy: hybridMidY,
              x: x0,
              y: y0,
              prevX: x0,
              prevY: y0,
              life: 0,
              maxLife: 0.34,
              element,
              secondaryElement,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
              darkColor: cDark,
              secColor: cSec ?? cBright,
              secBrightColor: cSecBright ?? cCore,
              isHybridWave: true,
              variant: 'convergence_ult',
              trailAccum: 0,
            });
            // Single crisp engraved launch seal at caster hand
            ringsRef.current.push({
              x: x0,
              y: y0,
              r0: 8,
              r1: 36,
              life: 0,
              maxLife: 0.24,
              color: cMain,
              coreColor: cSecBright ?? cCore,
              lineWidth: 2.6,
              perspectiveY: 0.72,
            });
            return;
          }

          if (element === 'storm') {
            // Crackling lightning strike across the arena
            lightningRef.current.push({
              x1: x0,
              y1: y0,
              x2: x1,
              y2: y1,
              life: 0,
              maxLife: 0.36,
              color: cMain,
              coreColor: cCore,
              branches: generateLightningBranches(x0, y0, x1, y1, 34, 5),
              rejitterAccum: 0,
              forkCount: 5,
              spread: 34,
            });
            flaresRef.current.push({
              x: x0,
              y: y0,
              radius: 38,
              life: 0,
              maxLife: 0.24,
              color: cMain,
              coreColor: cCore,
              rays: 6,
              spin: 1.6,
            });
            return;
          }

          if (element === 'water') {
            // High-pressure Hydro Water Jet connecting caster -> target
            waterJetsRef.current.push({
              x0,
              y0,
              x1,
              y1,
              width: 24,
              life: 0,
              maxLife: 0.38,
              color: parseHexRgb('#0284C7'),
              brightColor: parseHexRgb('#7DD3FC'),
              coreColor: parseHexRgb('#FFFFFF'),
              sprayAccum: 0,
            });
            ringsRef.current.push({
              x: x0,
              y: y0,
              r0: 6,
              r1: 30,
              life: 0,
              maxLife: 0.24,
              color: parseHexRgb('#7DD3FC'),
              coreColor: cCore,
              lineWidth: 2.2,
              perspectiveY: 0.72,
            });
            return;
          }

          if (element === 'astral') {
            // Single clean plunging Celestial Comet diving from upper sky into target
            const skyOffsetX = direction === 'to-enemy' ? -155 : 155;
            meteorsRef.current.push({
              x0: a1.cx + skyOffsetX,
              y0: Math.max(-40, a1.cy - 250),
              x1: a1.cx,
              y1: a1.cy + 4,
              radius: 20,
              life: 0,
              maxLife: 0.34,
              blueColor: parseHexRgb('#38BDF8'),
              goldColor: parseHexRgb('#FDE047'),
              coreColor: parseHexRgb('#FFFFFF'),
              trailAccum: 0,
              impactTriggered: false,
            });
            return;
          }

          const midX = (x0 + x1) * 0.5;
          const arcLift =
            element === 'physical' || element === 'wind'
              ? -16
              : element === 'earth'
                ? -60
                : -38;
          const midY = Math.min(y0, y1) + arcLift;

          projectilesRef.current.push({
            x0,
            y0,
            x1,
            y1,
            cx: midX,
            cy: midY,
            x: x0,
            y: y0,
            prevX: x0,
            prevY: y0,
            life: 0,
            maxLife: element === 'physical' || element === 'wind' ? 0.25 : 0.34,
            element,
            secondaryElement,
            color: cMain,
            brightColor: cBright,
            coreColor: cCore,
            darkColor: cDark,
            secColor: cSec,
            secBrightColor: cSecBright,
            variant,
            trailAccum: 0,
          });
        },

        emitImpact({
          target,
          kind,
          element = 'physical',
          color,
          variant,
          secondaryElement,
          hitCount = 1,
          targetId,
          intensityScale = 1,
        }) {
          const rawMult = getDensityMult();
          if (rawMult <= 0) return;
          const scale = Math.max(0.55, Math.min(1.25, intensityScale));
          const mult = rawMult * Math.min(1, scale);
          const anchor =
            target === 'enemy'
              ? getEnemyTargetAnchor(targetId, true)
              : getAnchor(target);
          const oppAnchor = getAnchor(target === 'enemy' ? 'hero' : 'enemy');
          const ramp = DEFAULT_ELEMENT_COLORS[element] ?? DEFAULT_ELEMENT_COLORS.astral;
          const isAstral = element === 'astral';
          const isCurse = element === 'curse';
          const cMain = isAstral
            ? parseHexRgb('#7DD3FC')
            : isCurse
              ? parseHexRgb('#9333EA')
              : parseHexRgb(color || ramp.glow);
          const cBright = isAstral
            ? parseHexRgb('#FDE047')
            : isCurse
              ? parseHexRgb('#C084FC')
              : parseHexRgb(ramp.mid);
          const cCore = parseHexRgb(ramp.core);
          const cDark = parseHexRgb(ramp.dark);
          const secRamp = secondaryElement ? DEFAULT_ELEMENT_COLORS[secondaryElement] : null;
          const cSec = secRamp ? parseHexRgb(secRamp.glow) : undefined;
          const isRightTarget = target === 'enemy';
          const dirSign: 1 | -1 = isRightTarget ? 1 : -1;

          // Subtle light flash bloom at target center (tailored astral gold/blue or curse violet)
          if (!reduceShakeRef.current) {
            flaresRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              radius:
                (kind === 'synergy'
                  ? Math.max(96, anchor.w * 1.15)
                  : Math.max(62, anchor.w * 0.78)) * scale,
              life: 0,
              maxLife: kind === 'synergy' ? 0.5 : 0.36,
              color: isAstral ? parseHexRgb('#7DD3FC') : cMain,
              coreColor: isAstral ? parseHexRgb('#FDE047') : cCore,
              rays: kind === 'synergy' || isAstral ? 10 : 6,
              spin: kind === 'synergy' ? 1.8 : 0.9,
            });
          }

          // Ground shockwave ring on perspective plane
          ringsRef.current.push({
            x: anchor.cx,
            y: anchor.feetY,
            r0: 12 * scale,
            r1: (kind === 'synergy' ? Math.max(102, anchor.w * 1.06) : Math.max(74, anchor.w * 0.82)) * scale,
            life: 0,
            maxLife: kind === 'synergy' ? 0.52 : 0.42,
            color: cMain,
            coreColor: isAstral ? parseHexRgb('#FDE047') : cCore,
            lineWidth: (kind === 'synergy' ? 3.2 : 2.5) * Math.max(0.75, scale),
            perspectiveY: 0.34,
          });

          // Cohesive dual-element secondary shockwave ring (contrasting inner impact pulse)
          if (cSec && secondaryElement !== element) {
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 10,
              r1: Math.max(74, anchor.w * 0.78),
              life: -0.03,
              maxLife: 0.38,
              color: cSec,
              coreColor: parseHexRgb('#D4A857'),
              lineWidth: 2.4,
              perspectiveY: 0.88,
            });
          }

          if (kind === 'wave' || element === 'water') {
            // Hydraulic geyser eruption + double ground tidal ripples + droplet burst
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.feetY,
              r0: 10,
              r1: Math.max(98, anchor.w * 0.98),
              life: -0.06,
              maxLife: 0.5,
              color: cBright,
              coreColor: cCore,
              lineWidth: 2.2,
              perspectiveY: 0.34,
            });
            // Vertical crashing water geyser plumes at feet -> top
            for (let w = 0; w < 5; w++) {
              const offsetNorm = (w - 2) / 2;
              flamesRef.current.push({
                x: anchor.cx + offsetNorm * randRange(16, 26),
                baseY: anchor.feetY + 2,
                width: randRange(18, 28),
                height: (1 - Math.abs(offsetNorm) * 0.35) * randRange(66, 102),
                tilt: offsetNorm * 0.26,
                swayPhase: randRange(0, Math.PI * 2),
                swayFreq: randRange(13, 19),
                life: -Math.abs(offsetNorm) * 0.03,
                maxLife: randRange(0.42, 0.56),
                outerColor: parseHexRgb('#0369A1'),
                midColor: parseHexRgb('#38BDF8'),
                coreColor: parseHexRgb('#F0F9FF'),
                additive: true,
              });
            }
            spawnParticles(32, () => {
              const ang = randRange(-Math.PI * 0.94, -Math.PI * 0.06);
              const spd = randRange(135, 330);
              return {
                x: anchor.cx + randRange(-20, 20),
                y: anchor.cy + randRange(-10, 24),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - randRange(24, 75),
                ax: 0,
                ay: 560,
                drag: 0.97,
                size: randRange(2.4, 5.2),
                endSize: 1.0,
                life: 0,
                maxLife: randRange(0.38, 0.66),
                color: cBright,
                coreColor: cCore,
                alpha: 0.94,
                additive: true,
                kind: 'droplet',
                angle: ang,
                vAngle: 0,
                stretch: 2.4,
                seed: Math.random() * 10,
              };
            });
            spawnParticles(10, () => ({
              x: anchor.cx + randRange(-26, 26),
              y: anchor.cy + randRange(-16, 18),
              vx: randRange(-65, 65),
              vy: randRange(-65, -18),
              ax: 0,
              ay: -10,
              drag: 0.94,
              size: randRange(14, 26),
              endSize: randRange(30, 44),
              life: 0,
              maxLife: randRange(0.4, 0.64),
              color: cMain,
              coreColor: cCore,
              alpha: 0.3,
              additive: false,
              kind: 'smoke',
              angle: randRange(0, Math.PI * 2),
              vAngle: randRange(-1, 1),
              seed: Math.random() * 10,
            }));
          } else if (kind === 'kelp') {
            fissuresRef.current.push({
              x: anchor.cx,
              y: anchor.feetY + 2,
              radius: Math.max(52, anchor.w * 0.62),
              life: 0,
              maxLife: 0.56,
              color: parseHexRgb('#065F46'),
              brightColor: parseHexRgb('#34D399'),
              cracks: generateFloorCracks(Math.max(52, anchor.w * 0.62), 6),
            });
            spawnParticles(22, () => {
              const ang = randRange(0, Math.PI * 2);
              const spd = randRange(65, 185);
              return {
                x: anchor.cx + Math.cos(ang) * 16,
                y: anchor.cy + Math.sin(ang) * 16,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 40,
                ax: 0,
                ay: 85,
                drag: 0.95,
                size: randRange(3, 6),
                endSize: 0.8,
                life: 0,
                maxLife: randRange(0.42, 0.68),
                color: parseHexRgb('#34D399'),
                coreColor: parseHexRgb('#ECFDF5'),
                alpha: 0.88,
                additive: true,
                kind: 'ribbon',
                angle: ang,
                vAngle: randRange(-4, 4),
                seed: Math.random() * 10,
              };
            });
          } else if (element === 'fire') {
            // Roaring multi-tongue Flame VFX erupting from ground & enveloping target!
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 14,
              r1: Math.max(82, anchor.w * 0.92),
              life: 0,
              maxLife: 0.4,
              color: parseHexRgb('#F97316'),
              coreColor: parseHexRgb('#FEF08A'),
              lineWidth: 3.0,
              perspectiveY: 1,
            });
            const flameCount = Math.max(4, Math.round(7 * mult));
            for (let f = 0; f < flameCount; f++) {
              const offsetNorm = (f - (flameCount - 1) * 0.5) / Math.max(1, (flameCount - 1) * 0.5);
              flamesRef.current.push({
                x: anchor.cx + offsetNorm * Math.max(28, anchor.w * 0.38),
                baseY: anchor.feetY + 3,
                width: randRange(24, 38),
                height: (1 - Math.abs(offsetNorm) * 0.34) * randRange(82, 124),
                tilt: offsetNorm * 0.24 + randRange(-0.08, 0.08),
                swayPhase: randRange(0, Math.PI * 2),
                swayFreq: randRange(14, 22),
                life: -Math.abs(offsetNorm) * 0.04,
                maxLife: randRange(0.48, 0.64),
                outerColor: parseHexRgb('#DC2626'),
                midColor: parseHexRgb('#F97316'),
                coreColor: parseHexRgb('#FEF9C3'),
                additive: true,
              });
            }
            spawnParticles(12, () => ({
              x: anchor.cx + randRange(-20, 20),
              y: anchor.cy + randRange(-12, 14),
              vx: randRange(-50, 50),
              vy: -randRange(50, 120),
              ax: 0,
              ay: -28,
              drag: 0.94,
              size: randRange(16, 28),
              endSize: randRange(36, 52),
              life: 0,
              maxLife: randRange(0.45, 0.78),
              color: cDark,
              coreColor: cMain,
              alpha: 0.4,
              additive: false,
              kind: 'smoke',
              angle: randRange(0, Math.PI * 2),
              vAngle: randRange(-2, 2),
              seed: Math.random() * 10,
            }));
            spawnParticles(32, () => {
              const ang = randRange(0, Math.PI * 2);
              const spd = randRange(85, 265);
              return {
                x: anchor.cx + randRange(-16, 16),
                y: anchor.cy + randRange(-16, 18),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - randRange(50, 120),
                ax: 0,
                ay: -105,
                drag: 0.93,
                size: randRange(2.4, 5.6),
                endSize: 0.4,
                life: 0,
                maxLife: randRange(0.38, 0.74),
                color: Math.random() > 0.35 ? cMain : cBright,
                coreColor: cCore,
                alpha: 0.96,
                additive: true,
                kind: 'ember',
                angle: ang,
                vAngle: 0,
                seed: Math.random() * 10,
              };
            });
          } else if (element === 'earth') {
            // Summon Rocks VFX: Jagged floor fissure + erupting 3D-shaded boulders & stone monoliths!
            const fissureR = Math.max(70, anchor.w * 0.76);
            fissuresRef.current.push({
              x: anchor.cx,
              y: anchor.feetY + 3,
              radius: fissureR,
              life: 0,
              maxLife: 0.72,
              color: parseHexRgb('#44403C'),
              brightColor: cBright,
              cracks: generateFloorCracks(fissureR, 8),
            });
            const rockCount = Math.max(4, Math.round(7 * mult));
            for (let s = 0; s < rockCount; s++) {
              const offsetNorm = (s - (rockCount - 1) * 0.5) / Math.max(1, (rockCount - 1) * 0.5);
              const isBoulder = s % 2 === 1;
              spiresRef.current.push({
                x: anchor.cx + offsetNorm * Math.max(40, anchor.w * 0.46),
                y: anchor.feetY + 3,
                baseY: anchor.feetY + 3,
                width: isBoulder ? randRange(22, 32) : randRange(15, 23),
                height: isBoulder
                  ? (1 - Math.abs(offsetNorm) * 0.25) * randRange(36, 52)
                  : (1 - Math.abs(offsetNorm) * 0.32) * randRange(54, 84),
                tilt: offsetNorm * 0.28 + randRange(-0.1, 0.1),
                life: -Math.abs(offsetNorm) * 0.03,
                maxLife: 0.62,
                color: parseHexRgb('#78716C'),
                brightColor: cBright,
                variant: isBoulder ? 'boulder' : 'spire',
              });
            }
            spawnParticles(28, () => {
              const ang = randRange(-Math.PI * 0.92, -Math.PI * 0.08);
              const spd = randRange(130, 310);
              return {
                x: anchor.cx + randRange(-28, 28),
                y: anchor.feetY - randRange(4, 24),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 45,
                ax: 0,
                ay: 620,
                drag: 0.97,
                size: randRange(4.2, 8.2),
                endSize: 2.4,
                life: 0,
                maxLife: randRange(0.42, 0.72),
                color: Math.random() > 0.3 ? parseHexRgb('#78716C') : cMain,
                coreColor: Math.random() > 0.4 ? parseHexRgb('#D6D3D1') : cBright,
                alpha: 0.96,
                additive: false,
                kind: 'shard',
                angle: randRange(0, Math.PI * 2),
                vAngle: randRange(-12, 12),
                seed: Math.random() * 10,
              };
            });
            spawnParticles(12, () => ({
              x: anchor.cx + randRange(-34, 34),
              y: anchor.feetY - randRange(0, 14),
              vx: randRange(-85, 85),
              vy: -randRange(20, 62),
              ax: 0,
              ay: 10,
              drag: 0.92,
              size: randRange(15, 26),
              endSize: randRange(34, 48),
              life: 0,
              maxLife: randRange(0.44, 0.68),
              color: parseHexRgb('#78716C'),
              coreColor: parseHexRgb('#D6D3D1'),
              alpha: 0.38,
              additive: false,
              kind: 'dust',
              angle: randRange(0, Math.PI * 2),
              vAngle: randRange(-1.5, 1.5),
              seed: Math.random() * 10,
            }));
          } else if (element === 'storm') {
            // Sky-to-target crackling thunderbolt + overhead thundercloud flash + electric cage
            lightningRef.current.push({
              x1: anchor.cx + randRange(-24, 24),
              y1: Math.max(8, anchor.cy - 195),
              x2: anchor.cx,
              y2: anchor.feetY - 6,
              life: 0,
              maxLife: 0.46,
              color: cMain,
              coreColor: cCore,
              branches: generateLightningBranches(
                anchor.cx + randRange(-24, 24),
                Math.max(8, anchor.cy - 195),
                anchor.cx,
                anchor.feetY - 6,
                36,
                5
              ),
              rejitterAccum: 0,
              forkCount: 5,
              spread: 36,
            });
            // Dark storm cloud flash above target
            spawnParticles(6, () => ({
              x: anchor.cx + randRange(-36, 36),
              y: Math.max(16, anchor.cy - 125) + randRange(-12, 12),
              vx: randRange(-24, 24),
              vy: randRange(-8, 12),
              ax: 0,
              ay: 0,
              drag: 0.94,
              size: randRange(22, 34),
              endSize: randRange(36, 48),
              life: 0,
              maxLife: 0.46,
              color: parseHexRgb('#1E293B'),
              coreColor: cBright,
              alpha: 0.55,
              additive: false,
              kind: 'smoke',
              angle: 0,
              vAngle: 0,
              seed: Math.random() * 10,
            }));
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 12,
              r1: 80,
              life: 0,
              maxLife: 0.36,
              color: cBright,
              coreColor: cCore,
              lineWidth: 2.4,
              perspectiveY: 1,
            });
            spawnParticles(26, () => {
              const ang = randRange(0, Math.PI * 2);
              const spd = randRange(165, 380);
              return {
                x: anchor.cx + randRange(-12, 12),
                y: anchor.cy + randRange(-18, 12),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 45,
                ax: 0,
                ay: 380,
                drag: 0.94,
                size: randRange(1.8, 3.8),
                endSize: 0.2,
                life: 0,
                maxLife: randRange(0.24, 0.46),
                color: cBright,
                coreColor: cCore,
                alpha: 1,
                additive: true,
                kind: 'spark',
                angle: ang,
                vAngle: 0,
                stretch: 2.9,
                seed: Math.random() * 10,
              };
            });
          } else if (element === 'wind') {
            // Spinning Cyclone Tornado Funnel + Razor Gale Slashes!
            cyclonesRef.current.push({
              x: anchor.cx,
              feetY: anchor.feetY + 2,
              height: Math.max(92, anchor.h * 1.15),
              baseRadius: Math.max(36, anchor.w * 0.44),
              life: 0,
              maxLife: 0.54,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
            });
            for (let s = 0; s < 3; s++) {
              slashesRef.current.push({
                x: anchor.cx + randRange(-10, 10),
                y: anchor.cy + randRange(-14, 14),
                radius: Math.max(50, anchor.w * 0.58) + s * 8,
                startAngle: randRange(-0.9, 0.9) - 0.85,
                endAngle: randRange(-0.9, 0.9) + 0.85,
                tiltAngle: randRange(-0.55, 0.55),
                thickness: randRange(6, 10),
                life: -s * 0.04,
                maxLife: 0.36,
                color: cMain,
                coreColor: cCore,
                direction: s % 2 === 0 ? 1 : -1,
              });
            }
            spawnParticles(24, () => {
              const ang = randRange(0, Math.PI * 2);
              const spd = randRange(145, 330);
              return {
                x: anchor.cx + randRange(-20, 20),
                y: anchor.cy + randRange(-20, 20),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd * 0.55 - 35,
                ax: 0,
                ay: -20,
                drag: 0.94,
                size: randRange(2.4, 4.6),
                endSize: 0.4,
                life: 0,
                maxLife: randRange(0.32, 0.56),
                color: cBright,
                coreColor: cCore,
                alpha: 0.9,
                additive: true,
                kind: 'ribbon',
                angle: ang,
                vAngle: randRange(-5, 5),
                stretch: 3.5,
                seed: Math.random() * 10,
              };
            });
          } else if (element === 'blood') {
            // Sanguine Geyser Plumes + Visceral Cross-Cleave + Ballistic Blood Droplets!
            for (let f = 0; f < 4; f++) {
              const offsetNorm = (f - 1.5) / 1.5;
              flamesRef.current.push({
                x: anchor.cx + offsetNorm * 26,
                baseY: anchor.feetY + 2,
                width: randRange(16, 24),
                height: (1 - Math.abs(offsetNorm) * 0.28) * randRange(58, 92),
                tilt: offsetNorm * 0.28,
                swayPhase: randRange(0, Math.PI * 2),
                swayFreq: randRange(12, 18),
                life: -Math.abs(offsetNorm) * 0.03,
                maxLife: 0.48,
                outerColor: parseHexRgb('#881337'),
                midColor: parseHexRgb('#E11D48'),
                coreColor: parseHexRgb('#FFE4E6'),
                additive: false,
              });
            }
            slashesRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              radius: Math.max(54, anchor.w * 0.62),
              startAngle: -Math.PI * 0.45,
              endAngle: Math.PI * 0.48,
              tiltAngle: -0.45,
              thickness: 12,
              life: 0,
              maxLife: 0.34,
              color: cMain,
              coreColor: cCore,
              direction: dirSign,
            });
            slashesRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              radius: Math.max(50, anchor.w * 0.57),
              startAngle: Math.PI * 0.52,
              endAngle: Math.PI * 1.45,
              tiltAngle: 0.42,
              thickness: 10,
              life: -0.05,
              maxLife: 0.34,
              color: cBright,
              coreColor: cCore,
              direction: dirSign === 1 ? -1 : 1,
            });
            spawnParticles(28, () => {
              const ang = randRange(-Math.PI * 0.95, Math.PI * 0.15);
              const spd = randRange(115, 310);
              return {
                x: anchor.cx + randRange(-12, 12),
                y: anchor.cy + randRange(-12, 12),
                vx: Math.cos(ang) * spd + dirSign * 45,
                vy: Math.sin(ang) * spd - 45,
                ax: 0,
                ay: 560,
                drag: 0.96,
                size: randRange(2.8, 5.8),
                endSize: 1.0,
                life: 0,
                maxLife: randRange(0.36, 0.66),
                color: cMain,
                coreColor: cCore,
                alpha: 0.94,
                additive: false,
                kind: 'blood',
                angle: ang,
                vAngle: 0,
                stretch: 2.0,
                seed: Math.random() * 10,
              };
            });
          } else if (element === 'curse') {
            // Hexes VFX: Purple Occult Malediction Seal + Binding Chains + Ghostly Purple Flames!
            hexSigilsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              radius: Math.max(58, anchor.w * 0.72),
              life: 0,
              maxLife: 0.62,
              color: parseHexRgb('#9333EA'),
              brightColor: parseHexRgb('#E9D5FF'),
              darkColor: parseHexRgb('#2E1065'),
              perspectiveY: 1,
              showChains: true,
              showEye: true,
            });
            for (let f = 0; f < 4; f++) {
              const offsetNorm = (f - 1.5) / 1.5;
              flamesRef.current.push({
                x: anchor.cx + offsetNorm * 24,
                baseY: anchor.feetY + 2,
                width: randRange(16, 24),
                height: randRange(50, 80),
                tilt: offsetNorm * 0.18,
                swayPhase: randRange(0, Math.PI * 2),
                swayFreq: randRange(10, 15),
                life: -f * 0.03,
                maxLife: 0.54,
                outerColor: parseHexRgb('#3B0764'),
                midColor: parseHexRgb('#9333EA'),
                coreColor: parseHexRgb('#F3E8FF'),
                additive: true,
              });
            }
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: Math.max(72, anchor.w * 0.78),
              r1: 12,
              life: 0,
              maxLife: 0.38,
              color: parseHexRgb('#A855F7'),
              coreColor: parseHexRgb('#F3E8FF'),
              lineWidth: 2.8,
              perspectiveY: 1,
            });
            spawnParticles(24, () => {
              const ang = randRange(0, Math.PI * 2);
              const spd = randRange(58, 175);
              return {
                x: anchor.cx + Math.cos(ang) * 14,
                y: anchor.cy + Math.sin(ang) * 14,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 26,
                ax: 0,
                ay: -28,
                drag: 0.94,
                size: randRange(6, 13),
                endSize: 2,
                life: 0,
                maxLife: randRange(0.42, 0.68),
                color: Math.random() > 0.35 ? parseHexRgb('#9333EA') : parseHexRgb('#4C1D95'),
                coreColor: parseHexRgb('#F3E8FF'),
                alpha: 0.74,
                additive: Math.random() > 0.35,
                kind: 'wisp',
                angle: ang,
                vAngle: randRange(-3, 3),
                seed: Math.random() * 10,
              };
            });
          } else if (element === 'astral') {
            // Spacy Light-Blue & Gold Comet/Meteor Impact Nova + Orbit Rings + Constellation Stars!
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 14,
              r1: Math.max(96, anchor.w * 1.06),
              life: 0,
              maxLife: 0.48,
              color: parseHexRgb('#7DD3FC'),
              coreColor: parseHexRgb('#FDE047'),
              lineWidth: 3.2,
              perspectiveY: 1,
            });
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 20,
              r1: Math.max(114, anchor.w * 1.2),
              life: -0.05,
              maxLife: 0.5,
              color: parseHexRgb('#FBBF24'),
              coreColor: parseHexRgb('#FFFFFF'),
              lineWidth: 2.2,
              perspectiveY: 0.42,
            });
            // Cosmic sky-blue nebula cloud puffs
            spawnParticles(8, () => ({
              x: anchor.cx + randRange(-26, 26),
              y: anchor.cy + randRange(-22, 16),
              vx: randRange(-45, 45),
              vy: randRange(-35, 15),
              ax: 0,
              ay: -10,
              drag: 0.93,
              size: randRange(18, 30),
              endSize: randRange(36, 52),
              life: 0,
              maxLife: 0.56,
              color: parseHexRgb('#0EA5E9'),
              coreColor: parseHexRgb('#7DD3FC'),
              alpha: 0.34,
              additive: true,
              kind: 'smoke',
              angle: 0,
              vAngle: 0,
              seed: Math.random() * 10,
            }));
            // Dense gold & spacy light-blue constellation stars!
            spawnParticles(34, (i) => {
              const ang = randRange(0, Math.PI * 2);
              const spd = randRange(95, 310);
              const isGold = i % 2 === 0;
              return {
                x: anchor.cx,
                y: anchor.cy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                ax: 0,
                ay: 32,
                drag: 0.94,
                size: randRange(2.6, 5.6),
                endSize: 0.3,
                life: 0,
                maxLife: randRange(0.4, 0.72),
                color: isGold ? parseHexRgb('#FDE047') : parseHexRgb('#7DD3FC'),
                coreColor: parseHexRgb('#FFFFFF'),
                alpha: 0.98,
                additive: true,
                kind: 'star',
                angle: ang,
                vAngle: randRange(-6, 6),
                seed: Math.random() * 10,
              };
            });
          } else if (kind === 'physical') {
            // Triple kinetic steel blade slashes + directional shock cone + bright spark burst
            slashesRef.current.push({
              x: anchor.cx,
              y: anchor.cy - 2,
              radius: Math.max(52, anchor.w * 0.58),
              startAngle: isRightTarget ? -Math.PI * 0.65 : Math.PI * 0.35,
              endAngle: isRightTarget ? Math.PI * 0.42 : Math.PI * 1.42,
              tiltAngle: -0.45 * dirSign,
              thickness: 11,
              life: 0,
              maxLife: 0.32,
              color: cMain,
              coreColor: cCore,
              direction: dirSign,
            });
            slashesRef.current.push({
              x: anchor.cx + dirSign * 4,
              y: anchor.cy + 4,
              radius: Math.max(46, anchor.w * 0.5),
              startAngle: isRightTarget ? Math.PI * 0.45 : -Math.PI * 0.55,
              endAngle: isRightTarget ? Math.PI * 1.45 : Math.PI * 0.45,
              tiltAngle: 0.45 * dirSign,
              thickness: 9,
              life: -0.05,
              maxLife: 0.3,
              color: cBright,
              coreColor: cCore,
              direction: dirSign === 1 ? -1 : 1,
            });
            spawnParticles(24, () => {
              const baseAng =
                dirSign > 0
                  ? randRange(-0.95, 0.65)
                  : randRange(Math.PI - 0.65, Math.PI + 0.95);
              const spd = randRange(175, 410);
              return {
                x: anchor.cx + randRange(-10, 10),
                y: anchor.cy + randRange(-12, 12),
                vx: Math.cos(baseAng) * spd,
                vy: Math.sin(baseAng) * spd - 65,
                ax: 0,
                ay: 560,
                drag: 0.96,
                size: randRange(1.8, 3.8),
                endSize: 0.3,
                life: 0,
                maxLife: randRange(0.24, 0.48),
                color: Math.random() > 0.3 ? parseHexRgb('#FDE68A') : cMain,
                coreColor: parseHexRgb('#FFFFFF'),
                alpha: 1,
                additive: true,
                kind: 'spark',
                angle: baseAng,
                vAngle: 0,
                stretch: 2.9,
                seed: Math.random() * 10,
              };
            });
          } else {
            spawnParticles(16, () => {
              const ang = randRange(0, Math.PI * 2);
              const spd = randRange(60, 175);
              return {
                x: anchor.cx + randRange(-14, 14),
                y: anchor.cy + randRange(-14, 14),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 40,
                ax: 0,
                ay: 30,
                drag: 0.94,
                size: randRange(2.4, 4.8),
                endSize: 0.4,
                life: 0,
                maxLife: randRange(0.35, 0.58),
                color: cMain,
                coreColor: cCore,
                alpha: 0.92,
                additive: true,
                kind: 'wisp',
                angle: ang,
                vAngle: randRange(-3, 3),
                seed: Math.random() * 10,
              };
            });
          }

          // Skill/Spell Variant Signature Impact Overlays (differentiating skill/spell types)
          if (variant === 'arrow_volley') {
            const count = Math.min(4, Math.max(1, hitCount));
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 8,
              r1: Math.max(54, anchor.w * 0.56),
              life: 0,
              maxLife: 0.28,
              color: cMain,
              coreColor: cCore,
              lineWidth: 2.2,
              perspectiveY: 1,
            });
            for (let k = 0; k < count; k++) {
              const py = anchor.cy + (k - (count - 1) * 0.5) * 14;
              flaresRef.current.push({
                x: anchor.cx + randRange(-10, 10),
                y: py,
                radius: 34,
                life: -k * 0.04,
                maxLife: 0.26,
                color: cMain,
                coreColor: cCore,
                rays: 4,
                spin: 0.2,
              });
            }
          } else if (variant === 'heavy_cleave') {
            slashesRef.current.push({
              x: anchor.cx,
              y: anchor.cy - 4,
              radius: Math.max(68, anchor.w * 0.78),
              startAngle: isRightTarget ? -Math.PI * 0.78 : Math.PI * 0.22,
              endAngle: isRightTarget ? Math.PI * 0.52 : Math.PI * 1.52,
              tiltAngle: -0.58 * dirSign,
              thickness: 17,
              life: 0,
              maxLife: 0.38,
              color: cMain,
              coreColor: cCore,
              direction: dirSign,
            });
            fissuresRef.current.push({
              x: anchor.cx,
              y: anchor.feetY + 2,
              radius: Math.max(60, anchor.w * 0.72),
              life: 0,
              maxLife: 0.54,
              color: parseHexRgb('#44403C'),
              brightColor: cBright,
              cracks: generateFloorCracks(Math.max(60, anchor.w * 0.72), 6),
            });
          } else if (variant === 'multi_flurry') {
            const slashCount = Math.min(4, Math.max(3, hitCount));
            for (let s = 0; s < slashCount; s++) {
              const offsetAng = (s - 1.5) * 0.65;
              slashesRef.current.push({
                x: anchor.cx + randRange(-14, 14),
                y: anchor.cy + randRange(-14, 14),
                radius: Math.max(46, anchor.w * 0.52),
                startAngle: offsetAng - 0.9,
                endAngle: offsetAng + 0.9,
                tiltAngle: randRange(-0.7, 0.7),
                thickness: 8.5,
                life: -s * 0.055,
                maxLife: 0.26,
                color: s % 2 === 0 ? cMain : cBright,
                coreColor: cCore,
                direction: s % 2 === 0 ? 1 : -1,
              });
              ringsRef.current.push({
                x: anchor.cx + randRange(-10, 10),
                y: anchor.cy + randRange(-10, 10),
                r0: 8,
                r1: 52,
                life: -s * 0.055,
                maxLife: 0.24,
                color: cBright,
                coreColor: cCore,
                lineWidth: 2,
                perspectiveY: 1,
              });
            }
          } else if (variant === 'chi_palm') {
            for (let r = 0; r < 3; r++) {
              ringsRef.current.push({
                x: anchor.cx,
                y: anchor.cy,
                r0: 12,
                r1: Math.max(74, anchor.w * 0.85) + r * 20,
                life: -r * 0.05,
                maxLife: 0.4,
                color: r % 2 === 0 ? cMain : cBright,
                coreColor: cCore,
                lineWidth: 3.0 - r * 0.4,
                perspectiveY: 1,
              });
            }
          } else if (variant === 'spirit_blade') {
            const bladeStrikes = Math.min(5, Math.max(3, hitCount + 1));
            for (let b = 0; b < bladeStrikes; b++) {
              const ang = (b / bladeStrikes) * Math.PI * 2;
              slashesRef.current.push({
                x: anchor.cx + Math.cos(ang) * 10,
                y: anchor.cy + Math.sin(ang) * 10,
                radius: Math.max(54, anchor.w * 0.62),
                startAngle: ang - 0.75,
                endAngle: ang + 0.75,
                tiltAngle: ang * 0.4,
                thickness: 9,
                life: -b * 0.042,
                maxLife: 0.34,
                color: b % 2 === 0 ? parseHexRgb('#38BDF8') : parseHexRgb('#FDE047'),
                coreColor: cCore,
                direction: b % 2 === 0 ? 1 : -1,
              });
            }
          } else if (variant === 'shadow_strike') {
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 86,
              r1: 10,
              life: 0,
              maxLife: 0.34,
              color: parseHexRgb('#9333EA'),
              coreColor: cCore,
              lineWidth: 3,
              perspectiveY: 1,
            });
            slashesRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              radius: Math.max(58, anchor.w * 0.64),
              startAngle: -Math.PI * 0.55,
              endAngle: Math.PI * 0.45,
              tiltAngle: 0.6,
              thickness: 12,
              life: 0,
              maxLife: 0.32,
              color: parseHexRgb('#A855F7'),
              coreColor: cCore,
              direction: 1,
            });
          } else if (variant === 'pack_command') {
            for (let c = 0; c < 3; c++) {
              slashesRef.current.push({
                x: anchor.cx + (c - 1) * 12,
                y: anchor.cy + (c - 1) * 8,
                radius: Math.max(52, anchor.w * 0.58),
                startAngle: -Math.PI * 0.45,
                endAngle: Math.PI * 0.35,
                tiltAngle: -0.52 * dirSign,
                thickness: 7.5,
                life: -c * 0.028,
                maxLife: 0.32,
                color: cMain,
                coreColor: cCore,
                direction: dirSign,
              });
            }
          } else if (variant === 'siphon_drain') {
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 88,
              r1: 12,
              life: 0,
              maxLife: 0.4,
              color: cMain,
              coreColor: cCore,
              lineWidth: 3,
              perspectiveY: 1,
            });
            const returnCount = Math.max(5, Math.round(7 * mult));
            for (let o = 0; o < returnCount; o++) {
              siphonOrbsRef.current.push({
                x0: anchor.cx + randRange(-14, 14),
                y0: anchor.cy + randRange(-14, 14),
                x1: oppAnchor.cx,
                y1: oppAnchor.cy,
                cx: (anchor.cx + oppAnchor.cx) * 0.5,
                cy: Math.min(anchor.cy, oppAnchor.cy) - 24 + (o % 2 === 0 ? -28 : 28),
                life: -o * 0.032,
                maxLife: 0.38,
                radius: 5.5,
                color: cMain,
                coreColor: parseHexRgb('#FFE4E6'),
              });
            }
          } else if (variant === 'sky_bombard') {
            fissuresRef.current.push({
              x: anchor.cx,
              y: anchor.feetY + 2,
              radius: Math.max(76, anchor.w * 0.85),
              life: 0,
              maxLife: 0.65,
              color: parseHexRgb('#292524'),
              brightColor: cBright,
              cracks: generateFloorCracks(Math.max(76, anchor.w * 0.85), 8),
            });
          } else if (variant === 'nova_eruption') {
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.feetY,
              r0: 14,
              r1: Math.max(122, anchor.w * 1.32),
              life: -0.05,
              maxLife: 0.54,
              color: cBright,
              coreColor: cCore,
              lineWidth: 3.4,
              perspectiveY: 0.34,
            });
          }

          // Bonus Synergy / Convergence Dual-Element Detonation Overlay
          if (kind === 'synergy' || variant === 'convergence_ult' || cSec) {
            ringsRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              r0: 16,
              r1: Math.max(106, anchor.w * 1.15),
              life: 0,
              maxLife: 0.48,
              color: cSec ?? cBright,
              coreColor: parseHexRgb('#FFFFFF'),
              lineWidth: 3.4,
              perspectiveY: 1,
            });
            spawnParticles(variant === 'convergence_ult' ? 24 : 18, (i) => {
              const ang = randRange(0, Math.PI * 2);
              const spd = randRange(120, 310);
              return {
                x: anchor.cx,
                y: anchor.cy,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                ax: 0,
                ay: 20,
                drag: 0.94,
                size: randRange(2.4, 4.8),
                endSize: 0.3,
                life: 0,
                maxLife: randRange(0.36, 0.64),
                color: cSec && i % 2 === 1 ? cSec : cBright,
                coreColor: parseHexRgb('#FFFFFF'),
                alpha: 0.95,
                additive: true,
                kind: 'star',
                angle: ang,
                vAngle: randRange(-6, 6),
                seed: Math.random() * 10,
              };
            });
          }
        },

        emitChainHop({ fromTargetId, toTargetId, element, color, hopIndex = 0 }) {
          const mult = getDensityMult();
          if (mult <= 0) return;
          const a0 = getEnemyTargetAnchor(fromTargetId, true);
          const a1 = getEnemyTargetAnchor(toTargetId, true);
          const ramp = DEFAULT_ELEMENT_COLORS[element] ?? DEFAULT_ELEMENT_COLORS.storm;
          const cMain = parseHexRgb(color || ramp.glow);
          const cBright = parseHexRgb(ramp.mid);
          const cCore = parseHexRgb(ramp.core);
          const dist = Math.hypot(a1.cx - a0.cx, a1.cy - a0.cy);
          const spread = Math.max(16, Math.min(34, dist * 0.2));

          // Always draw a crisp jagged arc/tether connecting exact source -> destination enemy positions
          if (element === 'storm' || element === 'astral' || element === 'curse' || element === 'blood') {
            lightningRef.current.push({
              x1: a0.cx,
              y1: a0.cy,
              x2: a1.cx,
              y2: a1.cy,
              life: 0,
              maxLife: 0.34,
              color: cMain,
              coreColor: cCore,
              branches: generateLightningBranches(a0.cx, a0.cy, a1.cx, a1.cy, spread, 3),
              rejitterAccum: 0,
              forkCount: 3,
              spread,
            });
          } else {
            beamRaysRef.current.push({
              x0: a0.cx,
              y0: a0.cy,
              x1: a1.cx,
              y1: a1.cy,
              width: Math.max(9, 14 - hopIndex * 1.5),
              life: 0,
              maxLife: 0.28,
              color: cMain,
              brightColor: cBright,
              coreColor: cCore,
              sparkAccum: 0,
            });
            lightningRef.current.push({
              x1: a0.cx,
              y1: a0.cy,
              x2: a1.cx,
              y2: a1.cy,
              life: 0,
              maxLife: 0.26,
              color: cBright,
              coreColor: cCore,
              branches: generateLightningBranches(a0.cx, a0.cy, a1.cx, a1.cy, spread * 0.75, 2),
              rejitterAccum: 0,
              forkCount: 2,
              spread: spread * 0.75,
            });
          }

          // Travelling spark motes along the chain bounce line for crisp directional readability
          spawnParticles(10, (i) => {
            const t = (i + 0.5) / 10;
            const px = lerp(a0.cx, a1.cx, t) + randRange(-8, 8);
            const py = lerp(a0.cy, a1.cy, t) + randRange(-8, 8);
            const ang = Math.atan2(a1.cy - a0.cy, a1.cx - a0.cx);
            return {
              x: px,
              y: py,
              vx: Math.cos(ang) * randRange(60, 140) + randRange(-25, 25),
              vy: Math.sin(ang) * randRange(60, 140) + randRange(-25, 25),
              ax: 0,
              ay: 0,
              drag: 0.92,
              size: randRange(2.0, 3.8),
              endSize: 0.2,
              life: 0,
              maxLife: randRange(0.22, 0.36),
              color: i % 2 === 0 ? cBright : cMain,
              coreColor: cCore,
              alpha: 0.94,
              additive: true,
              kind: element === 'astral' ? 'star' : 'spark',
              angle: ang,
              vAngle: 0,
              stretch: 2.4,
              seed: Math.random() * 10,
            };
          });
        },

        emitUnitAction({ actor, kind, color, targetId }) {
          const mult = getDensityMult();
          if (mult <= 0) return;
          const anchor =
            actor === 'enemy' && targetId
              ? getEnemyTargetAnchor(targetId, true)
              : getAnchor(actor);
          const isLeftActor = actor === 'hero' || actor === 'heroPet' || actor === 'heroSummon';
          const dirSign: 1 | -1 = isLeftActor ? 1 : -1;
          const cMain = parseHexRgb(color ?? (isLeftActor ? '#FDE68A' : '#F87171'));
          const cCore = parseHexRgb('#FFFFFF');

          if (kind === 'physical-attack' || kind === 'martial-skill') {
            for (let g = 0; g < 3; g++) {
              ghostsRef.current.push({
                x: anchor.cx + dirSign * (g * 10),
                y: anchor.cy,
                w: anchor.w * 0.72,
                h: anchor.h * 0.78,
                vx: dirSign * 45,
                life: -g * 0.035,
                maxLife: 0.24,
                color: cMain,
              });
            }
            spawnParticles(kind === 'martial-skill' ? 12 : 7, () => ({
              x: anchor.cx - dirSign * randRange(4, 18),
              y: anchor.feetY - randRange(0, 8),
              vx: -dirSign * randRange(45, 130),
              vy: -randRange(12, 48),
              ax: 0,
              ay: 60,
              drag: 0.92,
              size: randRange(7, 14),
              endSize: randRange(16, 24),
              life: 0,
              maxLife: randRange(0.24, 0.42),
              color: parseHexRgb('#CBD5E1'),
              coreColor: cCore,
              alpha: 0.32,
              additive: false,
              kind: 'dust',
              angle: randRange(0, Math.PI * 2),
              vAngle: randRange(-2, 2),
              seed: Math.random() * 10,
            }));
          } else if (kind === 'magic-cast' || kind === 'sanctuary-cast' || kind === 'hex-cast' || kind === 'ritual-cast') {
            ghostsRef.current.push({
              x: anchor.cx,
              y: anchor.cy + 4,
              w: anchor.w * 0.78,
              h: anchor.h * 0.84,
              vx: 0,
              life: 0,
              maxLife: 0.36,
              color: cMain,
            });
          } else if (kind === 'guard') {
            hexBarriersRef.current.push({
              x: anchor.cx,
              y: anchor.cy,
              radius: Math.max(46, anchor.w * 0.56),
              life: 0,
              maxLife: 0.45,
              color: cMain,
            });
          } else if (kind === 'physical-hit' || kind === 'magic-hit') {
            spawnParticles(10, () => {
              const ang = isLeftActor
                ? randRange(Math.PI * 0.65, Math.PI * 1.35)
                : randRange(-Math.PI * 0.35, Math.PI * 0.35);
              const spd = randRange(110, 250);
              return {
                x: anchor.cx,
                y: anchor.cy + randRange(-12, 12),
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd - 35,
                ax: 0,
                ay: 440,
                drag: 0.95,
                size: randRange(1.6, 3.2),
                endSize: 0.2,
                life: 0,
                maxLife: randRange(0.22, 0.38),
                color: cMain,
                coreColor: cCore,
                alpha: 0.95,
                additive: true,
                kind: 'spark',
                angle: ang,
                vAngle: 0,
                stretch: 2.4,
                seed: Math.random() * 10,
              };
            });
          }
        },

        emitDodge(actor, color, targetId) {
          const mult = getDensityMult();
          if (mult <= 0) return;
          const anchor =
            actor === 'enemy' && targetId
              ? getEnemyTargetAnchor(targetId, true)
              : getAnchor(actor);
          const dirSign: 1 | -1 = actor === 'hero' ? -1 : 1;
          const cMain = parseHexRgb(color ?? '#2DD4BF');
          for (let g = 0; g < 3; g++) {
            ghostsRef.current.push({
              x: anchor.cx + dirSign * g * 12,
              y: anchor.cy,
              w: anchor.w * 0.72,
              h: anchor.h * 0.78,
              vx: dirSign * 65,
              life: -g * 0.03,
              maxLife: 0.3,
              color: cMain,
            });
          }
          spawnParticles(12, () => ({
            x: anchor.cx + randRange(-16, 16),
            y: anchor.cy + randRange(-18, 18),
            vx: dirSign * randRange(80, 190),
            vy: randRange(-40, 40),
            ax: 0,
            ay: 0,
            drag: 0.94,
            size: randRange(2, 4),
            endSize: 0.3,
            life: 0,
            maxLife: randRange(0.28, 0.44),
            color: cMain,
            coreColor: parseHexRgb('#F0FDFA'),
            alpha: 0.9,
            additive: true,
            kind: 'ribbon',
            angle: dirSign > 0 ? 0 : Math.PI,
            vAngle: 0,
            stretch: 3.0,
            seed: Math.random() * 10,
          }));
        },

        emitPetBarrier(actor, color) {
          const mult = getDensityMult();
          if (mult <= 0) return;
          const anchor = getAnchor(actor);
          const cMain = parseHexRgb(color);
          hexBarriersRef.current.push({
            x: anchor.cx,
            y: anchor.cy,
            radius: Math.max(58, anchor.w * 0.66),
            life: 0,
            maxLife: 0.64,
            color: cMain,
          });
          ringsRef.current.push({
            x: anchor.cx,
            y: anchor.feetY,
            r0: 14,
            r1: Math.max(82, anchor.w * 0.85),
            life: 0,
            maxLife: 0.45,
            color: cMain,
            coreColor: parseHexRgb('#FFFFFF'),
            lineWidth: 2.5,
            perspectiveY: 0.34,
          });
        },

        emitTravelSkill({
          casterFaction,
          element,
          skillName,
          archetype,
          vfxVariant,
          isSnowmanHit,
          color,
          powerScale,
          areaRadius,
          velocity,
          statusPayload,
          reactionTag,
          telegraphMs,
          isCrit,
          targetId,
        }) {
          const mult = getDensityMult();
          if (mult <= 0) return;
          const casterSlot: VfxActorSlot = casterFaction === 'player' ? 'hero' : 'enemy';
          const targetSlot: VfxActorSlot = casterFaction === 'player' ? 'enemy' : 'hero';
          const aCaster =
            casterSlot === 'enemy' && targetId
              ? getEnemyTargetAnchor(targetId, true)
              : getAnchor(casterSlot, true);
          const aTarget =
            targetSlot === 'enemy'
              ? getEnemyTargetAnchor(targetId, true)
              : getAnchor(targetSlot, true);
          const vfxEl = resolveVfxElementFamily(element, skillName);

          const clampedPower = Math.max(0.7, Math.min(2.0, (powerScale ?? 1.0) * (isCrit ? 1.24 : 1.0)));
          const clampedArea = Math.max(0.75, Math.min(1.85, areaRadius ?? 1.0));
          const clampedVel = Math.max(0.75, Math.min(1.65, velocity ?? 1.0));
          const resolvedVariant: 'ward' | 'nova' = vfxVariant === 'nova' ? 'nova' : 'ward';

          const baseDurationMap: Record<SkillTravelArchetype, number> = {
            projectile: 0.44 / Math.sqrt(clampedVel),
            melee_cleave: 0.38,
            dash_lunge: 0.48 / Math.sqrt(clampedVel),
            ground_aoe: 0.66,
            ward_nova: resolvedVariant === 'nova' ? 0.58 : 0.78,
          };
          const baseDuration = baseDurationMap[archetype];
          const telegraphSec = Math.max(0, Math.min(0.28, (telegraphMs ?? 0) / 1000));
          const defaultTelegraphRatio =
            archetype === 'dash_lunge'
              ? 0.24
              : archetype === 'ground_aoe'
                ? 0.22
                : archetype === 'melee_cleave'
                  ? 0.16
                  : archetype === 'ward_nova' && resolvedVariant === 'nova'
                    ? 0.18
                    : 0.1;
          const totalDuration = baseDuration + telegraphSec;
          const telegraphRatio = Math.min(
            0.42,
            telegraphSec > 0 ? telegraphSec / totalDuration : defaultTelegraphRatio
          );

          const startX = aCaster.cx;
          const startY = aCaster.cy - aCaster.h * 0.08;
          const endX = aTarget.cx;
          const endY = aTarget.cy - aTarget.h * 0.06;
          const isSelfWard = archetype === 'ward_nova' && resolvedVariant !== 'nova';

          travelSpritesRef.current.push({
            element: vfxEl,
            archetype,
            vfxVariant: resolvedVariant,
            casterFaction,
            x0: startX,
            y0: startY,
            x1: endX,
            y1: endY,
            x: isSelfWard ? startX : archetype === 'ground_aoe' ? endX : startX,
            y: isSelfWard ? startY : archetype === 'ground_aoe' ? aTarget.feetY : startY,
            anchorX: isSelfWard ? startX : endX,
            anchorY: isSelfWard ? startY : endY,
            targetFeetY: aTarget.feetY,
            elapsedTime: 0,
            duration: totalDuration,
            telegraphRatio,
            scale: (archetype === 'ground_aoe' || archetype === 'ward_nova' ? 1.12 : 1.0) * clampedPower,
            powerScale: clampedPower,
            areaScale: clampedArea,
            velocityScale: clampedVel,
            alpha: 1,
            rotation: 0,
            isSnowmanHit,
            isCrit,
            colorHex: color,
            statusPayload: statusPayload ? [...statusPayload] : [],
            reactionTag,
            trailAccum: 0,
            afterimageAccum: 0,
            afterimages: [],
            impactBurstDone: false,
            reactionBurstDone: false,
            seed: Math.random() * 100,
          });

          // Crisp procedural hit-flash on heavy/crit/snowman strikes
          if (isSnowmanHit || vfxEl === 'ice' || isCrit || reactionTag) {
            const cAccent = parseHexRgb(
              reactionTag === 'oil_detonation' || reactionTag === 'core_melt'
                ? '#F97316'
                : reactionTag === 'drenched_storm_chain'
                  ? '#60A5FA'
                  : reactionTag === 'glacial_crust'
                    ? '#7DD3FC'
                    : color ?? '#38BDF8'
            );
            const cCore = parseHexRgb('#F8FAFC');
            const hitAnchor = isSelfWard ? aCaster : aTarget;
            flaresRef.current.push({
              x: hitAnchor.cx,
              y: hitAnchor.cy,
              radius: Math.max(48, hitAnchor.w * 0.68) * Math.min(1.45, clampedPower),
              life: 0,
              maxLife: isCrit || reactionTag ? 0.3 : 0.22,
              color: cAccent,
              coreColor: cCore,
              rays: isCrit || reactionTag ? 8 : 6,
              spin: 2.1,
            });
          }
        },

        emitGroundDecal({ target, targetId, kind, color, scale = 1 }) {
          if (reduceAnimRef.current || qualityRef.current === 'minimal') return;
          const anchor =
            target === 'enemy' ? getEnemyTargetAnchor(targetId, true) : getAnchor('hero', true);
          const defaultHex =
            kind === 'blood'
              ? '#991B1B'
              : kind === 'frost'
                ? '#38BDF8'
                : kind === 'astral'
                  ? '#A855F7'
                  : kind === 'crack'
                    ? '#78716C'
                    : '#EA580C';
          const cMain = parseHexRgb(color ?? defaultHex);
          const cBright = parseHexRgb(
            kind === 'blood'
              ? '#DC2626'
              : kind === 'frost'
                ? '#BAE6FD'
                : kind === 'astral'
                  ? '#FDE047'
                  : kind === 'crack'
                    ? '#D6D3D1'
                    : '#FDBA74'
          );
          if (groundDecalsRef.current.length >= 26) {
            groundDecalsRef.current.shift();
          }
          const clamped = Math.max(0.7, Math.min(1.8, scale));
          groundDecalsRef.current.push({
            x: anchor.cx + randRange(-8, 8),
            y: anchor.feetY + randRange(-3, 5),
            rx: randRange(18, 28) * clamped,
            ry: randRange(7, 11) * clamped,
            rot: randRange(-0.22, 0.22),
            kind,
            color: cMain,
            brightColor: cBright,
            life: 0,
            maxLife: 7.5,
            seed: Math.random() * 100,
          });
        },

        clearAll() {
          particlesRef.current = [];
          lightningRef.current = [];
          slashesRef.current = [];
          ringsRef.current = [];
          sealsRef.current = [];
          flaresRef.current = [];
          hexBarriersRef.current = [];
          spiresRef.current = [];
          fissuresRef.current = [];
          groundDecalsRef.current = [];
          flamesRef.current = [];
          waterJetsRef.current = [];
          meteorsRef.current = [];
          hexSigilsRef.current = [];
          cyclonesRef.current = [];
          projectilesRef.current = [];
          ghostsRef.current = [];
          beamRaysRef.current = [];
          arrowsRef.current = [];
          spiritSwordsRef.current = [];
          siphonOrbsRef.current = [];
          skyPortalsRef.current = [];
          travelSpritesRef.current = [];
          anchorCacheRef.current = {};
          targetAnchorCacheRef.current.clear();
        },
      }),
      []
    );

    useEffect(() => {
      const canvas = canvasRef.current;
      const stage = stageRef.current;
      if (!canvas || !stage) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const computeVfxDpr = () => {
        const cap = reduceAnimRef.current || qualityRef.current === 'minimal' ? 1 : 1.5;
        return Math.min(cap, Math.max(1, window.devicePixelRatio || 1));
      };
      let dpr = computeVfxDpr();
      let stageW = stage.clientWidth || 760;
      let stageH = stage.clientHeight || 340;

      const resize = () => {
        dpr = computeVfxDpr();
        stageW = Math.max(1, stage.clientWidth || 760);
        stageH = Math.max(1, stage.clientHeight || 340);
        const pw = Math.round(stageW * dpr);
        const ph = Math.round(stageH * dpr);
        if (canvas.width !== pw || canvas.height !== ph) {
          canvas.width = pw;
          canvas.height = ph;
        }
        anchorCacheRef.current = {};
        targetAnchorCacheRef.current.clear();
      };
      resize();

      const ro =
        typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
      ro?.observe(stage);
      window.addEventListener('resize', resize);

      let rafId = 0;
      let lastTime = performance.now();
      let statusEmitterAccum = 0;

      const emitAmbientStatuses = (
        slot: 'hero' | 'enemy',
        statuses: ActiveStatusEffect[],
        hasWindEvade: boolean,
        auraFlags: { hasBuffs: boolean; hasDebuffs: boolean; hasRegen: boolean; hasWard: boolean },
        enemyTargetId?: string
      ) => {
        if (
          statuses.length === 0 &&
          !hasWindEvade &&
          !auraFlags.hasBuffs &&
          !auraFlags.hasDebuffs &&
          !auraFlags.hasRegen &&
          !auraFlags.hasWard
        ) {
          return;
        }
        const anchor =
          slot === 'enemy' && enemyTargetId
            ? getEnemyTargetAnchor(enemyTargetId)
            : getAnchor(slot);
        const has = (id: StatusEffectId) => statuses.some((s) => s.id === id);

        // Burn (#F97316): rising 64-bit embers & flame tongues
        if (has('burning') && particlesRef.current.length < 620) {
          spawnParticles(2, () => ({
            x: anchor.cx + randRange(-anchor.w * 0.3, anchor.w * 0.3),
            y: anchor.feetY - randRange(6, anchor.h * 0.6),
            vx: randRange(-16, 16),
            vy: -randRange(46, 92),
            ax: 0,
            ay: -28,
            drag: 0.96,
            size: randRange(2.4, 4.4),
            endSize: 0.4,
            life: 0,
            maxLife: randRange(0.45, 0.82),
            color: parseHexRgb(Math.random() > 0.38 ? '#F97316' : '#FACC15'),
            coreColor: parseHexRgb('#FFFBEB'),
            alpha: 0.94,
            additive: true,
            kind: 'ember',
            angle: 0,
            vAngle: 0,
            seed: Math.random() * 10,
          }));
        }

        // Bleed / Maimed (#EF4444): arterial crimson blood drops
        if ((has('bleeding') || has('maimed')) && Math.random() < 0.8) {
          spawnParticles(1, () => ({
            x: anchor.cx + randRange(-anchor.w * 0.26, anchor.w * 0.26),
            y: anchor.cy + randRange(-12, 14),
            vx: randRange(-10, 10),
            vy: randRange(14, 38),
            ax: 0,
            ay: 245,
            drag: 0.98,
            size: randRange(2.4, 3.8),
            endSize: 1.1,
            life: 0,
            maxLife: randRange(0.45, 0.78),
            color: parseHexRgb('#EF4444'),
            coreColor: parseHexRgb('#FECACA'),
            alpha: 0.92,
            additive: false,
            kind: 'blood',
            angle: Math.PI * 0.5,
            vAngle: 0,
            stretch: 1.85,
            seed: Math.random() * 10,
          }));
        }

        // Freeze / Chill / Slow (#38BDF8): crystalline frost shards
        if (has('slowed') && Math.random() < 0.78) {
          spawnParticles(1, () => ({
            x: anchor.cx + randRange(-anchor.w * 0.34, anchor.w * 0.34),
            y: anchor.cy + randRange(-anchor.h * 0.36, anchor.h * 0.28),
            vx: randRange(-14, 14),
            vy: randRange(-12, 18),
            ax: 0,
            ay: 14,
            drag: 0.97,
            size: randRange(3.2, 5.2),
            endSize: 1.2,
            life: 0,
            maxLife: randRange(0.58, 0.96),
            color: parseHexRgb('#38BDF8'),
            coreColor: parseHexRgb('#F0F9FF'),
            alpha: 0.9,
            additive: true,
            kind: 'pixel_frost',
            angle: randRange(0, Math.PI * 2),
            vAngle: randRange(-2.2, 2.2),
            seed: Math.random() * 10,
          }));
        }

        // Drenched (#0EA5E9 / #38BDF8): falling water droplets
        if (has('drenched') && Math.random() < 0.72) {
          spawnParticles(1, () => ({
            x: anchor.cx + randRange(-anchor.w * 0.28, anchor.w * 0.28),
            y: anchor.cy - randRange(4, 24),
            vx: randRange(-6, 6),
            vy: randRange(18, 44),
            ax: 0,
            ay: 265,
            drag: 0.98,
            size: randRange(2.1, 3.5),
            endSize: 0.8,
            life: 0,
            maxLife: randRange(0.42, 0.7),
            color: parseHexRgb('#38BDF8'),
            coreColor: parseHexRgb('#F0F9FF'),
            alpha: 0.88,
            additive: true,
            kind: 'droplet',
            angle: Math.PI * 0.5,
            vAngle: 0,
            stretch: 2.0,
            seed: Math.random() * 10,
          }));
        }

        // Poison (#22C55E): rising emerald bubbles + dripping venom droplets
        if (has('venom') && Math.random() < 0.82) {
          const isDrip = Math.random() < 0.45;
          spawnParticles(1, () => ({
            x: anchor.cx + randRange(-anchor.w * 0.3, anchor.w * 0.3),
            y: isDrip ? anchor.cy + randRange(-14, 8) : anchor.feetY - randRange(4, 20),
            vx: randRange(-10, 10),
            vy: isDrip ? randRange(16, 40) : -randRange(26, 56),
            ax: 0,
            ay: isDrip ? 210 : 0,
            drag: 0.98,
            size: isDrip ? randRange(2.2, 3.5) : randRange(2.8, 5.2),
            endSize: 0.6,
            life: 0,
            maxLife: randRange(0.5, 0.9),
            color: parseHexRgb('#22C55E'),
            coreColor: parseHexRgb('#DCFCE7'),
            alpha: 0.86,
            additive: !isDrip,
            kind: isDrip ? 'droplet' : 'bubble',
            angle: isDrip ? Math.PI * 0.5 : 0,
            vAngle: 0,
            stretch: isDrip ? 1.7 : undefined,
            seed: Math.random() * 10,
          }));
        }

        // Stun / Shock / Suspend: crackling electric arcs + orbiting shock sparks
        if ((has('stunned') || has('suspended')) && Math.random() < 0.62) {
          const isAst = has('suspended') && !has('stunned');
          const arcColor = parseHexRgb(isAst ? '#C084FC' : Math.random() > 0.45 ? '#FACC15' : '#38BDF8');
          const arcCore = parseHexRgb('#FFFBEB');
          const x1 = anchor.cx + randRange(-anchor.w * 0.36, anchor.w * 0.36);
          const y1 = anchor.cy + randRange(-anchor.h * 0.35, anchor.h * 0.25);
          const x2 = anchor.cx + randRange(-anchor.w * 0.34, anchor.w * 0.34);
          const y2 = anchor.cy + randRange(-anchor.h * 0.35, anchor.h * 0.25);
          if (lightningRef.current.length < 18) {
            lightningRef.current.push({
              x1,
              y1,
              x2,
              y2,
              life: 0,
              maxLife: randRange(0.16, 0.28),
              color: arcColor,
              coreColor: arcCore,
              branches: generateLightningBranches(x1, y1, x2, y2, 11, 1),
              rejitterAccum: 0,
              forkCount: 1,
              spread: 11,
            });
          }
          spawnParticles(1, () => ({
            x: x1,
            y: y1,
            vx: randRange(-45, 45),
            vy: randRange(-45, 25),
            ax: 0,
            ay: 60,
            drag: 0.94,
            size: randRange(2.2, 3.6),
            endSize: 0.4,
            life: 0,
            maxLife: randRange(0.24, 0.42),
            color: arcColor,
            coreColor: arcCore,
            alpha: 0.95,
            additive: true,
            kind: 'spark',
            angle: 0,
            vAngle: 0,
            stretch: 2.2,
            seed: Math.random() * 10,
          }));
        }

        // Cursed / Armor Break / Blind / General Debuffs
        if ((has('cursed') || has('armor_break') || has('blind') || auraFlags.hasDebuffs) && Math.random() < 0.62) {
          const isFracture = has('armor_break') || (!has('cursed') && auraFlags.hasDebuffs);
          spawnParticles(1, () => ({
            x: anchor.cx + randRange(-anchor.w * 0.32, anchor.w * 0.32),
            y: anchor.cy + randRange(-20, 16),
            vx: randRange(-14, 14),
            vy: isFracture ? randRange(14, 34) : -randRange(18, 42),
            ax: 0,
            ay: 0,
            drag: 0.96,
            size: isFracture ? randRange(3.2, 4.8) : randRange(4, 7.2),
            endSize: 1,
            life: 0,
            maxLife: randRange(0.52, 0.85),
            color: parseHexRgb(isFracture ? '#FB7185' : '#9333EA'),
            coreColor: parseHexRgb(isFracture ? '#FFE4E6' : '#E9D5FF'),
            alpha: 0.78,
            additive: true,
            kind: isFracture ? 'pixel_rune' : 'wisp',
            angle: randRange(0, Math.PI * 2),
            vAngle: randRange(-2, 2),
            seed: Math.random() * 10,
          }));
        }

        // Shield / Ward Barrier: shimmering cyan crystal facets
        if ((has('shielded') || auraFlags.hasWard) && Math.random() < 0.48) {
          const ang = randRange(0, Math.PI * 2);
          spawnParticles(1, () => ({
            x: anchor.cx + Math.cos(ang) * anchor.w * 0.38,
            y: anchor.cy + Math.sin(ang) * anchor.h * 0.32,
            vx: -Math.sin(ang) * 26,
            vy: Math.cos(ang) * 18 - 10,
            ax: 0,
            ay: 0,
            drag: 0.96,
            size: randRange(2.6, 4.2),
            endSize: 0.6,
            life: 0,
            maxLife: randRange(0.45, 0.75),
            color: parseHexRgb('#38BDF8'),
            coreColor: parseHexRgb('#E0F2FE'),
            alpha: 0.82,
            additive: true,
            kind: 'pixel_frost',
            angle: ang,
            vAngle: 2.5,
            seed: Math.random() * 10,
          }));
        }

        // Regen / HoT: rising emerald-gold pixel + healing motes
        if (auraFlags.hasRegen && Math.random() < 0.56) {
          spawnParticles(1, () => ({
            x: anchor.cx + randRange(-anchor.w * 0.32, anchor.w * 0.32),
            y: anchor.feetY - randRange(6, anchor.h * 0.45),
            vx: randRange(-10, 10),
            vy: -randRange(28, 54),
            ax: 0,
            ay: -10,
            drag: 0.97,
            size: randRange(3.4, 5),
            endSize: 1.5,
            life: 0,
            maxLife: randRange(0.6, 0.98),
            color: parseHexRgb('#22C55E'),
            coreColor: parseHexRgb('#FDE68A'),
            alpha: 0.9,
            additive: true,
            kind: 'pixel_plus',
            angle: 0,
            vAngle: 0,
            seed: Math.random() * 10,
          }));
        }

        // Buffs: orbiting golden pixel runes
        if (auraFlags.hasBuffs && Math.random() < 0.52) {
          const ang = randRange(0, Math.PI * 2);
          spawnParticles(1, () => ({
            x: anchor.cx + Math.cos(ang) * anchor.w * 0.36,
            y: anchor.cy + randRange(-anchor.h * 0.28, anchor.h * 0.22),
            vx: -Math.sin(ang) * 44,
            vy: -randRange(14, 30),
            ax: 0,
            ay: 0,
            drag: 0.97,
            size: randRange(3.2, 4.8),
            endSize: 1.2,
            life: 0,
            maxLife: randRange(0.55, 0.9),
            color: parseHexRgb('#FBBF24'),
            coreColor: parseHexRgb('#FEF9C3'),
            alpha: 0.88,
            additive: true,
            kind: 'pixel_rune',
            angle: 0,
            vAngle: 3.2,
            seed: Math.random() * 10,
          }));
        }

        if (hasWindEvade && Math.random() < 0.65) {
          const ang = randRange(0, Math.PI * 2);
          spawnParticles(1, () => ({
            x: anchor.cx + Math.cos(ang) * anchor.w * 0.34,
            y: anchor.cy + randRange(-16, 20),
            vx: -Math.sin(ang) * 75,
            vy: -randRange(12, 32),
            ax: 0,
            ay: 0,
            drag: 0.96,
            size: randRange(2, 3.6),
            endSize: 0.4,
            life: 0,
            maxLife: randRange(0.35, 0.58),
            color: parseHexRgb('#5EEAD4'),
            coreColor: parseHexRgb('#F0FDFA'),
            alpha: 0.78,
            additive: true,
            kind: 'ribbon',
            angle: ang + Math.PI * 0.5,
            vAngle: 2,
            stretch: 2.8,
            seed: Math.random() * 10,
          }));
        }
      };

      let canvasIsClean = true;

      const step = (now: number) => {
        if (typeof document !== 'undefined' && document.hidden) {
          lastTime = now;
          rafId = window.requestAnimationFrame(step);
          return;
        }

        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
        lastTime = now;

        const activeEffects = !reduceAnimRef.current && qualityRef.current !== 'minimal';
        const hasAmbientAura =
          activeEffects &&
          ((heroAliveRef.current &&
            (heroStatusRef.current.length > 0 ||
              windEvadeRef.current ||
              heroAuraFlagsRef.current.hasBuffs ||
              heroAuraFlagsRef.current.hasDebuffs ||
              heroAuraFlagsRef.current.hasRegen ||
              heroAuraFlagsRef.current.hasWard)) ||
            (enemyAliveRef.current &&
              (enemyStatusRef.current.length > 0 ||
                enemyAuraFlagsRef.current.hasBuffs ||
                enemyAuraFlagsRef.current.hasDebuffs ||
                enemyAuraFlagsRef.current.hasRegen ||
                enemyAuraFlagsRef.current.hasWard)));
        const hasQueuedVfx =
          particlesRef.current.length > 0 ||
          lightningRef.current.length > 0 ||
          slashesRef.current.length > 0 ||
          ringsRef.current.length > 0 ||
          sealsRef.current.length > 0 ||
          flaresRef.current.length > 0 ||
          hexBarriersRef.current.length > 0 ||
          spiresRef.current.length > 0 ||
          fissuresRef.current.length > 0 ||
          groundDecalsRef.current.length > 0 ||
          flamesRef.current.length > 0 ||
          waterJetsRef.current.length > 0 ||
          meteorsRef.current.length > 0 ||
          hexSigilsRef.current.length > 0 ||
          cyclonesRef.current.length > 0 ||
          projectilesRef.current.length > 0 ||
          ghostsRef.current.length > 0 ||
          beamRaysRef.current.length > 0 ||
          arrowsRef.current.length > 0 ||
          spiritSwordsRef.current.length > 0 ||
          siphonOrbsRef.current.length > 0 ||
          skyPortalsRef.current.length > 0;

        if (!hasAmbientAura && !hasQueuedVfx) {
          if (!canvasIsClean) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, stageW, stageH);
            canvasIsClean = true;
          }
          rafId = window.requestAnimationFrame(step);
          return;
        }

        canvasIsClean = false;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, stageW, stageH);

        if (activeEffects) {
          statusEmitterAccum += dt;
          const emitInterval = qualityRef.current === 'high' ? 0.1 : 0.16;
          if (statusEmitterAccum >= emitInterval) {
            statusEmitterAccum = 0;
            if (heroAliveRef.current) {
              emitAmbientStatuses(
                'hero',
                heroStatusRef.current,
                windEvadeRef.current,
                heroAuraFlagsRef.current
              );
            }
            if (enemyAliveRef.current) {
              emitAmbientStatuses(
                'enemy',
                enemyStatusRef.current,
                false,
                enemyAuraFlagsRef.current,
                'lead'
              );
            }
            for (const addEntry of additionalEnemyStatusesRef.current) {
              if (!addEntry.alive || addEntry.statuses.length === 0) continue;
              emitAmbientStatuses(
                'enemy',
                addEntry.statuses,
                false,
                { hasBuffs: false, hasDebuffs: true, hasRegen: false, hasWard: false },
                addEntry.id
              );
            }
          }

          // 1. Update & Draw Perspective Ground Cast Seals + Volumetric Light Pillars
          const nextSeals: FloorSealEffect[] = [];
          for (const seal of sealsRef.current) {
            seal.life += dt;
            if (seal.life >= seal.maxLife) continue;
            nextSeals.push(seal);
            const p = seal.life / seal.maxLife;
            const env = p < 0.2 ? p / 0.2 : p > 0.75 ? (1 - p) / 0.25 : 1;
            const scale = p < 0.22 ? lerp(0.35, 1.06, p / 0.22) : lerp(1.06, 1.18, (p - 0.22) / 0.78);
            const rot = seal.rotation + seal.life * 2.1;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';

            // Ground illumination spill
            const floorGlow = ctx.createRadialGradient(
              seal.x,
              seal.y,
              2,
              seal.x,
              seal.y,
              seal.radius * scale * 1.3
            );
            floorGlow.addColorStop(0, rgbaStr(seal.brightColor, 0.46 * env));
            floorGlow.addColorStop(0.55, rgbaStr(seal.color, 0.26 * env));
            floorGlow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = floorGlow;
            ctx.beginPath();
            ctx.ellipse(seal.x, seal.y, seal.radius * scale * 1.3, seal.radius * scale * 0.44, 0, 0, Math.PI * 2);
            ctx.fill();

            // Volumetric upward light column
            const colGrad = ctx.createLinearGradient(seal.x, seal.y, seal.x, seal.y - seal.pillarHeight);
            colGrad.addColorStop(0, rgbaStr(seal.brightColor, 0.36 * env));
            colGrad.addColorStop(0.45, rgbaStr(seal.color, 0.18 * env));
            colGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = colGrad;
            const halfColW = seal.radius * 0.62 * (0.9 + 0.12 * Math.sin(seal.life * 14));
            ctx.beginPath();
            ctx.moveTo(seal.x - halfColW, seal.y);
            ctx.lineTo(seal.x - halfColW * 0.64, seal.y - seal.pillarHeight);
            ctx.lineTo(seal.x + halfColW * 0.64, seal.y - seal.pillarHeight);
            ctx.lineTo(seal.x + halfColW, seal.y);
            ctx.closePath();
            ctx.fill();

            // Perspective Arcane Geometry (ellipse transform)
            ctx.translate(seal.x, seal.y);
            ctx.scale(1, 0.35);
            ctx.rotate(rot);

            const r = seal.radius * scale;
            ctx.strokeStyle = rgbaStr(seal.brightColor, 0.88 * env);
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = rgbaStr(seal.color, 0.72 * env);
            ctx.lineWidth = 1.6;
            ctx.setLineDash([12, 8]);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Astral constellation dots around outer ring
            if (seal.element === 'astral') {
              for (let k = 0; k < 6; k++) {
                const a = (k * Math.PI) / 3;
                ctx.fillStyle = rgbaStr(seal.brightColor, 0.95 * env);
                ctx.beginPath();
                ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 3.6, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            // Inscribed rotating polygon / hexagram
            ctx.rotate(-rot * 1.65);
            ctx.strokeStyle = rgbaStr(seal.brightColor, 0.68 * env);
            ctx.lineWidth = 1.6;
            for (let tri = 0; tri < 2; tri++) {
              ctx.beginPath();
              for (let k = 0; k < 3; k++) {
                const a = tri * (Math.PI / 3) + (k * Math.PI * 2) / 3;
                const vx = Math.cos(a) * r * 0.88;
                const vy = Math.sin(a) * r * 0.88;
                if (k === 0) ctx.moveTo(vx, vy);
                else ctx.lineTo(vx, vy);
              }
              ctx.closePath();
              ctx.stroke();
            }

            ctx.restore();
          }
          sealsRef.current = nextSeals;

          // 1A-Decals. Lingering Scorch, Crack, Blood, Frost & Astral Battle Scars on the Arena Floor
          const nextDecals: GroundDecalEffect[] = [];
          for (const dec of groundDecalsRef.current) {
            dec.life += dt;
            if (dec.life >= dec.maxLife) continue;
            nextDecals.push(dec);
            const p = dec.life / dec.maxLife;
            const env = p < 0.08 ? p / 0.08 : p > 0.72 ? (1 - p) / 0.28 : 1;

            ctx.save();
            ctx.translate(dec.x, dec.y);
            ctx.rotate(dec.rot);
            ctx.globalCompositeOperation = 'source-over';

            if (dec.kind === 'scorch') {
              const scorchG = ctx.createRadialGradient(0, 0, 2, 0, 0, dec.rx);
              scorchG.addColorStop(0, `rgba(10, 8, 8, ${(0.72 * env).toFixed(3)})`);
              scorchG.addColorStop(0.62, rgbaStr(dec.color, 0.24 * env));
              scorchG.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = scorchG;
              ctx.beginPath();
              ctx.ellipse(0, 0, dec.rx, dec.ry, 0, 0, Math.PI * 2);
              ctx.fill();
              if (p < 0.35) {
                const emberAlpha = (1 - p / 0.35) * 0.68;
                ctx.fillStyle = rgbaStr(dec.brightColor, emberAlpha);
                for (let ei = 0; ei < 4; ei++) {
                  const ang = dec.seed + ei * 1.6;
                  ctx.fillRect(Math.cos(ang) * dec.rx * 0.45, Math.sin(ang) * dec.ry * 0.45, 2, 1.5);
                }
              }
            } else if (dec.kind === 'blood') {
              ctx.fillStyle = rgbaStr(dec.color, 0.56 * env);
              ctx.beginPath();
              ctx.ellipse(0, 0, dec.rx * 0.85, dec.ry * 0.82, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = rgbaStr(dec.brightColor, 0.32 * env);
              for (let si = 0; si < 4; si++) {
                const ang = dec.seed * 1.7 + si * 1.45;
                ctx.beginPath();
                ctx.ellipse(
                  Math.cos(ang) * dec.rx * 0.72,
                  Math.sin(ang) * dec.ry * 0.72,
                  3.2,
                  1.5,
                  ang,
                  0,
                  Math.PI * 2
                );
                ctx.fill();
              }
            } else if (dec.kind === 'frost') {
              ctx.fillStyle = rgbaStr(dec.color, 0.28 * env);
              ctx.beginPath();
              ctx.ellipse(0, 0, dec.rx * 0.92, dec.ry * 0.88, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = rgbaStr(dec.brightColor, 0.58 * env);
              ctx.lineWidth = 1.2;
              for (let fi = 0; fi < 5; fi++) {
                const a = dec.seed + (fi * Math.PI * 2) / 5;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(a) * dec.rx * 0.76, Math.sin(a) * dec.ry * 0.76);
                ctx.stroke();
              }
            } else if (dec.kind === 'astral') {
              ctx.fillStyle = `rgba(14, 10, 28, ${(0.5 * env).toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(0, 0, dec.rx * 0.88, dec.ry * 0.85, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = rgbaStr(dec.brightColor, 0.45 * env);
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.ellipse(0, 0, dec.rx * 0.68, dec.ry * 0.68, 0, 0, Math.PI * 2);
              ctx.stroke();
            } else {
              // Stone crack crater
              ctx.fillStyle = `rgba(8, 10, 14, ${(0.48 * env).toFixed(3)})`;
              ctx.beginPath();
              ctx.ellipse(0, 0, dec.rx * 0.75, dec.ry * 0.72, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = `rgba(12, 14, 18, ${(0.82 * env).toFixed(3)})`;
              ctx.lineWidth = 2.0;
              for (let ci = 0; ci < 5; ci++) {
                const a = dec.seed + ci * 1.28;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(a) * dec.rx * 0.84, Math.sin(a) * dec.ry * 0.84);
                ctx.stroke();
              }
            }
            ctx.restore();
          }
          groundDecalsRef.current = nextDecals;

          // 1B. Ground Tectonic Fissures (Earth Cracks & Mineral Veins)
          const nextFissures: GroundFissureEffect[] = [];
          for (const fis of fissuresRef.current) {
            fis.life += dt;
            if (fis.life >= fis.maxLife) continue;
            nextFissures.push(fis);
            const p = fis.life / fis.maxLife;
            const env = p < 0.14 ? p / 0.14 : p > 0.7 ? (1 - p) / 0.3 : 1;
            const spreadT = Math.min(1, p / 0.24);

            ctx.save();
            ctx.translate(fis.x, fis.y);
            // Dark shadow abyss under cracks
            ctx.globalCompositeOperation = 'source-over';
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (const pts of fis.cracks) {
              if (pts.length < 2) continue;
              ctx.strokeStyle = `rgba(12, 10, 9, ${(0.88 * env).toFixed(3)})`;
              ctx.lineWidth = 5.2;
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              for (let i = 1; i < pts.length; i++) {
                const px = lerp(pts[0].x, pts[i].x, spreadT);
                const py = lerp(pts[0].y, pts[i].y, spreadT);
                ctx.lineTo(px, py);
              }
              ctx.stroke();
            }
            // Glowing emerald earth-mana fissure seams
            ctx.globalCompositeOperation = 'lighter';
            for (const pts of fis.cracks) {
              if (pts.length < 2) continue;
              ctx.strokeStyle = rgbaStr(fis.brightColor, 0.78 * env);
              ctx.lineWidth = 1.9;
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              for (let i = 1; i < pts.length; i++) {
                const px = lerp(pts[0].x, pts[i].x, spreadT);
                const py = lerp(pts[0].y, pts[i].y, spreadT);
                ctx.lineTo(px, py);
              }
              ctx.stroke();
            }
            ctx.restore();
          }
          fissuresRef.current = nextFissures;

          // 1C. Purple Occult Hex Sigils & Binding Spectral Chains
          const nextHexSigils: HexSigilEffect[] = [];
          for (const hx of hexSigilsRef.current) {
            hx.life += dt;
            if (hx.life >= hx.maxLife) continue;
            nextHexSigils.push(hx);
            const p = hx.life / hx.maxLife;
            const env = p < 0.16 ? p / 0.16 : p > 0.74 ? (1 - p) / 0.26 : 1;
            const scale = p < 0.2 ? lerp(1.32, 0.96, p / 0.2) : lerp(0.96, 1.08, (p - 0.2) / 0.8);
            const r = hx.radius * scale;

            ctx.save();
            ctx.translate(hx.x, hx.y);
            ctx.scale(1, hx.perspectiveY);

            // Deep dark purple miasma vignette
            ctx.globalCompositeOperation = 'source-over';
            const darkGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 1.35);
            darkGlow.addColorStop(0, rgbaStr(hx.darkColor, 0.62 * env));
            darkGlow.addColorStop(0.6, rgbaStr(hx.color, 0.26 * env));
            darkGlow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = darkGlow;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
            ctx.fill();

            // Luminous purple hexagram + occult outer ring
            ctx.globalCompositeOperation = 'lighter';
            ctx.save();
            ctx.rotate(hx.life * 1.8);
            ctx.strokeStyle = rgbaStr(hx.color, 0.9 * env);
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = rgbaStr(hx.brightColor, 0.72 * env);
            ctx.lineWidth = 1.6;
            ctx.setLineDash([8, 6]);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            // Inverted + upright hexagram
            ctx.rotate(-hx.life * 3.1);
            for (let tri = 0; tri < 2; tri++) {
              ctx.strokeStyle = tri === 0 ? rgbaStr(hx.brightColor, 0.85 * env) : rgbaStr(hx.color, 0.85 * env);
              ctx.lineWidth = 2.1;
              ctx.beginPath();
              for (let k = 0; k < 3; k++) {
                const a = tri * Math.PI + (k * Math.PI * 2) / 3;
                const vx = Math.cos(a) * r * 0.82;
                const vy = Math.sin(a) * r * 0.82;
                if (k === 0) ctx.moveTo(vx, vy);
                else ctx.lineTo(vx, vy);
              }
              ctx.closePath();
              ctx.stroke();
            }
            ctx.restore();

            // Unblinking Purple Occult Eye
            if (hx.showEye) {
              ctx.fillStyle = rgbaStr(hx.darkColor, 0.9 * env);
              ctx.strokeStyle = rgbaStr(hx.brightColor, 0.92 * env);
              ctx.lineWidth = 1.9;
              ctx.beginPath();
              ctx.ellipse(0, 0, r * 0.34, r * 0.19, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = rgbaStr(hx.brightColor, 0.95 * env);
              ctx.beginPath();
              ctx.ellipse(0, 0, r * 0.08, r * 0.15, 0, 0, Math.PI * 2);
              ctx.fill();
            }

            // Inward-snapping purple hex chains / tendrils
            if (hx.showChains) {
              const chainProgress = Math.min(1, p / 0.25);
              for (let c = 0; c < 4; c++) {
                const baseAng = (c * Math.PI) / 2 + Math.PI / 4;
                const outerR = r * 1.32;
                const innerR = lerp(outerR, r * 0.28, chainProgress);
                ctx.strokeStyle = rgbaStr(hx.brightColor, 0.85 * env);
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                for (let seg = 0; seg <= 6; seg++) {
                  const u = seg / 6;
                  const cr = lerp(outerR, innerR, u);
                  const jag = seg % 2 === 0 ? 0 : 0.14;
                  const px = Math.cos(baseAng + jag) * cr;
                  const py = Math.sin(baseAng + jag) * cr;
                  if (seg === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.stroke();
              }
            }

            ctx.restore();
          }
          hexSigilsRef.current = nextHexSigils;

          // 2. Motion Afterimages (Dash & Cast Trails)
          const nextGhosts: DashGhostEffect[] = [];
          for (const g of ghostsRef.current) {
            g.life += dt;
            if (g.life >= g.maxLife) continue;
            nextGhosts.push(g);
            if (g.life < 0) continue;
            const p = g.life / g.maxLife;
            const a = (1 - p) * 0.42;
            const gx = g.x + g.vx * g.life;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const grad = ctx.createRadialGradient(gx, g.y, 4, gx, g.y, g.w * 0.68);
            grad.addColorStop(0, rgbaStr(g.color, a));
            grad.addColorStop(0.65, rgbaStr(g.color, a * 0.35));
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.ellipse(gx, g.y, g.w * 0.55, g.h * 0.58, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ghostsRef.current = nextGhosts;

          // 3. Summoned Rocks & Erupting Basalt Spires / Boulders (3D Faceted Geometry + Mineral Veins)
          const nextSpires: RockSpireEffect[] = [];
          for (const sp of spiresRef.current) {
            sp.life += dt;
            if (sp.life >= sp.maxLife) continue;
            nextSpires.push(sp);
            if (sp.life < 0) continue;
            const p = sp.life / sp.maxLife;
            const rise = p < 0.22 ? p / 0.22 : 1;
            const fade = p > 0.72 ? (1 - p) / 0.28 : 1;

            ctx.save();
            if (sp.variant === 'orbiter') {
              // Levitating summoned stone orbiter during Earth cast
              const hoverY = Math.sin(sp.life * 8 + sp.x) * 6 - rise * 14;
              ctx.translate(sp.x, sp.y + hoverY);
              ctx.rotate(sp.tilt + sp.life * 2.2);
              ctx.globalAlpha = fade;
              const rx = sp.width * 0.58;
              const ry = sp.height * 0.55;
              // Shadow face
              ctx.fillStyle = '#292524';
              ctx.beginPath();
              ctx.moveTo(-rx, -ry * 0.2);
              ctx.lineTo(-rx * 0.3, -ry);
              ctx.lineTo(rx * 0.6, -ry * 0.6);
              ctx.lineTo(rx, ry * 0.25);
              ctx.lineTo(rx * 0.35, ry);
              ctx.lineTo(-rx * 0.7, ry * 0.7);
              ctx.closePath();
              ctx.fill();
              // Lit top-right rock facet
              ctx.fillStyle = '#78716C';
              ctx.beginPath();
              ctx.moveTo(-rx * 0.3, -ry);
              ctx.lineTo(rx * 0.6, -ry * 0.6);
              ctx.lineTo(rx, ry * 0.25);
              ctx.lineTo(0, 0);
              ctx.closePath();
              ctx.fill();
              // Glowing mineral seam
              ctx.strokeStyle = rgbaStr(sp.brightColor, 0.92);
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(-rx * 0.4, ry * 0.3);
              ctx.lineTo(0, 0);
              ctx.lineTo(rx * 0.5, -ry * 0.45);
              ctx.stroke();
            } else if (sp.variant === 'boulder') {
              // Heavy faceted summoned rock chunk erupting out of the floor
              const curH = sp.height * rise;
              const rw = sp.width * 0.62;
              ctx.translate(sp.x, sp.baseY);
              ctx.rotate(sp.tilt * 0.65);
              ctx.globalAlpha = fade;

              // Ground contact shadow
              ctx.fillStyle = 'rgba(0,0,0,0.48)';
              ctx.beginPath();
              ctx.ellipse(0, 2, rw * 1.1, 4.5, 0, 0, Math.PI * 2);
              ctx.fill();

              // Main boulder silhouette
              ctx.fillStyle = '#292524';
              ctx.beginPath();
              ctx.moveTo(-rw, 0);
              ctx.lineTo(-rw * 1.05, -curH * 0.55);
              ctx.lineTo(-rw * 0.35, -curH);
              ctx.lineTo(rw * 0.55, -curH * 0.9);
              ctx.lineTo(rw * 1.05, -curH * 0.38);
              ctx.lineTo(rw * 0.75, 0);
              ctx.closePath();
              ctx.fill();

              // Granite sunlit upper facet
              const boulderGrad = ctx.createLinearGradient(-rw * 0.3, -curH, rw, 0);
              boulderGrad.addColorStop(0, '#D6D3D1');
              boulderGrad.addColorStop(0.45, '#78716C');
              boulderGrad.addColorStop(1, '#44403C');
              ctx.fillStyle = boulderGrad;
              ctx.beginPath();
              ctx.moveTo(-rw * 0.35, -curH);
              ctx.lineTo(rw * 0.55, -curH * 0.9);
              ctx.lineTo(rw * 1.05, -curH * 0.38);
              ctx.lineTo(rw * 0.25, -curH * 0.32);
              ctx.lineTo(-rw * 0.15, -curH * 0.55);
              ctx.closePath();
              ctx.fill();

              // Glowing earth-crystal crack across boulder
              ctx.strokeStyle = rgbaStr(sp.brightColor, 0.9);
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.moveTo(-rw * 0.5, -curH * 0.2);
              ctx.lineTo(-rw * 0.05, -curH * 0.52);
              ctx.lineTo(rw * 0.45, -curH * 0.72);
              ctx.stroke();

              ctx.strokeStyle = '#1C1917';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(-rw, 0);
              ctx.lineTo(-rw * 1.05, -curH * 0.55);
              ctx.lineTo(-rw * 0.35, -curH);
              ctx.lineTo(rw * 0.55, -curH * 0.9);
              ctx.lineTo(rw * 1.05, -curH * 0.38);
              ctx.lineTo(rw * 0.75, 0);
              ctx.closePath();
              ctx.stroke();
            } else {
              // Jagged stone monolith spire with granite body + glowing emerald mineral ridge
              const curH = sp.height * rise;
              ctx.translate(sp.x, sp.baseY);
              ctx.rotate(sp.tilt);
              ctx.globalAlpha = fade;

              // Left shadowed rock face
              ctx.fillStyle = '#292524';
              ctx.beginPath();
              ctx.moveTo(-sp.width * 0.6, 0);
              ctx.lineTo(-sp.width * 0.28, -curH * 0.52);
              ctx.lineTo(0, -curH);
              ctx.lineTo(0, 0);
              ctx.closePath();
              ctx.fill();

              // Right lit granite + mineral face
              const faceGrad = ctx.createLinearGradient(0, -curH, sp.width * 0.6, 0);
              faceGrad.addColorStop(0, '#E7E5E4');
              faceGrad.addColorStop(0.35, '#78716C');
              faceGrad.addColorStop(0.78, '#44403C');
              faceGrad.addColorStop(1, '#1C1917');
              ctx.fillStyle = faceGrad;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(0, -curH);
              ctx.lineTo(sp.width * 0.34, -curH * 0.45);
              ctx.lineTo(sp.width * 0.58, 0);
              ctx.closePath();
              ctx.fill();

              // Luminous mineral ridge edge
              ctx.strokeStyle = rgbaStr(sp.brightColor, 0.94);
              ctx.lineWidth = 1.9;
              ctx.beginPath();
              ctx.moveTo(0, -curH * 0.12);
              ctx.lineTo(0, -curH);
              ctx.stroke();
            }
            ctx.restore();
          }
          spiresRef.current = nextSpires;

          // 3B. Layered Organic Flame Plumes (Fire Roar / Hex Ghost Flames / Sanguine Plumes)
          const nextFlames: FlamePlumeEffect[] = [];
          for (const flm of flamesRef.current) {
            flm.life += dt;
            if (flm.life >= flm.maxLife) continue;
            nextFlames.push(flm);
            if (flm.life < 0) continue;
            const p = flm.life / flm.maxLife;
            const rise = p < 0.24 ? lerp(0.25, 1.08, p / 0.24) : lerp(1.08, 0.72, (p - 0.24) / 0.76);
            const alpha = p < 0.16 ? p / 0.16 : Math.pow(1 - (p - 0.16) / 0.84, 1.15);
            const curH = flm.height * rise;
            const curW = flm.width * (1 - p * 0.32);
            const sway = Math.sin(flm.life * flm.swayFreq + flm.swayPhase) * curW * 0.36;

            ctx.save();
            ctx.globalCompositeOperation = flm.additive ? 'lighter' : 'source-over';
            ctx.translate(flm.x, flm.baseY);
            ctx.rotate(flm.tilt);

            // Base heat bloom
            const glowGrad = ctx.createRadialGradient(0, -curH * 0.28, 2, 0, -curH * 0.32, curH * 0.72);
            glowGrad.addColorStop(0, rgbaStr(flm.midColor, 0.42 * alpha));
            glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glowGrad;
            ctx.beginPath();
            ctx.arc(0, -curH * 0.32, curH * 0.72, 0, Math.PI * 2);
            ctx.fill();

            // Outer flickering flame silhouette
            const outerGrad = ctx.createLinearGradient(0, 0, 0, -curH);
            outerGrad.addColorStop(0, rgbaStr(flm.midColor, 0.92 * alpha));
            outerGrad.addColorStop(0.55, rgbaStr(flm.outerColor, 0.85 * alpha));
            outerGrad.addColorStop(1, rgbaStr(flm.outerColor, 0.08 * alpha));
            ctx.fillStyle = outerGrad;
            ctx.beginPath();
            ctx.moveTo(-curW * 0.5, 0);
            ctx.bezierCurveTo(
              -curW * 0.78,
              -curH * 0.36,
              -curW * 0.24 + sway * 0.6,
              -curH * 0.72,
              sway,
              -curH
            );
            ctx.bezierCurveTo(
              curW * 0.32 + sway * 0.5,
              -curH * 0.68,
              curW * 0.78,
              -curH * 0.34,
              curW * 0.5,
              0
            );
            ctx.closePath();
            ctx.fill();

            // Mid vivid flame body
            const midH = curH * 0.74;
            const midW = curW * 0.64;
            ctx.fillStyle = rgbaStr(flm.midColor, 0.94 * alpha);
            ctx.beginPath();
            ctx.moveTo(-midW * 0.5, 0);
            ctx.quadraticCurveTo(-midW * 0.62, -midH * 0.45, sway * 0.65, -midH);
            ctx.quadraticCurveTo(midW * 0.62, -midH * 0.45, midW * 0.5, 0);
            ctx.closePath();
            ctx.fill();

            // Incandescent white-gold core tongue
            const coreH = curH * 0.44;
            const coreW = curW * 0.34;
            ctx.fillStyle = rgbaStr(flm.coreColor, 0.96 * alpha);
            ctx.beginPath();
            ctx.moveTo(-coreW * 0.5, 0);
            ctx.quadraticCurveTo(-coreW * 0.5, -coreH * 0.5, sway * 0.35, -coreH);
            ctx.quadraticCurveTo(coreW * 0.5, -coreH * 0.5, coreW * 0.5, 0);
            ctx.closePath();
            ctx.fill();

            ctx.restore();
          }
          flamesRef.current = nextFlames;

          // 3C. Pressurized Continuous Water Jet Beams (Water Jet VFX)
          const nextWaterJets: WaterJetEffect[] = [];
          for (const jet of waterJetsRef.current) {
            jet.life += dt;
            if (jet.life >= jet.maxLife) continue;
            nextWaterJets.push(jet);
            const p = jet.life / jet.maxLife;
            const extend = Math.min(1, p / 0.34);
            const fade = p > 0.7 ? (1 - p) / 0.3 : 1;
            const dx = jet.x1 - jet.x0;
            const dy = jet.y1 - jet.y0;
            const dist = Math.hypot(dx, dy) || 1;
            const curLen = dist * extend;
            const angle = Math.atan2(dy, dx);

            // Emit splashing droplets off target contact crest while pressurized stream hits!
            if (extend >= 0.85) {
              jet.sprayAccum += dt;
              const sprayRate = qualityRef.current === 'high' ? 0.014 : 0.026;
              while (jet.sprayAccum >= sprayRate) {
                jet.sprayAccum -= sprayRate;
                if (particlesRef.current.length < 700) {
                  const backAngle = angle + Math.PI + randRange(-1.1, 1.1);
                  const spd = randRange(110, 260);
                  particlesRef.current.push({
                    x: jet.x1 + randRange(-8, 8),
                    y: jet.y1 + randRange(-10, 10),
                    vx: Math.cos(backAngle) * spd,
                    vy: Math.sin(backAngle) * spd - 45,
                    ax: 0,
                    ay: 480,
                    drag: 0.96,
                    size: randRange(2.4, 4.8),
                    endSize: 0.9,
                    life: 0,
                    maxLife: randRange(0.24, 0.44),
                    color: jet.brightColor,
                    coreColor: jet.coreColor,
                    alpha: 0.94,
                    additive: true,
                    kind: 'droplet',
                    angle: backAngle,
                    vAngle: 0,
                    stretch: 2.2,
                    seed: Math.random() * 10,
                  });
                }
              }
            }

            ctx.save();
            ctx.translate(jet.x0, jet.y0);
            ctx.rotate(angle);

            // Outer translucent deep-cerulean hydraulic cone with wavy edges
            ctx.globalCompositeOperation = 'source-over';
            const segs = 16;
            const w0 = jet.width * 0.36;
            const w1 = jet.width * 1.05;
            const bodyGrad = ctx.createLinearGradient(0, 0, curLen, 0);
            bodyGrad.addColorStop(0, rgbaStr(jet.brightColor, 0.88 * fade));
            bodyGrad.addColorStop(0.5, rgbaStr(jet.color, 0.78 * fade));
            bodyGrad.addColorStop(1, rgbaStr(jet.brightColor, 0.85 * fade));
            ctx.fillStyle = bodyGrad;

            ctx.beginPath();
            for (let i = 0; i <= segs; i++) {
              const u = i / segs;
              const px = u * curLen;
              const wave = Math.sin(u * 14 - jet.life * 38) * 3.8 * u;
              const halfW = lerp(w0, w1, u) * 0.5 + wave;
              if (i === 0) ctx.moveTo(px, -halfW);
              else ctx.lineTo(px, -halfW);
            }
            for (let i = segs; i >= 0; i--) {
              const u = i / segs;
              const px = u * curLen;
              const wave = Math.cos(u * 14 - jet.life * 38) * 3.8 * u;
              const halfW = lerp(w0, w1, u) * 0.5 + wave;
              ctx.lineTo(px, halfW);
            }
            ctx.closePath();
            ctx.fill();

            // Additive luminous cyan stream & high-pressure white-foam core
            ctx.globalCompositeOperation = 'lighter';
            const coreGrad = ctx.createLinearGradient(0, 0, curLen, 0);
            coreGrad.addColorStop(0, rgbaStr(jet.coreColor, 0.96 * fade));
            coreGrad.addColorStop(0.6, rgbaStr(jet.brightColor, 0.9 * fade));
            coreGrad.addColorStop(1, rgbaStr(jet.coreColor, 0.95 * fade));
            ctx.fillStyle = coreGrad;
            ctx.beginPath();
            ctx.moveTo(0, -w0 * 0.25);
            ctx.lineTo(curLen, -w1 * 0.28);
            ctx.lineTo(curLen, w1 * 0.28);
            ctx.lineTo(0, w0 * 0.25);
            ctx.closePath();
            ctx.fill();

            // Twin helical white-foam ribbons rushing forward along the water jet!
            for (let h = 0; h < 2; h++) {
              const phaseShift = h * Math.PI;
              ctx.strokeStyle = rgbaStr(jet.coreColor, 0.88 * fade);
              ctx.lineWidth = 2.2;
              ctx.lineCap = 'round';
              ctx.beginPath();
              for (let i = 0; i <= 22; i++) {
                const u = i / 22;
                const px = u * curLen;
                const amp = lerp(w0 * 0.45, w1 * 0.62, u);
                const py = Math.sin(u * 13 - jet.life * 42 + phaseShift) * amp;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.stroke();
            }

            // Blasting splash head crown at leading jet tip
            const tipR = w1 * 0.95;
            const tipGrad = ctx.createRadialGradient(curLen, 0, 2, curLen, 0, tipR);
            tipGrad.addColorStop(0, rgbaStr(jet.coreColor, 0.95 * fade));
            tipGrad.addColorStop(0.45, rgbaStr(jet.brightColor, 0.72 * fade));
            tipGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = tipGrad;
            ctx.beginPath();
            ctx.arc(curLen, 0, tipR, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          }
          waterJetsRef.current = nextWaterJets;

          // 3D. Plunging Astral Comets / Meteors (Spacy Light Blue + Gold)
          const nextMeteors: MeteorCometEffect[] = [];
          for (const m of meteorsRef.current) {
            m.life += dt;
            if (m.life >= m.maxLife) continue;
            nextMeteors.push(m);
            if (m.life < 0) continue;

            const p = m.life / m.maxLife;
            const travel = Math.min(1, Math.pow(p / 0.82, 1.35));
            const fade = p > 0.82 ? 1 - (p - 0.82) / 0.18 : 1;
            const mx = lerp(m.x0, m.x1, travel);
            const my = lerp(m.y0, m.y1, travel);
            const angle = Math.atan2(m.y1 - m.y0, m.x1 - m.x0);

            // Trigger crater burst right when meteor slams target
            if (travel >= 0.98 && !m.impactTriggered) {
              m.impactTriggered = true;
              ringsRef.current.push({
                x: m.x1,
                y: m.y1 + 12,
                r0: 10,
                r1: m.radius * 4.4,
                life: 0,
                maxLife: 0.42,
                color: m.blueColor,
                coreColor: m.goldColor,
                lineWidth: 3.0,
                perspectiveY: 0.36,
              });
            }

            // Spawn twinkling gold & light-blue stardust along comet dive
            m.trailAccum += dt;
            if (travel < 0.98 && m.trailAccum >= 0.016 && particlesRef.current.length < 700) {
              m.trailAccum = 0;
              const isGold = Math.random() > 0.45;
              particlesRef.current.push({
                x: mx + randRange(-8, 8),
                y: my + randRange(-8, 8),
                vx: -Math.cos(angle) * 45 + randRange(-30, 30),
                vy: -Math.sin(angle) * 45 + randRange(-30, 30),
                ax: 0,
                ay: 15,
                drag: 0.94,
                size: randRange(2.4, 4.8),
                endSize: 0.3,
                life: 0,
                maxLife: randRange(0.28, 0.54),
                color: isGold ? m.goldColor : m.blueColor,
                coreColor: m.coreColor,
                alpha: 0.96,
                additive: true,
                kind: 'star',
                angle: randRange(0, Math.PI * 2),
                vAngle: randRange(-6, 6),
                seed: Math.random() * 10,
              });
            }

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.translate(mx, my);
            ctx.rotate(angle);

            // Long cosmic light-blue outer ion tail
            const tailLen = m.radius * 6.8;
            const blueTail = ctx.createLinearGradient(-tailLen, 0, m.radius * 0.8, 0);
            blueTail.addColorStop(0, 'rgba(0,0,0,0)');
            blueTail.addColorStop(0.45, rgbaStr(m.blueColor, 0.65 * fade));
            blueTail.addColorStop(0.85, rgbaStr(m.goldColor, 0.92 * fade));
            blueTail.addColorStop(1, rgbaStr(m.coreColor, fade));
            ctx.fillStyle = blueTail;
            ctx.beginPath();
            ctx.moveTo(-tailLen, 0);
            ctx.quadraticCurveTo(-tailLen * 0.35, -m.radius * 0.95, m.radius * 0.7, 0);
            ctx.quadraticCurveTo(-tailLen * 0.35, m.radius * 0.95, -tailLen, 0);
            ctx.closePath();
            ctx.fill();

            // Inner golden plasma wake cone
            const goldLen = tailLen * 0.62;
            const goldGrad = ctx.createLinearGradient(-goldLen, 0, m.radius * 0.6, 0);
            goldGrad.addColorStop(0, 'rgba(0,0,0,0)');
            goldGrad.addColorStop(0.55, rgbaStr(m.goldColor, 0.85 * fade));
            goldGrad.addColorStop(1, rgbaStr(m.coreColor, fade));
            ctx.fillStyle = goldGrad;
            ctx.beginPath();
            ctx.moveTo(-goldLen, 0);
            ctx.quadraticCurveTo(-goldLen * 0.3, -m.radius * 0.45, m.radius * 0.7, 0);
            ctx.quadraticCurveTo(-goldLen * 0.3, m.radius * 0.45, -goldLen, 0);
            ctx.closePath();
            ctx.fill();

            // Outer celestial light-blue halo + faceted golden meteor core
            const orbGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, m.radius * 1.9);
            orbGrad.addColorStop(0, rgbaStr(m.coreColor, fade));
            orbGrad.addColorStop(0.35, rgbaStr(m.goldColor, 0.86 * fade));
            orbGrad.addColorStop(0.7, rgbaStr(m.blueColor, 0.5 * fade));
            orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = orbGrad;
            ctx.beginPath();
            ctx.arc(0, 0, m.radius * 1.9, 0, Math.PI * 2);
            ctx.fill();

            // Spinning 4-point star glint on the comet head
            ctx.rotate(m.life * 9);
            ctx.fillStyle = rgbaStr(m.coreColor, 0.96 * fade);
            ctx.beginPath();
            for (let k = 0; k < 8; k++) {
              const rad = k % 2 === 0 ? m.radius * 1.35 : m.radius * 0.36;
              const a = (k * Math.PI) / 4;
              if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
              else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            ctx.closePath();
            ctx.fill();

            ctx.restore();
          }
          meteorsRef.current = nextMeteors;

          // 3E. Wind Cyclone Vortex Funnels
          const nextCyclones: WindCycloneEffect[] = [];
          for (const cyc of cyclonesRef.current) {
            cyc.life += dt;
            if (cyc.life >= cyc.maxLife) continue;
            nextCyclones.push(cyc);
            const p = cyc.life / cyc.maxLife;
            const env = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const layers = 6;
            for (let l = 0; l < layers; l++) {
              const u = l / (layers - 1);
              const ly = cyc.feetY - u * cyc.height;
              const lr = lerp(cyc.baseRadius * 0.45, cyc.baseRadius * 1.28, u);
              const wobble = Math.sin(cyc.life * 20 + l * 1.4) * 6;
              const rot = cyc.life * (12 + l * 1.6);

              ctx.save();
              ctx.translate(cyc.x + wobble, ly);
              ctx.scale(1, 0.34);
              ctx.rotate(rot);
              ctx.strokeStyle = l % 2 === 0 ? rgbaStr(cyc.brightColor, 0.8 * env) : rgbaStr(cyc.color, 0.72 * env);
              ctx.lineWidth = l % 2 === 0 ? 2.6 : 1.9;
              ctx.setLineDash([lr * 1.15, lr * 0.7]);
              ctx.beginPath();
              ctx.arc(0, 0, lr, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }
            ctx.setLineDash([]);
            ctx.restore();
          }
          cyclonesRef.current = nextCyclones;

          // 3F. Overhead Sky-Bombardment Celestial/Storm Portals
          const nextSkyPortals: SkyPortalEffect[] = [];
          for (const sp of skyPortalsRef.current) {
            sp.life += dt;
            if (sp.life >= sp.maxLife) continue;
            nextSkyPortals.push(sp);
            if (sp.life < 0) continue;
            const p = sp.life / sp.maxLife;
            const env = p < 0.2 ? p / 0.2 : p > 0.72 ? (1 - p) / 0.28 : 1;
            const scale = p < 0.2 ? lerp(0.35, 1.05, p / 0.2) : 1.05;
            const r = sp.radius * scale;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.translate(sp.x, sp.y);
            ctx.scale(1, 0.34);

            const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 1.4);
            glow.addColorStop(0, rgbaStr(sp.coreColor, 0.75 * env));
            glow.addColorStop(0.5, rgbaStr(sp.color, 0.38 * env));
            glow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(0, 0, r * 1.4, 0, Math.PI * 2);
            ctx.fill();

            ctx.rotate(sp.life * 2.8);
            ctx.strokeStyle = rgbaStr(sp.brightColor, 0.92 * env);
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = rgbaStr(sp.color, 0.78 * env);
            ctx.lineWidth = 1.6;
            ctx.setLineDash([10, 6]);
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }
          skyPortalsRef.current = nextSkyPortals;

          // 3G. Continuous Piercing Beam / Solar / Void / Astral Ray Weapons
          const nextBeamRays: BeamRayEffect[] = [];
          for (const bm of beamRaysRef.current) {
            bm.life += dt;
            if (bm.life >= bm.maxLife) continue;
            nextBeamRays.push(bm);
            if (bm.life < 0) continue;
            const p = bm.life / bm.maxLife;
            const extend = Math.min(1, p / 0.26);
            const fade = p > 0.65 ? (1 - p) / 0.35 : 1;
            const dx = bm.x1 - bm.x0;
            const dy = bm.y1 - bm.y0;
            const dist = Math.hypot(dx, dy) || 1;
            const curLen = dist * extend;
            const angle = Math.atan2(dy, dx);
            const pulseW = bm.width * (0.85 + 0.22 * Math.sin(bm.life * 44)) * fade;

            bm.sparkAccum += dt;
            if (extend >= 0.85 && bm.sparkAccum >= 0.018 && particlesRef.current.length < 700) {
              bm.sparkAccum = 0;
              const backAng = angle + Math.PI + randRange(-0.9, 0.9);
              const spd = randRange(130, 290);
              particlesRef.current.push({
                x: bm.x1,
                y: bm.y1,
                vx: Math.cos(backAng) * spd,
                vy: Math.sin(backAng) * spd,
                ax: 0,
                ay: 140,
                drag: 0.94,
                size: randRange(2.0, 4.0),
                endSize: 0.3,
                life: 0,
                maxLife: randRange(0.2, 0.36),
                color: bm.brightColor,
                coreColor: bm.coreColor,
                alpha: 0.96,
                additive: true,
                kind: 'spark',
                angle: backAng,
                vAngle: 0,
                stretch: 2.8,
                seed: Math.random() * 10,
              });
            }

            ctx.save();
            ctx.translate(bm.x0, bm.y0);
            ctx.rotate(angle);

            // Crisp dark high-fantasy ink containment sheath for strong figure-ground contrast
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = `rgba(9, 12, 20, ${(0.58 * fade).toFixed(3)})`;
            ctx.fillRect(0, -(pulseW + 2.6), curLen, (pulseW + 2.6) * 2);

            // Outer energy sheath
            ctx.globalCompositeOperation = 'lighter';
            const outerGrad = ctx.createLinearGradient(0, -pulseW, 0, pulseW);
            outerGrad.addColorStop(0, 'rgba(0,0,0,0)');
            outerGrad.addColorStop(0.22, rgbaStr(bm.color, 0.72 * fade));
            outerGrad.addColorStop(0.5, rgbaStr(bm.secColor ?? bm.brightColor, 0.9 * fade));
            outerGrad.addColorStop(0.78, rgbaStr(bm.color, 0.72 * fade));
            outerGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = outerGrad;
            ctx.fillRect(0, -pulseW, curLen, pulseW * 2);

            // Swirling dual-element helix ribbon braided along the beam shaft
            if (bm.secColor) {
              ctx.strokeStyle = rgbaStr(bm.secColor, 0.92 * fade);
              ctx.lineWidth = Math.max(2, pulseW * 0.24);
              ctx.beginPath();
              const steps = 18;
              for (let s = 0; s <= steps; s++) {
                const u = s / steps;
                const hx = u * curLen;
                const hy = Math.sin(u * 14 - bm.life * 32) * pulseW * 0.72;
                if (s === 0) ctx.moveTo(hx, hy);
                else ctx.lineTo(hx, hy);
              }
              ctx.stroke();
            }

            // Incandescent tight core
            const innerH = Math.max(2.4, pulseW * 0.34);
            ctx.fillStyle = rgbaStr(bm.coreColor, 0.96 * fade);
            ctx.fillRect(0, -innerH, curLen, innerH * 2);

            // Antique bronze-gold engraved rune focus rings racing down the shaft
            ctx.globalCompositeOperation = 'source-over';
            for (let k = 0; k < 3; k++) {
              const rx = (bm.life * 640 + k * 96) % Math.max(40, curLen);
              ctx.strokeStyle = `rgba(9, 12, 20, ${(0.8 * fade).toFixed(3)})`;
              ctx.lineWidth = 4;
              ctx.beginPath();
              ctx.ellipse(rx, 0, 5.5, pulseW * 1.02, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = `rgba(212, 168, 87, ${(0.92 * fade).toFixed(3)})`;
              ctx.lineWidth = 1.8;
              ctx.stroke();
            }

            // Muzzle focal burst
            ctx.globalCompositeOperation = 'lighter';
            const muz = ctx.createRadialGradient(0, 0, 1, 0, 0, pulseW * 1.35);
            muz.addColorStop(0, rgbaStr(bm.coreColor, 0.95 * fade));
            muz.addColorStop(0.5, rgbaStr(bm.brightColor, 0.6 * fade));
            muz.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = muz;
            ctx.beginPath();
            ctx.arc(0, 0, pulseW * 1.35, 0, Math.PI * 2);
            ctx.fill();

            ctx.restore();
          }
          beamRaysRef.current = nextBeamRays;

          // 3H. Aerodynamic Bow Arrows & Crossbow Bolts
          const nextArrows: ArrowEffect[] = [];
          for (const ar of arrowsRef.current) {
            ar.life += dt;
            if (ar.life >= ar.maxLife) continue;
            nextArrows.push(ar);
            if (ar.life < 0) continue;

            const t = ar.life / ar.maxLife;
            const omt = 1 - t;
            const px = omt * omt * ar.x0 + 2 * omt * t * ar.cx + t * t * ar.x1;
            const py = omt * omt * ar.y0 + 2 * omt * t * ar.cy + t * t * ar.y1;
            const vx = 2 * omt * (ar.cx - ar.x0) + 2 * t * (ar.x1 - ar.cx);
            const vy = 2 * omt * (ar.cy - ar.y0) + 2 * t * (ar.y1 - ar.cy);
            const angle = Math.atan2(vy, vx);

            ar.trailAccum += dt;
            if (ar.trailAccum >= 0.015 && particlesRef.current.length < 700) {
              ar.trailAccum = 0;
              particlesRef.current.push({
                x: px,
                y: py,
                vx: -vx * 0.08 + randRange(-14, 14),
                vy: -vy * 0.08 + randRange(-14, 14),
                ax: 0,
                ay: 0,
                drag: 0.93,
                size: randRange(1.5, 2.8),
                endSize: 0.2,
                life: 0,
                maxLife: 0.18,
                color: ar.brightColor,
                coreColor: ar.coreColor,
                alpha: 0.85,
                additive: true,
                kind: 'ribbon',
                angle,
                vAngle: 0,
                stretch: 2.6,
                seed: Math.random() * 10,
              });
            }

            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(angle);

            // Slipstream wake
            ctx.globalCompositeOperation = 'lighter';
            const wake = ctx.createLinearGradient(-ar.length * 1.9, 0, ar.length * 0.4, 0);
            wake.addColorStop(0, 'rgba(0,0,0,0)');
            wake.addColorStop(0.7, rgbaStr(ar.color, 0.72));
            wake.addColorStop(1, rgbaStr(ar.coreColor, 0.95));
            ctx.strokeStyle = wake;
            ctx.lineWidth = ar.isBolt ? 3.2 : 2.2;
            ctx.beginPath();
            ctx.moveTo(-ar.length * 1.9, 0);
            ctx.lineTo(ar.length * 0.35, 0);
            ctx.stroke();

            // Shaft
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = '#090B11';
            ctx.lineWidth = ar.isBolt ? 5 : 4;
            ctx.beginPath();
            ctx.moveTo(-ar.length * 0.65, 0);
            ctx.lineTo(ar.length * 0.3, 0);
            ctx.stroke();

            ctx.strokeStyle = ar.isBolt ? '#CBD5E1' : '#E5A93C';
            ctx.lineWidth = ar.isBolt ? 2.6 : 2.0;
            ctx.stroke();

            // Fletching feathers at tail
            ctx.fillStyle = rgbaStr(ar.brightColor, 0.95);
            ctx.beginPath();
            ctx.moveTo(-ar.length * 0.65, 0);
            ctx.lineTo(-ar.length * 0.82, -5.5);
            ctx.lineTo(-ar.length * 0.45, 0);
            ctx.lineTo(-ar.length * 0.82, 5.5);
            ctx.closePath();
            ctx.fill();

            // Razor enchanted broadhead tip
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = rgbaStr(ar.coreColor, 0.98);
            ctx.strokeStyle = rgbaStr(ar.color, 0.9);
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(ar.length * 0.56, 0);
            ctx.lineTo(ar.length * 0.14, ar.isBolt ? -5.6 : -4.4);
            ctx.lineTo(ar.length * 0.24, 0);
            ctx.lineTo(ar.length * 0.14, ar.isBolt ? 5.6 : 4.4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.restore();
          }
          arrowsRef.current = nextArrows;

          // 3I. Conjured Spectral Spirit Swords (Sword Dancer / Shehai)
          const nextSpiritSwords: SpiritSwordEffect[] = [];
          for (const sw of spiritSwordsRef.current) {
            sw.life += dt;
            if (sw.life >= sw.maxLife) continue;
            nextSpiritSwords.push(sw);
            if (sw.life < 0) continue;

            const t = sw.life / sw.maxLife;
            const omt = 1 - t;
            const sx = omt * omt * sw.x0 + 2 * omt * t * sw.cx + t * t * sw.x1;
            const sy = omt * omt * sw.y0 + 2 * omt * t * sw.cy + t * t * sw.y1;
            const vx = 2 * omt * (sw.cx - sw.x0) + 2 * t * (sw.x1 - sw.cx);
            const vy = 2 * omt * (sw.cy - sw.y0) + 2 * t * (sw.y1 - sw.cy);
            const angle = Math.atan2(vy, vx);
            const env = t > 0.82 ? (1 - t) / 0.18 : 1;

            sw.trailAccum += dt;
            if (sw.trailAccum >= 0.018 && particlesRef.current.length < 700) {
              sw.trailAccum = 0;
              particlesRef.current.push({
                x: sx,
                y: sy,
                vx: -vx * 0.08,
                vy: -vy * 0.08,
                ax: 0,
                ay: 0,
                drag: 0.94,
                size: randRange(2.0, 3.6),
                endSize: 0.3,
                life: 0,
                maxLife: 0.24,
                color: sw.brightColor,
                coreColor: sw.coreColor,
                alpha: 0.9,
                additive: true,
                kind: 'star',
                angle: randRange(0, Math.PI),
                vAngle: 6,
                seed: Math.random() * 10,
              });
            }

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.translate(sx, sy);
            ctx.rotate(angle);

            // Spectral sword silhouette
            const bladeLen = sw.length;
            ctx.fillStyle = rgbaStr(sw.color, 0.88 * env);
            ctx.beginPath();
            ctx.moveTo(bladeLen * 0.58, 0);
            ctx.lineTo(bladeLen * 0.15, -6);
            ctx.lineTo(-bladeLen * 0.38, -4);
            ctx.lineTo(-bladeLen * 0.38, 4);
            ctx.lineTo(bladeLen * 0.15, 6);
            ctx.closePath();
            ctx.fill();

            // Inner white-gold astral blade ridge
            ctx.fillStyle = rgbaStr(sw.coreColor, 0.96 * env);
            ctx.beginPath();
            ctx.moveTo(bladeLen * 0.52, 0);
            ctx.lineTo(-bladeLen * 0.32, -2);
            ctx.lineTo(-bladeLen * 0.32, 2);
            ctx.closePath();
            ctx.fill();

            // Crossguard
            ctx.strokeStyle = rgbaStr(sw.brightColor, 0.95 * env);
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(-bladeLen * 0.38, -9);
            ctx.lineTo(-bladeLen * 0.38, 9);
            ctx.stroke();

            ctx.restore();
          }
          spiritSwordsRef.current = nextSpiritSwords;

          // 3J. Returning Siphon / Life-Drain Essence Orbs (Target -> Caster)
          const nextSiphonOrbs: SiphonOrbEffect[] = [];
          for (const sb of siphonOrbsRef.current) {
            sb.life += dt;
            if (sb.life >= sb.maxLife) continue;
            nextSiphonOrbs.push(sb);
            if (sb.life < 0) continue;

            const t = sb.life / sb.maxLife;
            const omt = 1 - t;
            const ox = omt * omt * sb.x0 + 2 * omt * t * sb.cx + t * t * sb.x1;
            const oy = omt * omt * sb.y0 + 2 * omt * t * sb.cy + t * t * sb.y1;
            const env = t < 0.15 ? t / 0.15 : t > 0.8 ? (1 - t) / 0.2 : 1;

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const og = ctx.createRadialGradient(ox, oy, 1, ox, oy, sb.radius * 2.4);
            og.addColorStop(0, rgbaStr(sb.coreColor, 0.98 * env));
            og.addColorStop(0.45, rgbaStr(sb.color, 0.85 * env));
            og.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = og;
            ctx.beginPath();
            ctx.arc(ox, oy, sb.radius * 2.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          siphonOrbsRef.current = nextSiphonOrbs;

          // 4. Projectiles (Distinct Elemental Silhouettes & Ballistic Trails)
          const nextProjs: ProjectileEffect[] = [];
          for (const pr of projectilesRef.current) {
            pr.life += dt;
            if (pr.life >= pr.maxLife) continue;
            nextProjs.push(pr);
            const t = pr.life / pr.maxLife;
            const omt = 1 - t;
            pr.prevX = pr.x;
            pr.prevY = pr.y;
            pr.x = omt * omt * pr.x0 + 2 * omt * t * pr.cx + t * t * pr.x1;
            pr.y = omt * omt * pr.y0 + 2 * omt * t * pr.cy + t * t * pr.y1;

            const vx = 2 * omt * (pr.cx - pr.x0) + 2 * t * (pr.x1 - pr.cx);
            const vy = 2 * omt * (pr.cy - pr.y0) + 2 * t * (pr.y1 - pr.cy);
            const angle = Math.atan2(vy, vx);

            // Emit element-appropriate projectile wake particles (split dual-tone when hybrid!)
            pr.trailAccum += dt;
            const stepInterval = qualityRef.current === 'high' ? 0.012 : 0.024;
            let wakeToggle = 0;
            while (pr.trailAccum >= stepInterval) {
              pr.trailAccum -= stepInterval;
              wakeToggle++;
              if (particlesRef.current.length < 700) {
                const useSecWake = Boolean(pr.secColor) && wakeToggle % 2 === 0;
                const activeEl = useSecWake && pr.secondaryElement ? pr.secondaryElement : pr.element;
                const wakeColor = useSecWake
                  ? (pr.secBrightColor ?? pr.secColor ?? pr.brightColor)
                  : pr.element === 'earth'
                    ? parseHexRgb('#84CC16')
                    : pr.brightColor;
                particlesRef.current.push({
                  x: pr.x + randRange(-5, 5),
                  y: pr.y + randRange(-5, 5),
                  vx: -vx * 0.14 + randRange(-32, 32),
                  vy: -vy * 0.14 + randRange(-32, 32),
                  ax: 0,
                  ay:
                    activeEl === 'fire'
                      ? -55
                      : activeEl === 'blood' || activeEl === 'water'
                        ? 220
                        : activeEl === 'earth'
                          ? 420
                          : 0,
                  drag: 0.93,
                  size:
                    activeEl === 'fire'
                      ? randRange(3.4, 6.2)
                      : activeEl === 'earth'
                        ? randRange(3.0, 5.2)
                        : randRange(2.2, 4.2),
                  endSize: activeEl === 'earth' ? 1.4 : 0.3,
                  life: 0,
                  maxLife: randRange(0.18, 0.34),
                  color: wakeColor,
                  coreColor: pr.coreColor,
                  alpha: 0.94,
                  additive: activeEl !== 'earth' && activeEl !== 'curse',
                  kind:
                    activeEl === 'fire'
                      ? 'ember'
                      : activeEl === 'water'
                        ? 'droplet'
                        : activeEl === 'blood'
                          ? 'blood'
                          : activeEl === 'wind'
                            ? 'ribbon'
                            : activeEl === 'earth'
                              ? 'shard'
                              : activeEl === 'astral'
                                ? 'star'
                                : activeEl === 'curse'
                                  ? 'wisp'
                                  : 'spark',
                  angle,
                  vAngle: randRange(-6, 6),
                  stretch: 2.3,
                  seed: Math.random() * 10,
                });
              }
            }

            ctx.save();
            ctx.translate(pr.x, pr.y);

            if (pr.secColor) {
              // =================================================================
              // COHESIVE DUAL-ELEMENT HYBRID PROJECTILE / SPELL WAVE
              // Single unmistakable inked wave with outer primary mantle,
              // contrasting inner secondary core, counter-rotating dual-helix
              // ribbons, and an antique bronze-gold engraved rune collar!
              // =================================================================
              ctx.rotate(angle);
              const secBright = pr.secBrightColor ?? pr.coreColor;
              const waveScale = pr.isHybridWave ? 1.24 : 1.05;
              const tailLen = 78 * waveScale;

              // 1. Twin counter-rotating dual-element helical ribbons with dark ink edge
              ctx.globalCompositeOperation = 'source-over';
              for (let s = 0; s < 2; s++) {
                const ribColor = s === 0 ? pr.brightColor : secBright;
                ctx.beginPath();
                for (let k = 0; k <= 14; k++) {
                  const u = k / 14;
                  const rx = -u * tailLen;
                  const ry =
                    Math.sin(u * 10 - pr.life * 28 + s * Math.PI) *
                    12 *
                    waveScale *
                    (1 - u * 0.35);
                  if (k === 0) ctx.moveTo(rx, ry);
                  else ctx.lineTo(rx, ry);
                }
                ctx.strokeStyle = 'rgba(9, 12, 20, 0.82)';
                ctx.lineWidth = 5.4;
                ctx.stroke();
                ctx.strokeStyle = rgbaStr(ribColor, 0.95);
                ctx.lineWidth = 2.8;
                ctx.stroke();
              }

              // 2. Crisp dark-inked primary-element sculpted wave/comet mantle
              const headLen = 22 * waveScale;
              const wingY = 16 * waveScale;
              ctx.beginPath();
              ctx.moveTo(headLen, 0);
              ctx.quadraticCurveTo(4, -wingY, -tailLen * 0.56, -4 * waveScale);
              ctx.quadraticCurveTo(-tailLen * 0.25, 0, -tailLen * 0.56, 4 * waveScale);
              ctx.quadraticCurveTo(4, wingY, headLen, 0);
              ctx.closePath();

              const mantleGrad = ctx.createLinearGradient(-tailLen * 0.5, 0, headLen, 0);
              mantleGrad.addColorStop(0, rgbaStr(pr.darkColor, 0.72));
              mantleGrad.addColorStop(0.55, rgbaStr(pr.color, 0.94));
              mantleGrad.addColorStop(1, rgbaStr(pr.brightColor, 0.98));
              ctx.fillStyle = mantleGrad;
              ctx.fill();
              ctx.strokeStyle = '#090C14';
              ctx.lineWidth = 2.4;
              ctx.stroke();

              // 3. Secondary-element swept crescent wing-crests (split colour read!)
              ctx.beginPath();
              ctx.moveTo(headLen * 0.72, 0);
              ctx.quadraticCurveTo(0, -wingY * 0.85, -14 * waveScale, -wingY * 1.12);
              ctx.quadraticCurveTo(-4 * waveScale, -wingY * 0.35, -8 * waveScale, 0);
              ctx.quadraticCurveTo(-4 * waveScale, wingY * 0.35, -14 * waveScale, wingY * 1.12);
              ctx.quadraticCurveTo(0, wingY * 0.85, headLen * 0.72, 0);
              ctx.closePath();
              ctx.fillStyle = rgbaStr(pr.secColor, 0.88);
              ctx.fill();
              ctx.strokeStyle = '#090C14';
              ctx.lineWidth = 1.7;
              ctx.stroke();

              // 4. Engraved antique bronze-gold rune ring orbiting the hybrid core
              ctx.save();
              ctx.strokeStyle = '#090C14';
              ctx.lineWidth = 3.8;
              ctx.beginPath();
              ctx.ellipse(2, 0, 6.5 * waveScale, 15.5 * waveScale, 0, 0, Math.PI * 2);
              ctx.stroke();
              ctx.strokeStyle = '#D4A857';
              ctx.lineWidth = 1.8;
              ctx.setLineDash([4, 3]);
              ctx.lineDashOffset = -pr.life * 45;
              ctx.stroke();
              ctx.setLineDash([]);
              ctx.restore();

              // 5. Contrasting inner core (secondary bright -> crisp white specular glint)
              ctx.fillStyle = rgbaStr(secBright, 0.98);
              ctx.strokeStyle = '#090C14';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(4 * waveScale, 0, 7.6 * waveScale, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              ctx.fillStyle = '#FFFFFF';
              ctx.beginPath();
              ctx.arc(6 * waveScale, -1.5, 3.6 * waveScale, 0, Math.PI * 2);
              ctx.fill();

              // Clean controlled outer rim bloom
              ctx.globalCompositeOperation = 'lighter';
              const rimGlow = ctx.createRadialGradient(3, 0, 2, 3, 0, 26 * waveScale);
              rimGlow.addColorStop(0, rgbaStr(pr.coreColor, 0.65));
              rimGlow.addColorStop(0.45, rgbaStr(pr.secColor, 0.38));
              rimGlow.addColorStop(0.8, rgbaStr(pr.color, 0.22));
              rimGlow.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = rimGlow;
              ctx.beginPath();
              ctx.arc(3, 0, 26 * waveScale, 0, Math.PI * 2);
              ctx.fill();
            } else if (pr.element === 'earth') {
              // Dark-fantasy inked faceted boulder with glowing emerald engraved runes
              ctx.globalCompositeOperation = 'source-over';
              ctx.rotate(pr.life * 12);
              const br = 16;
              ctx.fillStyle = '#292524';
              ctx.beginPath();
              ctx.moveTo(-br, -br * 0.25);
              ctx.lineTo(-br * 0.3, -br);
              ctx.lineTo(br * 0.7, -br * 0.65);
              ctx.lineTo(br, br * 0.3);
              ctx.lineTo(br * 0.25, br * 0.95);
              ctx.lineTo(-br * 0.75, br * 0.65);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#090C14';
              ctx.lineWidth = 2.6;
              ctx.stroke();

              ctx.fillStyle = '#78716C';
              ctx.beginPath();
              ctx.moveTo(-br * 0.3, -br);
              ctx.lineTo(br * 0.7, -br * 0.65);
              ctx.lineTo(br, br * 0.3);
              ctx.lineTo(0, 0);
              ctx.closePath();
              ctx.fill();

              // Specular rim highlight & glowing emerald rune crack
              ctx.strokeStyle = '#D6D3D1';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(-br * 0.3, -br);
              ctx.lineTo(br * 0.7, -br * 0.65);
              ctx.stroke();

              ctx.strokeStyle = rgbaStr(pr.brightColor, 0.98);
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(-br * 0.5, br * 0.4);
              ctx.lineTo(0, 0);
              ctx.lineTo(br * 0.55, -br * 0.45);
              ctx.stroke();
            } else if (pr.element === 'fire') {
              // Crisp dark-inked stylized flame comet with blazing core & bronze rune ring
              ctx.rotate(angle);
              ctx.globalCompositeOperation = 'source-over';
              const tailLen = 68;
              const flicker = Math.sin(pr.life * 42) * 3.5;
              const tailGrad = ctx.createLinearGradient(-tailLen, 0, 16, 0);
              tailGrad.addColorStop(0, rgbaStr(pr.darkColor, 0.1));
              tailGrad.addColorStop(0.32, rgbaStr(pr.darkColor, 0.9));
              tailGrad.addColorStop(0.72, rgbaStr(pr.color, 0.98));
              tailGrad.addColorStop(1, rgbaStr(pr.brightColor, 1));
              ctx.fillStyle = tailGrad;
              ctx.beginPath();
              ctx.moveTo(-tailLen, flicker);
              ctx.quadraticCurveTo(-tailLen * 0.42, -16 - flicker * 0.4, 17, 0);
              ctx.quadraticCurveTo(-tailLen * 0.42, 16 + flicker * 0.4, -tailLen, flicker);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#090C14';
              ctx.lineWidth = 2.2;
              ctx.stroke();

              // Inner incandescent flame spear
              ctx.fillStyle = rgbaStr(pr.brightColor, 0.96);
              ctx.beginPath();
              ctx.moveTo(-tailLen * 0.48, 0);
              ctx.quadraticCurveTo(-tailLen * 0.16, -8, 13, 0);
              ctx.quadraticCurveTo(-tailLen * 0.16, 8, -tailLen * 0.48, 0);
              ctx.closePath();
              ctx.fill();

              // White-hot core + controlled rim bloom
              ctx.fillStyle = '#FFFBEB';
              ctx.beginPath();
              ctx.arc(4, 0, 5.5, 0, Math.PI * 2);
              ctx.fill();

              ctx.globalCompositeOperation = 'lighter';
              const orbGrad = ctx.createRadialGradient(3, 0, 2, 3, 0, 24);
              orbGrad.addColorStop(0, rgbaStr(pr.coreColor, 0.72));
              orbGrad.addColorStop(0.48, rgbaStr(pr.brightColor, 0.42));
              orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = orbGrad;
              ctx.beginPath();
              ctx.arc(3, 0, 24, 0, Math.PI * 2);
              ctx.fill();
            } else if (pr.element === 'curse') {
              // Dark inked shadow-hex orb with crisp violet twin ribbons & cursed eye core
              ctx.rotate(angle);
              ctx.globalCompositeOperation = 'source-over';
              for (let s = 0; s < 2; s++) {
                ctx.beginPath();
                for (let k = 0; k <= 12; k++) {
                  const u = k / 12;
                  const rx = -u * 60;
                  const ry = Math.sin(u * 9 - pr.life * 26 + s * Math.PI) * 9 * (1 - u * 0.4);
                  if (k === 0) ctx.moveTo(rx, ry);
                  else ctx.lineTo(rx, ry);
                }
                ctx.strokeStyle = '#090C14';
                ctx.lineWidth = 4.6;
                ctx.stroke();
                ctx.strokeStyle = s === 0 ? rgbaStr(pr.color, 0.95) : rgbaStr(pr.brightColor, 0.92);
                ctx.lineWidth = 2.4;
                ctx.stroke();
              }

              ctx.fillStyle = '#1E0A3C';
              ctx.strokeStyle = '#090C14';
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.arc(2, 0, 12.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              ctx.strokeStyle = rgbaStr(pr.brightColor, 0.9);
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(2, 0, 9.5, 0, Math.PI * 2);
              ctx.stroke();

              ctx.fillStyle = '#FDE047';
              ctx.beginPath();
              ctx.moveTo(2, -5.5);
              ctx.lineTo(5.5, 0);
              ctx.lineTo(2, 5.5);
              ctx.lineTo(-1.5, 0);
              ctx.closePath();
              ctx.fill();
            } else if (pr.element === 'wind' || pr.element === 'physical') {
              // Crisp dark-inked razor crescent blade wave with dramatic specular edge!
              ctx.rotate(angle);
              ctx.globalCompositeOperation = 'source-over';
              const tailLen = 62;
              const tailGrad = ctx.createLinearGradient(-tailLen, 0, 10, 0);
              tailGrad.addColorStop(0, 'rgba(0,0,0,0)');
              tailGrad.addColorStop(0.6, rgbaStr(pr.color, 0.72));
              tailGrad.addColorStop(1, rgbaStr(pr.coreColor, 0.95));
              ctx.strokeStyle = tailGrad;
              ctx.lineWidth = 3.2;
              ctx.beginPath();
              ctx.moveTo(-tailLen, 0);
              ctx.lineTo(8, 0);
              ctx.stroke();

              // Dark-inked tapered crescent blade
              ctx.fillStyle = rgbaStr(pr.brightColor, 0.96);
              ctx.strokeStyle = '#090C14';
              ctx.lineWidth = 2.3;
              ctx.beginPath();
              ctx.moveTo(-3, -20);
              ctx.quadraticCurveTo(22, 0, -3, 20);
              ctx.quadraticCurveTo(9, 0, -3, -20);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();

              // Bright specular leading edge
              ctx.fillStyle = rgbaStr(pr.coreColor, 0.98);
              ctx.beginPath();
              ctx.moveTo(2, -14);
              ctx.quadraticCurveTo(17, 0, 2, 14);
              ctx.quadraticCurveTo(9, 0, 2, -14);
              ctx.closePath();
              ctx.fill();
            } else {
              // Crisp dark-inked elemental lance / blood bolt / star spear with bronze rune collar
              ctx.rotate(angle);
              ctx.globalCompositeOperation = 'source-over';
              const tailLen = 58;
              const tailGrad = ctx.createLinearGradient(-tailLen, 0, 15, 0);
              tailGrad.addColorStop(0, rgbaStr(pr.darkColor, 0.08));
              tailGrad.addColorStop(0.5, rgbaStr(pr.color, 0.92));
              tailGrad.addColorStop(0.88, rgbaStr(pr.brightColor, 0.98));
              tailGrad.addColorStop(1, rgbaStr(pr.coreColor, 1));
              ctx.fillStyle = tailGrad;
              ctx.beginPath();
              ctx.moveTo(-tailLen, 0);
              ctx.quadraticCurveTo(-tailLen * 0.28, -11.5, 16, 0);
              ctx.quadraticCurveTo(-tailLen * 0.28, 11.5, -tailLen, 0);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#090C14';
              ctx.lineWidth = 2.1;
              ctx.stroke();

              // Engraved bronze collar ring
              ctx.strokeStyle = '#D4A857';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.ellipse(-4, 0, 3.5, 9.5, 0, 0, Math.PI * 2);
              ctx.stroke();

              // Controlled additive core bloom
              ctx.globalCompositeOperation = 'lighter';
              const orbGrad = ctx.createRadialGradient(4, 0, 1, 4, 0, 19);
              orbGrad.addColorStop(0, rgbaStr(pr.coreColor, 0.82));
              orbGrad.addColorStop(0.45, rgbaStr(pr.brightColor, 0.45));
              orbGrad.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = orbGrad;
              ctx.beginPath();
              ctx.arc(4, 0, 19, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.restore();
          }
          projectilesRef.current = nextProjs;

          // 5. Jagged Branching Lightning Bolts (Re-jittered for Electric Crackling Realism)
          const nextBolts: LightningEffect[] = [];
          for (const bolt of lightningRef.current) {
            bolt.life += dt;
            if (bolt.life >= bolt.maxLife) continue;
            nextBolts.push(bolt);
            bolt.rejitterAccum += dt;
            if (bolt.rejitterAccum >= 0.048) {
              bolt.rejitterAccum = 0;
              bolt.branches = generateLightningBranches(
                bolt.branches[0].points[0].x,
                bolt.branches[0].points[0].y,
                bolt.branches[0].points[bolt.branches[0].points.length - 1].x,
                bolt.branches[0].points[bolt.branches[0].points.length - 1].y,
                bolt.spread,
                bolt.forkCount
              );
            }
            const p = bolt.life / bolt.maxLife;
            const flicker = p < 0.25 ? 1 : (1 - p) * (0.72 + 0.28 * Math.sin(bolt.life * 85));

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (const br of bolt.branches) {
              const pts = br.points;
              if (pts.length < 2) continue;

              ctx.strokeStyle = rgbaStr(bolt.color, br.alpha * flicker * 0.55);
              ctx.lineWidth = br.width * 3.6;
              ctx.beginPath();
              ctx.moveTo(pts[0].x, pts[0].y);
              for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
              ctx.stroke();

              ctx.strokeStyle = rgbaStr(bolt.color, br.alpha * flicker * 0.92);
              ctx.lineWidth = br.width * 1.65;
              ctx.stroke();

              ctx.strokeStyle = rgbaStr(bolt.coreColor, br.alpha * flicker);
              ctx.lineWidth = Math.max(1, br.width * 0.72);
              ctx.stroke();
            }
            ctx.restore();
          }
          lightningRef.current = nextBolts;

          // 6. Tapered Realistic Blade & Crescent Slash Arcs
          const nextSlashes: SlashArcEffect[] = [];
          for (const sl of slashesRef.current) {
            sl.life += dt;
            if (sl.life >= sl.maxLife) continue;
            nextSlashes.push(sl);
            if (sl.life < 0) continue;
            const p = sl.life / sl.maxLife;
            const drawProgress = Math.min(1, p * 2.2);
            const alpha = p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;

            ctx.save();
            ctx.translate(sl.x, sl.y);
            ctx.rotate(sl.tiltAngle);

            const curEnd = lerp(sl.startAngle, sl.endAngle, drawProgress);
            const segs = 16;
            const outerPts: Array<{ x: number; y: number }> = [];
            const innerPts: Array<{ x: number; y: number }> = [];
            for (let i = 0; i <= segs; i++) {
              const u = i / segs;
              const a = lerp(sl.startAngle, curEnd, u);
              const taper = Math.sin(u * Math.PI) * (1 - p * 0.35);
              const rOut = sl.radius + sl.thickness * taper * 0.65;
              const rIn = sl.radius - sl.thickness * taper * 0.55;
              outerPts.push({ x: Math.cos(a) * rOut, y: Math.sin(a) * rOut * 0.68 });
              innerPts.push({ x: Math.cos(a) * rIn, y: Math.sin(a) * rIn * 0.68 });
            }

            ctx.beginPath();
            ctx.moveTo(outerPts[0].x, outerPts[0].y);
            for (let i = 1; i < outerPts.length; i++) ctx.lineTo(outerPts[i].x, outerPts[i].y);
            for (let i = innerPts.length - 1; i >= 0; i--) ctx.lineTo(innerPts[i].x, innerPts[i].y);
            ctx.closePath();

            // Crisp dark high-fantasy ink contour + rich painted slash fill
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = rgbaStr(sl.color, alpha * 0.88);
            ctx.fill();
            ctx.strokeStyle = `rgba(9, 12, 20, ${(alpha * 0.85).toFixed(3)})`;
            ctx.lineWidth = 2.2;
            ctx.stroke();

            // Blazing specular rim edge
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = rgbaStr(sl.coreColor, alpha * 0.96);
            ctx.lineWidth = Math.max(1.4, sl.thickness * 0.28 * (1 - p * 0.4));
            ctx.beginPath();
            for (let i = 0; i < outerPts.length; i++) {
              const mx = (outerPts[i].x + innerPts[i].x) * 0.5;
              const my = (outerPts[i].y + innerPts[i].y) * 0.5;
              if (i === 0) ctx.moveTo(mx, my);
              else ctx.lineTo(mx, my);
            }
            ctx.stroke();

            ctx.restore();
          }
          slashesRef.current = nextSlashes;

          // 7. Crisp Ink-Framed Shockwave & Rune Rings
          const nextRings: ShockRingEffect[] = [];
          for (const rg of ringsRef.current) {
            rg.life += dt;
            if (rg.life >= rg.maxLife) continue;
            nextRings.push(rg);
            if (rg.life < 0) continue;
            const p = rg.life / rg.maxLife;
            const eased = 1 - Math.pow(1 - p, 2.4);
            const r = lerp(rg.r0, rg.r1, eased);
            const alpha = Math.pow(1 - p, 1.3);

            ctx.save();
            // Dark ink shadow ring for clean figure-ground pop
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = `rgba(9, 12, 20, ${(alpha * 0.72).toFixed(3)})`;
            ctx.lineWidth = rg.lineWidth * (1 - p * 0.4) * 2.2 + 2;
            ctx.beginPath();
            ctx.ellipse(rg.x, rg.y, r, r * rg.perspectiveY, 0, 0, Math.PI * 2);
            ctx.stroke();

            // Primary elemental ring
            ctx.strokeStyle = rgbaStr(rg.color, alpha * 0.92);
            ctx.lineWidth = rg.lineWidth * (1 - p * 0.45) * 1.45;
            ctx.stroke();

            // Luminous rim highlight
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = rgbaStr(rg.coreColor, alpha * 0.92);
            ctx.lineWidth = Math.max(1, rg.lineWidth * 0.55 * (1 - p * 0.45));
            ctx.stroke();
            ctx.restore();
          }
          ringsRef.current = nextRings;

          // 8. Spherical Translucent Energy Bubbles (Ward / Pet Intercept)
          const nextHex: HexBarrierEffect[] = [];
          for (const hx of hexBarriersRef.current) {
            hx.life += dt;
            if (hx.life >= hx.maxLife) continue;
            nextHex.push(hx);
            const p = hx.life / hx.maxLife;
            const env = p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8;
            const r = hx.radius * (p < 0.22 ? lerp(0.55, 1.05, p / 0.22) : lerp(1.05, 1.15, (p - 0.22) / 0.78));

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.translate(hx.x, hx.y);

            const domeGrad = ctx.createRadialGradient(-r * 0.26, -r * 0.28, r * 0.08, 0, 0, r);
            domeGrad.addColorStop(0, `rgba(255,255,255,${(0.24 * env).toFixed(3)})`);
            domeGrad.addColorStop(0.38, rgbaStr(hx.color, 0.14 * env));
            domeGrad.addColorStop(0.76, rgbaStr(hx.color, 0.28 * env));
            domeGrad.addColorStop(1, rgbaStr(hx.color, 0.62 * env));

            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.fillStyle = domeGrad;
            ctx.fill();
            ctx.strokeStyle = rgbaStr(hx.color, 0.88 * env);
            ctx.lineWidth = 2.4;
            ctx.stroke();

            // Inner fresnel membrane
            ctx.strokeStyle = rgbaStr({ r: 224, g: 242, b: 254 }, 0.5 * env);
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
            ctx.stroke();

            // Upper-left glossy specular highlight arc
            ctx.strokeStyle = rgbaStr({ r: 255, g: 255, b: 255 }, 0.78 * env);
            ctx.lineWidth = Math.max(2, r * 0.06);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.74, Math.PI * 1.12, Math.PI * 1.48);
            ctx.stroke();

            // Lower-right subtle bounce glint
            ctx.strokeStyle = rgbaStr({ r: 186, g: 230, b: 253 }, 0.45 * env);
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.78, Math.PI * 0.12, Math.PI * 0.36);
            ctx.stroke();

            ctx.restore();
          }
          hexBarriersRef.current = nextHex;

          // 9. Prismatic Light Flare Blooms & God-Rays
          const nextFlares: FlareBloomEffect[] = [];
          for (const fl of flaresRef.current) {
            fl.life += dt;
            if (fl.life >= fl.maxLife) continue;
            nextFlares.push(fl);
            const p = fl.life / fl.maxLife;
            const env = p < 0.16 ? p / 0.16 : Math.pow(1 - (p - 0.16) / 0.84, 1.4);
            const curR = fl.radius * lerp(0.55, 1.18, p);

            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.translate(fl.x, fl.y);

            const bloom = ctx.createRadialGradient(0, 0, 2, 0, 0, curR);
            bloom.addColorStop(0, rgbaStr(fl.coreColor, 0.72 * env));
            bloom.addColorStop(0.28, rgbaStr(fl.color, 0.44 * env));
            bloom.addColorStop(0.7, rgbaStr(fl.color, 0.12 * env));
            bloom.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = bloom;
            ctx.beginPath();
            ctx.arc(0, 0, curR, 0, Math.PI * 2);
            ctx.fill();

            ctx.rotate(fl.spin * fl.life);
            for (let i = 0; i < fl.rays; i++) {
              const a = (i * Math.PI * 2) / fl.rays;
              const rayLen = curR * (i % 2 === 0 ? 1.0 : 0.68);
              const rayW = i % 2 === 0 ? 5.5 : 3.4;
              ctx.save();
              ctx.rotate(a);
              const rayGrad = ctx.createLinearGradient(0, 0, rayLen, 0);
              rayGrad.addColorStop(0, rgbaStr(fl.coreColor, 0.72 * env));
              rayGrad.addColorStop(0.6, rgbaStr(fl.color, 0.24 * env));
              rayGrad.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = rayGrad;
              ctx.beginPath();
              ctx.moveTo(0, -rayW);
              ctx.lineTo(rayLen, 0);
              ctx.lineTo(0, rayW);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }

            ctx.restore();
          }
          flaresRef.current = nextFlares;

          // 10. Physics Particles (Embers, Smoke, Droplets, Sparks, Blood, Ribbons, Shards, Stars)
          const nextParticles: Particle[] = [];
          for (const pt of particlesRef.current) {
            pt.life += dt;
            if (pt.life >= pt.maxLife) continue;
            nextParticles.push(pt);
            const p = pt.life / pt.maxLife;
            const dragPow = Math.pow(pt.drag, dt * 60);
            pt.vx = (pt.vx + pt.ax * dt) * dragPow;
            pt.vy = (pt.vy + pt.ay * dt) * dragPow;
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.angle += pt.vAngle * dt;

            if (pt.kind === 'ember' || pt.kind === 'wisp') {
              pt.x += Math.sin(pt.life * 9 + pt.seed) * 18 * dt;
            }

            const curSize = lerp(pt.size, pt.endSize, p);
            const curAlpha = pt.alpha * (p < 0.14 ? p / 0.14 : Math.pow(1 - (p - 0.14) / 0.86, 1.2));

            ctx.save();
            ctx.globalCompositeOperation = pt.additive ? 'lighter' : 'source-over';

            if (pt.kind === 'smoke' || pt.kind === 'dust') {
              const smGrad = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, curSize);
              smGrad.addColorStop(0, rgbaStr(pt.color, curAlpha));
              smGrad.addColorStop(0.6, rgbaStr(pt.color, curAlpha * 0.45));
              smGrad.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = smGrad;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, curSize, 0, Math.PI * 2);
              ctx.fill();
            } else if (pt.kind === 'spark' || pt.kind === 'ribbon') {
              const velAngle = Math.atan2(pt.vy, pt.vx);
              const speed = Math.hypot(pt.vx, pt.vy);
              const streakLen = Math.max(curSize * 1.4, Math.min(28, speed * 0.052 * (pt.stretch ?? 2)));
              ctx.translate(pt.x, pt.y);
              ctx.rotate(velAngle);
              const sg = ctx.createLinearGradient(-streakLen, 0, curSize, 0);
              sg.addColorStop(0, 'rgba(0,0,0,0)');
              sg.addColorStop(0.55, rgbaStr(pt.color, curAlpha * 0.85));
              sg.addColorStop(1, rgbaStr(pt.coreColor, curAlpha));
              ctx.strokeStyle = sg;
              ctx.lineWidth = Math.max(1, curSize * 0.85);
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(-streakLen, 0);
              ctx.lineTo(curSize * 0.5, 0);
              ctx.stroke();
            } else if (pt.kind === 'droplet' || pt.kind === 'blood') {
              const velAngle = Math.atan2(pt.vy, pt.vx);
              ctx.translate(pt.x, pt.y);
              ctx.rotate(velAngle);
              ctx.fillStyle = rgbaStr(pt.color, curAlpha);
              ctx.beginPath();
              ctx.ellipse(0, 0, curSize * 1.45, curSize * 0.72, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = rgbaStr(pt.coreColor, curAlpha * 0.7);
              ctx.beginPath();
              ctx.arc(curSize * 0.3, -curSize * 0.15, Math.max(0.8, curSize * 0.28), 0, Math.PI * 2);
              ctx.fill();
            } else if (pt.kind === 'shard') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.angle);
              ctx.fillStyle = rgbaStr(pt.color, curAlpha);
              ctx.beginPath();
              ctx.moveTo(-curSize, -curSize * 0.45);
              ctx.lineTo(curSize * 0.9, -curSize * 0.7);
              ctx.lineTo(curSize * 0.5, curSize * 0.8);
              ctx.lineTo(-curSize * 0.7, curSize * 0.5);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = rgbaStr(pt.coreColor, curAlpha * 0.65);
              ctx.lineWidth = 0.9;
              ctx.stroke();
            } else if (pt.kind === 'star') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.angle);
              const rOuter = curSize * 1.75;
              const rInner = curSize * 0.42;
              ctx.fillStyle = rgbaStr(pt.color, curAlpha);
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const rad = k % 2 === 0 ? rOuter : rInner;
                const a = (k * Math.PI) / 4;
                if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
              }
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = rgbaStr(pt.coreColor, curAlpha);
              ctx.beginPath();
              ctx.arc(0, 0, curSize * 0.48, 0, Math.PI * 2);
              ctx.fill();
            } else if (pt.kind === 'bubble') {
              ctx.strokeStyle = rgbaStr(pt.color, curAlpha);
              ctx.fillStyle = rgbaStr(pt.color, curAlpha * 0.25);
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, curSize, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = rgbaStr(pt.coreColor, curAlpha * 0.85);
              ctx.beginPath();
              ctx.arc(pt.x - curSize * 0.3, pt.y - curSize * 0.3, Math.max(0.7, curSize * 0.26), 0, Math.PI * 2);
              ctx.fill();
            } else if (pt.kind === 'pixel_rune') {
              // 64-bit crisp stepped diamond rune (golden buffs / crimson debuffs)
              const px = Math.round(pt.x / 2) * 2;
              const py = Math.round(pt.y / 2) * 2;
              const s = Math.max(2, Math.round(curSize));
              ctx.translate(px, py);
              ctx.fillStyle = rgbaStr(pt.color, curAlpha);
              ctx.fillRect(-s, -1, s * 2, 2);
              ctx.fillRect(-1, -s, 2, s * 2);
              ctx.fillRect(-Math.max(1, s - 1), -Math.max(1, s - 1), Math.max(2, (s - 1) * 2), Math.max(2, (s - 1) * 2));
              ctx.fillStyle = rgbaStr(pt.coreColor, curAlpha);
              ctx.fillRect(-1, -1, 2, 2);
            } else if (pt.kind === 'pixel_plus') {
              // 64-bit crisp pixel healing cross (+)
              const px = Math.round(pt.x / 2) * 2;
              const py = Math.round(pt.y / 2) * 2;
              const arm = Math.max(2, Math.round(curSize));
              const thick = Math.max(2, Math.round(curSize * 0.45));
              ctx.translate(px, py);
              ctx.fillStyle = rgbaStr(pt.color, curAlpha);
              ctx.fillRect(-arm, -Math.floor(thick / 2), arm * 2, thick);
              ctx.fillRect(-Math.floor(thick / 2), -arm, thick, arm * 2);
              ctx.fillStyle = rgbaStr(pt.coreColor, curAlpha);
              ctx.fillRect(-1, -1, 2, 2);
            } else if (pt.kind === 'pixel_frost') {
              // 64-bit crystalline pixel frost shard / snowflake
              const px = Math.round(pt.x / 2) * 2;
              const py = Math.round(pt.y / 2) * 2;
              const s = Math.max(2, Math.round(curSize));
              ctx.translate(px, py);
              ctx.rotate(pt.angle);
              ctx.fillStyle = rgbaStr(pt.color, curAlpha);
              ctx.beginPath();
              ctx.moveTo(0, -s * 1.45);
              ctx.lineTo(s * 0.8, 0);
              ctx.lineTo(0, s * 1.45);
              ctx.lineTo(-s * 0.8, 0);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = rgbaStr(pt.coreColor, curAlpha);
              ctx.fillRect(-1, -Math.max(1, Math.round(s * 0.7)), 2, Math.max(2, Math.round(s * 1.4)));
            } else {
              const g = ctx.createRadialGradient(pt.x, pt.y, 0.3, pt.x, pt.y, curSize * 2.1);
              g.addColorStop(0, rgbaStr(pt.coreColor, curAlpha));
              g.addColorStop(0.45, rgbaStr(pt.color, curAlpha * 0.72));
              g.addColorStop(1, 'rgba(0,0,0,0)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, curSize * 2.1, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.restore();
          }
          particlesRef.current = nextParticles;

          // 11. Logic-Driven Procedural 64-Bit Pixel-Art Aesthetic Skill Travel VFX
          // (Zero direct sprite-sheet binding; dynamically scales from powerScale, areaScale, velocityScale,
          // statusPayload, and elemental/status reactionTag with crisp ink rims for Midwinter snow readability.)
          const nextTravel: TravelSpriteVfxEffect[] = [];
          const spawnedImpacts: TravelSpriteVfxEffect[] = [];
          const ELEMENT_PALETTES: Record<
            string,
            { core: RgbColor; mid: RgbColor; outer: RgbColor; ink: RgbColor; particleKind: Particle['kind'] }
          > = {
            fire: {
              core: parseHexRgb('#FFFBEB'),
              mid: parseHexRgb('#FACC15'),
              outer: parseHexRgb('#F97316'),
              ink: parseHexRgb('#431407'),
              particleKind: 'ember',
            },
            ice: {
              core: parseHexRgb('#F0F9FF'),
              mid: parseHexRgb('#BAE6FD'),
              outer: parseHexRgb('#38BDF8'),
              ink: parseHexRgb('#082F49'),
              particleKind: 'pixel_frost',
            },
            water: {
              core: parseHexRgb('#E0F2FE'),
              mid: parseHexRgb('#7DD3FC'),
              outer: parseHexRgb('#0284C7'),
              ink: parseHexRgb('#0C4A6E'),
              particleKind: 'droplet',
            },
            storm: {
              core: parseHexRgb('#FFFFFF'),
              mid: parseHexRgb('#93C5FD'),
              outer: parseHexRgb('#3B82F6'),
              ink: parseHexRgb('#172554'),
              particleKind: 'spark',
            },
            earth: {
              core: parseHexRgb('#FEF3C7'),
              mid: parseHexRgb('#D97706'),
              outer: parseHexRgb('#92400E'),
              ink: parseHexRgb('#29180B'),
              particleKind: 'shard',
            },
            wind: {
              core: parseHexRgb('#F0FDFA'),
              mid: parseHexRgb('#99F6E4'),
              outer: parseHexRgb('#14B8A6'),
              ink: parseHexRgb('#042F2E'),
              particleKind: 'ribbon',
            },
            blood: {
              core: parseHexRgb('#FFE4E6'),
              mid: parseHexRgb('#FB7185'),
              outer: parseHexRgb('#E11D48'),
              ink: parseHexRgb('#4C0519'),
              particleKind: 'blood',
            },
            curse: {
              core: parseHexRgb('#F5F3FF'),
              mid: parseHexRgb('#C084FC'),
              outer: parseHexRgb('#7E22CE'),
              ink: parseHexRgb('#2E1065'),
              particleKind: 'pixel_rune',
            },
            astral: {
              core: parseHexRgb('#FFFFFF'),
              mid: parseHexRgb('#FDE047'),
              outer: parseHexRgb('#38BDF8'),
              ink: parseHexRgb('#0F172A'),
              particleKind: 'star',
            },
            venom: {
              core: parseHexRgb('#ECFCCB'),
              mid: parseHexRgb('#84CC16'),
              outer: parseHexRgb('#16A34A'),
              ink: parseHexRgb('#052E16'),
              particleKind: 'bubble',
            },
            physical: {
              core: parseHexRgb('#FFFBEB'),
              mid: parseHexRgb('#FDE68A'),
              outer: parseHexRgb('#F59E0B'),
              ink: parseHexRgb('#27272A'),
              particleKind: 'spark',
            },
          };

          const STATUS_ACCENT_HEX: Partial<Record<StatusEffectId, string>> = {
            burning: '#FB923C',
            bleeding: '#F43F5E',
            venom: '#84CC16',
            drenched: '#38BDF8',
            slowed: '#7DD3FC',
            oiled: '#B45309',
            stunned: '#FACC15',
            maimed: '#FB7185',
            suspended: '#C084FC',
            cursed: '#A855F7',
          };

          const triggerProceduralReactionBurst = (tr: TravelSpriteVfxEffect, rx: number, ry: number) => {
            if (!tr.reactionTag || tr.reactionBurstDone) return;
            tr.reactionBurstDone = true;
            const pScale = tr.powerScale;
            if (tr.reactionTag === 'drenched_storm_chain') {
              const cBolt = parseHexRgb('#60A5FA');
              const cCore = parseHexRgb('#FFFFFF');
              for (let b = 0; b < 3; b++) {
                const bx = rx + randRange(-44, 44);
                const by = ry + randRange(-36, 26);
                lightningRef.current.push({
                  x1: rx,
                  y1: ry - 18,
                  x2: bx,
                  y2: by,
                  life: 0,
                  maxLife: 0.34,
                  color: cBolt,
                  coreColor: cCore,
                  branches: [
                    { points: buildJaggedBolt(rx, ry - 18, bx, by, 18, 4), width: 2.6 * pScale, alpha: 0.98 },
                    { points: buildJaggedBolt(rx, ry, bx + randRange(-14, 14), by + 12, 12, 3), width: 1.5, alpha: 0.72 },
                  ],
                  rejitterAccum: 0,
                  forkCount: 2,
                  spread: 14,
                });
              }
              ringsRef.current.push({
                x: rx,
                y: ry,
                r0: 12,
                r1: 72 * pScale,
                life: 0,
                maxLife: 0.34,
                color: cBolt,
                coreColor: cCore,
                lineWidth: 3.2,
                perspectiveY: 0.72,
              });
            } else if (tr.reactionTag === 'oil_detonation' || tr.reactionTag === 'core_melt') {
              const cFire = parseHexRgb('#F97316');
              const cGold = parseHexRgb('#FDE047');
              ringsRef.current.push(
                {
                  x: rx,
                  y: ry,
                  r0: 10,
                  r1: 82 * pScale,
                  life: 0,
                  maxLife: 0.38,
                  color: cFire,
                  coreColor: cGold,
                  lineWidth: 4.0,
                  perspectiveY: 0.74,
                },
                {
                  x: rx,
                  y: ry,
                  r0: 6,
                  r1: 54 * pScale,
                  life: 0,
                  maxLife: 0.28,
                  color: cGold,
                  coreColor: parseHexRgb('#FFFFFF'),
                  lineWidth: 2.4,
                  perspectiveY: 0.82,
                }
              );
              spawnParticles(Math.round(16 * pScale), () => {
                const a = randRange(0, Math.PI * 2);
                const spd = randRange(95, 250) * pScale;
                return {
                  x: rx,
                  y: ry,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd - 45,
                  ax: 0,
                  ay: 240,
                  drag: 0.94,
                  size: randRange(3.2, 6.0),
                  endSize: 0.7,
                  life: 0,
                  maxLife: randRange(0.32, 0.54),
                  color: Math.random() > 0.4 ? cFire : cGold,
                  coreColor: parseHexRgb('#FFFBEB'),
                  alpha: 0.98,
                  additive: true,
                  kind: 'ember',
                  angle: a,
                  vAngle: randRange(-6, 6),
                  seed: Math.random() * 10,
                };
              });
            } else if (tr.reactionTag === 'glacial_crust' || tr.reactionTag === 'bastion_shatter') {
              const isShatter = tr.reactionTag === 'bastion_shatter';
              const cIce = parseHexRgb('#7DD3FC');
              const cFlash = parseHexRgb(isShatter ? '#FB923C' : '#E0F2FE');
              ringsRef.current.push({
                x: rx,
                y: ry,
                r0: 12,
                r1: 68 * pScale,
                life: 0,
                maxLife: 0.34,
                color: cIce,
                coreColor: cFlash,
                lineWidth: 3.0,
                perspectiveY: 0.56,
              });
              spawnParticles(Math.round(14 * pScale), () => {
                const a = randRange(0, Math.PI * 2);
                const spd = randRange(80, 220);
                return {
                  x: rx + randRange(-14, 14),
                  y: ry + randRange(-10, 14),
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd - (isShatter ? 65 : 25),
                  ax: 0,
                  ay: 310,
                  drag: 0.95,
                  size: randRange(3.6, 6.2),
                  endSize: 1.0,
                  life: 0,
                  maxLife: randRange(0.3, 0.52),
                  color: isShatter && Math.random() < 0.35 ? cFlash : cIce,
                  coreColor: parseHexRgb('#FFFFFF'),
                  alpha: 0.96,
                  additive: true,
                  kind: 'pixel_frost',
                  angle: a,
                  vAngle: randRange(-9, 9),
                  seed: Math.random() * 10,
                };
              });
            } else if (tr.reactionTag === 'burn_extinguished' || tr.reactionTag === 'fire_dampened') {
              const cSteam = parseHexRgb('#CBD5E1');
              const cMist = parseHexRgb('#E0F2FE');
              spawnParticles(14, () => ({
                x: rx + randRange(-20, 20),
                y: ry + randRange(-12, 16),
                vx: randRange(-38, 38),
                vy: -randRange(45, 115),
                ax: 0,
                ay: -20,
                drag: 0.95,
                size: randRange(5, 10),
                endSize: 14,
                life: 0,
                maxLife: randRange(0.36, 0.62),
                color: cSteam,
                coreColor: cMist,
                alpha: 0.62,
                additive: false,
                kind: 'smoke',
                angle: randRange(0, Math.PI * 2),
                vAngle: randRange(-2, 2),
                seed: Math.random() * 10,
              }));
            }
          };

          const drawProceduralProjectileHead = (
            el: VfxElementFamily,
            pal: (typeof ELEMENT_PALETTES)[VfxElementFamily],
            radius: number,
            stretch: number,
            alpha: number,
            phase: number
          ) => {
            const rx = Math.round(radius * stretch);
            const ry = Math.round(radius);
            ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
            // Dark pixel-ink silhouette for crisp readability against snow & bright realms
            ctx.fillStyle = rgbaStr(pal.ink, 0.88);
            ctx.beginPath();
            ctx.ellipse(-2, 0, rx + 3, ry + 3, 0, 0, Math.PI * 2);
            ctx.fill();

            if (el === 'ice') {
              // Faceted crystalline ice lance diamond
              ctx.fillStyle = rgbaStr(pal.outer, 0.96);
              ctx.beginPath();
              ctx.moveTo(rx + 6, 0);
              ctx.lineTo(0, -ry - 2);
              ctx.lineTo(-rx - 8, 0);
              ctx.lineTo(0, ry + 2);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.mid, 0.95);
              ctx.beginPath();
              ctx.moveTo(rx + 2, 0);
              ctx.lineTo(0, -Math.max(3, ry * 0.58));
              ctx.lineTo(-rx * 0.8, 0);
              ctx.lineTo(0, Math.max(3, ry * 0.58));
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.core, 0.98);
              ctx.fillRect(-Math.round(rx * 0.4), -2, Math.round(rx * 0.95), 4);
            } else if (el === 'fire') {
              // Stepped 64-bit comet blaze with flickering rear tongues
              const flicker = Math.sin(phase * 28) * 3;
              ctx.fillStyle = rgbaStr(pal.outer, 0.96);
              ctx.beginPath();
              ctx.moveTo(rx + 4, 0);
              ctx.lineTo(2, -ry - 2);
              ctx.lineTo(-rx * 1.45, -ry * 0.65 + flicker);
              ctx.lineTo(-rx * 1.05, 0);
              ctx.lineTo(-rx * 1.45, ry * 0.65 - flicker);
              ctx.lineTo(2, ry + 2);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.mid, 0.96);
              ctx.beginPath();
              ctx.ellipse(2, 0, rx * 0.78, ry * 0.72, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.core, 0.98);
              ctx.beginPath();
              ctx.ellipse(4, 0, rx * 0.42, ry * 0.42, 0, 0, Math.PI * 2);
              ctx.fill();
            } else if (el === 'storm') {
              // Jagged crackling thunderbolt core
              ctx.strokeStyle = rgbaStr(pal.outer, 0.95);
              ctx.lineWidth = Math.max(4, ry * 0.65);
              ctx.beginPath();
              ctx.moveTo(-rx * 1.4, -3);
              ctx.lineTo(-rx * 0.4, 4);
              ctx.lineTo(rx * 0.3, -4);
              ctx.lineTo(rx + 5, 0);
              ctx.stroke();
              ctx.strokeStyle = rgbaStr(pal.core, 0.98);
              ctx.lineWidth = Math.max(2, ry * 0.3);
              ctx.stroke();
              ctx.fillStyle = rgbaStr(pal.mid, 0.95);
              ctx.fillRect(rx - 5, -4, 8, 8);
              ctx.fillStyle = rgbaStr(pal.core, 1);
              ctx.fillRect(rx - 3, -2, 4, 4);
            } else if (el === 'earth') {
              // Craggy octagonal glacial/stone boulder
              ctx.fillStyle = rgbaStr(pal.outer, 0.98);
              ctx.beginPath();
              for (let k = 0; k < 7; k++) {
                const a = (k / 7) * Math.PI * 2 + phase * 4;
                const rad = radius * (k % 2 === 0 ? 1.12 : 0.86);
                const px = Math.cos(a) * rad;
                const py = Math.sin(a) * rad;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.mid, 0.85);
              ctx.fillRect(-Math.round(radius * 0.35), -Math.round(radius * 0.35), Math.round(radius * 0.55), Math.round(radius * 0.45));
            } else if (el === 'astral') {
              // Crisp 4-point celestial star prism
              ctx.fillStyle = rgbaStr(pal.outer, 0.95);
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2 + phase * 3;
                const r = k % 2 === 0 ? radius * 1.45 : radius * 0.46;
                const px = Math.cos(a) * r;
                const py = Math.sin(a) * r;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.mid, 0.96);
              ctx.beginPath();
              ctx.arc(0, 0, radius * 0.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.core, 1);
              ctx.fillRect(-2, -2, 4, 4);
            } else if (el === 'curse' || el === 'venom') {
              // Swirling hex/toxic orb with orbiting pixel motes
              ctx.fillStyle = rgbaStr(pal.outer, 0.95);
              ctx.beginPath();
              ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.mid, 0.92);
              ctx.beginPath();
              ctx.ellipse(2, -1, rx * 0.62, ry * 0.62, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.core, 0.95);
              for (let m = 0; m < 2; m++) {
                const a = phase * 9 + m * Math.PI;
                ctx.fillRect(Math.round(Math.cos(a) * (rx + 4)) - 2, Math.round(Math.sin(a) * (ry + 3)) - 2, 4, 4);
              }
            } else {
              // Water / Wind / Blood / Physical aerodynamic crescent bolt
              ctx.fillStyle = rgbaStr(pal.outer, 0.96);
              ctx.beginPath();
              ctx.moveTo(rx + 5, 0);
              ctx.quadraticCurveTo(0, -ry - 3, -rx * 1.25, -ry * 0.35);
              ctx.lineTo(-rx * 0.72, 0);
              ctx.lineTo(-rx * 1.25, ry * 0.35);
              ctx.quadraticCurveTo(0, ry + 3, rx + 5, 0);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.mid, 0.94);
              ctx.beginPath();
              ctx.ellipse(1, 0, rx * 0.68, ry * 0.52, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = rgbaStr(pal.core, 0.98);
              ctx.fillRect(-Math.round(rx * 0.25), -2, Math.round(rx * 0.85), 4);
            }
          };

          for (const tr of travelSpritesRef.current) {
            tr.elapsedTime += dt;
            if (tr.elapsedTime >= tr.duration) continue;
            nextTravel.push(tr);

            const p = Math.max(0, Math.min(1, tr.elapsedTime / tr.duration));
            const dir = tr.x1 >= tr.x0 ? 1 : -1;
            const pal = ELEMENT_PALETTES[tr.element] ?? ELEMENT_PALETTES.astral;
            const accentRgb = tr.colorHex ? parseHexRgb(tr.colorHex, pal.outer) : pal.outer;
            const statusAccentRgb =
              tr.statusPayload.length > 0 && STATUS_ACCENT_HEX[tr.statusPayload[0]]
                ? parseHexRgb(STATUS_ACCENT_HEX[tr.statusPayload[0]], accentRgb)
                : accentRgb;
            const pScale = tr.powerScale;
            const aScale = tr.areaScale;

            // Decay procedural pixel afterimages
            if (tr.afterimages.length > 0) {
              tr.afterimages = tr.afterimages
                .map((g) => ({ ...g, alpha: g.alpha - dt * 3.9 }))
                .filter((g) => g.alpha > 0.04);
            }

            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            if (tr.archetype === 'projectile') {
              const teleP = tr.telegraphRatio;
              if (p < teleP) {
                // Crisp pre-launch wind-up charge reticle at caster muzzle
                const tCharge = p / Math.max(0.01, teleP);
                const rCharge = lerp(22 * pScale, 8 * pScale, tCharge);
                ctx.globalAlpha = Math.sin(tCharge * Math.PI) * 0.85;
                ctx.strokeStyle = rgbaStr(pal.ink, 0.9);
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(Math.round(tr.x0), Math.round(tr.y0), rCharge, 0, Math.PI * 2);
                ctx.stroke();
                ctx.strokeStyle = rgbaStr(pal.mid, 0.96);
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = rgbaStr(pal.core, 0.95);
                ctx.fillRect(Math.round(tr.x0) - 3, Math.round(tr.y0) - 3, 6, 6);
              } else {
                const flyP = Math.max(0, Math.min(1, (p - teleP) / Math.max(0.05, 1 - teleP)));
                const ease = 1 - Math.pow(1 - flyP, 1.85);
                const prevX = tr.x;
                const prevY = tr.y;
                const travelDist = Math.hypot(tr.x1 - tr.x0, tr.y1 - tr.y0);
                const arcLift = Math.sin(flyP * Math.PI) * -Math.min(44, Math.max(18, travelDist * 0.12));
                tr.x = lerp(tr.x0, tr.x1, ease);
                tr.y = lerp(tr.y0, tr.y1, ease) + arcLift;

                const vx = tr.x - prevX;
                const vy = tr.y - prevY;
                const speedPx = Math.hypot(vx, vy) / Math.max(0.008, dt);
                const velStretch = Math.max(1.15, Math.min(2.2, 1.15 + (speedPx / 650) * tr.velocityScale));
                tr.rotation = Math.max(-0.48, Math.min(0.48, Math.atan2(vy, Math.abs(vx) + 0.01) * dir * 0.65));
                tr.alpha = flyP < 0.08 ? flyP / 0.08 : flyP > 0.88 ? (1 - flyP) / 0.12 : 1;

                // Velocity-stretched ribbon wake behind the projectile
                ctx.save();
                ctx.globalAlpha = tr.alpha * 0.72;
                const tailLen = Math.round((26 + 22 * tr.velocityScale) * pScale);
                const grad = ctx.createLinearGradient(tr.x, tr.y, tr.x - dir * tailLen, tr.y - vy * 1.8);
                grad.addColorStop(0, rgbaStr(pal.mid, 0.9));
                grad.addColorStop(0.55, rgbaStr(accentRgb, 0.45));
                grad.addColorStop(1, rgbaStr(accentRgb, 0));
                ctx.strokeStyle = grad;
                ctx.lineWidth = Math.max(5, Math.round(9 * pScale));
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(Math.round(tr.x), Math.round(tr.y));
                ctx.lineTo(Math.round(tr.x - dir * tailLen), Math.round(tr.y - vy * 1.6));
                ctx.stroke();
                ctx.restore();

                tr.afterimageAccum += dt;
                if (tr.afterimageAccum >= 0.036 && flyP > 0.06 && flyP < 0.88) {
                  tr.afterimageAccum = 0;
                  tr.afterimages.push({
                    x: tr.x,
                    y: tr.y,
                    rotation: tr.rotation,
                    scale: pScale * 0.86,
                    alpha: 0.42,
                    stretch: velStretch * 0.9,
                  });
                  if (tr.afterimages.length > 4) tr.afterimages.shift();
                }

                tr.trailAccum += dt;
                if (tr.trailAccum >= 0.024 && flyP < 0.9) {
                  tr.trailAccum = 0;
                  spawnParticles(Math.max(1, Math.round(2 * pScale)), () => ({
                    x: tr.x - dir * 8 + randRange(-5, 5),
                    y: tr.y + randRange(-5, 5),
                    vx: -dir * randRange(35, 105) * tr.velocityScale,
                    vy: randRange(-26, 26),
                    ax: 0,
                    ay: 32,
                    drag: 0.93,
                    size: randRange(2.4, 4.4) * Math.min(1.4, pScale),
                    endSize: 0.7,
                    life: 0,
                    maxLife: randRange(0.18, 0.34),
                    color: Math.random() < 0.3 && tr.statusPayload.length > 0 ? statusAccentRgb : accentRgb,
                    coreColor: pal.core,
                    alpha: 0.94,
                    additive: true,
                    kind: pal.particleKind,
                    angle: randRange(0, Math.PI * 2),
                    vAngle: randRange(-4, 4),
                    seed: Math.random() * 10,
                  }));
                }

                // Trigger procedural impact starburst + shockwave + reaction burst upon landing
                if (flyP >= 0.84 && !tr.impactBurstDone) {
                  tr.impactBurstDone = true;
                  triggerProceduralReactionBurst(tr, tr.x1, tr.y1);
                  spawnedImpacts.push({
                    ...tr,
                    archetype: 'projectile_impact',
                    x0: tr.x1,
                    y0: tr.y1,
                    x: tr.x1,
                    y: tr.y1,
                    anchorX: tr.x1,
                    anchorY: tr.y1,
                    elapsedTime: 0,
                    duration: 0.32,
                    telegraphRatio: 0,
                    afterimages: [],
                    impactBurstDone: true,
                    reactionBurstDone: true,
                  });
                  ringsRef.current.push({
                    x: tr.x1,
                    y: tr.y1,
                    r0: 10,
                    r1: Math.round(52 * pScale * aScale),
                    life: 0,
                    maxLife: 0.28,
                    color: accentRgb,
                    coreColor: pal.core,
                    lineWidth: Math.max(2.4, 2.8 * pScale),
                    perspectiveY: 0.76,
                  });
                  spawnParticles(Math.min(24, Math.round(12 * pScale)), () => {
                    const a = randRange(0, Math.PI * 2);
                    const spd = randRange(75, 225) * pScale;
                    return {
                      x: tr.x1,
                      y: tr.y1,
                      vx: Math.cos(a) * spd,
                      vy: Math.sin(a) * spd - 35,
                      ax: 0,
                      ay: 340,
                      drag: 0.95,
                      size: randRange(3, 5.4) * Math.min(1.35, pScale),
                      endSize: 0.9,
                      life: 0,
                      maxLife: randRange(0.24, 0.42),
                      color: accentRgb,
                      coreColor: pal.core,
                      alpha: 0.96,
                      additive: true,
                      kind: pal.particleKind,
                      angle: a,
                      vAngle: randRange(-8, 8),
                      seed: Math.random() * 10,
                    };
                  });
                }

                // Render fading procedural afterimages
                for (const ghost of tr.afterimages) {
                  ctx.save();
                  ctx.translate(Math.round(ghost.x), Math.round(ghost.y));
                  if (dir < 0) ctx.scale(-1, 1);
                  ctx.rotate(ghost.rotation);
                  drawProceduralProjectileHead(
                    tr.element,
                    pal,
                    11 * ghost.scale,
                    ghost.stretch,
                    ghost.alpha * tr.alpha,
                    tr.elapsedTime + tr.seed
                  );
                  ctx.restore();
                }

                // Render primary procedural projectile head
                const pulse = 0.94 + Math.sin(flyP * Math.PI) * 0.18;
                ctx.translate(Math.round(tr.x), Math.round(tr.y));
                if (dir < 0) ctx.scale(-1, 1);
                ctx.rotate(tr.rotation);
                drawProceduralProjectileHead(
                  tr.element,
                  pal,
                  13 * pScale * pulse,
                  velStretch,
                  tr.alpha,
                  tr.elapsedTime + tr.seed
                );
              }
            } else if (tr.archetype === 'projectile_impact') {
              // Procedural expanding 8-ray pixel starburst + dark-ink shatter ring
              const pop = 1 - Math.pow(1 - p, 2);
              tr.alpha = p < 0.14 ? p / 0.14 : Math.pow(1 - (p - 0.14) / 0.86, 0.8);
              const maxR = Math.round(34 * pScale * aScale * (0.55 + pop * 0.72));
              ctx.translate(Math.round(tr.anchorX), Math.round(tr.anchorY));
              ctx.globalAlpha = Math.max(0, Math.min(1, tr.alpha));
              ctx.strokeStyle = rgbaStr(pal.ink, 0.85);
              ctx.lineWidth = Math.max(4, Math.round(5 * pScale));
              for (let r = 0; r < 8; r++) {
                const a = (r / 8) * Math.PI * 2 + tr.seed * 0.1;
                const inner = maxR * 0.25;
                const outer = r % 2 === 0 ? maxR : maxR * 0.72;
                ctx.beginPath();
                ctx.moveTo(Math.round(Math.cos(a) * inner), Math.round(Math.sin(a) * inner));
                ctx.lineTo(Math.round(Math.cos(a) * outer), Math.round(Math.sin(a) * outer));
                ctx.stroke();
              }
              ctx.strokeStyle = rgbaStr(pal.mid, 0.96);
              ctx.lineWidth = Math.max(2, Math.round(2.8 * pScale));
              for (let r = 0; r < 8; r++) {
                const a = (r / 8) * Math.PI * 2 + tr.seed * 0.1;
                const inner = maxR * 0.22;
                const outer = r % 2 === 0 ? maxR : maxR * 0.72;
                ctx.beginPath();
                ctx.moveTo(Math.round(Math.cos(a) * inner), Math.round(Math.sin(a) * inner));
                ctx.lineTo(Math.round(Math.cos(a) * outer), Math.round(Math.sin(a) * outer));
                ctx.stroke();
              }
              ctx.fillStyle = rgbaStr(pal.core, tr.alpha);
              ctx.beginPath();
              ctx.arc(0, 0, Math.max(4, Math.round(10 * pScale * (1 - p * 0.65))), 0, Math.PI * 2);
              ctx.fill();
            } else if (tr.archetype === 'melee_cleave') {
              // Telegraph glint -> multi-layered crescent slash arc with dark-ink rim & trailing sparks
              const teleP = tr.telegraphRatio;
              if (p < teleP) {
                const tW = p / Math.max(0.01, teleP);
                const glintR = Math.round((16 + tW * 16) * pScale);
                ctx.globalAlpha = Math.sin(tW * Math.PI) * 0.85;
                ctx.strokeStyle = rgbaStr(pal.core, 0.95);
                ctx.lineWidth = 2.4;
                ctx.beginPath();
                ctx.moveTo(Math.round(tr.x1 - dir * 18 - glintR), Math.round(tr.y1 - 12));
                ctx.lineTo(Math.round(tr.x1 - dir * 18 + glintR), Math.round(tr.y1 - 12));
                ctx.moveTo(Math.round(tr.x1 - dir * 18), Math.round(tr.y1 - 12 - glintR * 0.7));
                ctx.lineTo(Math.round(tr.x1 - dir * 18), Math.round(tr.y1 - 12 + glintR * 0.7));
                ctx.stroke();
              } else {
                const swP = Math.max(0, Math.min(1, (p - teleP) / Math.max(0.05, 1 - teleP)));
                tr.alpha = swP < 0.14 ? swP / 0.14 : Math.pow(1 - swP, 0.74);
                const sweepR = Math.round(46 * aScale * Math.min(1.45, 0.85 + pScale * 0.25));
                const arcThick = Math.max(7, Math.round(11 * pScale));
                const startA = -Math.PI * 0.68;
                const curEndA = lerp(-Math.PI * 0.42, Math.PI * 0.62, Math.min(1, swP * 1.45));
                const tailA = lerp(-Math.PI * 0.68, Math.PI * 0.34, swP);

                if (swP >= 0.36 && !tr.impactBurstDone) {
                  tr.impactBurstDone = true;
                  triggerProceduralReactionBurst(tr, tr.x1, tr.y1);
                  spawnParticles(Math.round(10 * pScale), () => {
                    const a = randRange(-Math.PI * 0.6, Math.PI * 0.6);
                    const spd = randRange(75, 195) * pScale;
                    return {
                      x: tr.x1 + dir * randRange(-12, 16),
                      y: tr.y1 + randRange(-22, 18),
                      vx: dir * Math.abs(Math.cos(a)) * spd,
                      vy: Math.sin(a) * spd - 20,
                      ax: 0,
                      ay: 240,
                      drag: 0.93,
                      size: randRange(2.4, 4.6),
                      endSize: 0.7,
                      life: 0,
                      maxLife: randRange(0.2, 0.36),
                      color: statusAccentRgb,
                      coreColor: pal.core,
                      alpha: 0.95,
                      additive: true,
                      kind: pal.particleKind,
                      angle: a,
                      vAngle: randRange(-6, 6),
                      seed: Math.random() * 10,
                    };
                  });
                }

                ctx.translate(Math.round(tr.x1 - dir * 8), Math.round(tr.y1));
                if (dir < 0) ctx.scale(-1, 1);
                ctx.globalAlpha = Math.max(0, Math.min(1, tr.alpha));

                // Dark ink contrast outer sweep
                ctx.strokeStyle = rgbaStr(pal.ink, 0.88);
                ctx.lineWidth = arcThick + 5;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.arc(0, 0, sweepR, tailA, curEndA);
                ctx.stroke();

                // Elemental outer blade sweep
                ctx.strokeStyle = rgbaStr(accentRgb, 0.96);
                ctx.lineWidth = arcThick;
                ctx.beginPath();
                ctx.arc(0, 0, sweepR, tailA, curEndA);
                ctx.stroke();

                // Mid luminous edge
                ctx.strokeStyle = rgbaStr(pal.mid, 0.96);
                ctx.lineWidth = Math.max(3, arcThick * 0.56);
                ctx.beginPath();
                ctx.arc(0, 0, sweepR + 2, Math.max(startA, tailA + 0.14), curEndA);
                ctx.stroke();

                // Crisp white-hot leading tip
                ctx.strokeStyle = rgbaStr(pal.core, 0.98);
                ctx.lineWidth = Math.max(2, arcThick * 0.28);
                ctx.beginPath();
                ctx.arc(0, 0, sweepR + 3, Math.max(startA, curEndA - 0.55), curEndA);
                ctx.stroke();
              }
            } else if (tr.archetype === 'dash_lunge') {
              // Telegraphed danger lane -> streaking procedural chevron cone + 3 silhouette afterimages + impact shock ring
              const teleP = tr.telegraphRatio;
              if (p < teleP + 0.12) {
                const laneAlpha = Math.sin(Math.min(1, p / (teleP + 0.12)) * Math.PI) * 0.72;
                ctx.save();
                ctx.strokeStyle = rgbaStr(pal.ink, laneAlpha * 0.9);
                ctx.lineWidth = Math.round(10 * aScale);
                ctx.beginPath();
                ctx.moveTo(tr.x0, tr.targetFeetY - 6);
                ctx.lineTo(tr.x1, tr.targetFeetY - 6);
                ctx.stroke();
                ctx.strokeStyle =
                  tr.casterFaction === 'enemy'
                    ? `rgba(248, 113, 113, ${laneAlpha})`
                    : rgbaStr(pal.mid, laneAlpha);
                ctx.lineWidth = Math.round(6 * aScale);
                ctx.setLineDash([12, 6]);
                ctx.beginPath();
                ctx.moveTo(tr.x0, tr.targetFeetY - 6);
                ctx.lineTo(tr.x1, tr.targetFeetY - 6);
                ctx.stroke();
                ctx.restore();
              }

              const moveP = Math.max(0, Math.min(1, (p - teleP * 0.65) / Math.max(0.08, 1 - teleP * 0.65)));
              const easeMove = 1 - Math.pow(1 - moveP, 2.2);
              tr.x = lerp(tr.x0, tr.x1, easeMove);
              tr.y = lerp(tr.y0, tr.y1, easeMove);
              tr.alpha = moveP < 0.1 ? moveP / 0.1 : Math.pow(1 - moveP, 0.65);

              tr.afterimageAccum += dt;
              if (tr.afterimageAccum >= 0.032 && moveP > 0.05 && moveP < 0.92) {
                tr.afterimageAccum = 0;
                tr.afterimages.push({
                  x: tr.x - dir * 14,
                  y: tr.y,
                  rotation: 0,
                  scale: pScale * 0.92,
                  alpha: 0.44,
                  stretch: 1.25 * tr.velocityScale,
                });
                if (tr.afterimages.length > 3) tr.afterimages.shift();
              }

              tr.trailAccum += dt;
              if (tr.trailAccum >= 0.026 && moveP > 0.06 && moveP < 0.92) {
                tr.trailAccum = 0;
                spawnParticles(2, () => ({
                  x: tr.x - dir * 14 + randRange(-8, 8),
                  y: tr.targetFeetY - randRange(4, 20),
                  vx: -dir * randRange(45, 120) * tr.velocityScale,
                  vy: -randRange(14, 56),
                  ax: 0,
                  ay: 150,
                  drag: 0.92,
                  size: randRange(2.8, 5.0),
                  endSize: 0.8,
                  life: 0,
                  maxLife: randRange(0.2, 0.36),
                  color: accentRgb,
                  coreColor: pal.core,
                  alpha: 0.9,
                  additive: true,
                  kind: pal.particleKind,
                  angle: randRange(0, Math.PI * 2),
                  vAngle: randRange(-4, 4),
                  seed: Math.random() * 10,
                }));
              }

              if (moveP >= 0.86 && !tr.impactBurstDone) {
                tr.impactBurstDone = true;
                triggerProceduralReactionBurst(tr, tr.x1, tr.y1);
                ringsRef.current.push({
                  x: tr.x1,
                  y: tr.targetFeetY - 6,
                  r0: 12,
                  r1: Math.round(64 * pScale * aScale),
                  life: 0,
                  maxLife: 0.32,
                  color: accentRgb,
                  coreColor: pal.core,
                  lineWidth: 3.0,
                  perspectiveY: 0.38,
                });
              }

              const drawDashChevron = (cx: number, cy: number, sc: number, al: number) => {
                ctx.save();
                ctx.translate(Math.round(cx), Math.round(cy));
                if (dir < 0) ctx.scale(-1, 1);
                ctx.globalAlpha = Math.max(0, Math.min(1, al));
                const w = Math.round(28 * sc);
                const h = Math.round(22 * sc);
                // Dark ink contrast outline
                ctx.strokeStyle = rgbaStr(pal.ink, 0.88);
                ctx.lineWidth = 8;
                ctx.lineJoin = 'miter';
                ctx.beginPath();
                ctx.moveTo(-w, -h);
                ctx.lineTo(w * 0.7, 0);
                ctx.lineTo(-w, h);
                ctx.stroke();
                // Elemental shock cone
                ctx.strokeStyle = rgbaStr(accentRgb, 0.96);
                ctx.lineWidth = 4.5;
                ctx.stroke();
                ctx.strokeStyle = rgbaStr(pal.core, 0.98);
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(-w * 0.65, -h * 0.65);
                ctx.lineTo(w * 0.62, 0);
                ctx.lineTo(-w * 0.65, h * 0.65);
                ctx.stroke();
                ctx.restore();
              };

              for (const ghost of tr.afterimages) {
                drawDashChevron(ghost.x, ghost.y, ghost.scale, ghost.alpha * tr.alpha);
              }
              if (moveP > 0.01) {
                drawDashChevron(tr.x, tr.y, pScale, tr.alpha);
              }
            } else if (tr.archetype === 'ground_aoe') {
              // Telegraph ground rune circle -> erupting procedural elemental pillars/spikes/geysers scaled by areaScale & powerScale
              const teleP = tr.telegraphRatio;
              const maxPatchR = Math.round(68 * aScale * Math.min(1.35, 0.85 + pScale * 0.25));
              if (p < teleP) {
                const tP = p / Math.max(0.01, teleP);
                const warnR = lerp(18, maxPatchR, tP);
                ctx.globalAlpha = 0.28 + tP * 0.58;
                ctx.fillStyle = rgbaStr(pal.ink, 0.42);
                ctx.beginPath();
                ctx.ellipse(tr.x1, tr.targetFeetY - 2, warnR + 3, (warnR + 3) * 0.35, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle =
                  tr.casterFaction === 'enemy' ? 'rgba(248,113,113,0.9)' : rgbaStr(pal.mid, 0.9);
                ctx.lineWidth = 2.4;
                ctx.setLineDash([8, 5]);
                ctx.beginPath();
                ctx.ellipse(tr.x1, tr.targetFeetY - 2, warnR, warnR * 0.34, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
              } else {
                const erP = Math.max(0, Math.min(1, (p - teleP) / Math.max(0.05, 1 - teleP)));
                tr.alpha = erP < 0.14 ? erP / 0.14 : Math.pow(1 - (erP - 0.14) / 0.86, 0.78);
                const patchR = lerp(maxPatchR * 0.45, maxPatchR, Math.min(1, erP * 1.45));

                if (!tr.impactBurstDone) {
                  tr.impactBurstDone = true;
                  triggerProceduralReactionBurst(tr, tr.x1, tr.targetFeetY - 18);
                  ringsRef.current.push({
                    x: tr.x1,
                    y: tr.targetFeetY - 2,
                    r0: 14,
                    r1: maxPatchR * 1.15,
                    life: 0,
                    maxLife: 0.38,
                    color: accentRgb,
                    coreColor: pal.core,
                    lineWidth: 3.0,
                    perspectiveY: 0.34,
                  });
                }

                // Ground fissure ellipse with dark ink rim
                ctx.save();
                ctx.fillStyle = rgbaStr(pal.ink, tr.alpha * 0.46);
                ctx.beginPath();
                ctx.ellipse(tr.x1, tr.targetFeetY - 2, patchR + 4, (patchR + 4) * 0.35, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = rgbaStr(accentRgb, tr.alpha * 0.34);
                ctx.strokeStyle = rgbaStr(pal.mid, tr.alpha * 0.88);
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.ellipse(tr.x1, tr.targetFeetY - 2, patchR, patchR * 0.34, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.restore();

                // Rising procedural elemental spikes / flame tongues / crystal pillars
                const rise = Math.sin(Math.min(1, erP * 1.35) * Math.PI * 0.5);
                const spikeCount = Math.max(5, Math.min(9, Math.round(5 * aScale)));
                ctx.globalAlpha = Math.max(0, Math.min(1, tr.alpha));
                for (let sIdx = 0; sIdx < spikeCount; sIdx++) {
                  const frac = spikeCount > 1 ? sIdx / (spikeCount - 1) - 0.5 : 0;
                  const sx = Math.round(tr.x1 + frac * patchR * 1.55);
                  const centerWeight = 1 - Math.abs(frac) * 1.1;
                  const spikeH = Math.round((36 + centerWeight * 46) * pScale * rise);
                  const spikeW = Math.round((9 + centerWeight * 7) * pScale);
                  const baseY = Math.round(tr.targetFeetY - 2 + Math.abs(frac) * 6);

                  ctx.fillStyle = rgbaStr(pal.ink, 0.88);
                  ctx.beginPath();
                  ctx.moveTo(sx - spikeW - 2, baseY);
                  ctx.lineTo(sx, baseY - spikeH - 3);
                  ctx.lineTo(sx + spikeW + 2, baseY);
                  ctx.closePath();
                  ctx.fill();

                  ctx.fillStyle = rgbaStr(accentRgb, 0.94);
                  ctx.beginPath();
                  ctx.moveTo(sx - spikeW, baseY);
                  ctx.lineTo(sx, baseY - spikeH);
                  ctx.lineTo(sx + spikeW, baseY);
                  ctx.closePath();
                  ctx.fill();

                  ctx.fillStyle = rgbaStr(pal.core, 0.92);
                  ctx.beginPath();
                  ctx.moveTo(sx - Math.max(2, Math.round(spikeW * 0.4)), baseY - 2);
                  ctx.lineTo(sx, baseY - Math.round(spikeH * 0.84));
                  ctx.lineTo(sx + Math.max(2, Math.round(spikeW * 0.4)), baseY - 2);
                  ctx.closePath();
                  ctx.fill();
                }

                tr.trailAccum += dt;
                if (tr.trailAccum >= 0.055 && erP < 0.78) {
                  tr.trailAccum = 0;
                  spawnParticles(Math.max(2, Math.round(2.5 * pScale)), () => ({
                    x: tr.x1 + randRange(-patchR * 0.65, patchR * 0.65),
                    y: tr.targetFeetY - randRange(4, 22),
                    vx: randRange(-40, 40),
                    vy: -randRange(70, 155) * pScale,
                    ax: 0,
                    ay: 245,
                    drag: 0.94,
                    size: randRange(2.6, 4.8),
                    endSize: 0.6,
                    life: 0,
                    maxLife: randRange(0.24, 0.42),
                    color: Math.random() < 0.3 && tr.statusPayload.length > 0 ? statusAccentRgb : accentRgb,
                    coreColor: pal.core,
                    alpha: 0.94,
                    additive: true,
                    kind: pal.particleKind,
                    angle: randRange(0, Math.PI * 2),
                    vAngle: randRange(-6, 6),
                    seed: Math.random() * 10,
                  }));
                }
              }
            } else {
              // ward_nova: procedural faceted crystal barrier ward OR telegraphed expanding elemental nova
              const isNova = tr.vfxVariant === 'nova';
              const cx = isNova ? (tr.casterFaction === 'player' ? tr.x1 : tr.x0) : tr.x0;
              const cy = isNova ? (tr.casterFaction === 'player' ? tr.y1 : tr.y0) : tr.y0;
              tr.alpha = p < 0.16 ? p / 0.16 : Math.pow(1 - (p - 0.16) / 0.84, 0.78);

              if (isNova) {
                const teleP = tr.telegraphRatio;
                if (p < teleP) {
                  const tN = p / Math.max(0.01, teleP);
                  const gatherR = lerp(42 * aScale, 12, tN);
                  ctx.globalAlpha = 0.75 * tN;
                  ctx.strokeStyle = rgbaStr(pal.mid, 0.92);
                  ctx.lineWidth = 2.4;
                  ctx.beginPath();
                  ctx.arc(Math.round(cx), Math.round(cy), gatherR, 0, Math.PI * 2);
                  ctx.stroke();
                } else {
                  const nP = Math.max(0, Math.min(1, (p - teleP) / Math.max(0.05, 1 - teleP)));
                  if (!tr.impactBurstDone) {
                    tr.impactBurstDone = true;
                    triggerProceduralReactionBurst(tr, cx, cy);
                    ringsRef.current.push({
                      x: cx,
                      y: cy,
                      r0: 14,
                      r1: Math.round(84 * aScale * pScale),
                      life: 0,
                      maxLife: 0.38,
                      color: accentRgb,
                      coreColor: pal.core,
                      lineWidth: 3.2,
                      perspectiveY: 0.88,
                    });
                  }
                  const novaR = lerp(16, 78 * aScale * Math.min(1.4, pScale), Math.pow(nP, 0.75));
                  ctx.translate(Math.round(cx), Math.round(cy));
                  ctx.globalAlpha = Math.max(0, Math.min(1, tr.alpha));
                  // Outer dark-ink rim + double elemental ring + radial spikes
                  ctx.strokeStyle = rgbaStr(pal.ink, 0.82);
                  ctx.lineWidth = 7;
                  ctx.beginPath();
                  ctx.arc(0, 0, novaR, 0, Math.PI * 2);
                  ctx.stroke();
                  ctx.strokeStyle = rgbaStr(accentRgb, 0.96);
                  ctx.lineWidth = 3.8;
                  ctx.stroke();
                  ctx.strokeStyle = rgbaStr(pal.core, 0.92);
                  ctx.lineWidth = 1.8;
                  ctx.beginPath();
                  ctx.arc(0, 0, novaR * 0.78, 0, Math.PI * 2);
                  ctx.stroke();
                  for (let k = 0; k < 8; k++) {
                    const a = (k / 8) * Math.PI * 2 + nP * 0.6;
                    ctx.strokeStyle = rgbaStr(pal.mid, 0.9);
                    ctx.lineWidth = 2.4;
                    ctx.beginPath();
                    ctx.moveTo(Math.cos(a) * novaR * 0.72, Math.sin(a) * novaR * 0.72);
                    ctx.lineTo(Math.cos(a) * (novaR + 10), Math.sin(a) * (novaR + 10));
                    ctx.stroke();
                  }
                }
              } else {
                // Spherical translucent protective Ward Bubble with glossy sheen & orbiting droplets
                const wardR = Math.round(46 * aScale * (0.9 + Math.sin(p * Math.PI) * 0.14));
                const bobY = Math.round(Math.sin(tr.elapsedTime * 6.2) * 2.5);
                const bubbleColor = parseHexRgb('#38BDF8');
                ctx.translate(Math.round(cx), Math.round(cy + bobY));
                ctx.globalAlpha = Math.max(0, Math.min(1, tr.alpha));

                const bGrad = ctx.createRadialGradient(
                  -wardR * 0.28,
                  -wardR * 0.28,
                  wardR * 0.08,
                  0,
                  0,
                  wardR
                );
                bGrad.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
                bGrad.addColorStop(0.45, rgbaStr(bubbleColor, 0.14));
                bGrad.addColorStop(0.84, rgbaStr(bubbleColor, 0.34));
                bGrad.addColorStop(1, rgbaStr(bubbleColor, 0.62));

                ctx.fillStyle = bGrad;
                ctx.beginPath();
                ctx.arc(0, 0, wardR, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = rgbaStr(bubbleColor, 0.92);
                ctx.lineWidth = 2.6;
                ctx.stroke();

                ctx.strokeStyle = 'rgba(224, 242, 254, 0.56)';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(0, 0, wardR * 0.92, 0, Math.PI * 2);
                ctx.stroke();

                ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
                ctx.lineWidth = 2.6;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.arc(0, 0, wardR * 0.74, Math.PI * 1.12, Math.PI * 1.48);
                ctx.stroke();

                // Orbiting tiny luminous bubble motes
                for (let r = 0; r < 3; r++) {
                  const a = tr.elapsedTime * 3.1 + (r * Math.PI * 2) / 3;
                  const rx = Math.cos(a) * (wardR + 5);
                  const ry = Math.sin(a) * (wardR + 5);
                  ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
                  ctx.beginPath();
                  ctx.arc(rx, ry, 2.4, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            }

            ctx.restore();
          }
          if (spawnedImpacts.length > 0) {
            nextTravel.push(...spawnedImpacts);
          }
          travelSpritesRef.current = nextTravel;

          // 11B. Persistent Ambient Ward Bubble around Hero / Enemy whenever Ward is active
          if (activeEffects) {
            const drawAmbientWardBubble = (anchor: AnchorBox, phaseShift: number) => {
              const r = Math.max(44, Math.max(anchor.w, anchor.h) * 0.58);
              const pulse = 0.5 + 0.5 * Math.sin(now * 0.0042 + phaseShift);
              const bobY = Math.sin(now * 0.0034 + phaseShift) * 1.8;
              ctx.save();
              ctx.globalCompositeOperation = 'lighter';
              ctx.translate(anchor.cx, anchor.cy + bobY);

              const g = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.08, 0, 0, r);
              g.addColorStop(0, `rgba(255, 255, 255, ${(0.08 + pulse * 0.04).toFixed(3)})`);
              g.addColorStop(0.55, `rgba(56, 189, 248, ${(0.07 + pulse * 0.03).toFixed(3)})`);
              g.addColorStop(0.86, `rgba(14, 165, 233, ${(0.18 + pulse * 0.08).toFixed(3)})`);
              g.addColorStop(1, `rgba(125, 211, 252, ${(0.42 + pulse * 0.14).toFixed(3)})`);

              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(0, 0, r, 0, Math.PI * 2);
              ctx.fill();

              ctx.strokeStyle = `rgba(56, 189, 248, ${(0.52 + pulse * 0.18).toFixed(3)})`;
              ctx.lineWidth = 2;
              ctx.stroke();

              ctx.strokeStyle = `rgba(255, 255, 255, ${(0.48 + pulse * 0.18).toFixed(3)})`;
              ctx.lineWidth = 2.2;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.arc(0, 0, r * 0.76, Math.PI * 1.12, Math.PI * 1.46);
              ctx.stroke();

              ctx.restore();
            };

            if (
              heroAliveRef.current &&
              (heroAuraFlagsRef.current.hasWard ||
                heroStatusRef.current.some((s) => s.id === 'shielded'))
            ) {
              drawAmbientWardBubble(getAnchor('hero'), 0);
            }
            if (
              enemyAliveRef.current &&
              !enemyBastionRef.current &&
              (enemyAuraFlagsRef.current.hasWard ||
                enemyStatusRef.current.some((s) => s.id === 'shielded'))
            ) {
              drawAmbientWardBubble(getAnchor('enemy'), 1.8);
            }
          }

          // 12. Yule Goliath Procedural Rime-Plate Bastion & Shatter-and-Reform Glowing Coal-Core Overlays
          if (enemyAliveRef.current && (enemyBastionRef.current || enemyCoreCollapsedRef.current)) {
            const enemyAnchor = getAnchor('enemy');
            const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
            ctx.save();
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            if (enemyBastionRef.current) {
              // Procedural interlocking octagonal glacial ice-plate shield (zero sprite-sheet binding)
              const bobY = Math.round(Math.sin(now * 0.0045) * 3);
              const wardR = Math.round(Math.max(enemyAnchor.w, enemyAnchor.h) * (0.56 + pulse * 0.04));
              const cx = Math.round(enemyAnchor.cx);
              const cy = Math.round(enemyAnchor.cy + bobY);
              ctx.globalAlpha = 0.62 + pulse * 0.24;
              ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
              ctx.strokeStyle = 'rgba(8, 47, 73, 0.88)';
              ctx.lineWidth = 5;
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
                const px = cx + Math.cos(a) * wardR;
                const py = cy + Math.sin(a) * wardR;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
              }
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.strokeStyle = `rgba(125, 211, 252, ${0.72 + pulse * 0.26})`;
              ctx.lineWidth = 2.4;
              ctx.stroke();
              // Orbiting crystalline frost facets
              for (let f = 0; f < 4; f++) {
                const a = now * 0.0022 + (f * Math.PI) / 2;
                const fx = Math.round(cx + Math.cos(a) * (wardR + 3));
                const fy = Math.round(cy + Math.sin(a) * (wardR + 3));
                ctx.fillStyle = 'rgba(224, 242, 254, 0.95)';
                ctx.fillRect(fx - 3, fy - 3, 6, 6);
              }
            }
            if (enemyCoreCollapsedRef.current) {
              // Glowing orange coal-ember core pulsing inside the shattered snow-boulder pile
              const coreR = Math.max(16, enemyAnchor.w * 0.24) * (0.9 + pulse * 0.26);
              const grad = ctx.createRadialGradient(
                enemyAnchor.cx,
                enemyAnchor.cy + enemyAnchor.h * 0.08,
                2,
                enemyAnchor.cx,
                enemyAnchor.cy + enemyAnchor.h * 0.08,
                coreR * 1.65
              );
              grad.addColorStop(0, `rgba(254, 240, 138, ${0.95})`);
              grad.addColorStop(0.45, `rgba(249, 115, 22, ${0.72 + pulse * 0.2})`);
              grad.addColorStop(1, 'rgba(234, 88, 12, 0)');
              ctx.globalCompositeOperation = 'lighter';
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(enemyAnchor.cx, enemyAnchor.cy + enemyAnchor.h * 0.08, coreR * 1.65, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }
          // Overhead status boxes above hero & enemy heads are intentionally omitted;
          // status mechanics remain active via emitAmbientStatuses wisps and HUD StatusEffectBadgeBar.
        }

        rafId = window.requestAnimationFrame(step);
      };

      rafId = window.requestAnimationFrame(step);
      return () => {
        window.cancelAnimationFrame(rafId);
        ro?.disconnect();
        window.removeEventListener('resize', resize);
      };
    }, [stageRef, heroBoxRef, enemyBoxRef, heroPetBoxRef, enemyPetBoxRef, heroSummonsBoxRef, enemySummonsBoxRef]);

    return (
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-[24]"
      />
    );
  }
);
