// 64-bit Pixel-Art Sprite Generator (128x128) for Story Bible Realm Immortals
// Covers Huracán (Act 14: The Eye of the Tempest) & Inti (Act 15: The Solar Observatory)

import {
  PixelBuffer,
  makeRamp,
  parseHex,
  pickRampColor,
  valueNoise2D,
} from './pixelArt64Engine';

const cache = new Map<string, HTMLCanvasElement>();

function paintHuracanSprite(): PixelBuffer {
  const buf = new PixelBuffer(128, 128);
  const stormRamp = makeRamp('#0B0A1A', '#1E1B4B', '#312E81', '#4F46E5', '#818CF8', '#E0E7FF');
  const featherRamp = makeRamp('#0F172A', '#1E293B', '#475569', '#64748B', '#94A3B8', '#E2E8F0');
  const goldRamp = makeRamp('#1C1004', '#4A2C0A', '#8A5212', '#D97706', '#FBBF24', '#FEF9C3');
  const fireRamp = makeRamp('#2A0505', '#7F1D1D', '#DC2626', '#F97316', '#FACC15', '#FEF9C3');

  // Swirling cyclone tornado lower body (Caribbean tempest funnel)
  for (let y = 70; y <= 118; y++) {
    const t = (y - 70) / 48;
    const halfW = Math.max(4, Math.round((1 - t * 0.78) * 26));
    const offset = Math.round(Math.sin(t * Math.PI * 2.2) * 4);
    for (let x = 64 - halfW + offset; x <= 64 + halfW + offset; x++) {
      const n = valueNoise2D(x, y, 4.5, 41) - 0.5;
      const dist = Math.abs(x - (64 + offset)) / Math.max(1, halfW);
      const tone = 0.72 - dist * 0.45 + n * 0.25;
      buf.setPx(x, y, pickRampColor(stormRamp, tone, x, y));
    }
    if (y % 6 === 0) {
      buf.drawLine(64 - halfW + offset + 2, y, 64 + halfW + offset - 2, y + 2, '#C084FC', 220, 1);
    }
  }

  // Sweeping storm-feather cloak wings behind torso
  buf.drawMaterialPoly([[64, 52], [22, 34], [14, 54], [28, 72], [50, 74]], featherRamp, {
    seed: 1401,
    rimHex: '#A855F7',
    rimSide: 'left',
  });
  buf.drawMaterialPoly([[64, 52], [106, 34], [114, 54], [100, 72], [78, 74]], featherRamp, {
    seed: 1402,
    rimHex: '#A855F7',
    rimSide: 'right',
  });

  // Armored Caribbean storm-deity torso
  buf.drawMaterialPoly([[46, 74], [43, 44], [64, 38], [85, 44], [82, 74]], featherRamp, {
    seed: 1403,
    cracks: true,
    bevelTop: true,
  });
  // Golden pectoral breastplate & Mayan/Taino storm crest
  buf.drawMaterialPoly([[49, 62], [47, 46], [64, 43], [81, 46], [79, 62], [64, 68]], goldRamp, {
    seed: 1404,
    bevelTop: true,
  });
  buf.setPx(64, 53, parseHex('#C084FC'));
  buf.fillRect(62, 51, 5, 5, '#38BDF8');

  // Tempest mask / horned feathered crown & glowing storm eyes
  buf.drawMaterialPoly([[52, 42], [50, 22], [64, 15], [78, 22], [76, 42], [64, 46]], featherRamp, {
    seed: 1405,
    bevelTop: true,
  });
  // Wild storm-plume crest above crown
  buf.drawMaterialPoly([[48, 24], [38, 9], [56, 17], [64, 5], [72, 17], [90, 9], [80, 24]], stormRamp, {
    seed: 1406,
    rimHex: '#E0E7FF',
    rimSide: 'center',
  });
  buf.fillRect(57, 29, 4, 3, '#FEF08A');
  buf.fillRect(67, 29, 4, 3, '#FEF08A');

  // Hurricane storm-fire scepter in right hand
  buf.drawLine(32, 92, 32, 26, '#D97706', 255, 3);
  buf.drawGlowDisc(32, 22, 10, 10, '#A855F7', 0.65, false);
  buf.fillEllipse(32, 22, 6, 6, (x, y, _nx, _ny, d) =>
    pickRampColor(fireRamp, 0.95 - d * 0.65, x, y)
  );
  // Forked violet lightning arcing off left gauntlet
  buf.drawLine(82, 54, 104, 40, '#E879F9', 255, 2);
  buf.drawLine(104, 40, 114, 24, '#FEF9C3', 255, 2);

  buf.finalizeCrispSpriteSilhouette('#090C14', 180);
  return buf;
}

function paintIntiSprite(): PixelBuffer {
  const buf = new PixelBuffer(128, 128);
  const goldRamp = makeRamp('#291303', '#693409', '#A85A14', '#EAB308', '#FDE047', '#FEFCE8');
  const bronzeRamp = makeRamp('#1C0A05', '#4D1A0E', '#852D14', '#C2410C', '#F97316', '#FDBA74');
  const emeraldRamp = makeRamp('#041C14', '#065F46', '#059669', '#10B981', '#6EE7B7', '#ECFDF5');

  // Blazing radial Sun-Disc Halo behind Inti's shoulders & crown
  buf.drawGlowDisc(64, 38, 34, 34, '#FACC15', 0.5, false);
  for (let i = 0; i < 16; i++) {
    const ang = (i * Math.PI * 2) / 16;
    const x0 = Math.round(64 + Math.cos(ang) * 18);
    const y0 = Math.round(34 + Math.sin(ang) * 18);
    const x1 = Math.round(64 + Math.cos(ang) * 32);
    const y1 = Math.round(34 + Math.sin(ang) * 32);
    buf.drawLine(x0, y0, x1, y1, i % 2 === 0 ? '#FEF08A' : '#F97316', 255, 2);
  }
  buf.fillEllipse(64, 34, 20, 20, (x, y, _nx, _ny, d) =>
    d > 0.88 ? parseHex('#854D0E') : pickRampColor(goldRamp, 0.9 - d * 0.45, x, y)
  );

  // Flowing Inca golden solar cloak & feathered mantle
  buf.drawMaterialPoly([[42, 114], [36, 52], [64, 44], [92, 52], [86, 114]], bronzeRamp, {
    seed: 1501,
    rimHex: '#FEF08A',
    rimSide: 'center',
  });
  // Imperial emerald-gold belt & tunic
  buf.drawMaterialPoly([[46, 86], [45, 50], [64, 46], [83, 50], [82, 86]], goldRamp, {
    seed: 1502,
    bevelTop: true,
    brickRows: 3,
  });
  buf.fillRect(46, 76, 36, 6, '#059669');
  buf.fillRect(61, 75, 6, 8, '#FEF08A');

  // Greaves & golden sandals
  buf.drawMaterialPoly([[48, 118], [49, 86], [59, 86], [60, 118]], goldRamp, { seed: 1503 });
  buf.drawMaterialPoly([[68, 118], [69, 86], [79, 86], [80, 118]], goldRamp, { seed: 1504 });

  // Radiant golden sun-face helm & emerald crest
  buf.drawMaterialPoly([[53, 46], [52, 24], [64, 18], [76, 24], [75, 46], [64, 50]], goldRamp, {
    seed: 1505,
    bevelTop: true,
  });
  buf.drawMaterialPoly([[58, 22], [64, 11], [70, 22]], emeraldRamp, { seed: 1506 });
  buf.fillRect(58, 31, 4, 3, '#FEFCE8');
  buf.fillRect(66, 31, 4, 3, '#FEFCE8');

  // Golden Sun-Halberd / Solar Staff in right hand
  buf.drawLine(94, 116, 94, 16, '#EAB308', 255, 3);
  buf.drawMaterialPoly([[85, 34], [94, 12], [107, 24], [97, 39]], goldRamp, { seed: 1507, bevelTop: true });
  buf.fillEllipse(94, 24, 5, 5, (x, y, _nx, _ny, d) =>
    pickRampColor(goldRamp, 1 - d * 0.4, x, y)
  );

  // Floating golden armillary sun mirror beside left hand
  buf.fillEllipse(30, 56, 9, 9, (x, y, _nx, _ny, d) =>
    d > 0.78 ? parseHex('#B45309') : pickRampColor(goldRamp, 1 - d * 0.35, x, y)
  );

  buf.finalizeCrispSpriteSilhouette('#090C14', 180);
  return buf;
}

export function getStoryBossSpriteCanvas(key: string): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  if (key !== 'immortal_huracan' && key !== 'immortal_inti') return null;
  const cached = cache.get(key);
  if (cached) return cached;

  const buf = key === 'immortal_huracan' ? paintHuracanSprite() : paintIntiSprite();
  const canvas = buf.toCanvas();
  cache.set(key, canvas);
  return canvas;
}

export function isStoryBossSpriteKey(key: string): boolean {
  return key === 'immortal_huracan' || key === 'immortal_inti';
}
