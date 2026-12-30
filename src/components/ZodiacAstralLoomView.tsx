import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Lock,
  Maximize2,
  Minimize2,
  RotateCcw,
  Scan,
  Sparkles,
  ZoomIn,
  ZoomOut,
  X,
} from '@/src/components/LucideIcons';
import type { AstralLoomDomainId, HeroBuildState } from '../types/game';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import {
  ALL_LOOM_NODES,
  HOROSCOPE_BY_ID,
  HOROSCOPE_EFFECT_BY_ID,
  LOOM_CONSTELLATION_BY_SIGN,
  LOOM_CONSTELLATIONS,
  LOOM_CONVERGENCE_SYNERGIES,
  LOOM_DOMAIN_BY_ID,
  LOOM_EDGES,
  LOOM_HORIZON_Y,
  LOOM_MAX_HOROSCOPE_SLOTS,
  LOOM_NODE_BY_ID,
  LOOM_NODES_BY_EXCLUSIVE_GROUP,
  LOOM_SKY_DOMAINS,
  LOOM_VIEWBOX_HEIGHT,
  LOOM_VIEWBOX_WIDTH,
  TOTAL_LOOM_MAJOR_STARS,
  TOTAL_LOOM_MINOR_STARS,
  canRefundLoomNode,
  canUnlockLoomNode,
  computeAstralLoomBonuses,
  formatLoomNodeSplitBonuses,
  getClassOriginDomain,
  getClassOriginNodeId,
  getLoomNodePointCost,
  getLoomUnlockRequirementsText,
  migrateAndSanitizeAstralLoomState,
  type AstralLoomNodeDef,
} from '../data/zodiacAstralLoomData';
import {
  HOROSCOPE_CODEX_ENTRIES,
  type HoroscopeBonusCategory,
} from '../data/horoscopeCodexData';

interface ZodiacAstralLoomViewProps {
  hero: HeroBuildState;
  isModal?: boolean;
  returnLabel?: string;
  onClose?: () => void;
  onBackToMenu?: () => void;
  onToggleLoomNode?: (nodeId: string) => void;
  onSocketHoroscope?: (slotIndex: number, horoscopeId: string | null) => void;
  onResetAstralLoom?: () => void;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

// Deterministic background starfield so the night sky stays stable across renders
interface BgStar {
  id: number;
  x: number;
  y: number;
  r: number;
  opacity: number;
  twinkleClass: string;
}

const scaleX = (x: number) => Math.round((x * LOOM_VIEWBOX_WIDTH) / 1800);
const scaleY = (y: number) => Math.round((y * LOOM_VIEWBOX_HEIGHT) / 900);

const BACKGROUND_STARS: BgStar[] = (() => {
  const stars: BgStar[] = [];
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 210; i++) {
    const x = Math.round(rand() * (LOOM_VIEWBOX_WIDTH + 200) - 100);
    const y = Math.round(rand() * (LOOM_HORIZON_Y - 24) + 12);
    const r = rand() > 0.86 ? 2.2 : rand() > 0.55 ? 1.45 : 0.95;
    const opacity = 0.22 + rand() * 0.62;
    const twinkleClass =
      i % 5 === 0
        ? 'loom-twinkle-a'
        : i % 5 === 2
          ? 'loom-twinkle-b'
          : '';
    stars.push({ id: i, x, y, r, opacity, twinkleClass });
  }
  return stars;
})();

// Deterministic pixel-art pine tree clusters along the Pangaea horizon ridge
interface PixelPine {
  x: number;
  baseY: number;
  h: number;
  fill: string;
}

const HORIZON_PINES: PixelPine[] = [
  // West Physical hills
  { x: 38, baseY: 790, h: 36, fill: '#0b1024' },
  { x: 64, baseY: 786, h: 44, fill: '#080c1c' },
  { x: 96, baseY: 782, h: 32, fill: '#0b1024' },
  { x: 148, baseY: 778, h: 40, fill: '#080c1c' },
  { x: 174, baseY: 780, h: 28, fill: '#0b1024' },
  { x: 428, baseY: 782, h: 38, fill: '#080c1c' },
  { x: 458, baseY: 788, h: 46, fill: '#060916' },
  { x: 492, baseY: 792, h: 34, fill: '#0b1024' },
  { x: 562, baseY: 796, h: 32, fill: '#080c1c' },
  { x: 590, baseY: 792, h: 42, fill: '#060916' },
  // Central Magic observatory ridge flanks
  { x: 716, baseY: 784, h: 36, fill: '#0b1024' },
  { x: 744, baseY: 780, h: 48, fill: '#070b19' },
  { x: 774, baseY: 778, h: 30, fill: '#0b1024' },
  { x: 1028, baseY: 778, h: 34, fill: '#0b1024' },
  { x: 1054, baseY: 782, h: 46, fill: '#070b19' },
  { x: 1086, baseY: 788, h: 36, fill: '#0b1024' },
  { x: 1188, baseY: 794, h: 38, fill: '#080c1c' },
  { x: 1218, baseY: 790, h: 30, fill: '#0b1024' },
  // East Summon woodland ridge
  { x: 1332, baseY: 784, h: 42, fill: '#080c1c' },
  { x: 1362, baseY: 780, h: 34, fill: '#0b1024' },
  { x: 1622, baseY: 780, h: 40, fill: '#080c1c' },
  { x: 1650, baseY: 784, h: 50, fill: '#060916' },
  { x: 1682, baseY: 788, h: 36, fill: '#0b1024' },
  { x: 1732, baseY: 792, h: 42, fill: '#080c1c' },
  { x: 1764, baseY: 796, h: 34, fill: '#060916' },
].map((p) => ({
  x: scaleX(p.x),
  baseY: scaleY(p.baseY),
  h: scaleY(p.h),
  fill: p.fill,
}));

// Stepped pixel-art hill polygons for the Pangaea skyline (crisp pixel edges)
function buildSteppedRidgePath(
  samples: Array<[number, number]>,
  bottomY: number
): string {
  if (samples.length === 0) return '';
  const parts: string[] = [`M ${samples[0][0]} ${bottomY}`, `L ${samples[0][0]} ${samples[0][1]}`];
  for (let i = 1; i < samples.length; i++) {
    const [x, y] = samples[i];
    // Horizontal then vertical step for crisp pixel-art ridge aesthetic
    parts.push(`L ${x} ${samples[i - 1][1]}`, `L ${x} ${y}`);
  }
  parts.push(`L ${samples[samples.length - 1][0]} ${bottomY} Z`);
  return parts.join(' ');
}

const BACK_RIDGE_PATH = buildSteppedRidgePath(
  (
    [
      [-120, 792],
      [0, 780],
      [90, 768],
      [180, 756],
      [260, 744],
      [340, 748],
      [440, 764],
      [540, 778],
      [660, 770],
      [760, 754],
      [850, 742],
      [950, 742],
      [1040, 756],
      [1140, 774],
      [1260, 778],
      [1360, 760],
      [1460, 744],
      [1550, 746],
      [1640, 762],
      [1740, 776],
      [1920, 786],
    ] as Array<[number, number]>
  ).map(([x, y]) => [scaleX(x), scaleY(y)]),
  LOOM_VIEWBOX_HEIGHT + 60
);

const MID_RIDGE_PATH = buildSteppedRidgePath(
  (
    [
      [-120, 816],
      [20, 804],
      [120, 792],
      [220, 776],
      [290, 768],
      [350, 772],
      [430, 788],
      [550, 804],
      [680, 796],
      [790, 776],
      [870, 764],
      [940, 766],
      [1020, 780],
      [1130, 798],
      [1250, 804],
      [1370, 784],
      [1470, 768],
      [1540, 770],
      [1630, 786],
      [1740, 802],
      [1920, 814],
    ] as Array<[number, number]>
  ).map(([x, y]) => [scaleX(x), scaleY(y)]),
  LOOM_VIEWBOX_HEIGHT + 60
);

const FOREGROUND_EARTH_PATH = buildSteppedRidgePath(
  (
    [
      [-120, 842],
      [60, 830],
      [200, 818],
      [320, 812],
      [460, 824],
      [640, 832],
      [820, 816],
      [960, 814],
      [1120, 826],
      [1320, 830],
      [1480, 814],
      [1620, 822],
      [1780, 834],
      [1920, 842],
    ] as Array<[number, number]>
  ).map(([x, y]) => [scaleX(x), scaleY(y)]),
  LOOM_VIEWBOX_HEIGHT + 60
);

function buildOctagonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI / 4) * i + Math.PI / 8;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

function buildFourPointStar(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI / 4) * i - Math.PI / 2;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

function buildCompassStar(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 16; i++) {
    const isCardinal = i % 4 === 0;
    const isInter = i % 2 === 0 && !isCardinal;
    const r = isCardinal ? outerR : isInter ? outerR * 0.66 : innerR;
    const angle = (Math.PI / 8) * i - Math.PI / 2;
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

const HOROSCOPE_CAT_META: Record<
  HoroscopeBonusCategory,
  { label: string; colorClass: string; hex: string }
> = {
  stats: { label: 'Stats', colorClass: 'text-amber-300', hex: '#F59E0B' },
  luck: { label: 'Luck', colorClass: 'text-emerald-300', hex: '#34D399' },
  exp: { label: 'EXP', colorClass: 'text-sky-300', hex: '#38BDF8' },
};

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function ZodiacAstralLoomView({
  hero,
  isModal = false,
  returnLabel = 'Return',
  onClose,
  onBackToMenu,
  onToggleLoomNode,
  onSocketHoroscope,
  onResetAstralLoom,
  onOpenEncyclopaedia,
}: ZodiacAstralLoomViewProps) {
  const loomState = useMemo(() => migrateAndSanitizeAstralLoomState(hero), [hero]);
  const bonuses = useMemo(() => computeAstralLoomBonuses(hero), [hero]);
  const homeDomainId = useMemo(() => getClassOriginDomain(hero.archetype), [hero.archetype]);
  const homeOriginId = useMemo(() => getClassOriginNodeId(hero.archetype), [hero.archetype]);
  const homeDomain = LOOM_DOMAIN_BY_ID[homeDomainId];

  const unlockedSet = useMemo(() => new Set(loomState.unlockedNodeIds), [loomState.unlockedNodeIds]);
  const completedSignSet = useMemo(() => new Set(bonuses.completedSignIds), [bonuses.completedSignIds]);

  const [selectedNodeId, setSelectedNodeId] = useState<string>(() => {
    const initial = loomState.focusedNodeId;
    return initial && initial in LOOM_NODE_BY_ID ? initial : homeOriginId;
  });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [touchTooltipNodeId, setTouchTooltipNodeId] = useState<string | null>(null);
  const [isMapFullScreen, setIsMapFullScreen] = useState(false);
  const [dockTab, setDockTab] = useState<'inspector' | 'horoscopes'>('inspector');
  const [activeSocketIndex, setActiveSocketIndex] = useState<number | null>(null);
  const [horoscopeFilter, setHoroscopeFilter] = useState<'all' | HoroscopeBonusCategory>('all');
  const [confirmReset, setConfirmReset] = useState(false);

  // Viewport measurement for aspect-locked SVG viewBox (zero stretching on portrait mobile!)
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 900, h: 520 });

  // Camera state in SVG world coordinates (center point + zoom level)
  // zoom = 1 shows full panorama height (900 units); higher zoom zooms in smoothly.
  const [camera, setCamera] = useState<{ cx: number; cy: number; zoom: number }>(() => ({
    cx: homeDomain.centerX,
    cy: scaleY(470),
    zoom: 1.28,
  }));

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Re-center gently if class changes and selected node was an old origin
  useEffect(() => {
    if (!LOOM_NODE_BY_ID[selectedNodeId]) {
      setSelectedNodeId(homeOriginId);
    }
  }, [homeOriginId, selectedNodeId]);

  // Calculate aspect-locked viewBox so 1 SVG unit in X === 1 SVG unit in Y always!
  const aspect = Math.max(0.45, Math.min(3.2, stageSize.w / Math.max(1, stageSize.h)));
  const minZoom = aspect >= 1.6 ? 0.96 : 0.72;
  const maxZoom = 2.65;
  const effectiveZoom = clamp(camera.zoom, minZoom, maxZoom);

  // Base vertical span at zoom = 1 is LOOM_VIEWBOX_HEIGHT (1200), scaled cleanly by aspect on portrait
  const baseSpanH = aspect < 1 ? LOOM_VIEWBOX_HEIGHT * 0.92 : LOOM_VIEWBOX_HEIGHT;
  const vbH = baseSpanH / effectiveZoom;
  const vbW = vbH * aspect;

  // Clamp camera center so the player can always reach every edge of the 2400x1200 sky
  const clampedCx = clamp(camera.cx, 160, LOOM_VIEWBOX_WIDTH - 160);
  const clampedCy = clamp(camera.cy, 150, LOOM_VIEWBOX_HEIGHT - 120);
  const vbX = clampedCx - vbW / 2;
  const vbY = clampedCy - vbH / 2;

  // Discrete Escape key handler: exit Full-Screen Map first, then pop-out modal
  useEffect(() => {
    const exitHandler = onBackToMenu ?? onClose;
    if (!isMapFullScreen && (!isModal || !exitHandler)) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (isMapFullScreen) {
          setIsMapFullScreen(false);
        } else {
          exitHandler?.();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isMapFullScreen, isModal, onBackToMenu, onClose]);

  // Pointer pan + two-finger pinch zoom handling
  // IMPORTANT: Never call setPointerCapture on pointerdown! Capturing immediately retargets
  // pointerup/click away from SVG <g> star nodes and makes stars unclickable on desktop & mobile.
  // Only capture once the pointer moves past the drag threshold (8px) or a 2-finger pinch begins.
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const capturedPointerIdsRef = useRef<Set<number>>(new Set());
  const lastPointerTypeRef = useRef<string>('mouse');
  const dragStartRef = useRef<{
    x: number;
    y: number;
    cx: number;
    cy: number;
    moved: boolean;
    pressedNodeId: string | null;
  } | null>(null);
  const pinchStartRef = useRef<{
    dist: number;
    zoom: number;
    cx: number;
    cy: number;
  } | null>(null);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if ((e.target as Element | null)?.closest('button')) return;
      lastPointerTypeRef.current = e.pointerType || 'mouse';
      const nodeEl = (e.target as Element | null)?.closest('[data-loom-node]');
      const pressedNodeId = nodeEl?.getAttribute('data-loom-node') ?? null;

      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 1) {
        dragStartRef.current = {
          x: e.clientX,
          y: e.clientY,
          cx: clampedCx,
          cy: clampedCy,
          moved: false,
          pressedNodeId,
        };
        pinchStartRef.current = null;
      } else if (pointersRef.current.size === 2) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
          capturedPointerIdsRef.current.add(e.pointerId);
        } catch {
          // Ignore capture errors on synthetic/unsupported pointers
        }
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartRef.current = {
          dist: Math.max(10, dist),
          zoom: effectiveZoom,
          cx: clampedCx,
          cy: clampedCy,
        };
        dragStartRef.current = null;
      }
    },
    [clampedCx, clampedCy, effectiveZoom]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!pointersRef.current.has(e.pointerId)) return;
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 2 && pinchStartRef.current) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const ratio = dist / pinchStartRef.current.dist;
        const nextZoom = clamp(pinchStartRef.current.zoom * ratio, minZoom, maxZoom);
        setCamera((prev) => ({ ...prev, zoom: nextZoom }));
        return;
      }

      if (pointersRef.current.size === 1 && dragStartRef.current) {
        const dxPx = e.clientX - dragStartRef.current.x;
        const dyPx = e.clientY - dragStartRef.current.y;
        const distPx = Math.hypot(dxPx, dyPx);
        if (!dragStartRef.current.moved) {
          if (distPx <= 8) return;
          dragStartRef.current.moved = true;
          setTouchTooltipNodeId(null);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
            capturedPointerIdsRef.current.add(e.pointerId);
          } catch {
            // Ignore capture errors
          }
        }
        const unitsPerPxX = vbW / Math.max(1, stageSize.w);
        const unitsPerPxY = vbH / Math.max(1, stageSize.h);
        const nextCx = clamp(
          dragStartRef.current.cx - dxPx * unitsPerPxX,
          160,
          LOOM_VIEWBOX_WIDTH - 160
        );
        const nextCy = clamp(
          dragStartRef.current.cy - dyPx * unitsPerPxY,
          150,
          LOOM_VIEWBOX_HEIGHT - 120
        );
        setCamera((prev) => ({ ...prev, cx: nextCx, cy: nextCy }));
      }
    },
    [maxZoom, minZoom, stageSize.h, stageSize.w, vbH, vbW]
  );

  const handlePointerUpOrCancel = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (capturedPointerIdsRef.current.has(e.pointerId)) {
      capturedPointerIdsRef.current.delete(e.pointerId);
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      // Delay clearing dragStartRef until after click events finish resolving
      window.setTimeout(() => {
        dragStartRef.current = null;
      }, 0);
    }
  }, []);

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLDivElement>) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      setCamera((prev) => ({
        ...prev,
        zoom: clamp(prev.zoom * factor, minZoom, maxZoom),
      }));
    },
    [maxZoom, minZoom]
  );

  const focusDomain = useCallback(
    (domainId: AstralLoomDomainId) => {
      const dom = LOOM_DOMAIN_BY_ID[domainId];
      setCamera({
        cx: dom.centerX,
        cy: scaleY(455),
        zoom: aspect < 1 ? 1.15 : 1.25,
      });
    },
    [aspect]
  );

  const focusNode = useCallback((node: AstralLoomNodeDef) => {
    setSelectedNodeId(node.id);
    setDockTab('inspector');
    setCamera((prev) => ({
      cx: clamp(node.x, 160, LOOM_VIEWBOX_WIDTH - 160),
      cy: clamp(node.y, 150, LOOM_VIEWBOX_HEIGHT - 120),
      zoom: Math.max(prev.zoom, 1.32),
    }));
  }, []);

  const handleSelectNode = useCallback(
    (node: AstralLoomNodeDef, fromTouch = false) => {
      if (dragStartRef.current?.moved) return;
      // If tapping the already-selected star and it is reachable + affordable, attune it directly!
      if (node.id === selectedNodeId && !unlockedSet.has(node.id)) {
        const check = canUnlockLoomNode(hero, node.id);
        if (check.ok) {
          onToggleLoomNode?.(node.id);
          return;
        }
      }
      setSelectedNodeId(node.id);
      if (fromTouch) {
        setTouchTooltipNodeId((prev) => (prev === node.id ? null : node.id));
      }
      setDockTab('inspector');
    },
    [hero, onToggleLoomNode, selectedNodeId, unlockedSet]
  );

  const selectedNode: AstralLoomNodeDef =
    LOOM_NODE_BY_ID[selectedNodeId] ?? LOOM_NODE_BY_ID[homeOriginId] ?? ALL_LOOM_NODES[0];
  const selectedIsUnlocked = unlockedSet.has(selectedNode.id);
  const selectedUnlockCheck = useMemo(
    () => canUnlockLoomNode(hero, selectedNode.id),
    [hero, selectedNode.id]
  );
  const selectedRefundCheck = useMemo(
    () => canRefundLoomNode(loomState, selectedNode.id, hero.archetype),
    [loomState, selectedNode.id, hero.archetype]
  );
  const selectedCost = getLoomNodePointCost(selectedNode.id, hero.archetype);
  const selectedConstellation = selectedNode.signId
    ? LOOM_CONSTELLATION_BY_SIGN[selectedNode.signId]
    : null;
  const selectedConstellationProgress = selectedConstellation
    ? selectedConstellation.starNodeIds.filter((id) => unlockedSet.has(id)).length
    : 0;
  const selectedDomain = LOOM_DOMAIN_BY_ID[selectedNode.domainId];
  const selectedSplitBonuses = useMemo(
    () => formatLoomNodeSplitBonuses(selectedNode),
    [selectedNode]
  );
  const selectedRequirementText = useMemo(
    () => getLoomUnlockRequirementsText(selectedNode.id, unlockedSet),
    [selectedNode.id, unlockedSet]
  );

  // Reachable node IDs for clear availability rings & quick-attune list
  const reachableSet = useMemo(() => {
    const out = new Set<string>();
    for (const [a, b] of LOOM_EDGES) {
      if (unlockedSet.has(a) && !unlockedSet.has(b)) out.add(b);
      else if (unlockedSet.has(b) && !unlockedSet.has(a)) out.add(a);
    }
    return out;
  }, [unlockedSet]);

  // Track fork nodes locked out because their mutually exclusive sibling is already attuned
  const blockedForkSet = useMemo(() => {
    const out = new Set<string>();
    for (const siblings of Object.values(LOOM_NODES_BY_EXCLUSIVE_GROUP)) {
      const chosen = siblings.find((s) => unlockedSet.has(s.id));
      if (chosen) {
        for (const s of siblings) {
          if (s.id !== chosen.id) out.add(s.id);
        }
      }
    }
    return out;
  }, [unlockedSet]);

  // All nodes currently reachable AND affordable with available Astral Points
  const availableNodes = useMemo(() => {
    const out: AstralLoomNodeDef[] = [];
    for (const id of reachableSet) {
      if (blockedForkSet.has(id)) continue;
      const node = LOOM_NODE_BY_ID[id];
      if (!node) continue;
      const cost = getLoomNodePointCost(id, hero.archetype);
      if (bonuses.availablePoints >= cost) {
        out.push(node);
      }
    }
    // Sort: constellation stars in hero's home domain first, then other stars, then cross-origin bridges
    out.sort((a, b) => {
      const aHome = a.domainId === homeDomainId ? 0 : 1;
      const bHome = b.domainId === homeDomainId ? 0 : 1;
      if (aHome !== bHome) return aHome - bHome;
      const aOrigin = a.kind === 'origin' ? 1 : 0;
      const bOrigin = b.kind === 'origin' ? 1 : 0;
      if (aOrigin !== bOrigin) return aOrigin - bOrigin;
      return a.name.localeCompare(b.name);
    });
    return out;
  }, [blockedForkSet, bonuses.availablePoints, hero.archetype, homeDomainId, reachableSet]);

  const availableNodeIdSet = useMemo(
    () => new Set(availableNodes.map((n) => n.id)),
    [availableNodes]
  );

  // Precompute constellation edge membership for golden completion glow
  const completedEdgeKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const c of LOOM_CONSTELLATIONS) {
      if (!completedSignSet.has(c.signId)) continue;
      for (const [a, b] of c.edges) {
        keys.add(`${a}__${b}`);
        keys.add(`${b}__${a}`);
      }
    }
    return keys;
  }, [completedSignSet]);

  const convergenceBridgeLines = useMemo(() => {
    return LOOM_CONVERGENCE_SYNERGIES.map((conv) => {
      const cA = LOOM_CONSTELLATION_BY_SIGN[conv.signs[0]];
      const cB = LOOM_CONSTELLATION_BY_SIGN[conv.signs[1]];
      const kA = cA ? LOOM_NODE_BY_ID[cA.keystoneNodeId] : undefined;
      const kB = cB ? LOOM_NODE_BY_ID[cB.keystoneNodeId] : undefined;
      const active =
        completedSignSet.has(conv.signs[0]) && completedSignSet.has(conv.signs[1]);
      return kA && kB ? { conv, kA, kB, active } : null;
    }).filter((item): item is NonNullable<typeof item> => Boolean(item));
  }, [completedSignSet]);

  // Horoscope picker helpers
  const socketedSet = useMemo(
    () => new Set(loomState.socketedHoroscopeIds.filter((id): id is string => Boolean(id))),
    [loomState.socketedHoroscopeIds]
  );
  const ownedHoroscopes = useMemo(
    () =>
      loomState.ownedHoroscopeIds
        .map((id) => HOROSCOPE_BY_ID[id])
        .filter((h): h is NonNullable<typeof h> => Boolean(h))
        .filter((h) => horoscopeFilter === 'all' || h.category === horoscopeFilter),
    [loomState.ownedHoroscopeIds, horoscopeFilter]
  );

  const filledHoroscopeCount = loomState.socketedHoroscopeIds.filter(Boolean).length;
  const unlockedSlotCount = bonuses.unlockedHoroscopeSlotCount;

  // Format concise effect list for a Horoscope card
  const formatHoroscopeShortEffects = (horoId: string): string => {
    const eff = HOROSCOPE_EFFECT_BY_ID[horoId];
    if (!eff) return HOROSCOPE_BY_ID[horoId]?.bonuses.join(' · ') ?? '';
    const parts: string[] = [];
    if (eff.flatHp) parts.push(`+${eff.flatHp} HP`);
    if (eff.flatAtk) parts.push(`+${eff.flatAtk} ATK`);
    if (eff.flatMag) parts.push(`+${eff.flatMag} MAG`);
    if (eff.flatDef) parts.push(`+${eff.flatDef} DEF`);
    if (eff.flatRes) parts.push(`+${eff.flatRes} RES`);
    if (eff.flatSpd) parts.push(`+${eff.flatSpd} SPD`);
    if (eff.flatWard) parts.push(`+${eff.flatWard} Ward`);
    if (eff.critAdd) parts.push(`+${eff.critAdd}% Crit`);
    if (eff.summonPowerPct) parts.push(`+${eff.summonPowerPct}% Summons`);
    if (eff.elementalPct) parts.push(`+${eff.elementalPct}% Elem`);
    if (eff.bleedTruePct) parts.push(`+${eff.bleedTruePct}% Bleed`);
    if (eff.parryBlockAdd) parts.push(`+${eff.parryBlockAdd}% Parry`);
    if (eff.lootLuckPct) parts.push(`+${eff.lootLuckPct}% Luck`);
    if (eff.goldFindPct) parts.push(`+${eff.goldFindPct}% Gold`);
    if (eff.soulYieldPct) parts.push(`+${eff.soulYieldPct}% Souls`);
    if (eff.eventCurrencyPct) parts.push(`+${eff.eventCurrencyPct}% Event`);
    if (eff.xpGainPct) parts.push(`+${eff.xpGainPct}% EXP`);
    return parts.join(' · ');
  };

  const tooltipNode = useMemo(() => {
    const activeId = hoveredNodeId ?? touchTooltipNodeId;
    return activeId ? LOOM_NODE_BY_ID[activeId] ?? null : null;
  }, [hoveredNodeId, touchTooltipNodeId]);

  const tooltipScreenPos = useMemo(() => {
    if (!tooltipNode || stageSize.w <= 0 || stageSize.h <= 0) return null;
    const nodePxX = ((tooltipNode.x - vbX) / Math.max(1, vbW)) * stageSize.w;
    const nodePxY = ((tooltipNode.y - vbY) / Math.max(1, vbH)) * stageSize.h;
    const cardW = Math.min(288, Math.max(220, stageSize.w - 24));
    const cardH = 216;
    const preferLeft = nodePxX > stageSize.w * 0.56;
    const rawLeft = preferLeft ? nodePxX - cardW - 18 : nodePxX + 18;
    const rawTop = nodePxY - cardH * 0.45;
    return {
      left: Math.round(clamp(rawLeft, 12, Math.max(12, stageSize.w - cardW - 12))),
      top: Math.round(clamp(rawTop, 56, Math.max(56, stageSize.h - cardH - 12))),
      width: cardW,
    };
  }, [stageSize.h, stageSize.w, tooltipNode, vbH, vbW, vbX, vbY]);

  const exitPopOutHandler = onBackToMenu ?? onClose;

  const loomContent = (
    <div
      className={`flex flex-col w-full min-h-0 bg-[#050814] text-slate-100 overflow-hidden ${
        isModal ? 'h-full' : 'h-full'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Subtle compositor-only star twinkle & major/available-node pulse keyframes */}
      <style>{`
        @keyframes loomTwinkleA {
          0%, 100% { opacity: 0.28; }
          50% { opacity: 0.88; }
        }
        @keyframes loomTwinkleB {
          0%, 100% { opacity: 0.72; }
          50% { opacity: 0.22; }
        }
        @keyframes loomAvailPulse {
          0%, 100% { opacity: 0.42; }
          50% { opacity: 0.98; }
        }
        @keyframes loomMajorPulse {
          0%, 100% { opacity: 0.26; transform: scale(0.96); }
          50% { opacity: 0.68; transform: scale(1.06); }
        }
        .loom-twinkle-a { animation: loomTwinkleA 4.6s ease-in-out infinite; }
        .loom-twinkle-b { animation: loomTwinkleB 6.2s ease-in-out infinite; }
        .loom-avail-pulse { animation: loomAvailPulse 2.1s ease-in-out infinite; }
        .loom-major-pulse { animation: loomMajorPulse 3.1s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
      `}</style>

      {/* Top Slim Observatory Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2 bg-[#080d1f] border-b border-slate-800/80">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          {isModal && exitPopOutHandler && (
            <button
              type="button"
              onClick={exitPopOutHandler}
              className="min-h-[38px] px-3 rounded-md border border-amber-400/45 bg-slate-900/90 hover:bg-slate-800 text-xs font-bold text-amber-100 flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
              title={`${returnLabel} (Esc)`}
            >
              <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
              <span>{returnLabel}</span>
            </button>
          )}
          {isModal && (
            <div className="flex items-center gap-1.5 mr-1 min-w-0">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <h2 className="text-xs sm:text-sm font-extrabold tracking-wide text-amber-100 truncate">
                <span className="hidden sm:inline">Zodiac Astral Loom</span>
                <span className="sm:hidden">Zodiac Loom</span>
              </h2>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] sm:text-xs font-medium text-slate-300 tabular-nums">
            <span
              className={
                bonuses.availablePoints > 0
                  ? 'text-emerald-300 font-extrabold'
                  : 'text-amber-300 font-bold'
              }
              title="Earn 1 Astral Point each time you reach a new Tier (Tier 1–10, 10 points total)."
            >
              {bonuses.availablePoints} Astral {bonuses.availablePoints === 1 ? 'Pt' : 'Pts'}
              <span className="hidden xl:inline font-normal text-slate-400">
                {' '}
                ({bonuses.spentPoints}/{bonuses.totalPoints})
              </span>
            </span>
            <span className="text-slate-600">·</span>
            <span>
              Minor{' '}
              <strong className="text-sky-200">
                {bonuses.unlockedMinorStarCount}/{TOTAL_LOOM_MINOR_STARS}
              </strong>
            </span>
            <span className="text-slate-600">·</span>
            <span>
              Major{' '}
              <strong className="text-amber-300">
                {bonuses.unlockedMajorStarCount}/{TOTAL_LOOM_MAJOR_STARS}
              </strong>
            </span>
            <span className="hidden sm:inline text-slate-600">·</span>
            <span className="hidden sm:inline">
              Signs <strong className="text-slate-100">{bonuses.completedSignIds.length}/12</strong>
            </span>
            <span className="hidden md:inline text-slate-600">·</span>
            <span className="hidden md:inline">
              Horoscopes{' '}
              <strong className="text-emerald-300">
                {filledHoroscopeCount}/{unlockedSlotCount}
              </strong>
            </span>
            {bonuses.utility.lootLuckPct > 0 && (
              <>
                <span className="hidden xl:inline text-slate-600">·</span>
                <span className="hidden xl:inline text-emerald-300">
                  +{bonuses.utility.lootLuckPct}% Luck
                </span>
              </>
            )}
            {bonuses.utility.xpGainPct > 0 && (
              <>
                <span className="hidden xl:inline text-slate-600">·</span>
                <span className="hidden xl:inline text-sky-300">
                  +{bonuses.utility.xpGainPct}% EXP
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => {
                if (bonuses.spentPoints > 0) setConfirmReset(true);
              }}
              disabled={bonuses.spentPoints === 0}
              className="min-h-[34px] px-2.5 rounded-md border border-slate-700/80 bg-slate-900/70 hover:bg-slate-800 disabled:opacity-40 text-[11px] font-semibold text-slate-300 flex items-center gap-1 transition-colors"
              title="Refund all spent Astral Points"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetAstralLoom?.();
                }}
                className="min-h-[34px] px-2.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold transition-colors"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[34px] px-2 rounded-md border border-slate-700 bg-slate-900 text-slate-300 text-[11px]"
              >
                Cancel
              </button>
            </div>
          )}

          {onOpenEncyclopaedia && (
            <button
              type="button"
              onClick={() =>
                onOpenEncyclopaedia({
                  tab: 'constellation',
                  articleId: 'zodiac_astral_loom',
                  returnTo: { label: 'Return to Zodiac Loom', playerTab: 'astral_web' },
                })
              }
              className="min-h-[34px] px-2.5 rounded-md border border-slate-700/80 bg-slate-900/70 hover:bg-slate-800 text-[11px] font-semibold text-amber-200 flex items-center gap-1 transition-colors"
              title="Open Zodiac Astral Loom Guide & Horoscope Index"
              aria-label="Open Zodiac Astral Loom Encyclopaedia Guide"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Codex</span>
            </button>
          )}

          {isModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Zodiac Astral Loom"
              title="Close (Esc)"
              className="w-9 h-9 rounded-md border border-slate-600/80 bg-slate-900/90 hover:bg-rose-950/70 hover:border-rose-400/70 text-slate-200 hover:text-rose-200 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Split Workspace: Panorama Canvas + Fixed-Proportion Dock */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* EARTH-TO-SKY NIGHT PANORAMA CANVAS */}
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          onWheel={handleWheel}
          onClick={() => setTouchTooltipNodeId(null)}
          className={
            isMapFullScreen
              ? 'fixed inset-0 z-[100] w-screen h-[100dvh] overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing bg-[#040714]'
              : 'relative flex-1 min-h-[245px] lg:min-h-0 overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing bg-[#040714]'
          }
        >
          <svg
            viewBox={`${vbX.toFixed(1)} ${vbY.toFixed(1)} ${vbW.toFixed(1)} ${vbH.toFixed(1)}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full block"
            role="img"
            aria-label="Zodiac Astral Loom Night Sky Panorama"
          >
            <defs>
              {/* Deep Night-to-Twilight Earth-to-Sky Gradient */}
              <linearGradient id="loomSkyGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#030612" />
                <stop offset="48%" stopColor="#081028" />
                <stop offset="78%" stopColor="#141b3d" />
                <stop offset="92%" stopColor="#26204a" />
                <stop offset="100%" stopColor="#090c1c" />
              </linearGradient>

              {/* Diagonal Milky Way Band */}
              <linearGradient id="loomMilkyWay" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
                <stop offset="28%" stopColor="#818cf8" stopOpacity="0.11" />
                <stop offset="52%" stopColor="#e2e8f0" stopOpacity="0.14" />
                <stop offset="75%" stopColor="#a78bfa" stopOpacity="0.09" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
              </linearGradient>

              {/* Soft Domain Atmospheric Nebulae */}
              <radialGradient id="nebulaPhysical" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#F97316" stopOpacity="0.16" />
                <stop offset="55%" stopColor="#EF4444" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#F97316" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="nebulaMagic" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.16" />
                <stop offset="55%" stopColor="#2563EB" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="nebulaSummon" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#34D399" stopOpacity="0.15" />
                <stop offset="55%" stopColor="#A855F7" stopOpacity="0.07" />
                <stop offset="100%" stopColor="#34D399" stopOpacity="0" />
              </radialGradient>

              {/* Subtle Ground Mist Gradient */}
              <linearGradient id="loomMistGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0" />
                <stop offset="45%" stopColor="#818cf8" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
              </linearGradient>

              {/* Golden Completed Thread Glow */}
              <filter id="goldGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter id="starSoftGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Full Sky Backdrop */}
            <rect
              x={-200}
              y={-100}
              width={LOOM_VIEWBOX_WIDTH + 400}
              height={LOOM_VIEWBOX_HEIGHT + 200}
              fill="url(#loomSkyGrad)"
            />

            {/* Faint Milky Way Band */}
            <g transform={`rotate(-14 ${scaleX(900)} ${scaleY(360)})`}>
              <rect
                x={scaleX(-160)}
                y={scaleY(220)}
                width={scaleX(2120)}
                height={scaleY(190)}
                rx={scaleY(95)}
                fill="url(#loomMilkyWay)"
              />
            </g>

            {/* Three Subtly Tinted Sky Sectors */}
            <ellipse cx={scaleX(308)} cy={scaleY(430)} rx={scaleX(300)} ry={scaleY(285)} fill="url(#nebulaPhysical)" />
            <ellipse cx={scaleX(900)} cy={scaleY(430)} rx={scaleX(310)} ry={scaleY(285)} fill="url(#nebulaMagic)" />
            <ellipse cx={scaleX(1492)} cy={scaleY(430)} rx={scaleX(300)} ry={scaleY(285)} fill="url(#nebulaSummon)" />

            {/* Concentric Polar Astrolabe Rings & Equatorial Chart Lines */}
            <g pointerEvents="none" stroke="#c8b07b" fill="none">
              {[160, 315, 475, 640, 820].map((r) => (
                <circle key={r} cx={scaleX(900)} cy={scaleY(445)} r={r} strokeOpacity={0.13} strokeWidth={1.2} />
              ))}
              {Array.from({ length: 12 }).map((_, idx) => {
                const rad = (idx * Math.PI) / 6;
                return (
                  <line
                    key={idx}
                    x1={scaleX(900)}
                    y1={scaleY(445)}
                    x2={scaleX(900) + Math.cos(rad) * 845}
                    y2={scaleY(445) + Math.sin(rad) * 845}
                    strokeOpacity={0.1}
                    strokeWidth={1.1}
                  />
                );
              })}
              <line x1={scaleX(34)} y1={scaleY(445)} x2={scaleX(1766)} y2={scaleY(445)} strokeOpacity={0.16} strokeWidth={1.2} />
            </g>

            {/* Outer Gilded Chart Border & Top Pangaea Celestial Star Map Plaque */}
            <g pointerEvents="none">
              <path
                d={`M ${scaleX(22)} ${scaleY(44)} L ${scaleX(44)} ${scaleY(22)} L ${scaleX(516)} ${scaleY(22)} L ${scaleX(538)} ${scaleY(44)} M ${scaleX(1262)} ${scaleY(44)} L ${scaleX(1284)} ${scaleY(22)} L ${scaleX(1756)} ${scaleY(22)} L ${scaleX(1778)} ${scaleY(44)} L ${scaleX(1778)} ${scaleY(866)} L ${scaleX(1756)} ${scaleY(882)} L ${scaleX(44)} ${scaleY(882)} L ${scaleX(22)} ${scaleY(866)} Z`}
                fill="none"
                stroke="#d6bd84"
                strokeOpacity={0.34}
                strokeWidth={1.8}
              />
              <path
                d={`M ${scaleX(548)} ${scaleY(16)} L ${scaleX(1252)} ${scaleY(16)} L ${scaleX(1278)} ${scaleY(52)} L ${scaleX(1252)} ${scaleY(88)} L ${scaleX(548)} ${scaleY(88)} L ${scaleX(522)} ${scaleY(52)} Z`}
                fill="#071022"
                fillOpacity={0.84}
                stroke="#d6bd84"
                strokeOpacity={0.62}
                strokeWidth={1.8}
              />
              <text
                x={scaleX(900)}
                y={scaleY(48)}
                textAnchor="middle"
                fill="#f6e6be"
                fillOpacity={0.94}
                fontSize={28}
                fontWeight={700}
                letterSpacing={4}
              >
                PANGAEA CELESTIAL STAR MAP
              </text>
              <text
                x={scaleX(900)}
                y={scaleY(71)}
                textAnchor="middle"
                fill="#c8b07b"
                fillOpacity={0.78}
                fontSize={14}
                fontWeight={600}
                letterSpacing={3.2}
              >
                ASTRAL LOOM REFERENCE CHART
              </text>
            </g>

            {/* Three Tall Gilded Arched Domain Frames */}
            {LOOM_SKY_DOMAINS.map((dom) => {
              const isHome = dom.id === homeDomainId;
              const leftX = scaleX(dom.id === 'physical' ? 34 : dom.id === 'magic' ? 612 : 1218);
              const rightX = scaleX(dom.id === 'physical' ? 582 : dom.id === 'magic' ? 1188 : 1766);
              const midX = (leftX + rightX) / 2;
              const archBaseY = scaleY(768);
              const archShoulderY = scaleY(222);
              const archPeakY = scaleY(92);
              const outerArch = `M ${leftX} ${archBaseY} L ${leftX} ${archShoulderY} Q ${midX} ${archPeakY} ${rightX} ${archShoulderY} L ${rightX} ${archBaseY}`;
              const innerArch = `M ${leftX + 12} ${archBaseY} L ${leftX + 12} ${scaleY(230)} Q ${midX} ${scaleY(106)} ${rightX - 12} ${scaleY(230)} L ${rightX - 12} ${archBaseY}`;
              const bannerOuter = `M ${midX - 208} ${scaleY(170)} Q ${midX} ${scaleY(126)} ${midX + 208} ${scaleY(170)} L ${midX + 182} ${scaleY(206)} Q ${midX} ${scaleY(168)} ${midX - 182} ${scaleY(206)} Z`;

              return (
                <g key={dom.id} pointerEvents="none">
                  <path
                    d={outerArch}
                    fill="none"
                    stroke={isHome ? '#f4d998' : '#c8b07b'}
                    strokeOpacity={isHome ? 0.62 : 0.36}
                    strokeWidth={isHome ? 2.4 : 1.8}
                  />
                  <path
                    d={innerArch}
                    fill="none"
                    stroke={isHome ? dom.accentHex : '#c8b07b'}
                    strokeOpacity={isHome ? 0.32 : 0.2}
                    strokeWidth={1.3}
                  />
                  <path
                    d={bannerOuter}
                    fill="#081124"
                    fillOpacity={0.86}
                    stroke={isHome ? '#f4d998' : '#c8b07b'}
                    strokeOpacity={isHome ? 0.72 : 0.44}
                    strokeWidth={1.6}
                  />
                  <text
                    x={midX}
                    y={scaleY(176)}
                    textAnchor="middle"
                    fill={isHome ? '#fef0c7' : '#e6d6b3'}
                    fillOpacity={isHome ? 0.96 : 0.84}
                    fontSize={20}
                    fontWeight={700}
                    letterSpacing={2.8}
                  >
                    {dom.name.toUpperCase()}
                    {isHome ? ' · ORIGIN' : ''}
                  </text>
                  <text
                    x={midX}
                    y={scaleY(202)}
                    textAnchor="middle"
                    fill={dom.accentHex}
                    fillOpacity={0.74}
                    fontSize={13}
                    fontWeight={600}
                    letterSpacing={1.6}
                  >
                    {dom.subtitle}
                  </text>
                </g>
              );
            })}

            {/* Twinkling Background Starfield */}
            <g pointerEvents="none">
              {BACKGROUND_STARS.map((st) => (
                <circle
                  key={st.id}
                  cx={st.x}
                  cy={st.y}
                  r={st.r}
                  fill="#e2e8f0"
                  fillOpacity={st.opacity}
                  className={st.twinkleClass || undefined}
                />
              ))}
            </g>

            {/* PANGAEA PIXEL-ART HORIZON SILHOUETTE (Bottom Earth-to-Sky Anchor) */}
            <g pointerEvents="none">
              {/* Distant stepped mountain/hill ridge */}
              <path d={BACK_RIDGE_PATH} fill="#101733" shapeRendering="crispEdges" />

              {/* Ancient Standing-Stone Observatory Ruins (3 Hilltops, crisp pixel geometry) */}
              {/* West Physical Standing Stones (Trilithon Arch) */}
              <g fill="#192347" shapeRendering="crispEdges">
                <rect x={scaleX(256)} y={scaleY(728)} width={13} height={48} />
                <rect x={scaleX(282)} y={scaleY(724)} width={13} height={54} />
                <rect x={scaleX(252)} y={scaleY(718)} width={58} height={12} />
                <rect x={scaleX(312)} y={scaleY(732)} width={11} height={42} />
                <rect x={scaleX(332)} y={scaleY(738)} width={12} height={34} />
              </g>

              {/* Central Magic Observatory Ruins (Astrolabe Pillar & Twin Arches) */}
              <g fill="#1b264e" shapeRendering="crispEdges">
                <rect x={scaleX(844)} y={scaleY(726)} width={13} height={48} />
                <rect x={scaleX(866)} y={scaleY(722)} width={13} height={54} />
                <rect x={scaleX(840)} y={scaleY(716)} width={52} height={11} />
                <rect x={scaleX(924)} y={scaleY(722)} width={13} height={54} />
                <rect x={scaleX(946)} y={scaleY(726)} width={13} height={48} />
                <rect x={scaleX(920)} y={scaleY(716)} width={52} height={11} />
                {/* Ruined Astrolabe Pedestal */}
                <rect x={scaleX(894)} y={scaleY(734)} width={16} height={38} />
                <rect x={scaleX(888)} y={scaleY(744)} width={32} height={8} />
              </g>

              {/* East Summon Stone Circle Monoliths */}
              <g fill="#172442" shapeRendering="crispEdges">
                <rect x={scaleX(1456)} y={scaleY(726)} width={12} height={50} />
                <rect x={scaleX(1476)} y={scaleY(734)} width={11} height={40} />
                <rect x={scaleX(1518)} y={scaleY(724)} width={13} height={54} />
                <rect x={scaleX(1540)} y={scaleY(730)} width={12} height={46} />
                <rect x={scaleX(1514)} y={scaleY(718)} width={50} height={11} />
              </g>

              {/* Mid stepped ridge */}
              <path d={MID_RIDGE_PATH} fill="#0a0f24" shapeRendering="crispEdges" />

              {/* Layered pixel-art pine tree silhouettes */}
              <g shapeRendering="crispEdges">
                {HORIZON_PINES.map((p, idx) => (
                  <g key={idx} fill={p.fill}>
                    <rect x={p.x - 2} y={p.baseY - p.h} width={4} height={8} />
                    <rect x={p.x - 6} y={p.baseY - p.h + 8} width={12} height={8} />
                    <rect x={p.x - 10} y={p.baseY - p.h + 16} width={20} height={10} />
                    <rect x={p.x - 13} y={p.baseY - p.h + 26} width={26} height={10} />
                    <rect x={p.x - 3} y={p.baseY - 4} width={6} height={10} />
                  </g>
                ))}
              </g>

              {/* Subtle twilight horizon ground mist */}
              <rect
                x={-200}
                y={LOOM_HORIZON_Y - 12}
                width={LOOM_VIEWBOX_WIDTH + 400}
                height={76}
                fill="url(#loomMistGrad)"
              />

              {/* Deep foreground earth base */}
              <path d={FOREGROUND_EARTH_PATH} fill="#050814" shapeRendering="crispEdges" />
            </g>

            {/* CONSTELLATION THREADS & LOOM EDGES */}
            <g>
              {LOOM_EDGES.map(([aId, bId]) => {
                const a = LOOM_NODE_BY_ID[aId];
                const b = LOOM_NODE_BY_ID[bId];
                if (!a || !b) return null;
                const bothUnlocked = unlockedSet.has(aId) && unlockedSet.has(bId);
                const oneUnlocked =
                  (unlockedSet.has(aId) && !unlockedSet.has(bId)) ||
                  (!unlockedSet.has(aId) && unlockedSet.has(bId));
                const isCompletedGolden = completedEdgeKeys.has(`${aId}__${bId}`);
                const isBridge =
                  a.domainId !== b.domainId || a.kind === 'origin' || b.kind === 'origin';

                const aIsMajor = a.isMajorStar && a.kind !== 'origin';
                const bIsMajor = b.isMajorStar && b.kind !== 'origin';
                const touchesMajor = aIsMajor || bIsMajor;

                if (isCompletedGolden) {
                  return (
                    <g key={`${aId}-${bId}`}>
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="#F59E0B"
                        strokeOpacity={0.38}
                        strokeWidth={touchesMajor ? 6.5 : 5}
                        strokeLinecap="round"
                        filter="url(#goldGlow)"
                      />
                      <line
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke="#FDE68A"
                        strokeOpacity={0.96}
                        strokeWidth={touchesMajor ? 2.6 : 2}
                        strokeLinecap="round"
                      />
                    </g>
                  );
                }

                if (bothUnlocked) {
                  const color = LOOM_DOMAIN_BY_ID[b.domainId].accentHex;
                  return (
                    <line
                      key={`${aId}-${bId}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={color}
                      strokeOpacity={0.86}
                      strokeWidth={isBridge ? 2.2 : touchesMajor ? 2.6 : 2}
                      strokeLinecap="round"
                    />
                  );
                }

                if (oneUnlocked) {
                  const target = unlockedSet.has(aId) ? b : a;
                  const color = LOOM_DOMAIN_BY_ID[target.domainId].accentHex;
                  return (
                    <line
                      key={`${aId}-${bId}`}
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={color}
                      strokeOpacity={0.46}
                      strokeWidth={1.55}
                      strokeDasharray="5 5"
                      strokeLinecap="round"
                    />
                  );
                }

                return (
                  <line
                    key={`${aId}-${bId}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#94a3b8"
                    strokeOpacity={isBridge ? 0.14 : 0.22}
                    strokeWidth={isBridge ? 1.05 : 1.15}
                    strokeDasharray={isBridge ? '3 7' : undefined}
                  />
                );
              })}
            </g>

            {/* ACTIVE CONVERGENCE ARCS BETWEEN PAIRED COMPLETED CONSTELLATIONS */}
            <g pointerEvents="none">
              {convergenceBridgeLines.map(({ conv, kA, kB, active }) => {
                if (!active) return null;
                const mx = (kA.x + kB.x) / 2;
                const my = Math.min(kA.y, kB.y) - 48;
                return (
                  <g key={conv.id}>
                    <path
                      d={`M ${kA.x} ${kA.y} Q ${mx} ${my} ${kB.x} ${kB.y}`}
                      fill="none"
                      stroke={conv.accentHex}
                      strokeOpacity={0.32}
                      strokeWidth={4.5}
                      filter="url(#starSoftGlow)"
                    />
                    <path
                      d={`M ${kA.x} ${kA.y} Q ${mx} ${my} ${kB.x} ${kB.y}`}
                      fill="none"
                      stroke={conv.accentHex}
                      strokeOpacity={0.85}
                      strokeWidth={1.6}
                      strokeDasharray="6 4"
                    />
                  </g>
                );
              })}
            </g>

            {/* 12 CONSTELLATION TITLES & COMPLETION COUNTERS */}
            <g pointerEvents="none">
              {LOOM_CONSTELLATIONS.map((c) => {
                const count = c.starNodeIds.filter((id) => unlockedSet.has(id)).length;
                const done = count === c.starNodeIds.length;
                return (
                  <g key={c.signId}>
                    <text
                      x={c.labelX}
                      y={c.labelY}
                      textAnchor="middle"
                      fill={done ? '#FDE68A' : '#cbd5e1'}
                      fillOpacity={done ? 0.96 : count > 0 ? 0.85 : 0.56}
                      fontSize={12.5}
                      fontWeight={700}
                      letterSpacing={0.8}
                    >
                      {c.glyph} {c.name.toUpperCase()}
                    </text>
                    <text
                      x={c.labelX}
                      y={c.labelY + 14}
                      textAnchor="middle"
                      fill={done ? '#FBBF24' : '#94a3b8'}
                      fillOpacity={done ? 0.92 : 0.58}
                      fontSize={10}
                      fontWeight={600}
                    >
                      {done ? 'COMPLETED · +1 SOCKET' : `${count}/${c.starNodeIds.length} STARS`}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* CELESTIAL NODES: HORIZON ORIGINS, MINOR STARS, MAJOR BLESSINGS & APEX KEYSTONES */}
            <g>
              {ALL_LOOM_NODES.map((node) => {
                const isUnlocked = unlockedSet.has(node.id);
                const isBlockedFork = blockedForkSet.has(node.id);
                const isReachable = !isBlockedFork && reachableSet.has(node.id);
                const isAffordable = availableNodeIdSet.has(node.id);
                const isSelected = node.id === selectedNode.id;
                const isHovered = node.id === hoveredNodeId;
                const isHomeOrigin = node.id === homeOriginId;
                const isForkNode = Boolean(node.exclusiveGroupId);
                const isMajor = node.isMajorStar && node.kind !== 'origin';
                const isSignCompleted = Boolean(node.signId && completedSignSet.has(node.signId));
                const domainAccent = LOOM_DOMAIN_BY_ID[node.domainId].accentHex;
                const fillTone = isSignCompleted
                  ? '#FCD34D'
                  : isUnlocked
                    ? domainAccent
                    : isBlockedFork
                      ? '#1e293b'
                      : isAffordable
                        ? '#FEF08A'
                        : isReachable
                          ? '#e2e8f0'
                          : isMajor
                            ? '#94a3b8'
                            : '#475569';

                const haloRadius =
                  node.kind === 'origin'
                    ? 25
                    : node.kind === 'keystone'
                      ? 27
                      : isMajor
                        ? 23
                        : 14;

                return (
                  <g
                    key={node.id}
                    data-loom-node={node.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.name} — ${node.tierTag}${isUnlocked ? ' (Attuned)' : isAffordable ? ' (Available to Attune)' : ''}`}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() =>
                      setHoveredNodeId((prev) => (prev === node.id ? null : prev))
                    }
                    onClick={(e) => {
                      e.stopPropagation();
                      const isTouchClick = lastPointerTypeRef.current === 'touch';
                      handleSelectNode(node, isTouchClick);
                    }}
                    onKeyDown={(e) => {
                      if (e.repeat) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectNode(node, false);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {/* Generous Invisible Mobile & Desktop Touch Target */}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.kind === 'origin' ? 34 : isMajor ? 30 : 24}
                      fill="transparent"
                      pointerEvents="all"
                    />

                    {/* Selection / Hover Halo */}
                    {(isSelected || isHovered) && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={haloRadius}
                        fill="none"
                        stroke={isSelected ? '#F8FAFC' : '#FDE68A'}
                        strokeWidth={isSelected ? 2.2 : 1.5}
                        strokeDasharray={isSelected ? '4 3' : undefined}
                        strokeOpacity={isSelected ? 0.96 : 0.78}
                        pointerEvents="none"
                      />
                    )}

                    {/* Available & Affordable Beacon Ring (Pulsing Emerald/Gold) */}
                    {isAffordable && (
                      <g pointerEvents="none" className="loom-avail-pulse">
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={isMajor ? 24 : 13.5}
                          fill="#34D399"
                          fillOpacity={0.16}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={isMajor ? 22 : 12}
                          fill="none"
                          stroke="#34D399"
                          strokeWidth={isMajor ? 2.2 : 1.7}
                          strokeOpacity={0.94}
                        />
                      </g>
                    )}

                    {/* Reachable (needs more points) Guide Ring */}
                    {!isUnlocked && isReachable && !isAffordable && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isMajor ? 20.5 : 10.5}
                        fill="none"
                        stroke={domainAccent}
                        strokeWidth={isMajor ? 1.6 : 1.2}
                        strokeOpacity={0.58}
                        pointerEvents="none"
                      />
                    )}

                    {/* HORIZON ORIGIN ANCHOR NODE */}
                    {node.kind === 'origin' && (
                      <g>
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={20}
                          fill={domainAccent}
                          fillOpacity={isUnlocked ? 0.22 : 0.08}
                        />
                        <polygon
                          points={buildCompassStar(node.x, node.y, 18, 7.5)}
                          fill={isUnlocked ? domainAccent : '#1e293b'}
                          stroke={isUnlocked ? '#fef3c7' : domainAccent}
                          strokeWidth={1.6}
                          filter={isUnlocked ? 'url(#starSoftGlow)' : undefined}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={4.2}
                          fill={isUnlocked ? '#ffffff' : '#94a3b8'}
                        />
                        <text
                          x={node.x}
                          y={node.y + 32}
                          textAnchor="middle"
                          fill={isHomeOrigin ? '#fde68a' : '#cbd5e1'}
                          fontSize={11}
                          fontWeight={700}
                          letterSpacing={0.9}
                          pointerEvents="none"
                        >
                          {isHomeOrigin ? 'YOUR CLASS ORIGIN' : `${LOOM_DOMAIN_BY_ID[node.domainId].shortName.toUpperCase()} ORIGIN`}
                        </text>
                      </g>
                    )}

                    {/* APEX KEYSTONE MAJOR CONSTELLATION STAR */}
                    {node.kind === 'keystone' && (
                      <g>
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={23}
                          fill={isSignCompleted ? '#F59E0B' : domainAccent}
                          fillOpacity={isUnlocked || isSignCompleted ? 0.26 : 0.11}
                          className={isUnlocked || isReachable ? 'loom-major-pulse' : undefined}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={19}
                          fill="none"
                          stroke={isSignCompleted ? '#FDE68A' : domainAccent}
                          strokeWidth={1.1}
                          strokeOpacity={isUnlocked ? 0.72 : 0.34}
                          strokeDasharray="3 3"
                        />
                        <polygon
                          points={buildOctagonPoints(node.x, node.y, 16.5)}
                          fill={isUnlocked ? (isSignCompleted ? '#78350f' : '#0b132a') : '#091022'}
                          stroke={fillTone}
                          strokeWidth={isUnlocked ? 2.5 : 1.7}
                          filter={isSignCompleted ? 'url(#goldGlow)' : 'url(#starSoftGlow)'}
                        />
                        <polygon
                          points={buildFourPointStar(node.x, node.y, 12.2, 4.8)}
                          fill={fillTone}
                          fillOpacity={isUnlocked ? 0.98 : 0.72}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={3.2}
                          fill={isUnlocked ? '#ffffff' : '#cbd5e1'}
                        />
                        {(effectiveZoom >= 1.28 || isSelected || isHovered) && (
                          <text
                            x={node.x}
                            y={node.y + 29}
                            textAnchor="middle"
                            fill={isSignCompleted ? '#FDE68A' : isUnlocked ? '#F8FAFC' : '#cbd5e1'}
                            fillOpacity={isUnlocked ? 0.95 : 0.75}
                            fontSize={9.5}
                            fontWeight={700}
                            letterSpacing={0.5}
                            pointerEvents="none"
                          >
                            {node.name}
                          </text>
                        )}
                      </g>
                    )}

                    {/* MID-JUNCTION MAJOR CONSTELLATION STAR (MAJOR BLESSING OR DOCTRINE FORK) */}
                    {node.kind === 'major_star' && isForkNode && (
                      <g opacity={isBlockedFork ? 0.36 : 1}>
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={18.5}
                          fill={domainAccent}
                          fillOpacity={isUnlocked ? 0.24 : 0.09}
                          className={!isBlockedFork && (isUnlocked || isReachable) ? 'loom-major-pulse' : undefined}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={15.5}
                          fill="none"
                          stroke={isBlockedFork ? '#475569' : fillTone}
                          strokeWidth={1.1}
                          strokeOpacity={isUnlocked ? 0.75 : 0.38}
                          strokeDasharray="2.5 2.5"
                        />
                        <polygon
                          points={`${node.x},${node.y - 13} ${node.x + 13},${node.y} ${node.x},${node.y + 13} ${node.x - 13},${node.y}`}
                          fill={isUnlocked ? domainAccent : '#0b1224'}
                          stroke={isBlockedFork ? '#475569' : fillTone}
                          strokeWidth={isUnlocked ? 2.1 : 1.5}
                          filter={!isBlockedFork ? 'url(#starSoftGlow)' : undefined}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={3.2}
                          fill={isUnlocked ? '#ffffff' : isBlockedFork ? '#475569' : domainAccent}
                        />
                        {(effectiveZoom >= 1.32 || isSelected || isHovered) && (
                          <text
                            x={node.x}
                            y={node.y + 25}
                            textAnchor="middle"
                            fill={isBlockedFork ? '#64748b' : '#E2E8F0'}
                            fontSize={9}
                            fontWeight={700}
                            pointerEvents="none"
                          >
                            {node.name}
                          </text>
                        )}
                      </g>
                    )}

                    {node.kind === 'major_star' && !isForkNode && (
                      <g>
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={20.5}
                          fill={isSignCompleted ? '#F59E0B' : domainAccent}
                          fillOpacity={isUnlocked || isSignCompleted ? 0.24 : 0.1}
                          className={isUnlocked || isReachable ? 'loom-major-pulse' : undefined}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={16.5}
                          fill="none"
                          stroke={isSignCompleted ? '#FDE68A' : fillTone}
                          strokeWidth={isUnlocked ? 1.6 : 1.1}
                          strokeOpacity={isUnlocked ? 0.85 : 0.42}
                        />
                        <polygon
                          points={buildCompassStar(node.x, node.y, 14.2, 5.2)}
                          fill={fillTone}
                          stroke={isUnlocked ? '#ffffff' : domainAccent}
                          strokeWidth={isUnlocked ? 1.1 : 0.9}
                          filter="url(#starSoftGlow)"
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={2.8}
                          fill={isUnlocked ? '#ffffff' : '#e2e8f0'}
                        />
                        {(effectiveZoom >= 1.32 || isSelected || isHovered) && (
                          <text
                            x={node.x}
                            y={node.y + 26}
                            textAnchor="middle"
                            fill={isSignCompleted ? '#FDE68A' : '#E2E8F0'}
                            fontSize={9}
                            fontWeight={700}
                            pointerEvents="none"
                          >
                            {node.name}
                          </text>
                        )}
                      </g>
                    )}

                    {/* MINOR FLAT-STAT CONSTELLATION STAR */}
                    {node.kind === 'star' && (
                      <g>
                        {(isUnlocked || isSignCompleted) && (
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={9.5}
                            fill={isSignCompleted ? '#F59E0B' : domainAccent}
                            fillOpacity={0.22}
                          />
                        )}
                        <polygon
                          points={buildFourPointStar(node.x, node.y, 6.8, 2.5)}
                          fill={fillTone}
                          stroke={isUnlocked ? '#ffffff' : '#1e293b'}
                          strokeWidth={isUnlocked ? 0.8 : 0.65}
                          filter={isUnlocked ? 'url(#starSoftGlow)' : undefined}
                        />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* FLOATING INTERACTIVE NODE TOOLTIP */}
          {tooltipNode && tooltipScreenPos && (() => {
            const tUnlocked = unlockedSet.has(tooltipNode.id);
            const tBlocked = blockedForkSet.has(tooltipNode.id);
            const tCheck = canUnlockLoomNode(hero, tooltipNode.id);
            const tCost = getLoomNodePointCost(tooltipNode.id, hero.archetype);
            const tDomain = LOOM_DOMAIN_BY_ID[tooltipNode.domainId];
            const tSign = tooltipNode.signId ? LOOM_CONSTELLATION_BY_SIGN[tooltipNode.signId] : null;
            const tSplit = formatLoomNodeSplitBonuses(tooltipNode);
            const tReq = getLoomUnlockRequirementsText(tooltipNode.id, unlockedSet);
            const tTraitTitle = tooltipNode.majorTraitTitle ?? tooltipNode.keystoneTitle;
            const tTraitRule =
              tooltipNode.majorTraitRule ?? tooltipNode.keystoneRule ?? tooltipNode.tradeoffNote;
            const statusText = tUnlocked
              ? 'Attuned'
              : tBlocked
                ? 'Fork Locked'
                : tCheck.ok
                  ? 'Ready'
                  : 'Locked';
            const statusCls = tUnlocked
              ? 'text-amber-300'
              : tCheck.ok
                ? 'text-emerald-300'
                : 'text-slate-400';

            return (
              <div
                style={{
                  left: `${tooltipScreenPos.left}px`,
                  top: `${tooltipScreenPos.top}px`,
                  width: `${tooltipScreenPos.width}px`,
                }}
                onClick={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                className="pointer-events-auto absolute z-20 rounded-lg bg-[#070c1e]/95 backdrop-blur-md border border-slate-700/90 shadow-[0_14px_36px_rgba(0,0,0,0.8)] p-2.5 space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className="text-[10px] font-bold uppercase tracking-wider truncate"
                      style={{ color: tooltipNode.isMajorStar ? '#FDE68A' : tDomain.accentHex }}
                    >
                      {tooltipNode.tierTag}
                    </div>
                    <div className="text-xs font-extrabold text-white leading-tight">
                      {tooltipNode.name}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {tDomain.shortName}
                      {tSign ? ` · ${tSign.glyph} ${tSign.name}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 text-[10px] font-mono tabular-nums">
                    <span className={statusCls}>{statusText}</span>
                    <span className="text-slate-600">·</span>
                    <span className="text-slate-200 font-bold">
                      {tooltipNode.id === homeOriginId ? 'Origin' : `${tCost} Pt${tCost === 1 ? '' : 's'}`}
                    </span>
                    {touchTooltipNodeId === tooltipNode.id && hoveredNodeId !== tooltipNode.id && (
                      <button
                        type="button"
                        onClick={() => setTouchTooltipNodeId(null)}
                        className="ml-0.5 text-slate-400 hover:text-white"
                        aria-label="Dismiss star tooltip"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {tTraitRule && (
                  <div className="rounded bg-amber-950/35 border border-amber-500/35 px-2 py-1 text-[10.5px] text-amber-100 leading-snug">
                    {tTraitTitle && (
                      <span className="font-bold text-amber-300 mr-1">{tTraitTitle}:</span>
                    )}
                    <span>{tTraitRule}</span>
                  </div>
                )}

                {(tSplit.flatLines.length > 0 || tSplit.statModLines.length > 0) && (
                  <div className="space-y-0.5 text-[10.5px] font-mono tabular-nums">
                    {tSplit.flatLines.length > 0 && (
                      <div className="text-sky-200 font-semibold">
                        Flat: {tSplit.flatLines.join(' · ')}
                      </div>
                    )}
                    {tSplit.statModLines.length > 0 && (
                      <div className="text-emerald-200 font-semibold">
                        Mod: {tSplit.statModLines.join(' · ')}
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-1 border-t border-slate-800/80 text-[10px] text-slate-400">
                  {tUnlocked ? 'Click/tap again or use Unattune in Inspector.' : tReq}
                </div>
              </div>
            );
          })()}

          {/* Floating Sky Domain Quick-Focus Controls (Top-Left of Panorama) */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-[#070c1d]/88 backdrop-blur-sm border border-slate-800/90 rounded-lg p-1 shadow-lg"
          >
            {LOOM_SKY_DOMAINS.map((dom) => {
              const isNear = Math.abs(clampedCx - dom.centerX) < 310;
              return (
                <button
                  key={dom.id}
                  type="button"
                  onClick={() => focusDomain(dom.id)}
                  className={`min-h-[34px] px-2.5 rounded-md text-[11px] font-bold transition-colors ${
                    isNear
                      ? 'bg-slate-800 text-white'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                  }`}
                  style={isNear ? { color: dom.accentHex } : undefined}
                >
                  {dom.shortName}
                </button>
              );
            })}
          </div>

          {/* Floating Zoom & Full-Screen Controls (Top-Right of Panorama) */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-[#070c1d]/90 backdrop-blur-sm border border-slate-800/90 rounded-lg p-1 shadow-lg"
          >
            <button
              type="button"
              onClick={() =>
                setCamera((p) => ({ ...p, zoom: clamp(p.zoom * 1.22, minZoom, maxZoom) }))
              }
              className="w-9 h-9 rounded-md flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Zoom in"
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCamera((p) => ({ ...p, zoom: clamp(p.zoom * 0.82, minZoom, maxZoom) }))
              }
              className="w-9 h-9 rounded-md flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Zoom out"
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCamera({
                  cx: homeDomain.centerX,
                  cy: scaleY(470),
                  zoom: 1.22,
                })
              }
              className="w-9 h-9 rounded-md flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Center on class origin"
              title="Center on Class Origin"
            >
              <Compass className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                setCamera({
                  cx: LOOM_VIEWBOX_WIDTH / 2,
                  cy: LOOM_VIEWBOX_HEIGHT / 2,
                  zoom: minZoom,
                })
              }
              className="hidden sm:flex w-9 h-9 rounded-md items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Fit full sky panorama"
              title="Fit Full Panorama"
            >
              <Scan className="w-4 h-4" />
            </button>
            <div className="w-px h-5 bg-slate-700/80 mx-0.5" aria-hidden="true" />
            <button
              type="button"
              onClick={() => setIsMapFullScreen((prev) => !prev)}
              className={`h-9 px-2.5 rounded-md flex items-center justify-center gap-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                isMapFullScreen
                  ? 'bg-amber-500/20 border border-amber-400/60 text-amber-200 hover:bg-amber-500/30'
                  : 'bg-slate-800/85 hover:bg-slate-700 text-amber-200 border border-amber-400/35'
              }`}
              aria-label={isMapFullScreen ? 'Exit full screen map' : 'Open full screen map'}
              title={isMapFullScreen ? 'Exit Full Screen (Esc)' : 'Pop Out Full Screen Map'}
            >
              {isMapFullScreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Exit Full Screen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Full Screen</span>
                </>
              )}
            </button>
          </div>

          {/* Full-Screen Selected Node & Points Quick-Attune Dock */}
          {isMapFullScreen && (
            <div
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[94vw] flex flex-wrap items-center justify-center gap-2 rounded-xl bg-[#070c1e]/92 backdrop-blur-md border border-slate-700/90 px-3 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.85)]"
            >
              <span className="text-[11px] font-mono tabular-nums font-bold text-emerald-300">
                {bonuses.availablePoints} {bonuses.availablePoints === 1 ? 'Pt' : 'Pts'}
              </span>
              <span className="text-slate-600">·</span>
              <div className="text-xs font-bold text-white truncate max-w-[200px] sm:max-w-[280px]">
                {selectedNode.name}
                <span className="ml-1.5 text-[10px] font-semibold text-amber-300/90">
                  {selectedNode.tierTag}
                </span>
              </div>
              {selectedIsUnlocked ? (
                selectedNode.id !== homeOriginId && (
                  <button
                    type="button"
                    disabled={!selectedRefundCheck.ok}
                    onClick={() => onToggleLoomNode?.(selectedNode.id)}
                    className="min-h-[34px] px-3 rounded-md border border-rose-500/45 bg-rose-950/60 hover:bg-rose-900/70 disabled:opacity-40 text-[11px] font-bold text-rose-200 cursor-pointer transition-colors"
                  >
                    Unattune (+{selectedCost})
                  </button>
                )
              ) : (
                <button
                  type="button"
                  disabled={!selectedUnlockCheck.ok}
                  onClick={() => onToggleLoomNode?.(selectedNode.id)}
                  className="min-h-[34px] px-3 rounded-md bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-[11px] font-extrabold cursor-pointer transition-colors"
                >
                  Attune (-{selectedCost} {selectedCost === 1 ? 'Pt' : 'Pts'})
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsMapFullScreen(false)}
                className="min-h-[34px] px-2.5 rounded-md border border-slate-600/80 bg-slate-900 hover:bg-slate-800 text-[11px] font-semibold text-slate-200 cursor-pointer transition-colors"
              >
                Inspector
              </button>
            </div>
          )}

          {/* Subtle Bottom-Left Interaction Hint */}
          {!isMapFullScreen && (
            <div className="pointer-events-none absolute bottom-2 left-2.5 text-[10px] text-slate-300/85 hidden sm:block">
              {availableNodes.length > 0
                ? 'Tap any pulsing green star to inspect · Tap again or press Attune to spend Astral Points'
                : 'Drag to pan · Scroll or pinch to zoom · Tap any star to inspect'}
            </div>
          )}
        </div>

        {/* FIXED-PROPORTION DOCKED INSPECTOR & HOROSCOPE SOCKET TRAY */}
        <aside className="shrink-0 w-full lg:w-[364px] xl:w-[392px] max-h-[43dvh] lg:max-h-none lg:h-full flex flex-col bg-[#090f24] border-t lg:border-t-0 lg:border-l border-slate-800/90">
          {/* Segmented Dock Switch */}
          <div className="shrink-0 grid grid-cols-2 border-b border-slate-800/90 bg-[#070c1d]">
            <button
              type="button"
              onClick={() => {
                setDockTab('inspector');
                setActiveSocketIndex(null);
              }}
              className={`min-h-[44px] px-3 text-xs font-bold tracking-wide transition-colors border-b-2 ${
                dockTab === 'inspector'
                  ? 'border-amber-400 text-amber-200 bg-slate-900/50'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Star Inspector
            </button>
            <button
              type="button"
              onClick={() => setDockTab('horoscopes')}
              className={`min-h-[44px] px-3 text-xs font-bold tracking-wide transition-colors border-b-2 tabular-nums ${
                dockTab === 'horoscopes'
                  ? 'border-emerald-400 text-emerald-200 bg-slate-900/50'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              Horoscopes ({filledHoroscopeCount}/{unlockedSlotCount})
            </button>
          </div>

          {/* DOCK BODY */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
            {dockTab === 'inspector' ? (
              <>
                {/* Selected Node Header */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                    <span style={{ color: selectedDomain.accentHex }}>
                      {selectedDomain.name}
                      {selectedConstellation ? ` · ${selectedConstellation.glyph} ${selectedConstellation.name}` : ''}
                    </span>
                    <span className="text-slate-300 tabular-nums">
                      {selectedNode.id === homeOriginId
                        ? 'Class Origin'
                        : `${selectedCost} Pt${selectedCost === 1 ? '' : 's'}`}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300/90">
                    {selectedNode.tierTag}
                  </div>
                  <h3 className="text-base font-bold text-white leading-tight">
                    {selectedNode.name}
                  </h3>
                  <p className="text-xs text-slate-400">{selectedNode.subtitle}</p>
                  <p className="text-[11px] text-sky-200/85">
                    Path: {selectedRequirementText}
                  </p>
                </div>

                {/* Major Constellation Star Unique Trait / Apex Keystone Callout */}
                {(selectedNode.majorTraitRule || selectedNode.keystoneRule) && (
                  <div className="rounded-lg bg-amber-950/35 border border-amber-500/40 p-2.5 space-y-0.5">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-300">
                      {selectedNode.majorTraitTitle ?? selectedNode.keystoneTitle ?? 'Major Unique Blessing'}
                    </div>
                    <p className="text-xs text-amber-100/90 leading-relaxed">
                      {selectedNode.majorTraitRule ?? selectedNode.keystoneRule}
                    </p>
                  </div>
                )}

                {/* Exclusive Doctrine Fork Callout */}
                {selectedNode.exclusiveGroupId && (
                  <div className="rounded-lg bg-indigo-950/40 border border-indigo-400/35 p-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-indigo-200">
                      <span>{selectedNode.exclusiveGroupLabel ?? 'Exclusive Fork'}</span>
                      <span className="text-[10px] text-indigo-300/90">Pick 1 of 2</span>
                    </div>
                    {selectedNode.tradeoffNote && (
                      <p className="text-xs text-indigo-100/90 leading-snug">
                        {selectedNode.tradeoffNote}
                      </p>
                    )}
                  </div>
                )}

                {/* Separated Flat Stat Increases vs. Combat Stat Modifiers */}
                {selectedSplitBonuses.flatLines.length > 0 && (
                  <div className="rounded-lg bg-slate-900/75 border border-slate-800 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                      Flat Stat Increases
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs font-semibold text-slate-100 tabular-nums">
                      {selectedSplitBonuses.flatLines.map((line) => (
                        <div key={line} className="truncate">
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedSplitBonuses.statModLines.length > 0 && (
                  <div className="rounded-lg bg-slate-900/75 border border-slate-800 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                      Percentage &amp; Combat Modifiers
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs font-semibold text-emerald-100 tabular-nums">
                      {selectedSplitBonuses.statModLines.map((line) => (
                        <div key={line} className="truncate">
                          {line}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Constellation Completion Progress */}
                {selectedConstellation && (
                  <div className="rounded-lg bg-slate-900/55 border border-slate-800/80 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-200">
                        {selectedConstellation.glyph} {selectedConstellation.name} Progress
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          completedSignSet.has(selectedConstellation.signId)
                            ? 'text-amber-300'
                            : 'text-slate-400'
                        }`}
                      >
                        {selectedConstellationProgress}/{selectedConstellation.starNodeIds.length}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full transition-all duration-300"
                        style={{
                          width: `${(selectedConstellationProgress / selectedConstellation.starNodeIds.length) * 100}%`,
                          backgroundColor: completedSignSet.has(selectedConstellation.signId)
                            ? '#FBBF24'
                            : selectedDomain.accentHex,
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {completedSignSet.has(selectedConstellation.signId)
                        ? `Completed! Illuminated in golden loom threads (+1 Horoscope Socket & ${HOROSCOPE_BY_ID[selectedConstellation.signatureHoroscopeId]?.name ?? 'Signature Horoscope'}).`
                        : `Complete all ${selectedConstellation.starNodeIds.length} stars to unlock +1 Horoscope Socket and earn ${HOROSCOPE_BY_ID[selectedConstellation.signatureHoroscopeId]?.name ?? 'its signature Horoscope'}.`}
                    </p>
                  </div>
                )}

                {/* Flavor Lore */}
                <p className="text-xs text-slate-400 leading-relaxed">{selectedNode.lore}</p>

                {/* Primary Attune / Refund Action Button */}
                <div className="pt-1 space-y-2">
                  {selectedIsUnlocked ? (
                    selectedNode.id === homeOriginId ? (
                      <div className="min-h-[40px] rounded-lg border border-slate-700/80 bg-slate-900/60 px-3 flex items-center justify-center text-xs font-semibold text-amber-200">
                        Anchored · Starting Class Origin
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={!selectedRefundCheck.ok}
                        onClick={() => onToggleLoomNode?.(selectedNode.id)}
                        className="w-full min-h-[44px] rounded-lg border border-rose-500/45 bg-rose-950/50 hover:bg-rose-900/60 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold text-rose-200 transition-colors"
                      >
                        Unattune Star (+{selectedCost} Astral {selectedCost === 1 ? 'Pt' : 'Pts'})
                      </button>
                    )
                  ) : (
                    <button
                      type="button"
                      disabled={!selectedUnlockCheck.ok}
                      onClick={() => onToggleLoomNode?.(selectedNode.id)}
                      className="w-full min-h-[44px] rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-extrabold tracking-wide shadow-[0_0_16px_rgba(52,211,153,0.28)] disabled:shadow-none transition-colors"
                    >
                      Attune {selectedNode.kind === 'keystone' ? 'Astral Keystone' : 'Star'} (-{selectedCost}{' '}
                      {selectedCost === 1 ? 'Pt' : 'Pts'})
                    </button>
                  )}

                  {!selectedIsUnlocked && !selectedUnlockCheck.ok && selectedUnlockCheck.reason && (
                    <p className="text-[11px] text-amber-300/85 text-center">
                      {selectedUnlockCheck.reason}
                    </p>
                  )}
                  {selectedIsUnlocked &&
                    selectedNode.id !== homeOriginId &&
                    !selectedRefundCheck.ok &&
                    selectedRefundCheck.reason && (
                      <p className="text-[11px] text-slate-400 text-center">
                        {selectedRefundCheck.reason}
                      </p>
                    )}

                  {/* Quick-select list of adjacent affordable stars when player has unspent points */}
                  {availableNodes.length > 0 && selectedIsUnlocked && (
                    <div className="rounded-lg bg-emerald-950/25 border border-emerald-500/35 p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        <span>Ready to Attune ({bonuses.availablePoints} {bonuses.availablePoints === 1 ? 'Pt' : 'Pts'})</span>
                        <span className="text-emerald-200/75 font-normal normal-case">Tap star to inspect</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {availableNodes.slice(0, 6).map((cand) => {
                          const candCost = getLoomNodePointCost(cand.id, hero.archetype);
                          const candSign = cand.signId ? LOOM_CONSTELLATION_BY_SIGN[cand.signId] : null;
                          return (
                            <button
                              key={cand.id}
                              type="button"
                              onClick={() => focusNode(cand)}
                              className="min-h-[34px] px-2.5 py-1 rounded-md border border-emerald-400/45 bg-slate-900/85 hover:bg-emerald-950/70 text-[11px] font-semibold text-emerald-100 flex items-center gap-1.5 transition-colors"
                            >
                              {candSign && <span className="text-amber-300">{candSign.glyph}</span>}
                              <span>{cand.name}</span>
                              <span className="text-[10px] text-emerald-300 tabular-nums">
                                {candCost}pt
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Separated Loom Totals: Flat Stat Increases vs. Active Major Constellation Traits */}
                <div className="rounded-lg bg-slate-900/65 border border-slate-800 p-2.5 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                    Total Flat Star Bonuses
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] font-mono tabular-nums">
                    {[
                      { label: 'HP', val: bonuses.flat.hp, cls: 'text-emerald-300' },
                      { label: 'ATK', val: bonuses.flat.atk, cls: 'text-rose-300' },
                      { label: 'MAG', val: bonuses.flat.mag, cls: 'text-sky-300' },
                      { label: 'DEF', val: bonuses.flat.def, cls: 'text-amber-300' },
                      { label: 'RES', val: bonuses.flat.res, cls: 'text-violet-300' },
                      { label: 'SPD', val: bonuses.flat.spd, cls: 'text-teal-300' },
                      { label: 'WARD', val: bonuses.flat.ward, cls: 'text-cyan-300' },
                      { label: 'CRIT', val: bonuses.pct.critAdd, suffix: '%', cls: 'text-yellow-300' },
                    ].map((s) => (
                      <div
                        key={s.label}
                        className="rounded bg-slate-950/80 border border-slate-800/80 px-1 py-1"
                      >
                        <div className="text-[9px] text-slate-500">{s.label}</div>
                        <div className={`font-bold ${s.val > 0 ? s.cls : 'text-slate-600'}`}>
                          +{s.val}
                          {s.suffix ?? ''}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Active Major Constellation Traits & Keystones */}
                <div className="rounded-lg bg-slate-900/65 border border-amber-500/25 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-amber-300">
                    <span>Active Major Star Traits</span>
                    <span className="tabular-nums">
                      {bonuses.activeMajorTraits.length}/{TOTAL_LOOM_MAJOR_STARS}
                    </span>
                  </div>
                  {bonuses.activeMajorTraits.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      Attune Minor Star paths to reach Major Blessings and Apex Keystones.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-0.5">
                      {bonuses.activeMajorTraits.map((trait) => (
                        <div
                          key={trait.nodeId}
                          className="rounded border border-amber-500/25 bg-slate-950/70 px-2 py-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                            <span className="text-amber-200 truncate">{trait.title}</span>
                            <span className="text-[9.5px] shrink-0 text-slate-400">
                              {trait.signLabel} · {trait.kindLabel}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-slate-300 leading-snug mt-0.5">
                            {trait.rule}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Active Convergences & Cross-Constellation Synergies */}
                <div className="rounded-lg bg-slate-900/55 border border-slate-800/80 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <span>Convergence Synergies</span>
                    <span className="text-amber-300 tabular-nums">
                      {bonuses.activeConvergences.length}/{LOOM_CONVERGENCE_SYNERGIES.length}
                    </span>
                  </div>
                  <div className="space-y-1">
                    {LOOM_CONVERGENCE_SYNERGIES.map((conv) => {
                      const isActive =
                        completedSignSet.has(conv.signs[0]) && completedSignSet.has(conv.signs[1]);
                      const cA = LOOM_CONSTELLATION_BY_SIGN[conv.signs[0]];
                      const cB = LOOM_CONSTELLATION_BY_SIGN[conv.signs[1]];
                      return (
                        <div
                          key={conv.id}
                          className={`rounded px-2 py-1 text-[11px] border ${
                            isActive
                              ? 'border-amber-400/40 bg-amber-950/25 text-amber-100'
                              : 'border-slate-800/70 bg-slate-950/40 text-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 font-semibold">
                            <span>
                              {cA?.glyph ?? ''}
                              {cB?.glyph ?? ''} {conv.name}
                            </span>
                            <span className="text-[10px] opacity-85">
                              {isActive ? 'Awakened' : `${cA?.name} + ${cB?.name}`}
                            </span>
                          </div>
                          <div className="text-[10px] opacity-85 tabular-nums">{conv.summary}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              /* HOROSCOPE SOCKET TRAY & PICKER */
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">Horoscope Socket Tray</h3>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      Complete any constellation to unlock a socket (up to 12). Saved automatically in Activity Loadouts.
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-bold text-emerald-300 tabular-nums">
                    {unlockedSlotCount}/{LOOM_MAX_HOROSCOPE_SLOTS}
                  </span>
                </div>

                {/* Active Horoscope Utility Readout */}
                <div className="rounded-lg bg-slate-900/70 border border-slate-800 px-2.5 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] tabular-nums">
                  <span className="text-slate-400 font-semibold">Utility:</span>
                  <span className="text-emerald-300 font-bold">
                    +{bonuses.utility.lootLuckPct}% Luck
                  </span>
                  <span className="text-sky-300 font-bold">
                    +{bonuses.utility.xpGainPct}% EXP
                  </span>
                  {bonuses.utility.goldFindPct > 0 && (
                    <span className="text-amber-300 font-bold">
                      +{bonuses.utility.goldFindPct}% Gold
                    </span>
                  )}
                  {bonuses.utility.soulYieldPct > 0 && (
                    <span className="text-violet-300 font-bold">
                      +{bonuses.utility.soulYieldPct}% Souls
                    </span>
                  )}
                </div>

                {/* Compact Non-Stretching 4x3 Horoscope Socket Grid */}
                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: LOOM_MAX_HOROSCOPE_SLOTS }).map((_, idx) => {
                    const isUnlockedSlot = idx < unlockedSlotCount;
                    const slottedId = isUnlockedSlot
                      ? loomState.socketedHoroscopeIds[idx] ?? null
                      : null;
                    const slottedDef = slottedId ? HOROSCOPE_BY_ID[slottedId] : null;
                    const isPicked = activeSocketIndex === idx;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!isUnlockedSlot}
                        onClick={() => setActiveSocketIndex(isPicked ? null : idx)}
                        className={`aspect-square rounded-lg border flex flex-col items-center justify-center p-1 text-center transition-colors ${
                          !isUnlockedSlot
                            ? 'border-slate-800/80 bg-slate-950/60 text-slate-600 cursor-not-allowed'
                            : isPicked
                              ? 'border-emerald-400 bg-emerald-950/50 text-white'
                              : slottedDef
                                ? 'border-amber-400/55 bg-slate-900/90 hover:border-amber-300 text-slate-100'
                                : 'border-dashed border-slate-600 bg-slate-900/50 hover:border-emerald-400/70 text-slate-400'
                        }`}
                        title={
                          !isUnlockedSlot
                            ? `Socket ${idx + 1} locked — complete ${idx + 1} constellations`
                            : slottedDef
                              ? `${slottedDef.name}: ${slottedDef.bonuses.join(' · ')}`
                              : `Empty Horoscope Socket ${idx + 1} — tap to slot`
                        }
                      >
                        {!isUnlockedSlot ? (
                          <>
                            <Lock className="w-3.5 h-3.5 opacity-60 mb-0.5" />
                            <span className="text-[9px] font-semibold tabular-nums">#{idx + 1}</span>
                          </>
                        ) : slottedDef ? (
                          <>
                            <span
                              className="text-base leading-none mb-0.5"
                              style={{ color: HOROSCOPE_CAT_META[slottedDef.category].hex }}
                            >
                              {slottedDef.glyph}
                            </span>
                            <span className="text-[9px] font-bold leading-tight line-clamp-1 w-full">
                              {slottedDef.constellationName}
                            </span>
                            <span className="text-[8px] uppercase tracking-wider opacity-75">
                              {HOROSCOPE_CAT_META[slottedDef.category].label}
                            </span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5 text-emerald-400/75 mb-0.5" />
                            <span className="text-[9px] font-semibold">Slot {idx + 1}</span>
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Inline Horoscope Picker when an Unlocked Socket is Selected */}
                {activeSocketIndex !== null && activeSocketIndex < unlockedSlotCount ? (
                  <div className="rounded-lg border border-slate-700/90 bg-[#070c1d] p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-emerald-200">
                        Socket #{activeSocketIndex + 1} · Choose Horoscope
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveSocketIndex(null)}
                        className="p-1 text-slate-400 hover:text-white"
                        aria-label="Close picker"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Filter Bar */}
                    <div className="flex items-center gap-1 text-[11px]">
                      {(['all', 'stats', 'luck', 'exp'] as const).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setHoroscopeFilter(cat)}
                          className={`min-h-[30px] px-2.5 rounded-md font-semibold transition-colors ${
                            horoscopeFilter === cat
                              ? 'bg-slate-700 text-white'
                              : 'bg-slate-900 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {cat === 'all' ? 'All' : HOROSCOPE_CAT_META[cat].label}
                        </button>
                      ))}

                      {loomState.socketedHoroscopeIds[activeSocketIndex] && (
                        <button
                          type="button"
                          onClick={() => {
                            onSocketHoroscope?.(activeSocketIndex, null);
                            setActiveSocketIndex(null);
                          }}
                          className="ml-auto min-h-[30px] px-2 rounded-md border border-rose-500/40 text-rose-300 hover:bg-rose-950/60 font-semibold"
                        >
                          Unsocket
                        </button>
                      )}
                    </div>

                    {/* Collected Horoscopes List */}
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-0.5">
                      {ownedHoroscopes.length === 0 ? (
                        <p className="text-xs text-slate-500 py-2 text-center">
                          No collected Horoscopes in this category yet.
                        </p>
                      ) : (
                        ownedHoroscopes.map((horo) => {
                          const isCurrent =
                            loomState.socketedHoroscopeIds[activeSocketIndex] === horo.id;
                          const isElsewhere = !isCurrent && socketedSet.has(horo.id);
                          const catMeta = HOROSCOPE_CAT_META[horo.category];

                          return (
                            <button
                              key={horo.id}
                              type="button"
                              onClick={() => {
                                onSocketHoroscope?.(activeSocketIndex, horo.id);
                                setActiveSocketIndex(null);
                              }}
                              className={`w-full text-left rounded-md border p-2 transition-colors ${
                                isCurrent
                                  ? 'border-emerald-400 bg-emerald-950/40'
                                  : 'border-slate-800 bg-slate-900/75 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-slate-100 truncate">
                                  <span style={{ color: catMeta.hex }} className="mr-1">
                                    {horo.glyph}
                                  </span>
                                  {horo.name}
                                </span>
                                <span className={`text-[10px] font-bold shrink-0 ${catMeta.colorClass}`}>
                                  {isCurrent
                                    ? 'Slotted'
                                    : isElsewhere
                                      ? 'Move Here'
                                      : catMeta.label}
                                </span>
                              </div>
                              <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                                {formatHoroscopeShortEffects(horo.id)}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                ) : unlockedSlotCount === 0 ? (
                  <div className="rounded-lg border border-slate-800 bg-slate-900/50 p-3 text-xs text-slate-400 leading-relaxed">
                    Complete all 14 stars of any constellation on the sky panorama to illuminate it in gold and unlock your first Horoscope Socket.
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400">
                    Tap any unlocked socket above to slot, swap, or unsocket one of your{' '}
                    <strong className="text-slate-200 tabular-nums">
                      {loomState.ownedHoroscopeIds.length}/{HOROSCOPE_CODEX_ENTRIES.length}
                    </strong>{' '}
                    collected Horoscopes.
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );

  if (!isModal) {
    return loomContent;
  }

  const modalShell = (
    <div
      className="fixed inset-0 z-[90] bg-[#040714] flex flex-col w-screen h-[100dvh]"
      role="dialog"
      aria-modal="true"
      aria-label="Zodiac Astral Loom Full-Screen Map"
    >
      {loomContent}
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalShell, document.body);
  }

  return modalShell;
}
