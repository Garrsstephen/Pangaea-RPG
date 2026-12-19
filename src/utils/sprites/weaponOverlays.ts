import type { SpriteDef24 } from './playerSprites';

export type SpecialtyWeaponType =
  | 'pickaxe'
  | 'bow'
  | 'crossbow'
  | 'hammer'
  | 'starmace'
  | 'sickle'
  | 'blowgun'
  | 'sling';

export const SPECIALTY_MOB_WEAPONS: Record<string, SpecialtyWeaponType> = {
  cornish_tin_miner: 'pickaxe',
  mona_oak_druid: 'sickle',
  trinovantes_sling_skirmisher: 'sling',
  kvens_snow_archer: 'bow',
  svartalfheim_forge_dwarf: 'hammer',
  celtiberian_caetra_slinger: 'sling',
  chachapoya_cloud_slinger: 'sling',
  amazon_poison_dart_hunter: 'blowgun',
  rhodes_helios_archer: 'bow',
  babylon_marduk_paladin: 'starmace',
  congo_ironwood_sentinel: 'hammer',
  sogdian_silk_caravan_guard: 'bow',
  kushan_sun_archer: 'bow',
  han_repeating_crossbow: 'crossbow',
};

// 8-col (cols 16..23) x 18-row (rows 2..19) crisp Orna-style weapon templates
// Positioned tight to the body (shafts on cols 17-18) so grips connect naturally without stick-arm gaps.
const WEAPON_TEMPLATES: Record<
  SpecialtyWeaponType,
  { palette: Record<string, string>; gripRow: number; gripCol: number; cols: string[] }
> = {
  pickaxe: {
    palette: { Z: '#784522', X: '#D97706', Q: '#FEF08A' },
    gripRow: 11,
    gripCol: 17,
    cols: [
      '.OOOOO..',
      'OQXXXXO.',
      'O.OZZQXO',
      '..OZZOO.',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OQO...',
      '..OOO...',
      '........',
      '........',
    ],
  },
  bow: {
    palette: { Z: '#92400E', X: '#E2E8F0', Q: '#FEF08A' },
    gripRow: 10,
    gripCol: 17,
    cols: [
      '........',
      '.OOO....',
      'OZZZO...',
      'OZ.ZXO..',
      'OZ..ZXO.',
      'OZ...ZO.',
      'OZ...ZO.',
      'OZ.OOQO.',
      'OZZQXXO.',
      'OZ...ZO.',
      'OZ...ZO.',
      'OZ..ZXO.',
      'OZ.ZXO..',
      'OZZZO...',
      '.OOO....',
      '........',
      '........',
      '........',
    ],
  },
  crossbow: {
    palette: { Z: '#784522', X: '#94A3B8', Q: '#F8FAFC' },
    gripRow: 11,
    gripCol: 17,
    cols: [
      '........',
      '........',
      '........',
      '........',
      '.OOO....',
      'OXXXO...',
      'OX.XXO..',
      'OQXXXQO.',
      'OZZZZQQO',
      'OX.XXO..',
      'OXXXO...',
      '.OOO....',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
    ],
  },
  hammer: {
    palette: { Z: '#5C3A21', X: '#94A3B8', Q: '#F8FAFC' },
    gripRow: 11,
    gripCol: 17,
    cols: [
      '.OOOOO..',
      'OQXXXXO.',
      'OQXXXXO.',
      'OXZZXXO.',
      '.OOZOO..',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OQO...',
      '..OOO...',
      '........',
      '........',
    ],
  },
  starmace: {
    palette: { Z: '#784522', X: '#F59E0B', Q: '#FEF08A' },
    gripRow: 11,
    gripCol: 17,
    cols: [
      '.O..O...',
      'OQXXQO..',
      'OQQXXQO.',
      '.OQXXQO.',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OQO...',
      '..OOO...',
      '........',
      '........',
    ],
  },
  sickle: {
    palette: { Z: '#5C3A21', X: '#F59E0B', Q: '#FEF08A' },
    gripRow: 11,
    gripCol: 17,
    cols: [
      '..OOOO..',
      '.OQQXXO.',
      '.OQ.XXO.',
      '.O..XXO.',
      '..OOXXO.',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OQO...',
      '..OOO...',
      '........',
      '........',
    ],
  },
  blowgun: {
    palette: { Z: '#8C6239', X: '#2FB573', Q: '#FEF08A' },
    gripRow: 10,
    gripCol: 17,
    cols: [
      '........',
      '........',
      '........',
      '.....OO.',
      '....OQQO',
      '...OZZO.',
      '..OZZO..',
      '.OZZO...',
      'OZZO....',
      'OZZO....',
      'OZO.....',
      'OO......',
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
    ],
  },
  sling: {
    palette: { Z: '#92400E', X: '#94A3B8', Q: '#E2E8F0' },
    gripRow: 11,
    gripCol: 17,
    cols: [
      '.OOOO...',
      'OZZZZO..',
      'OZ..ZZO.',
      'OZOOZZO.',
      'OQXXQZO.',
      '.OZZZO..',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OZO...',
      '..OQO...',
      '..OOO...',
      '........',
      '........',
    ],
  },
};

export function groundSprite24(sprite: SpriteDef24, targetBottomRow = 21): SpriteDef24 {
  const rows = sprite.rows;
  let bottom = -1;
  for (let r = 0; r < rows.length; r++) {
    if (/[^.]/.test(rows[r])) {
      bottom = r;
    }
  }
  if (bottom === -1 || bottom >= targetBottomRow) return sprite;
  const shift = targetBottomRow - bottom;

  const empty = '.'.repeat(rows[0].length);
  const shifted = [
    ...Array.from({ length: shift }, () => empty),
    ...rows.slice(0, rows.length - shift),
  ];
  return { palette: sprite.palette, rows: shifted };
}

export function applySpecialtyWeaponOverlay(
  base: SpriteDef24,
  mobId: string
): SpriteDef24 {
  const weaponType = SPECIALTY_MOB_WEAPONS[mobId];
  if (!weaponType) return base;
  const tpl = WEAPON_TEMPLATES[weaponType];

  const rows = base.rows.map((row, rIdx) => {
    const leftPart = row.slice(0, 16);
    if (rIdx >= 2 && rIdx < 2 + tpl.cols.length) {
      return leftPart + tpl.cols[rIdx - 2];
    }
    return leftPart + '........';
  });

  // Bridge arm cleanly from torso edge (cols 12..15) directly into a 2x2 hand wrapping the close weapon shaft
  const grid = rows.map((r) => r.split(''));
  const gRow = tpl.gripRow;
  const gCol = tpl.gripCol;

  const shoulderRow = Math.max(8, gRow - 1);
  let attachCol = 15;
  while (attachCol > 9 && grid[shoulderRow][attachCol] === '.') {
    attachCol--;
  }
  const startCol = Math.max(11, attachCol);

  for (let c = startCol; c <= gCol - 1; c++) {
    const t = (c - startCol) / Math.max(1, gCol - 1 - startCol);
    const armR = Math.round(shoulderRow + t * (gRow - shoulderRow));
    if (grid[armR][c] === '.' || grid[armR][c] === 'O') {
      grid[armR][c] = 'U';
    }
    if (armR - 1 >= 0 && grid[armR - 1][c] === '.') grid[armR - 1][c] = 'O';
    if (armR + 1 < 24 && grid[armR + 1][c] === '.') grid[armR + 1][c] = 'O';
  }

  for (let r = gRow; r <= Math.min(22, gRow + 1); r++) {
    for (let c = Math.max(14, gCol - 1); c <= Math.min(22, gCol); c++) {
      grid[r][c] = 'U';
    }
    if (gCol - 2 >= 0 && grid[r][gCol - 2] === '.') grid[r][gCol - 2] = 'O';
    if (gCol + 1 < 24 && grid[r][gCol + 1] === '.') grid[r][gCol + 1] = 'O';
  }
  if (gRow - 1 >= 0) {
    for (let c = gCol - 1; c <= gCol; c++) {
      if (grid[gRow - 1][c] === '.') grid[gRow - 1][c] = 'O';
    }
  }
  if (gRow + 2 < 24) {
    for (let c = gCol - 1; c <= gCol; c++) {
      if (grid[gRow + 2][c] === '.') grid[gRow + 2][c] = 'O';
    }
  }

  const handColor = base.palette.S || base.palette.L || '#E2C099';

  return {
    palette: { ...base.palette, ...tpl.palette, U: handColor },
    rows: grid.map((r) => r.join('')),
  };
}
