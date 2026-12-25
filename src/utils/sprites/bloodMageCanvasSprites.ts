import { enforceHardAlphaAndCrispOutline, type TaggedSpriteCanvas } from './spriteEdgeCleaner';

export type BloodMageProceduralSpriteKey =
  | 'blood_mage_t1_acolyte'
  | 'blood_mage_t2_initiate'
  | 'blood_mage_t3_crimson_adept'
  | 'blood_mage_t4_sanguine_scholar'
  | 'blood_mage_t5_hematic_binder'
  | 'blood_mage_t6_vesper_mage'
  | 'asc_blood_mage_elder'
  | 'asc_blood_mage_ward_mage'
  | 'blood_mage_mist_form'
  | 'blood_mage_deep_mist';

export const BLOOD_MAGE_PROCEDURAL_SPRITE_KEYS = new Set<string>([
  'blood_mage_t1_acolyte',
  'blood_mage_t2_initiate',
  'blood_mage_t3_crimson_adept',
  'blood_mage_t4_sanguine_scholar',
  'blood_mage_t5_hematic_binder',
  'blood_mage_t6_vesper_mage',
  'asc_blood_mage_elder',
  'asc_blood_mage_ward_mage',
  'blood_mage_mist_form',
  'blood_mage_deep_mist',
]);

export function isBloodMageProceduralSpriteKey(key: string): boolean {
  return BLOOD_MAGE_PROCEDURAL_SPRITE_KEYS.has(key);
}

const INK = '#090C14';

function drawMistFormSprite(ctx: CanvasRenderingContext2D, isDeepMist: boolean): void {
  // Ground dark mist pool
  const groundGrad = ctx.createRadialGradient(160, 272, 10, 160, 272, 92);
  groundGrad.addColorStop(0, isDeepMist ? 'rgba(185, 28, 28, 0.56)' : 'rgba(127, 29, 29, 0.45)');
  groundGrad.addColorStop(0.6, 'rgba(30, 41, 59, 0.42)');
  groundGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = groundGrad;
  ctx.beginPath();
  ctx.ellipse(160, 272, 92, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer swirling crimson & slate silhouette cloud
  const cloudPuffs: Array<[number, number, number, number, string]> = [
    [160, 232, 68, 34, isDeepMist ? '#334155' : '#475569'],
    [118, 198, 48, 44, '#1E293B'],
    [202, 198, 48, 44, '#1E293B'],
    [160, 174, 62, 58, isDeepMist ? '#7F1D1D' : '#450A0A'],
    [132, 146, 38, 42, '#334155'],
    [188, 146, 38, 42, '#334155'],
    [160, 118, 44, 42, isDeepMist ? '#991B1B' : '#7F1D1D'],
  ];

  for (const [px, py, rx, ry, col] of cloudPuffs) {
    const g = ctx.createRadialGradient(px, py - 6, 4, px, py, Math.max(rx, ry));
    g.addColorStop(0, col);
    g.addColorStop(0.75, '#0F172A');
    g.addColorStop(1, 'rgba(15, 23, 42, 0.08)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inked billowing cape-mist body
  ctx.fillStyle = isDeepMist ? '#1E1B2E' : '#1E293B';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(116, 120);
  ctx.quadraticCurveTo(160, 74, 204, 120);
  ctx.bezierCurveTo(234, 154, 238, 214, 208, 250);
  ctx.quadraticCurveTo(186, 266, 160, 248);
  ctx.quadraticCurveTo(134, 266, 112, 250);
  ctx.bezierCurveTo(82, 214, 86, 154, 116, 120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner swirling crimson core veins
  const ribbonColors = isDeepMist
    ? ['#EF4444', '#F87171', '#94A3B8']
    : ['#DC2626', '#94A3B8', '#B91C1C'];
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = ribbonColors[i];
    ctx.lineWidth = isDeepMist ? 5.2 : 4.2;
    ctx.beginPath();
    const yOff = 138 + i * 32;
    ctx.moveTo(106 + i * 8, yOff + 14);
    ctx.bezierCurveTo(136, yOff - 14, 184, yOff + 18, 214 - i * 8, yOff - 8);
    ctx.stroke();
  }

  // Hooded mist cowl
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(132, 122);
  ctx.quadraticCurveTo(160, 82, 188, 122);
  ctx.quadraticCurveTo(194, 148, 160, 152);
  ctx.quadraticCurveTo(126, 148, 132, 122);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Glowing crimson / scarlet eyes peering through the mist
  const eyeGlow = isDeepMist ? '#FEE2E2' : '#FCA5A5';
  const eyeOuter = isDeepMist ? '#EF4444' : '#DC2626';
  for (const ex of [148, 172]) {
    const eg = ctx.createRadialGradient(ex, 125, 1, ex, 125, isDeepMist ? 13 : 9);
    eg.addColorStop(0, eyeGlow);
    eg.addColorStop(0.45, eyeOuter);
    eg.addColorStop(1, 'rgba(220, 38, 38, 0)');
    ctx.fillStyle = eg;
    ctx.beginPath();
    ctx.arc(ex, 125, isDeepMist ? 13 : 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = eyeGlow;
    ctx.beginPath();
    ctx.ellipse(ex, 125, isDeepMist ? 4.4 : 3.4, isDeepMist ? 2.6 : 2.1, ex < 160 ? 0.2 : -0.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Deep Mist (Elder Blood Mage) ember-red sparks
  if (isDeepMist) {
    const sparks: Array<[number, number, number]> = [
      [98, 146, 3.6],
      [224, 138, 3.8],
      [92, 206, 3.2],
      [228, 212, 3.4],
      [134, 96, 2.8],
      [190, 94, 3.0],
      [160, 224, 3.4],
    ];
    for (const [sx, sy, sr] of sparks) {
      ctx.fillStyle = '#FB923C';
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

interface BloodMageVisualConfig {
  tierRank: number; // 1..6, 10=elder, 11=ward_mage
  coatPrimary: string;
  coatShadow: string;
  crimsonTrim: string;
  crimsonBright: string;
  hatStyle: 'hood' | 'collar' | 'tricorn' | 'wide_brim';
  hasOrb: boolean;
  hasSigils: boolean;
  hasHalo: boolean;
  hasMantleSpikes: boolean;
}

const BLOOD_MAGE_VISUALS: Record<
  Exclude<BloodMageProceduralSpriteKey, 'blood_mage_mist_form' | 'blood_mage_deep_mist'>,
  BloodMageVisualConfig
> = {
  blood_mage_t1_acolyte: {
    tierRank: 1,
    coatPrimary: '#27272A',
    coatShadow: '#18181B',
    crimsonTrim: '#7F1D1D',
    crimsonBright: '#DC2626',
    hatStyle: 'hood',
    hasOrb: false,
    hasSigils: false,
    hasHalo: false,
    hasMantleSpikes: false,
  },
  blood_mage_t2_initiate: {
    tierRank: 2,
    coatPrimary: '#262936',
    coatShadow: '#171923',
    crimsonTrim: '#991B1B',
    crimsonBright: '#EF4444',
    hatStyle: 'collar',
    hasOrb: false,
    hasSigils: false,
    hasHalo: false,
    hasMantleSpikes: false,
  },
  blood_mage_t3_crimson_adept: {
    tierRank: 3,
    coatPrimary: '#232735',
    coatShadow: '#141722',
    crimsonTrim: '#B91C1C',
    crimsonBright: '#EF4444',
    hatStyle: 'collar',
    hasOrb: true,
    hasSigils: false,
    hasHalo: false,
    hasMantleSpikes: false,
  },
  blood_mage_t4_sanguine_scholar: {
    tierRank: 4,
    coatPrimary: '#1F2433',
    coatShadow: '#111521',
    crimsonTrim: '#B91C1C',
    crimsonBright: '#F87171',
    hatStyle: 'tricorn',
    hasOrb: true,
    hasSigils: false,
    hasHalo: false,
    hasMantleSpikes: false,
  },
  blood_mage_t5_hematic_binder: {
    tierRank: 5,
    coatPrimary: '#1C2030',
    coatShadow: '#0F131E',
    crimsonTrim: '#DC2626',
    crimsonBright: '#FCA5A5',
    hatStyle: 'wide_brim',
    hasOrb: true,
    hasSigils: true,
    hasHalo: false,
    hasMantleSpikes: false,
  },
  blood_mage_t6_vesper_mage: {
    tierRank: 6,
    coatPrimary: '#1A1C2C',
    coatShadow: '#0D0E18',
    crimsonTrim: '#DC2626',
    crimsonBright: '#FECACA',
    hatStyle: 'wide_brim',
    hasOrb: true,
    hasSigils: true,
    hasHalo: false,
    hasMantleSpikes: true,
  },
  asc_blood_mage_elder: {
    tierRank: 10,
    coatPrimary: '#181824',
    coatShadow: '#090910',
    crimsonTrim: '#B91C1C',
    crimsonBright: '#F87171',
    hatStyle: 'wide_brim',
    hasOrb: true,
    hasSigils: true,
    hasHalo: false,
    hasMantleSpikes: true,
  },
  asc_blood_mage_ward_mage: {
    tierRank: 11,
    coatPrimary: '#242B3D',
    coatShadow: '#121623',
    crimsonTrim: '#DC2626',
    crimsonBright: '#FB7185',
    hatStyle: 'collar',
    hasOrb: true,
    hasSigils: true,
    hasHalo: true,
    hasMantleSpikes: false,
  },
};

function drawGothicBloodMage(
  ctx: CanvasRenderingContext2D,
  cfg: BloodMageVisualConfig
): void {
  // Back crimson halo (Blood Ward Mage)
  if (cfg.hasHalo) {
    const haloGrad = ctx.createRadialGradient(160, 128, 30, 160, 128, 108);
    haloGrad.addColorStop(0, 'rgba(220, 38, 38, 0.36)');
    haloGrad.addColorStop(0.55, 'rgba(153, 27, 27, 0.24)');
    haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(160, 128, 108, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(160, 124, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FCA5A5';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(160, 124, 65, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Soft floor crimson shadow
  ctx.fillStyle = 'rgba(12, 10, 16, 0.52)';
  ctx.beginPath();
  ctx.ellipse(160, 282, 58, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Flowing dark gothic cloak / longcoat hem
  const cloakGrad = ctx.createLinearGradient(160, 106, 160, 278);
  cloakGrad.addColorStop(0, cfg.coatPrimary);
  cloakGrad.addColorStop(1, cfg.coatShadow);
  ctx.fillStyle = cloakGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 114);
  ctx.lineTo(192, 114);
  ctx.lineTo(222, 266);
  ctx.quadraticCurveTo(194, 276, 164, 262);
  ctx.quadraticCurveTo(132, 278, 98, 264);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner crimson cloak lining
  ctx.fillStyle = cfg.crimsonTrim;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(140, 126);
  ctx.lineTo(180, 126);
  ctx.lineTo(196, 262);
  ctx.lineTo(160, 248);
  ctx.lineTo(124, 262);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Jagged dark-crimson shoulder mantle (T6 & Elder Blood Mage) or layered slate/crimson mantle
  if (cfg.hasMantleSpikes) {
    ctx.fillStyle = cfg.crimsonTrim;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(86, 134);
    ctx.lineTo(116, 106);
    ctx.lineTo(142, 120);
    ctx.lineTo(178, 120);
    ctx.lineTo(204, 106);
    ctx.lineTo(234, 134);
    ctx.lineTo(212, 154);
    ctx.lineTo(188, 146);
    ctx.lineTo(160, 160);
    ctx.lineTo(132, 146);
    ctx.lineTo(108, 154);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.tierRank >= 2) {
    ctx.fillStyle = cfg.tierRank === 11 ? '#334155' : cfg.coatPrimary;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(102, 132);
    ctx.quadraticCurveTo(160, 112, 218, 132);
    ctx.lineTo(208, 156);
    ctx.quadraticCurveTo(160, 146, 112, 156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // High Van Helsing / Gothic upturned collar
  ctx.fillStyle = cfg.crimsonTrim;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(124, 126);
  ctx.lineTo(114, 92);
  ctx.lineTo(144, 108);
  ctx.lineTo(176, 108);
  ctx.lineTo(206, 92);
  ctx.lineTo(196, 126);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Torso tunic & crimson sash + silver/crimson clasp
  ctx.fillStyle = cfg.coatShadow;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.rect(138, 124, 44, 72);
  ctx.fill();
  ctx.stroke();

  // Crimson sash & rune buckle
  ctx.fillStyle = cfg.crimsonBright;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.rect(134, 174, 52, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E2E8F0';
  ctx.beginPath();
  ctx.rect(152, 172, 16, 18);
  ctx.fill();
  ctx.stroke();

  // Boots
  for (const bx of [136, 170]) {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(bx, 248, 22, 30, 5);
    ctx.fill();
    ctx.stroke();
  }

  // Head + Gothic pale face
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(160, 96, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Glowing crimson eyes (extra fierce on Elder & Blood Ward Mage)
  ctx.fillStyle = cfg.tierRank >= 10 ? '#EF4444' : cfg.crimsonBright;
  for (const ex of [152, 168]) {
    ctx.beginPath();
    ctx.ellipse(ex, 97, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hat / Hood Evolution across tiers
  if (cfg.hatStyle === 'hood') {
    ctx.fillStyle = cfg.coatPrimary;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(132, 102);
    ctx.quadraticCurveTo(160, 58, 188, 102);
    ctx.quadraticCurveTo(160, 82, 132, 102);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.hatStyle === 'collar') {
    // Swept obsidian hair & crimson brow circlet on T2/T3/Ward Mage
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(136, 92);
    ctx.quadraticCurveTo(160, 62, 184, 92);
    ctx.lineTo(176, 84);
    ctx.lineTo(144, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cfg.crimsonBright;
    ctx.beginPath();
    ctx.moveTo(160, 74);
    ctx.lineTo(165, 84);
    ctx.lineTo(160, 91);
    ctx.lineTo(155, 84);
    ctx.closePath();
    ctx.fill();
  } else if (cfg.hatStyle === 'tricorn' || cfg.hatStyle === 'wide_brim') {
    const brimW = cfg.hatStyle === 'wide_brim' ? 54 : 44;
    ctx.fillStyle = cfg.coatShadow;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.6;
    // Crown of hat
    ctx.beginPath();
    ctx.moveTo(138, 80);
    ctx.lineTo(146, 48);
    ctx.lineTo(174, 48);
    ctx.lineTo(182, 80);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson hat band
    ctx.fillStyle = cfg.crimsonTrim;
    ctx.fillRect(140, 70, 40, 8);

    // Wide Van Helsing brim
    ctx.fillStyle = cfg.coatPrimary;
    ctx.beginPath();
    ctx.ellipse(160, 80, brimW, 11, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Arms & Blood Catalyst / Tome
  ctx.fillStyle = cfg.coatPrimary;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  // Left arm (catalyst hand)
  ctx.beginPath();
  ctx.roundRect(102, 138, 22, 46, 8);
  ctx.fill();
  ctx.stroke();

  // Right arm (orb hand)
  ctx.beginPath();
  ctx.roundRect(198, 136, 22, 46, 8);
  ctx.fill();
  ctx.stroke();

  // Crimson blood orb / gothic focus on right hand
  if (cfg.hasOrb) {
    const orbG = ctx.createRadialGradient(224, 152, 3, 224, 152, 22);
    orbG.addColorStop(0, '#FEE2E2');
    orbG.addColorStop(0.38, cfg.crimsonBright);
    orbG.addColorStop(0.78, cfg.crimsonTrim);
    orbG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = orbG;
    ctx.beginPath();
    ctx.arc(224, 152, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EF4444';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(224, 152, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF2F2';
    ctx.beginPath();
    ctx.arc(220, 148, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // T1/T2 crimson dagger / vial
    ctx.fillStyle = cfg.crimsonBright;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(210, 148, 10, 18, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Floating orbiting blood sigils for T5+ & Ascensions
  if (cfg.hasSigils) {
    const sigils: Array<[number, number]> = [
      [82, 128],
      [238, 112],
      [88, 212],
      [234, 214],
    ];
    for (const [sx, sy] of sigils) {
      ctx.fillStyle = cfg.crimsonBright;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 9);
      ctx.lineTo(sx + 7, sy);
      ctx.lineTo(sx, sy + 9);
      ctx.lineTo(sx - 7, sy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
}

export function renderBloodMageSpriteCanvas(
  key: BloodMageProceduralSpriteKey,
  size = 320
): TaggedSpriteCanvas {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas as TaggedSpriteCanvas;

  const s = size / 320;
  ctx.save();
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (key === 'blood_mage_mist_form' || key === 'blood_mage_deep_mist') {
    drawMistFormSprite(ctx, key === 'blood_mage_deep_mist');
  } else {
    drawGothicBloodMage(ctx, BLOOD_MAGE_VISUALS[key]);
  }

  ctx.restore();
  return enforceHardAlphaAndCrispOutline(canvas, {
    outlineHex: '#090C14',
    alphaThreshold: 30,
  });
}
