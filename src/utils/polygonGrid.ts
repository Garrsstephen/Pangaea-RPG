export interface Point2D {
  x: number;
  y: number;
}

// Fast deterministic integer hash returning [-1, 1]
export function hash2D(ix: number, iy: number, seed = 0): number {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return ((h & 0xffff) / 32767.5) - 1;
}

// Fast unsigned [0, 1) hash for deterministic organic variation
export function unitHash2D(ix: number, iy: number, seed = 0): number {
  let h = (ix * 1597334677 + iy * 3812015801 + seed * 2971215073) | 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = h ^ (h >>> 13);
  return (h >>> 0) / 4294967296;
}

export function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Shared grid corner perturbed organically so adjacent polygons meet with zero seams
export function getVertexPoint(vx: number, vy: number, tilePx: number): Point2D {
  const ox = hash2D(vx, vy, 11) * tilePx * 0.22;
  const oy = hash2D(vx, vy, 29) * tilePx * 0.22;
  return {
    x: vx * tilePx + ox,
    y: vy * tilePx + oy,
  };
}

// Shared midpoint of edge starting at corner (cx, cy) going East (isHoriz=true) or South (isHoriz=false)
export function getEdgeMidPoint(cx: number, cy: number, isHoriz: boolean, tilePx: number): Point2D {
  const a = getVertexPoint(cx, cy, tilePx);
  const b = isHoriz ? getVertexPoint(cx + 1, cy, tilePx) : getVertexPoint(cx, cy + 1, tilePx);
  const mx = (a.x + b.x) * 0.5;
  const my = (a.y + b.y) * 0.5;
  const seed = isHoriz ? 73 : 137;
  const perp = hash2D(cx, cy, seed) * tilePx * 0.13;
  const tang = hash2D(cx, cy, seed + 19) * tilePx * 0.06;
  return isHoriz
    ? { x: mx + tang, y: my + perp }
    : { x: mx + perp, y: my + tang };
}

// 8-gon organic irregular polygon for tile (x, y)
export function getCellPolygon(x: number, y: number, tilePx: number): Point2D[] {
  const tl = getVertexPoint(x, y, tilePx);
  const tm = getEdgeMidPoint(x, y, true, tilePx);
  const tr = getVertexPoint(x + 1, y, tilePx);
  const rm = getEdgeMidPoint(x + 1, y, false, tilePx);
  const br = getVertexPoint(x + 1, y + 1, tilePx);
  const bm = getEdgeMidPoint(x, y + 1, true, tilePx);
  const bl = getVertexPoint(x, y + 1, tilePx);
  const lm = getEdgeMidPoint(x, y, false, tilePx);
  return [tl, tm, tr, rm, br, bm, bl, lm];
}

export function getCellCentroid(x: number, y: number, tilePx: number): Point2D {
  const poly = getCellPolygon(x, y, tilePx);
  let sx = 0;
  let sy = 0;
  for (let i = 0; i < poly.length; i++) {
    sx += poly[i].x;
    sy += poly[i].y;
  }
  return { x: sx / poly.length, y: sy / poly.length };
}

export function traceCellPolygon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  tilePx: number,
  camX: number,
  camY: number
): void {
  const poly = getCellPolygon(x, y, tilePx);
  ctx.beginPath();
  ctx.moveTo(poly[0].x - camX, poly[0].y - camY);
  for (let i = 1; i < poly.length; i++) {
    ctx.lineTo(poly[i].x - camX, poly[i].y - camY);
  }
  ctx.closePath();
}

export function pointInPolygon(px: number, py: number, poly: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;
    const intersect =
      yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function findPolygonAtWorldPoint(
  worldX: number,
  worldY: number,
  tilePx: number,
  mapWidth: number,
  mapHeight: number
): { x: number; y: number } {
  const baseTx = Math.floor(worldX / tilePx);
  const baseTy = Math.floor(worldY / tilePx);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const tx = baseTx + dx;
      const ty = baseTy + dy;
      if (tx < -1 || ty < -1 || tx > mapWidth || ty > mapHeight) continue;
      if (pointInPolygon(worldX, worldY, getCellPolygon(tx, ty, tilePx))) {
        return { x: tx, y: ty };
      }
    }
  }
  return { x: baseTx, y: baseTy };
}

// Organic off-grid sub-polygon spawn anchor for roaming mobs (bosses stay centered on landmark)
export function getMobWorldPos(
  ent: {
    id: string;
    x: number;
    y: number;
    isBoss?: boolean;
    jitterX?: number;
    jitterY?: number;
  },
  tilePx: number,
  isTileWalkable?: (tx: number, ty: number) => boolean
): Point2D {
  const center = getCellCentroid(ent.x, ent.y, tilePx);
  if (ent.isBoss) return center;

  let jx = ent.jitterX;
  let jy = ent.jitterY;
  if (jx === undefined || jy === undefined) {
    const hAngle = hashString(`${ent.id}_ang`);
    const hRad = hashString(`${ent.id}_rad`);
    const hSk = hashString(`${ent.id}_sk`);
    const angle = ((hAngle & 0xffff) / 65536) * Math.PI * 2;
    const dist = 0.08 + ((hRad & 0xffff) / 65536) * 0.30;
    const skewX = 0.8 + ((hSk & 0xff) / 255) * 0.4;
    const skewY = 0.8 + (((hSk >>> 8) & 0xff) / 255) * 0.4;
    jx = Math.cos(angle) * dist * skewX;
    jy = Math.sin(angle) * dist * skewY;
  }

  // Gently pull back toward centroid if jitter points toward non-walkable water/cliff
  if (isTileWalkable) {
    if (jx > 0.14 && !isTileWalkable(ent.x + 1, ent.y)) jx *= 0.25;
    else if (jx < -0.14 && !isTileWalkable(ent.x - 1, ent.y)) jx *= 0.25;
    if (jy > 0.14 && !isTileWalkable(ent.x, ent.y + 1)) jy *= 0.25;
    else if (jy < -0.14 && !isTileWalkable(ent.x, ent.y - 1)) jy *= 0.25;
  }

  return {
    x: center.x + jx * tilePx,
    y: center.y + jy * tilePx,
  };
}

export interface MobAsyncMotionState {
  dx: number;
  dy: number;
  bobY: number;
  scaleX: number;
  scaleY: number;
  jitterDx: number;
  jitterDy: number;
  facingLeft: boolean;
}

export function getMobAsyncMotion(
  ent: {
    id: string;
    isBoss?: boolean;
    isRaid?: boolean;
    aiStance?: 'static' | 'breathe' | 'patrol' | 'prowl';
    bobSpeed?: number;
    bobPhase?: number;
    idleDelayMs?: number;
  },
  nowMs: number,
  tilePx: number,
  reducedMotion = false
): MobAsyncMotionState {
  if (reducedMotion) {
    const hFace = hashString(`${ent.id}_face`);
    return {
      dx: 0,
      dy: 0,
      bobY: 0,
      scaleX: 1,
      scaleY: 1,
      jitterDx: 0,
      jitterDy: 0,
      facingLeft: (hFace & 1) === 1,
    };
  }

  const hStance = hashString(`${ent.id}_stance`);
  const hSpeed = hashString(`${ent.id}_spd`);
  const hPhase = hashString(`${ent.id}_phs`);
  const hIdle = hashString(`${ent.id}_idl`);

  const stanceRoll = (hStance % 100) / 100;
  const stance =
    ent.aiStance ??
    (ent.isBoss || ent.isRaid
      ? 'breathe'
      : stanceRoll < 0.24
      ? 'static'
      : stanceRoll < 0.54
      ? 'breathe'
      : stanceRoll < 0.80
      ? 'patrol'
      : 'prowl');

  const bobSpeed = ent.bobSpeed ?? (0.58 + ((hSpeed & 0xffff) / 65536) * 0.92);
  const bobPhase = ent.bobPhase ?? (((hPhase & 0xffff) / 65536) * Math.PI * 2);
  const idleDelayMs = ent.idleDelayMs ?? (900 + (hIdle % 2800));
  const baseFacingLeft = ((hStance >>> 4) & 1) === 1;

  // Dynamic continuous breathing & subtle organic jitter driven by per-entity bobSpeed & bobPhase
  const timeSec = nowMs / 1000;
  const breathAngle = timeSec * bobSpeed * 2.55 + bobPhase;
  const rawBreath = (Math.sin(breathAngle) + 0.16 * Math.sin(breathAngle * 2)) / 1.12;
  const inhaleAmount = Math.max(0, rawBreath);

  const isHeavyBoss = Boolean(ent.isRaid || ent.isBoss);
  const ampY = ent.isRaid ? 0.056 : ent.isBoss ? 0.048 : stance === 'static' ? 0.026 : stance === 'prowl' ? 0.048 : 0.042;
  const ampX = ent.isRaid ? 0.032 : ent.isBoss ? 0.028 : stance === 'static' ? 0.015 : stance === 'prowl' ? 0.028 : 0.024;
  const bobAmp = ent.isRaid ? 1.65 : ent.isBoss ? 1.35 : stance === 'static' ? 0.45 : stance === 'prowl' ? 1.15 : 1.0;
  const jitterAmp = ent.isRaid ? 0.45 : ent.isBoss ? 0.4 : stance === 'static' ? 0.18 : stance === 'prowl' ? 0.65 : 0.35;

  const scaleY = 1 + rawBreath * ampY;
  const scaleX = 1 - rawBreath * ampX;
  const breathBobY = -inhaleAmount * bobAmp;

  const jitterAngle = timeSec * bobSpeed * 5.2 + bobPhase * 1.7;
  const jitterDx = Math.sin(jitterAngle) * jitterAmp;
  const jitterDy = Math.cos(jitterAngle * 1.35 + bobPhase) * (jitterAmp * 0.45);

  // Static sentinels hold steady ground while still subtly breathing in place
  if (stance === 'static') {
    const cycleMs = 4200 + (hIdle % 3500);
    const localT = (nowMs + bobPhase * 900) % cycleMs;
    const lookAround = localT > cycleMs - 950;
    return {
      dx: 0,
      dy: 0,
      bobY: breathBobY,
      scaleX,
      scaleY,
      jitterDx,
      jitterDy,
      facingLeft: lookAround ? !baseFacingLeft : baseFacingLeft,
    };
  }

  // Breathe: expressive chest-heave pulse + intensified inhale crest during active breath window
  if (stance === 'breathe') {
    const breathDuration = Math.round(1400 / bobSpeed);
    const totalPeriod = breathDuration + idleDelayMs;
    const local = (nowMs + bobPhase * 1000) % totalPeriod;
    const burst = local < breathDuration ? Math.sin((local / breathDuration) * Math.PI) : 0;
    const burstScaleBoost = burst * (isHeavyBoss ? 0.02 : 0.014);
    return {
      dx: 0,
      dy: 0,
      bobY: breathBobY - burst * (isHeavyBoss ? 0.75 : 0.45),
      scaleX: scaleX - burstScaleBoost * 0.6,
      scaleY: scaleY + burstScaleBoost,
      jitterDx,
      jitterDy,
      facingLeft: baseFacingLeft,
    };
  }

  // Patrol: drifts gently around sub-polygon clearing, breathing smoothly at rest and while stepping
  if (stance === 'patrol') {
    const patrolMoveMs = Math.round(2400 / bobSpeed);
    const totalCycle = patrolMoveMs + idleDelayMs;
    const shiftNow = nowMs + bobPhase * 1200;
    const cycleIdx = Math.floor(shiftNow / totalCycle);
    const local = shiftNow % totalCycle;
    const radius = tilePx * (0.09 + ((hSpeed >>> 8) & 0xff) / 255 * 0.09);
    const angA = ((hashString(`${ent.id}_p${cycleIdx}`) & 0xffff) / 65536) * Math.PI * 2;
    const angB = ((hashString(`${ent.id}_p${cycleIdx + 1}`) & 0xffff) / 65536) * Math.PI * 2;
    const ax = Math.cos(angA) * radius;
    const ay = Math.sin(angA) * radius * 0.7;
    const bx = Math.cos(angB) * radius;
    const by = Math.sin(angB) * radius * 0.7;

    if (local >= patrolMoveMs) {
      return {
        dx: bx,
        dy: by,
        bobY: breathBobY,
        scaleX,
        scaleY,
        jitterDx,
        jitterDy,
        facingLeft: bx < ax ? true : bx > ax ? false : baseFacingLeft,
      };
    }

    const t = local / patrolMoveMs;
    const smoothT = t * t * (3 - 2 * t);
    const stepLift = Math.max(0, Math.sin(t * Math.PI * 4)) * 0.85;
    return {
      dx: ax + (bx - ax) * smoothT,
      dy: ay + (by - ay) * smoothT,
      bobY: breathBobY - stepLift,
      scaleX,
      scaleY,
      jitterDx,
      jitterDy,
      facingLeft: bx < ax,
    };
  }

  // Prowl: alert pacing sway + dynamic breathing & jitter
  const prowlWindow = Math.round(1150 / bobSpeed);
  const fullWindow = prowlWindow + Math.round(idleDelayMs * 0.65);
  const local = (nowMs + bobPhase * 1100) % fullWindow;
  if (local >= prowlWindow) {
    return {
      dx: 0,
      dy: 0,
      bobY: breathBobY,
      scaleX,
      scaleY,
      jitterDx,
      jitterDy,
      facingLeft: baseFacingLeft,
    };
  }
  const t = local / prowlWindow;
  const stepWave = Math.sin(t * Math.PI * 2);
  return {
    dx: stepWave * (tilePx * 0.055),
    dy: Math.cos(t * Math.PI * 2) * (tilePx * 0.025),
    bobY: breathBobY - Math.abs(stepWave) * 0.75,
    scaleX,
    scaleY,
    jitterDx: jitterDx * 1.15,
    jitterDy,
    facingLeft: stepWave < 0 ? true : stepWave > 0.1 ? false : baseFacingLeft,
  };
}
