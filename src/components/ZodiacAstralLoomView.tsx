import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  HelpCircle,
  Lock,
  Maximize2,
  RotateCcw,
  Sparkles,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import type { AstralLoomDomainId, HeroBuildState } from '../types/game';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import {
  ALL_LOOM_NODES,
  HOROSCOPE_BY_ID,
  HOROSCOPE_EFFECT_BY_ID,
  LOOM_CONSTELLATION_BY_SIGN,
  LOOM_CONSTELLATIONS,
  LOOM_DOMAIN_BY_ID,
  LOOM_EDGES,
  LOOM_HORIZON_Y,
  LOOM_MAX_HOROSCOPE_SLOTS,
  LOOM_NODE_BY_ID,
  LOOM_SKY_DOMAINS,
  LOOM_VIEWBOX_HEIGHT,
  LOOM_VIEWBOX_WIDTH,
  canRefundLoomNode,
  canUnlockLoomNode,
  computeAstralLoomBonuses,
  formatLoomNodeBonuses,
  getClassOriginDomain,
  getClassOriginNodeId,
  getLoomNodePointCost,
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

const BACKGROUND_STARS: BgStar[] = (() => {
  const stars: BgStar[] = [];
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 150; i++) {
    const x = Math.round(rand() * (LOOM_VIEWBOX_WIDTH + 160) - 80);
    const y = Math.round(rand() * (LOOM_HORIZON_Y - 24) + 12);
    const r = rand() > 0.86 ? 2.1 : rand() > 0.55 ? 1.4 : 0.9;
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
];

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
  ],
  LOOM_VIEWBOX_HEIGHT + 40
);

const MID_RIDGE_PATH = buildSteppedRidgePath(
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
  ],
  LOOM_VIEWBOX_HEIGHT + 40
);

const FOREGROUND_EARTH_PATH = buildSteppedRidgePath(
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
  ],
  LOOM_VIEWBOX_HEIGHT + 40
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
    cy: 470,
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

  // Base vertical span at zoom = 1 is LOOM_VIEWBOX_HEIGHT (900), scaled cleanly by aspect on portrait
  const baseSpanH = aspect < 1 ? LOOM_VIEWBOX_HEIGHT * 0.92 : LOOM_VIEWBOX_HEIGHT;
  const vbH = baseSpanH / effectiveZoom;
  const vbW = vbH * aspect;

  // Clamp camera center so the player can always reach every edge of the 1800x900 sky
  const clampedCx = clamp(camera.cx, 120, LOOM_VIEWBOX_WIDTH - 120);
  const clampedCy = clamp(camera.cy, 120, LOOM_VIEWBOX_HEIGHT - 95);
  const vbX = clampedCx - vbW / 2;
  const vbY = clampedCy - vbH / 2;

  // Discrete Escape key handler when presented as a dedicated pop-out modal
  useEffect(() => {
    if (!isModal || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModal, onClose]);

  // Pointer pan + two-finger pinch zoom handling
  // IMPORTANT: Never call setPointerCapture on pointerdown! Capturing immediately retargets
  // pointerup/click away from SVG <g> star nodes and makes stars unclickable on desktop & mobile.
  // Only capture once the pointer moves past the drag threshold (8px) or a 2-finger pinch begins.
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const capturedPointerIdsRef = useRef<Set<number>>(new Set());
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
          120,
          LOOM_VIEWBOX_WIDTH - 120
        );
        const nextCy = clamp(
          dragStartRef.current.cy - dyPx * unitsPerPxY,
          120,
          LOOM_VIEWBOX_HEIGHT - 95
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
        cy: 455,
        zoom: aspect < 1 ? 1.15 : 1.25,
      });
    },
    [aspect]
  );

  const focusNode = useCallback((node: AstralLoomNodeDef) => {
    setSelectedNodeId(node.id);
    setDockTab('inspector');
    setCamera((prev) => ({
      cx: clamp(node.x, 120, LOOM_VIEWBOX_WIDTH - 120),
      cy: clamp(node.y, 120, LOOM_VIEWBOX_HEIGHT - 95),
      zoom: Math.max(prev.zoom, 1.32),
    }));
  }, []);

  const handleSelectNode = useCallback(
    (node: AstralLoomNodeDef) => {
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
  const selectedBonusStrings = useMemo(
    () => formatLoomNodeBonuses(selectedNode),
    [selectedNode]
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

  // All nodes currently reachable AND affordable with available Astral Points
  const availableNodes = useMemo(() => {
    const out: AstralLoomNodeDef[] = [];
    for (const id of reachableSet) {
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
  }, [bonuses.availablePoints, hero.archetype, homeDomainId, reachableSet]);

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

  const loomContent = (
    <div
      className={`flex flex-col w-full min-h-0 bg-[#050814] text-slate-100 overflow-hidden ${
        isModal
          ? 'h-full max-w-[1460px] max-h-[96dvh] rounded-xl border border-indigo-400/35 shadow-[0_24px_80px_rgba(0,0,0,0.88)]'
          : 'h-full'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Subtle compositor-only star twinkle & available-node pulse keyframes */}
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
        .loom-twinkle-a { animation: loomTwinkleA 4.6s ease-in-out infinite; }
        .loom-twinkle-b { animation: loomTwinkleB 6.2s ease-in-out infinite; }
        .loom-avail-pulse { animation: loomAvailPulse 2.1s ease-in-out infinite; }
      `}</style>

      {/* Top Slim Observatory Bar */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2 bg-[#080d1f] border-b border-slate-800/80">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 min-w-0">
          {isModal && onBackToMenu && (
            <button
              type="button"
              onClick={onBackToMenu}
              className="min-h-[34px] px-2.5 rounded-md border border-slate-700/80 bg-slate-900/80 hover:bg-slate-800 text-[11px] font-semibold text-slate-200 flex items-center gap-1 transition-colors shrink-0"
              title="Back to Player Menu"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Menu</span>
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
              title="Earn 1 Astral Point every Tier (T1–T10), then at Tier 10 earn +1 Point every 2 levels up to Lv. 250."
            >
              {bonuses.availablePoints} Astral {bonuses.availablePoints === 1 ? 'Pt' : 'Pts'}
              <span className="hidden xl:inline font-normal text-slate-400">
                {' '}
                ({bonuses.spentPoints}/{bonuses.totalPoints})
              </span>
            </span>
            <span className="hidden lg:inline text-slate-600">·</span>
            <span className="hidden lg:inline text-[10.5px] text-slate-400">
              1 Pt/Tier · T10: +1/2 Lv (to 250)
            </span>
            <span className="text-slate-600">·</span>
            <span>
              Signs <strong className="text-slate-100">{bonuses.completedSignIds.length}/12</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span>
              Horoscopes{' '}
              <strong className="text-emerald-300">
                {filledHoroscopeCount}/{unlockedSlotCount}
              </strong>
            </span>
            {bonuses.utility.lootLuckPct > 0 && (
              <>
                <span className="hidden md:inline text-slate-600">·</span>
                <span className="hidden md:inline text-emerald-300">
                  +{bonuses.utility.lootLuckPct}% Luck
                </span>
              </>
            )}
            {bonuses.utility.xpGainPct > 0 && (
              <>
                <span className="hidden md:inline text-slate-600">·</span>
                <span className="hidden md:inline text-sky-300">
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
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Guide</span>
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
          className="relative flex-1 min-h-[245px] lg:min-h-0 overflow-hidden select-none touch-none cursor-grab active:cursor-grabbing bg-[#040714]"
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
            <g transform="rotate(-14 900 360)">
              <rect
                x={-160}
                y={220}
                width={2120}
                height={190}
                rx={95}
                fill="url(#loomMilkyWay)"
              />
            </g>

            {/* Three Subtly Tinted Sky Sectors */}
            <ellipse cx={308} cy={430} rx={300} ry={285} fill="url(#nebulaPhysical)" />
            <ellipse cx={900} cy={430} rx={310} ry={285} fill="url(#nebulaMagic)" />
            <ellipse cx={1492} cy={430} rx={300} ry={285} fill="url(#nebulaSummon)" />

            {/* Concentric Polar Astrolabe Rings & Equatorial Chart Lines */}
            <g pointerEvents="none" stroke="#c8b07b" fill="none">
              {[120, 235, 355, 480, 615].map((r) => (
                <circle key={r} cx={900} cy={445} r={r} strokeOpacity={0.13} strokeWidth={1.1} />
              ))}
              {Array.from({ length: 12 }).map((_, idx) => {
                const rad = (idx * Math.PI) / 6;
                return (
                  <line
                    key={idx}
                    x1={900}
                    y1={445}
                    x2={900 + Math.cos(rad) * 635}
                    y2={445 + Math.sin(rad) * 635}
                    strokeOpacity={0.1}
                    strokeWidth={1}
                  />
                );
              })}
              <line x1={34} y1={445} x2={1766} y2={445} strokeOpacity={0.16} strokeWidth={1.1} />
            </g>

            {/* Outer Gilded Chart Border & Top Pangaea Celestial Star Map Plaque */}
            <g pointerEvents="none">
              <path
                d="M 22 44 L 44 22 L 516 22 L 538 44 M 1262 44 L 1284 22 L 1756 22 L 1778 44 L 1778 866 L 1756 882 L 44 882 L 22 866 Z"
                fill="none"
                stroke="#d6bd84"
                strokeOpacity={0.34}
                strokeWidth={1.6}
              />
              <path
                d="M 548 16 L 1252 16 L 1278 52 L 1252 88 L 548 88 L 522 52 Z"
                fill="#071022"
                fillOpacity={0.84}
                stroke="#d6bd84"
                strokeOpacity={0.62}
                strokeWidth={1.6}
              />
              <text
                x={900}
                y={48}
                textAnchor="middle"
                fill="#f6e6be"
                fillOpacity={0.94}
                fontSize={22}
                fontWeight={700}
                letterSpacing={3.4}
              >
                PANGAEA CELESTIAL STAR MAP
              </text>
              <text
                x={900}
                y={71}
                textAnchor="middle"
                fill="#c8b07b"
                fillOpacity={0.78}
                fontSize={11}
                fontWeight={600}
                letterSpacing={2.8}
              >
                ASTRAL LOOM REFERENCE CHART
              </text>
            </g>

            {/* Three Tall Gilded Arched Domain Frames */}
            {LOOM_SKY_DOMAINS.map((dom) => {
              const isHome = dom.id === homeDomainId;
              const leftX = dom.id === 'physical' ? 34 : dom.id === 'magic' ? 612 : 1218;
              const rightX = dom.id === 'physical' ? 582 : dom.id === 'magic' ? 1188 : 1766;
              const midX = (leftX + rightX) / 2;
              const outerArch = `M ${leftX} 768 L ${leftX} 222 Q ${midX} 92 ${rightX} 222 L ${rightX} 768`;
              const innerArch = `M ${leftX + 10} 768 L ${leftX + 10} 230 Q ${midX} 106 ${rightX - 10} 230 L ${rightX - 10} 768`;
              const bannerOuter = `M ${midX - 158} 170 Q ${midX} 126 ${midX + 158} 170 L ${midX + 138} 206 Q ${midX} 168 ${midX - 138} 206 Z`;

              return (
                <g key={dom.id} pointerEvents="none">
                  <path
                    d={outerArch}
                    fill="none"
                    stroke={isHome ? '#f4d998' : '#c8b07b'}
                    strokeOpacity={isHome ? 0.62 : 0.36}
                    strokeWidth={isHome ? 2.2 : 1.6}
                  />
                  <path
                    d={innerArch}
                    fill="none"
                    stroke={isHome ? dom.accentHex : '#c8b07b'}
                    strokeOpacity={isHome ? 0.32 : 0.2}
                    strokeWidth={1.1}
                  />
                  <path
                    d={bannerOuter}
                    fill="#081124"
                    fillOpacity={0.86}
                    stroke={isHome ? '#f4d998' : '#c8b07b'}
                    strokeOpacity={isHome ? 0.72 : 0.44}
                    strokeWidth={1.4}
                  />
                  <text
                    x={midX}
                    y={176}
                    textAnchor="middle"
                    fill={isHome ? '#fef0c7' : '#e6d6b3'}
                    fillOpacity={isHome ? 0.96 : 0.84}
                    fontSize={16}
                    fontWeight={700}
                    letterSpacing={2.4}
                  >
                    {dom.name.toUpperCase()}
                    {isHome ? ' · ORIGIN' : ''}
                  </text>
                  <text
                    x={midX}
                    y={202}
                    textAnchor="middle"
                    fill={dom.accentHex}
                    fillOpacity={0.74}
                    fontSize={10.5}
                    fontWeight={600}
                    letterSpacing={1.4}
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
                <rect x={256} y={728} width={10} height={36} />
                <rect x={282} y={724} width={10} height={40} />
                <rect x={252} y={718} width={44} height={9} />
                <rect x={312} y={732} width={8} height={32} />
                <rect x={332} y={738} width={9} height={26} />
              </g>

              {/* Central Magic Observatory Ruins (Astrolabe Pillar & Twin Arches) */}
              <g fill="#1b264e" shapeRendering="crispEdges">
                <rect x={844} y={726} width={10} height={36} />
                <rect x={866} y={722} width={10} height={40} />
                <rect x={840} y={716} width={40} height={8} />
                <rect x={924} y={722} width={10} height={40} />
                <rect x={946} y={726} width={10} height={36} />
                <rect x={920} y={716} width={40} height={8} />
                {/* Ruined Astrolabe Pedestal */}
                <rect x={894} y={734} width={12} height={28} />
                <rect x={888} y={744} width={24} height={6} />
              </g>

              {/* East Summon Stone Circle Monoliths */}
              <g fill="#172442" shapeRendering="crispEdges">
                <rect x={1456} y={726} width={9} height={38} />
                <rect x={1476} y={734} width={8} height={30} />
                <rect x={1518} y={724} width={10} height={40} />
                <rect x={1540} y={730} width={9} height={34} />
                <rect x={1514} y={718} width={38} height={8} />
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
                        strokeWidth={6}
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
                        strokeWidth={2.4}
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
                      strokeWidth={isBridge ? 2.2 : 2.6}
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
                      strokeOpacity={0.44}
                      strokeWidth={1.6}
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
                    strokeOpacity={isBridge ? 0.14 : 0.24}
                    strokeWidth={isBridge ? 1.1 : 1.35}
                    strokeDasharray={isBridge ? '3 7' : undefined}
                  />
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

            {/* CELESTIAL NODES: HORIZON ORIGINS, STARS & FACETED ASTRAL KEYSTONES */}
            <g>
              {ALL_LOOM_NODES.map((node) => {
                const isUnlocked = unlockedSet.has(node.id);
                const isReachable = reachableSet.has(node.id);
                const isAffordable = availableNodeIdSet.has(node.id);
                const isSelected = node.id === selectedNode.id;
                const isHomeOrigin = node.id === homeOriginId;
                const isSignCompleted = Boolean(node.signId && completedSignSet.has(node.signId));
                const domainAccent = LOOM_DOMAIN_BY_ID[node.domainId].accentHex;
                const fillTone = isSignCompleted
                  ? '#FCD34D'
                  : isUnlocked
                    ? domainAccent
                    : isAffordable
                      ? '#FEF08A'
                      : isReachable
                        ? '#e2e8f0'
                        : '#475569';

                return (
                  <g
                    key={node.id}
                    data-loom-node={node.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.name}${isUnlocked ? ' (Attuned)' : isAffordable ? ' (Available to Attune)' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectNode(node);
                    }}
                    onKeyDown={(e) => {
                      if (e.repeat) return;
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSelectNode(node);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {/* Generous Invisible Mobile & Desktop Touch Target */}
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={node.kind === 'origin' ? 34 : node.kind === 'keystone' ? 30 : 28}
                      fill="transparent"
                      pointerEvents="all"
                    />

                    {/* Selection Halo */}
                    {isSelected && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.kind === 'star' ? 18 : 25}
                        fill="none"
                        stroke="#F8FAFC"
                        strokeWidth={2.2}
                        strokeDasharray="4 3"
                        strokeOpacity={0.94}
                        pointerEvents="none"
                      />
                    )}

                    {/* Available & Affordable Beacon Ring (Pulsing Emerald/Gold) */}
                    {isAffordable && (
                      <g pointerEvents="none" className="loom-avail-pulse">
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.kind === 'star' ? 16 : 23}
                          fill="#34D399"
                          fillOpacity={0.14}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.kind === 'star' ? 14.5 : 21.5}
                          fill="none"
                          stroke="#34D399"
                          strokeWidth={2}
                          strokeOpacity={0.92}
                        />
                      </g>
                    )}

                    {/* Reachable (needs more points) Guide Ring */}
                    {!isUnlocked && isReachable && !isAffordable && (
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={node.kind === 'star' ? 13 : 20}
                        fill="none"
                        stroke={domainAccent}
                        strokeWidth={1.4}
                        strokeOpacity={0.55}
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
                          fillOpacity={isUnlocked ? 0.2 : 0.08}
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

                    {/* FACETED ASTRAL KEYSTONE NODE */}
                    {node.kind === 'keystone' && (
                      <g>
                        {(isUnlocked || isSignCompleted) && (
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={21}
                            fill={isSignCompleted ? '#F59E0B' : domainAccent}
                            fillOpacity={0.22}
                          />
                        )}
                        <polygon
                          points={buildOctagonPoints(node.x, node.y, 15.5)}
                          fill={isUnlocked ? (isSignCompleted ? '#78350f' : '#0f172a') : '#0b1122'}
                          stroke={fillTone}
                          strokeWidth={isUnlocked ? 2.4 : 1.5}
                          filter={isSignCompleted ? 'url(#goldGlow)' : isUnlocked ? 'url(#starSoftGlow)' : undefined}
                        />
                        <polygon
                          points={buildFourPointStar(node.x, node.y, 10.5, 4.2)}
                          fill={fillTone}
                          fillOpacity={isUnlocked ? 0.96 : 0.55}
                        />
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={2.8}
                          fill={isUnlocked ? '#ffffff' : '#94a3b8'}
                        />
                      </g>
                    )}

                    {/* STANDARD CONSTELLATION STAR */}
                    {node.kind === 'star' && (
                      <g>
                        {(isUnlocked || isSignCompleted) && (
                          <circle
                            cx={node.x}
                            cy={node.y}
                            r={12}
                            fill={isSignCompleted ? '#F59E0B' : domainAccent}
                            fillOpacity={0.2}
                          />
                        )}
                        <polygon
                          points={buildFourPointStar(node.x, node.y, 9.5, 3.6)}
                          fill={fillTone}
                          stroke={isUnlocked ? '#ffffff' : '#1e293b'}
                          strokeWidth={isUnlocked ? 0.9 : 0.8}
                          filter={isUnlocked ? 'url(#starSoftGlow)' : undefined}
                        />
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Floating Sky Domain Quick-Focus Controls (Top-Left of Panorama) */}
          <div className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-[#070c1d]/88 backdrop-blur-sm border border-slate-800/90 rounded-lg p-1 shadow-lg">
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

          {/* Floating Zoom Controls (Top-Right of Panorama) */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 bg-[#070c1d]/88 backdrop-blur-sm border border-slate-800/90 rounded-lg p-1 shadow-lg">
            <button
              type="button"
              onClick={() =>
                setCamera((p) => ({ ...p, zoom: clamp(p.zoom * 1.22, minZoom, maxZoom) }))
              }
              className="w-9 h-9 rounded-md flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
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
              className="w-9 h-9 rounded-md flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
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
                  cy: 470,
                  zoom: 1.22,
                })
              }
              className="w-9 h-9 rounded-md flex items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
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
              className="hidden sm:flex w-9 h-9 rounded-md items-center justify-center text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
              aria-label="View full night sky"
              title="View Full Panorama"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {/* Subtle Bottom-Left Interaction Hint */}
          <div className="pointer-events-none absolute bottom-2 left-2.5 text-[10px] text-slate-300/85 hidden sm:block">
            {availableNodes.length > 0
              ? 'Tap any pulsing green star to inspect · Tap again or press Attune to spend Astral Points'
              : 'Drag to pan · Scroll or pinch to zoom · Tap any star to inspect'}
          </div>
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
                    <span className="text-slate-400 tabular-nums">
                      {selectedNode.kind === 'origin'
                        ? selectedNode.id === homeOriginId
                          ? 'Class Origin'
                          : `${selectedCost} Pt Bridge`
                        : selectedNode.kind === 'keystone'
                          ? `Astral Keystone · ${selectedCost} Pts`
                          : `Star · ${selectedCost} Pt`}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white leading-tight">
                    {selectedNode.name}
                  </h3>
                  <p className="text-xs text-slate-400">{selectedNode.subtitle}</p>
                </div>

                {/* Keystone Build-Defining Rule Callout */}
                {selectedNode.kind === 'keystone' && selectedNode.keystoneRule && (
                  <div className="rounded-lg bg-amber-950/35 border border-amber-500/35 p-2.5">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-0.5">
                      {selectedNode.keystoneTitle ?? 'Astral Keystone'}
                    </div>
                    <p className="text-xs text-amber-100/90 leading-relaxed">
                      {selectedNode.keystoneRule}
                    </p>
                  </div>
                )}

                {/* Flat & Percentage Stat Bonuses */}
                {selectedBonusStrings.length > 0 && (
                  <div className="rounded-lg bg-slate-900/75 border border-slate-800 p-2.5 space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Attunement Bonuses
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs font-semibold text-slate-100 tabular-nums">
                      {selectedBonusStrings.map((line) => (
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
                        : `Complete all 5 stars to unlock +1 Horoscope Socket and earn ${HOROSCOPE_BY_ID[selectedConstellation.signatureHoroscopeId]?.name ?? 'its signature Horoscope'}.`}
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

                {/* Active Loom Totals Strip */}
                <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 leading-relaxed">
                  <span className="font-semibold text-slate-300">Active Loom:</span>{' '}
                  <span className="tabular-nums">{bonuses.summaryText}</span>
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
                    Complete all 5 stars of any constellation on the sky panorama to illuminate it in gold and unlock your first Horoscope Socket.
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

  return (
    <div
      className="fixed inset-0 z-40 bg-[#020510]/86 backdrop-blur-md flex items-center justify-center p-1.5 sm:p-3 safe-area-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Zodiac Astral Loom"
      onClick={() => onClose?.()}
    >
      {loomContent}
    </div>
  );
}
