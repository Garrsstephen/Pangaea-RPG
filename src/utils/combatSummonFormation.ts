export interface SummonFormationSlot {
  /** Horizontal anchor percentage inside the formation pocket (0 = left edge, 100 = right edge). */
  leftPct: number;
  /** Vertical floor elevation in pixels relative to the summoner's baseline (positive = further back/up on the arena floor, negative = closer foreground). */
  bottomPx: number;
  /** Subtle 2.5D depth perspective scale (back-row summons slightly smaller, foreground summons slightly larger). */
  depthScale: number;
  /** Layering order derived from floor depth so foreground units always stand cleanly in front of rear units. */
  zIndex: number;
  /** Organic desynchronized idle breathing phase offset in seconds. */
  idleDelaySec: number;
  /** Organic desynchronized idle breathing cycle duration in seconds. */
  idleDurationSec: number;
}

export interface SummonFormationContainerStyle {
  /** Responsive Tailwind classes sizing the compact crescent pocket around the summoner. */
  stageSizeClass: string;
}

const PRESET_SLOTS: Record<number, readonly { xPct: number; bottomPx: number; depthScale: number; zIndex: number }[]> = {
  1: [{ xPct: 48, bottomPx: 6, depthScale: 1.0, zIndex: 14 }],
  2: [
    { xPct: 24, bottomPx: 40, depthScale: 0.9, zIndex: 10 },
    { xPct: 74, bottomPx: -4, depthScale: 1.02, zIndex: 16 },
  ],
  3: [
    { xPct: 22, bottomPx: 50, depthScale: 0.87, zIndex: 9 },
    { xPct: 78, bottomPx: 18, depthScale: 0.96, zIndex: 13 },
    { xPct: 38, bottomPx: -12, depthScale: 1.04, zIndex: 18 },
  ],
  4: [
    { xPct: 18, bottomPx: 54, depthScale: 0.84, zIndex: 8 },
    { xPct: 72, bottomPx: 36, depthScale: 0.9, zIndex: 11 },
    { xPct: 28, bottomPx: -12, depthScale: 1.03, zIndex: 18 },
    { xPct: 82, bottomPx: -2, depthScale: 0.98, zIndex: 15 },
  ],
};

export function getSummonFormationContainerStyle(totalCount: number): SummonFormationContainerStyle {
  if (totalCount <= 1) {
    return { stageSizeClass: 'w-[84px] sm:w-[104px] h-[112px] sm:h-[132px]' };
  }
  if (totalCount === 2) {
    return { stageSizeClass: 'w-[116px] sm:w-[154px] h-[126px] sm:h-[148px]' };
  }
  if (totalCount === 3) {
    return { stageSizeClass: 'w-[132px] sm:w-[178px] h-[134px] sm:h-[160px]' };
  }
  if (totalCount === 4) {
    return { stageSizeClass: 'w-[146px] sm:w-[198px] h-[142px] sm:h-[168px]' };
  }
  return { stageSizeClass: 'w-[158px] sm:w-[218px] h-[148px] sm:h-[176px]' };
}

/**
 * Computes natural, depth-staggered crescent/vanguard-flank coordinates for active combat summons
 * so they cluster organically around their summoner instead of lining up in a flat horizontal row.
 */
export function getNaturalSummonFormationSlot(
  slotIdx: number,
  totalCount: number,
  side: 'hero' | 'enemy'
): SummonFormationSlot {
  const safeCount = Math.max(1, totalCount);
  const safeIdx = Math.max(0, Math.min(slotIdx, safeCount - 1));

  let xPct: number;
  let bottomPx: number;
  let depthScale: number;
  let zIndex: number;

  const preset = PRESET_SLOTS[safeCount];
  if (preset && preset[safeIdx]) {
    const p = preset[safeIdx];
    xPct = p.xPct;
    bottomPx = p.bottomPx;
    depthScale = p.depthScale;
    zIndex = p.zIndex;
  } else {
    // 5+ summons: organic 2-row curved crescent (back arc + staggered front vanguard arc)
    const backCount = Math.ceil(safeCount / 2);
    const frontCount = safeCount - backCount;
    const isBackRow = safeIdx < backCount;

    if (isBackRow) {
      const t = backCount <= 1 ? 0.5 : safeIdx / (backCount - 1);
      // Curve gently forward & downward toward outer flank
      xPct = Math.round(14 + t * 68);
      bottomPx = Math.round(56 - t * 18 + Math.sin(t * Math.PI) * 6);
      depthScale = Number((0.83 + t * 0.06).toFixed(2));
      zIndex = 7 + Math.round(t * 4);
    } else {
      const fIdx = safeIdx - backCount;
      const t = frontCount <= 1 ? 0.5 : fIdx / (frontCount - 1);
      // Stagger horizontally between back-row gaps and sit lower in foreground
      xPct = Math.round(24 + t * 62);
      bottomPx = Math.round(-14 + t * 18 - Math.sin(t * Math.PI) * 5);
      depthScale = Number((1.03 - t * 0.06).toFixed(2));
      zIndex = 19 - Math.round(t * 4);
    }
  }

  const leftPct = side === 'hero' ? xPct : 100 - xPct;
  const phaseSeed = (safeIdx * 0.73 + (side === 'enemy' ? 0.41 : 0)) % 2.4;

  return {
    leftPct,
    bottomPx,
    depthScale,
    zIndex,
    idleDelaySec: Number((-phaseSeed).toFixed(2)),
    idleDurationSec: Number((2.55 + (safeIdx % 4) * 0.22).toFixed(2)),
  };
}
