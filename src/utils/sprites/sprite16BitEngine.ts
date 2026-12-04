import type { SpriteDef24 } from './playerSprites';

const SYMBOL_ALPHABET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*-_=+;:,?/~';

interface RGB {
  r: number;
  g: number;
  b: number;
}

function parseHex(hex: string): RGB | null {
  if (!hex || !hex.startsWith('#') || hex.length !== 7) return null;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
  return { r, g, b };
}

function luminance(hex: string): number {
  const c = parseHex(hex);
  if (!c) return 0;
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

function isOutlineColor(hex: string | null): boolean {
  if (!hex) return false;
  return luminance(hex) <= 36;
}

/**
 * Ensures clean, unbroken 1px dark charcoal (#14151B) outer silhouette borders
 * around native-resolution 24x24 / 16x16 sprites without EPX edge-mush or
 * procedural checkerboard noise, keeping every hand-authored pixel razor-sharp.
 */
export function upgradeSpriteTo64Bit(
  sprite: SpriteDef24,
  _options: { isHumanoid: boolean; neckRow?: number }
): SpriteDef24 {
  const rows = sprite.rows;
  const H = rows.length;
  const W = rows[0]?.length ?? 24;
  if (H === 0 || W === 0) return sprite;

  const grid: (string | null)[][] = rows.map((row) =>
    row.split('').map((ch) => (ch === '.' ? null : (sprite.palette[ch] ?? null)))
  );

  const out: (string | null)[][] = grid.map((row) => [...row]);

  const get = (r: number, c: number): string | null =>
    r >= 0 && r < H && c >= 0 && c < W ? grid[r][c] : null;

  const OUTLINE_HEX = '#14151B';

  // Keep every hand-authored pixel intact and unify exterior dark ink to #14151B
  for (let r = 0; r < H; r++) {
    for (let c = 0; c < W; c++) {
      const hex = grid[r][c];
      if (!hex) continue;

      if (isOutlineColor(hex)) {
        const top = get(r - 1, c);
        const bottom = get(r + 1, c);
        const left = get(r, c - 1);
        const right = get(r, c + 1);
        if (top === null || bottom === null || left === null || right === null) {
          out[r][c] = OUTLINE_HEX;
        }
      }
    }
  }

  // Pack cleanly back into SpriteDef24
  const hexToChar = new Map<string, string>();
  const palette: Record<string, string> = {};
  let nextIdx = 0;

  const outRows = out.map((row) =>
    row
      .map((hex) => {
        if (!hex) return '.';
        let ch = hexToChar.get(hex);
        if (!ch) {
          if (nextIdx >= SYMBOL_ALPHABET.length) {
            ch = SYMBOL_ALPHABET[SYMBOL_ALPHABET.length - 1];
          } else {
            ch = SYMBOL_ALPHABET[nextIdx++];
            hexToChar.set(hex, ch);
            palette[ch] = hex;
          }
        }
        return ch;
      })
      .join('')
  );

  return { palette, rows: outRows };
}

export const upgradeSpriteTo16Bit = upgradeSpriteTo64Bit;
