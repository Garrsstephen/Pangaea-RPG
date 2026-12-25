import { enforceHardAlphaAndCrispOutline, type TaggedSpriteCanvas } from './spriteEdgeCleaner';

export type SkaldProceduralSpriteKey =
  | 'skald'
  | 'skald_t1_rhymer'
  | 'skald_t2_chanter'
  | 'skald_t3_skald'
  | 'skald_t4_drum_bearer'
  | 'skald_t5_runesinger'
  | 'skald_t6_battle_skald'
  | 'skald_t7_saga_weaver'
  | 'skald_t8_storm_chanter'
  | 'skald_t9_high_skald'
  | 'skald_t10_master_skald'
  | 'asc_skald_harmonic'
  | 'asc_skald_iron_horn';

export const SKALD_PROCEDURAL_SPRITE_KEYS = new Set<string>([
  'skald',
  'skald_t1_rhymer',
  'skald_t2_chanter',
  'skald_t3_skald',
  'skald_t4_drum_bearer',
  'skald_t5_runesinger',
  'skald_t6_battle_skald',
  'skald_t7_saga_weaver',
  'skald_t8_storm_chanter',
  'skald_t9_high_skald',
  'skald_t10_master_skald',
  'asc_skald_harmonic',
  'asc_skald_iron_horn',
]);

export function isSkaldProceduralSpriteKey(key: string): boolean {
  return SKALD_PROCEDURAL_SPRITE_KEYS.has(key);
}

const INK = '#090C14';

interface SkaldVisualConfig {
  tierRank: number; // 1..10, 11=harmonic, 12=iron_horn
  cloakColor: string;
  cloakFur: string;
  armorPrimary: string;
  armorDark: string;
  trimMetal: string;
  accentGlow: string;
  beardColor: string;
  hornBody: string;
  hornRim: string;
  hasShield: boolean;
  hasDrum: boolean;
  hasShoulderRunes: boolean;
  hasGlowingAxe: boolean;
  axeStyle: 'hand_axe' | 'seax' | 'war_axe' | 'bearded_axe' | 'double_axe' | 'halberd';
  helmStyle: 'bare_braid' | 'hood_fur' | 'iron_brow' | 'winged_helm' | 'high_crown' | 'harmonic_circlet' | 'iron_horned';
  hasStaticCloak?: boolean;
  hasChordStrings?: boolean;
  hasWarBanner?: boolean;
}

const SKALD_VISUALS: Record<SkaldProceduralSpriteKey, SkaldVisualConfig> = {
  skald: {
    tierRank: 1,
    cloakColor: '#5C4033',
    cloakFur: '#9A7B5C',
    armorPrimary: '#4B5563',
    armorDark: '#374151',
    trimMetal: '#94A3B8',
    accentGlow: '#F59E0B',
    beardColor: '#B45309',
    hornBody: '#E7D5B4',
    hornRim: '#78716C',
    hasShield: true,
    hasDrum: false,
    hasShoulderRunes: false,
    hasGlowingAxe: false,
    axeStyle: 'hand_axe',
    helmStyle: 'hood_fur',
  },
  skald_t1_rhymer: {
    tierRank: 1,
    cloakColor: '#5C4033',
    cloakFur: '#9A7B5C',
    armorPrimary: '#4B5563',
    armorDark: '#374151',
    trimMetal: '#94A3B8',
    accentGlow: '#F59E0B',
    beardColor: '#B45309',
    hornBody: '#E7D5B4',
    hornRim: '#78716C',
    hasShield: true,
    hasDrum: false,
    hasShoulderRunes: false,
    hasGlowingAxe: false,
    axeStyle: 'hand_axe',
    helmStyle: 'hood_fur',
  },
  skald_t2_chanter: {
    tierRank: 2,
    cloakColor: '#4A3222',
    cloakFur: '#8B6D4E',
    armorPrimary: '#6B4423',
    armorDark: '#472D16',
    trimMetal: '#9CA3AF',
    accentGlow: '#FBBF24',
    beardColor: '#92400E',
    hornBody: '#F1E2C5',
    hornRim: '#64748B',
    hasShield: false,
    hasDrum: false,
    hasShoulderRunes: false,
    hasGlowingAxe: false,
    axeStyle: 'seax',
    helmStyle: 'bare_braid',
  },
  skald_t3_skald: {
    tierRank: 3,
    cloakColor: '#3E2723',
    cloakFur: '#78716C',
    armorPrimary: '#64748B',
    armorDark: '#475569',
    trimMetal: '#D97706',
    accentGlow: '#F59E0B',
    beardColor: '#C2410C',
    hornBody: '#EDE0C8',
    hornRim: '#B45309',
    hasShield: false,
    hasDrum: false,
    hasShoulderRunes: false,
    hasGlowingAxe: false,
    axeStyle: 'war_axe',
    helmStyle: 'bare_braid',
  },
  skald_t4_drum_bearer: {
    tierRank: 4,
    cloakColor: '#3B2F2F',
    cloakFur: '#7C6A58',
    armorPrimary: '#57412F',
    armorDark: '#3A2A1D',
    trimMetal: '#CBD5E1',
    accentGlow: '#FBBF24',
    beardColor: '#B45309',
    hornBody: '#EFE4CE',
    hornRim: '#94A3B8',
    hasShield: false,
    hasDrum: true,
    hasShoulderRunes: false,
    hasGlowingAxe: false,
    axeStyle: 'bearded_axe',
    helmStyle: 'iron_brow',
  },
  skald_t5_runesinger: {
    tierRank: 5,
    cloakColor: '#1E293B',
    cloakFur: '#64748B',
    armorPrimary: '#475569',
    armorDark: '#334155',
    trimMetal: '#38BDF8',
    accentGlow: '#38BDF8',
    beardColor: '#D97706',
    hornBody: '#E2E8F0',
    hornRim: '#38BDF8',
    hasShield: false,
    hasDrum: true,
    hasShoulderRunes: true,
    hasGlowingAxe: true,
    axeStyle: 'bearded_axe',
    helmStyle: 'iron_brow',
  },
  skald_t6_battle_skald: {
    tierRank: 6,
    cloakColor: '#451A1A',
    cloakFur: '#A8A29E',
    armorPrimary: '#64748B',
    armorDark: '#334155',
    trimMetal: '#CBD5E1',
    accentGlow: '#F59E0B',
    beardColor: '#9A3412',
    hornBody: '#334155',
    hornRim: '#CBD5E1',
    hasShield: false,
    hasDrum: false,
    hasShoulderRunes: true,
    hasGlowingAxe: false,
    axeStyle: 'double_axe',
    helmStyle: 'iron_horned',
  },
  skald_t7_saga_weaver: {
    tierRank: 7,
    cloakColor: '#1E3A5F',
    cloakFur: '#CBD5E1',
    armorPrimary: '#785A28',
    armorDark: '#4D3816',
    trimMetal: '#FBBF24',
    accentGlow: '#38BDF8',
    beardColor: '#D97706',
    hornBody: '#FDE68A',
    hornRim: '#F59E0B',
    hasShield: false,
    hasDrum: true,
    hasShoulderRunes: true,
    hasGlowingAxe: true,
    axeStyle: 'double_axe',
    helmStyle: 'iron_brow',
  },
  skald_t8_storm_chanter: {
    tierRank: 8,
    cloakColor: '#0F172A',
    cloakFur: '#475569',
    armorPrimary: '#334155',
    armorDark: '#1E293B',
    trimMetal: '#F59E0B',
    accentGlow: '#38BDF8',
    beardColor: '#E2E8F0',
    hornBody: '#FBBF24',
    hornRim: '#B45309',
    hasShield: false,
    hasDrum: false,
    hasShoulderRunes: true,
    hasGlowingAxe: true,
    axeStyle: 'double_axe',
    helmStyle: 'iron_horned',
    hasStaticCloak: true,
  },
  skald_t9_high_skald: {
    tierRank: 9,
    cloakColor: '#312E81',
    cloakFur: '#94A3B8',
    armorPrimary: '#475569',
    armorDark: '#1E293B',
    trimMetal: '#E2E8F0',
    accentGlow: '#60A5FA',
    beardColor: '#CBD5E1',
    hornBody: '#E2E8F0',
    hornRim: '#FBBF24',
    hasShield: false,
    hasDrum: false,
    hasShoulderRunes: true,
    hasGlowingAxe: true,
    axeStyle: 'halberd',
    helmStyle: 'winged_helm',
  },
  skald_t10_master_skald: {
    tierRank: 10,
    cloakColor: '#581C1C',
    cloakFur: '#E2E8F0',
    armorPrimary: '#92400E',
    armorDark: '#451A03',
    trimMetal: '#FDE047',
    accentGlow: '#FACC15',
    beardColor: '#F1F5F9',
    hornBody: '#FEF08A',
    hornRim: '#F59E0B',
    hasShield: false,
    hasDrum: true,
    hasShoulderRunes: true,
    hasGlowingAxe: true,
    axeStyle: 'double_axe',
    helmStyle: 'high_crown',
    hasStaticCloak: true,
  },
  asc_skald_harmonic: {
    tierRank: 11,
    cloakColor: '#1E1B4B',
    cloakFur: '#E0E7FF',
    armorPrimary: '#1E3A8A',
    armorDark: '#0F172A',
    trimMetal: '#FDE047',
    accentGlow: '#38BDF8',
    beardColor: '#F8FAFC',
    hornBody: '#FEF08A',
    hornRim: '#38BDF8',
    hasShield: false,
    hasDrum: false,
    hasShoulderRunes: true,
    hasGlowingAxe: true,
    axeStyle: 'double_axe',
    helmStyle: 'harmonic_circlet',
    hasChordStrings: true,
  },
  asc_skald_iron_horn: {
    tierRank: 12,
    cloakColor: '#450A0A',
    cloakFur: '#57534E',
    armorPrimary: '#27272A',
    armorDark: '#18181B',
    trimMetal: '#DC2626',
    accentGlow: '#EF4444',
    beardColor: '#94A3B8',
    hornBody: '#3F3F46',
    hornRim: '#EF4444',
    hasShield: false,
    hasDrum: true,
    hasShoulderRunes: true,
    hasGlowingAxe: true,
    axeStyle: 'halberd',
    helmStyle: 'iron_horned',
    hasWarBanner: true,
  },
};

function drawSkaldCharacter(ctx: CanvasRenderingContext2D, cfg: SkaldVisualConfig): void {
  // Ground shadow
  ctx.fillStyle = 'rgba(10, 12, 18, 0.5)';
  ctx.beginPath();
  ctx.ellipse(160, 282, 62, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Iron-Horn War-Banner mounted behind back
  if (cfg.hasWarBanner) {
    ctx.strokeStyle = INK;
    ctx.fillStyle = '#52525B';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.rect(104, 42, 8, 226);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.moveTo(64, 54);
    ctx.lineTo(106, 54);
    ctx.lineTo(106, 152);
    ctx.lineTo(85, 134);
    ctx.lineTo(64, 154);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Banner iron rune
    ctx.strokeStyle = '#FCA5A5';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(85, 72);
    ctx.lineTo(85, 118);
    ctx.moveTo(74, 86);
    ctx.lineTo(96, 102);
    ctx.moveTo(96, 86);
    ctx.lineTo(74, 102);
    ctx.stroke();
  }

  // Harmonic Skald luminous chord aura behind hero
  if (cfg.hasChordStrings) {
    const aura = ctx.createRadialGradient(160, 136, 20, 160, 136, 112);
    aura.addColorStop(0, 'rgba(250, 204, 21, 0.28)');
    aura.addColorStop(0.6, 'rgba(56, 189, 248, 0.16)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(160, 136, 112, 0, Math.PI * 2);
    ctx.fill();

    // Dual harmonic stave arcs
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.4;
    for (const r of [84, 96]) {
      ctx.beginPath();
      ctx.arc(160, 146, r, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }

  // Flowing Nordic cloak
  ctx.fillStyle = cfg.cloakColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(118, 118);
  ctx.lineTo(202, 118);
  ctx.lineTo(226, 258);
  ctx.quadraticCurveTo(160, 272, 94, 258);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Static storm crackles on T8/T10 cloak
  if (cfg.hasStaticCloak) {
    ctx.strokeStyle = cfg.accentGlow;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(106, 210);
    ctx.lineTo(118, 224);
    ctx.lineTo(108, 236);
    ctx.moveTo(212, 198);
    ctx.lineTo(202, 214);
    ctx.lineTo(216, 228);
    ctx.stroke();
  }

  // Fur mantle / wolf-pelt across shoulders
  ctx.fillStyle = cfg.cloakFur;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(96, 128);
  ctx.quadraticCurveTo(160, 102, 224, 128);
  ctx.lineTo(214, 152);
  ctx.quadraticCurveTo(160, 140, 106, 152);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Legs & Nordic war-boots
  for (const bx of [134, 168]) {
    ctx.fillStyle = cfg.armorDark;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.roundRect(bx, 206, 20, 48, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cfg.tierRank >= 6 ? cfg.trimMetal : '#451A03';
    ctx.beginPath();
    ctx.roundRect(bx - 2, 246, 24, 30, 5);
    ctx.fill();
    ctx.stroke();
  }

  // Torso tunic / chainmail / lamellar
  ctx.fillStyle = cfg.armorPrimary;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.roundRect(126, 126, 68, 86, 10);
  ctx.fill();
  ctx.stroke();

  // Chest belt & metal clasp
  ctx.fillStyle = '#3E2723';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.rect(126, 184, 68, 14);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = cfg.trimMetal;
  ctx.beginPath();
  ctx.roundRect(150, 180, 20, 22, 4);
  ctx.fill();
  ctx.stroke();

  // Glowing runes across chest for T7+ & Ascensions
  if (cfg.tierRank >= 7) {
    ctx.strokeStyle = cfg.accentGlow;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(160, 138);
    ctx.lineTo(160, 174);
    ctx.moveTo(148, 150);
    ctx.lineTo(172, 162);
    ctx.moveTo(172, 150);
    ctx.lineTo(148, 162);
    ctx.stroke();
  }

  // War-Drum hanging at belt for T4/T5/T7/T10/Iron-Horn
  if (cfg.hasDrum) {
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(134, 206, 16, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F5E6C8';
    ctx.beginPath();
    ctx.ellipse(134, 202, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Carved shoulder rune plates (T5+)
  if (cfg.hasShoulderRunes) {
    for (const sx of [108, 212]) {
      ctx.fillStyle = cfg.armorDark;
      ctx.strokeStyle = cfg.trimMetal;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(sx, 138, 18, 13, sx < 160 ? -0.3 : 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = cfg.accentGlow;
      ctx.beginPath();
      ctx.arc(sx, 138, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Left arm holding Wooden Shield (T1) or Nordic War-Horn
  ctx.fillStyle = cfg.armorPrimary;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(96, 140, 22, 44, 8);
  ctx.fill();
  ctx.stroke();

  if (cfg.hasShield) {
    // T1 Wooden Round Shield
    ctx.fillStyle = '#78350F';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(96, 184, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(96, 184, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Curved Nordic War-Horn held in left hand
    ctx.fillStyle = cfg.hornBody;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(98, 166);
    ctx.quadraticCurveTo(64, 158, 56, 120);
    ctx.lineTo(74, 114);
    ctx.quadraticCurveTo(84, 146, 108, 156);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Horn metallic rim
    ctx.strokeStyle = cfg.hornRim;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(54, 122);
    ctx.lineTo(76, 112);
    ctx.stroke();
  }

  // Right arm & Axe / Halberd weapon
  ctx.fillStyle = cfg.armorPrimary;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.roundRect(202, 138, 22, 44, 8);
  ctx.fill();
  ctx.stroke();

  // Weapon shaft
  ctx.fillStyle = '#5C3A21';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  const shaftTop = cfg.axeStyle === 'halberd' ? 42 : 70;
  ctx.beginPath();
  ctx.rect(224, shaftTop, 9, 256 - shaftTop);
  ctx.fill();
  ctx.stroke();

  // Weapon blade by tier style
  ctx.fillStyle = cfg.hasGlowingAxe ? '#CBD5E1' : '#94A3B8';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  if (cfg.axeStyle === 'seax') {
    ctx.beginPath();
    ctx.moveTo(228, 72);
    ctx.lineTo(246, 56);
    ctx.lineTo(234, 122);
    ctx.lineTo(224, 122);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.axeStyle === 'double_axe' || cfg.axeStyle === 'halberd') {
    ctx.beginPath();
    ctx.moveTo(228, 78);
    ctx.quadraticCurveTo(268, 56, 266, 112);
    ctx.quadraticCurveTo(246, 124, 228, 108);
    ctx.moveTo(224, 80);
    ctx.quadraticCurveTo(192, 62, 194, 108);
    ctx.quadraticCurveTo(208, 118, 224, 106);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Hand axe / War axe / Bearded axe
    ctx.beginPath();
    ctx.moveTo(228, 74);
    ctx.quadraticCurveTo(264, 62, 262, 122);
    ctx.quadraticCurveTo(242, 128, 228, 108);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (cfg.hasGlowingAxe) {
    ctx.strokeStyle = cfg.accentGlow;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(248, 94, 12, -0.8, 0.9);
    ctx.stroke();
  }

  // Head + Nordic face
  ctx.fillStyle = '#F1C27D';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.arc(160, 94, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Braided Nordic beard
  ctx.fillStyle = cfg.beardColor;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(140, 100);
  ctx.lineTo(148, 134);
  ctx.lineTo(160, 144);
  ctx.lineTo(172, 134);
  ctx.lineTo(180, 100);
  ctx.quadraticCurveTo(160, 110, 140, 100);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Fierce eyes
  ctx.fillStyle = cfg.tierRank >= 10 ? cfg.accentGlow : '#0F172A';
  for (const ex of [151, 169]) {
    ctx.beginPath();
    ctx.arc(ex, 92, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Helm / Crown / Braids evolution
  if (cfg.helmStyle === 'hood_fur') {
    ctx.fillStyle = cfg.cloakColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(132, 92);
    ctx.quadraticCurveTo(160, 56, 188, 92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.helmStyle === 'bare_braid') {
    ctx.fillStyle = cfg.beardColor;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(136, 84);
    ctx.quadraticCurveTo(160, 62, 184, 84);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.helmStyle === 'iron_brow') {
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(160, 84, 24, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = cfg.trimMetal;
    ctx.fillRect(136, 78, 48, 7);
  } else if (cfg.helmStyle === 'iron_horned' || cfg.helmStyle === 'winged_helm') {
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(160, 84, 24, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const hornFill = cfg.helmStyle === 'winged_helm' ? '#E2E8F0' : '#CBD5E1';
    ctx.fillStyle = hornFill;
    // Left horn / wing
    ctx.beginPath();
    ctx.moveTo(136, 80);
    ctx.quadraticCurveTo(106, 62, 114, 34);
    ctx.quadraticCurveTo(128, 56, 142, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Right horn / wing
    ctx.beginPath();
    ctx.moveTo(184, 80);
    ctx.quadraticCurveTo(214, 62, 206, 34);
    ctx.quadraticCurveTo(192, 56, 178, 72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.helmStyle === 'high_crown' || cfg.helmStyle === 'harmonic_circlet') {
    ctx.fillStyle = cfg.trimMetal;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(134, 82);
    ctx.lineTo(140, 56);
    ctx.lineTo(152, 70);
    ctx.lineTo(160, 48);
    ctx.lineTo(168, 70);
    ctx.lineTo(180, 56);
    ctx.lineTo(186, 82);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function renderSkaldSpriteCanvas(
  key: SkaldProceduralSpriteKey,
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

  const cfg = SKALD_VISUALS[key] ?? SKALD_VISUALS.skald_t1_rhymer;
  drawSkaldCharacter(ctx, cfg);

  ctx.restore();
  return enforceHardAlphaAndCrispOutline(canvas, {
    outlineHex: '#090C14',
    alphaThreshold: 30,
  });
}
