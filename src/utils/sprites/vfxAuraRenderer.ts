import type { ClassAscensionId, CrownAccessoryId, DruidFormId } from '../../types/game';

export type VfxAuraStyle =
  | 'astral_mandala'
  | 'flame_wings'
  | 'solar_corona'
  | 'spirit_arcs'
  | 'sovereign_halo'
  | 'world_orbit';

export interface VfxAuraTheme {
  style: VfxAuraStyle;
  primary: string;
  secondary: string;
  core: string;
  spark: string;
}

export const VFX_AURA_THEMES: Record<Exclude<CrownAccessoryId, 'none'>, VfxAuraTheme> = {
  t6_starforged_circlet: {
    style: 'astral_mandala',
    primary: '#38BDF8',
    secondary: '#FACC15',
    core: '#0284C7',
    spark: '#E0F2FE',
  },
  t7_wyrmcrest_horns: {
    style: 'flame_wings',
    primary: '#EF4444',
    secondary: '#F97316',
    core: '#991B1B',
    spark: '#FEF08A',
  },
  t8_forge_laurel: {
    style: 'solar_corona',
    primary: '#F59E0B',
    secondary: '#EA580C',
    core: '#B45309',
    spark: '#FEF08A',
  },
  t9_chancton_antlers: {
    style: 'spirit_arcs',
    primary: '#2DD4BF',
    secondary: '#E2E8F0',
    core: '#0F766E',
    spark: '#F0FDFA',
  },
  t10_pendragon_crown: {
    style: 'sovereign_halo',
    primary: '#FBBF24',
    secondary: '#EF4444',
    core: '#D97706',
    spark: '#FEF9C3',
  },
  t10_gaia_halo: {
    style: 'world_orbit',
    primary: '#34D399',
    secondary: '#FDE047',
    core: '#059669',
    spark: '#A7F3D0',
  },
  duelist_card_crest: {
    style: 'world_orbit',
    primary: '#10B981',
    secondary: '#FBBF24',
    core: '#047857',
    spark: '#D1FAE5',
  },
  duelist_crimson_beret: {
    style: 'flame_wings',
    primary: '#DC2626',
    secondary: '#FDE047',
    core: '#7F1D1D',
    spark: '#FCA5A5',
  },
  duelist_jade_plume: {
    style: 'spirit_arcs',
    primary: '#2DD4BF',
    secondary: '#FACC15',
    core: '#0D9488',
    spark: '#CCFBF1',
  },
  duelist_scarab_circlet: {
    style: 'solar_corona',
    primary: '#38BDF8',
    secondary: '#FBBF24',
    core: '#1D4ED8',
    spark: '#BAE6FD',
  },
  duelist_tengu_crest: {
    style: 'sovereign_halo',
    primary: '#F472B6',
    secondary: '#EF4444',
    core: '#BE185D',
    spark: '#FCE7F3',
  },
  duelist_astral_tiara: {
    style: 'astral_mandala',
    primary: '#FB923C',
    secondary: '#FEF08A',
    core: '#C2410C',
    spark: '#FFEDD5',
  },
};

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [251, 191, 36];
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function paintThemeAura(
  ctx: CanvasRenderingContext2D,
  theme: VfxAuraTheme,
  bx: number,
  by: number,
  bSize: number,
  timeMs?: number,
  intensity = 1
): void {
  const t = (timeMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now())) * 0.001;
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
  const pulseSlow = 0.5 + 0.5 * Math.sin(t * 1.3);

  const cx = bx + bSize * 0.5;
  const cy = by + bSize * 0.52;
  const maxR = bSize * 0.48;
  const ringR = bSize * (0.31 + pulse * 0.015);
  const compact = bSize < 34;

  ctx.save();

  // 1. Soft radial core glow behind character silhouette
  const backGlow = ctx.createRadialGradient(cx, cy, maxR * 0.06, cx, cy, maxR);
  backGlow.addColorStop(0, rgba(theme.primary, (0.38 + pulse * 0.12) * intensity));
  backGlow.addColorStop(0.52, rgba(theme.core, (0.22 + pulse * 0.08) * intensity));
  backGlow.addColorStop(0.82, rgba(theme.secondary, 0.09 * intensity));
  backGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = backGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR, 0, Math.PI * 2);
  ctx.fill();

  // 2. Style-specific animated back-silhouette geometry
  if (theme.style === 'astral_mandala') {
    const rot = t * 0.55;
    ctx.strokeStyle = rgba(theme.primary, 0.55 + pulse * 0.16);
    ctx.lineWidth = Math.max(1, bSize * 0.024);
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 1.12, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rgba(theme.secondary, 0.50 + pulseSlow * 0.18);
    ctx.lineWidth = Math.max(1, bSize * 0.018);
    for (let tri = 0; tri < 2; tri++) {
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = -rot + tri * (Math.PI / 3) + (i * Math.PI * 2) / 3;
        const px = cx + Math.cos(a) * ringR * 1.24;
        const py = cy + Math.sin(a) * ringR * 1.24;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  } else if (theme.style === 'flame_wings') {
    const sway = Math.sin(t * 2.8) * bSize * 0.016;
    for (const side of [-1, 1] as const) {
      for (let layer = 0; layer < 2; layer++) {
        const spread = layer === 0 ? 1 : 0.72;
        ctx.fillStyle = rgba(
          layer === 0 ? theme.primary : theme.secondary,
          (layer === 0 ? 0.34 : 0.40) + pulse * 0.10
        );
        ctx.beginPath();
        ctx.moveTo(cx + side * bSize * 0.08, cy + bSize * 0.14);
        ctx.quadraticCurveTo(
          cx + side * bSize * 0.44 * spread,
          cy + bSize * 0.02 + sway,
          cx + side * bSize * 0.40 * spread,
          cy - bSize * (0.31 * spread) - sway
        );
        ctx.quadraticCurveTo(
          cx + side * bSize * 0.22 * spread,
          cy - bSize * 0.12,
          cx + side * bSize * 0.06,
          cy - bSize * 0.02
        );
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (theme.style === 'solar_corona') {
    const rayCount = compact ? 8 : 12;
    const baseRot = t * 0.42;
    ctx.strokeStyle = rgba(theme.secondary, 0.56 + pulse * 0.18);
    ctx.lineWidth = Math.max(1, bSize * 0.024);
    for (let i = 0; i < rayCount; i++) {
      const a = baseRot + (i * Math.PI * 2) / rayCount;
      const innerR = ringR * 0.72;
      const outerR = maxR * (i % 2 === 0 ? 0.94 : 0.80);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a) * outerR, cy + Math.sin(a) * outerR);
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(theme.primary, 0.70);
    ctx.lineWidth = Math.max(1.2, bSize * 0.028);
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme.style === 'spirit_arcs') {
    const breathe = Math.sin(t * 2.1) * bSize * 0.015;
    for (const side of [-1, 1] as const) {
      ctx.strokeStyle = rgba(theme.primary, 0.62 + pulse * 0.16);
      ctx.lineWidth = Math.max(1.5, bSize * 0.036);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + side * bSize * 0.09, cy + bSize * 0.12);
      ctx.quadraticCurveTo(
        cx + side * bSize * 0.41,
        cy - bSize * 0.02,
        cx + side * bSize * 0.34,
        cy - bSize * 0.34 + breathe
      );
      ctx.stroke();

      ctx.strokeStyle = rgba(theme.secondary, 0.58);
      ctx.lineWidth = Math.max(1, bSize * 0.022);
      ctx.beginPath();
      ctx.moveTo(cx + side * bSize * 0.14, cy + bSize * 0.05);
      ctx.quadraticCurveTo(
        cx + side * bSize * 0.32,
        cy - bSize * 0.14,
        cx + side * bSize * 0.24,
        cy - bSize * 0.39 - breathe
      );
      ctx.stroke();
    }
  } else if (theme.style === 'sovereign_halo') {
    const rot = t * 0.5;
    for (const side of [-1, 1] as const) {
      ctx.fillStyle = rgba(theme.primary, 0.22 + pulse * 0.08);
      ctx.beginPath();
      ctx.moveTo(cx + side * bSize * 0.08, cy + bSize * 0.06);
      ctx.quadraticCurveTo(
        cx + side * bSize * 0.45,
        cy - bSize * 0.10,
        cx + side * bSize * 0.37,
        cy - bSize * 0.34
      );
      ctx.quadraticCurveTo(
        cx + side * bSize * 0.20,
        cy - bSize * 0.18,
        cx + side * bSize * 0.07,
        cy - bSize * 0.08
      );
      ctx.closePath();
      ctx.fill();
    }
    ctx.strokeStyle = rgba(theme.primary, 0.68);
    ctx.lineWidth = Math.max(1.2, bSize * 0.026);
    ctx.beginPath();
    ctx.arc(cx, cy - bSize * 0.05, ringR * 0.96, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy - bSize * 0.05);
    ctx.rotate(rot);
    ctx.strokeStyle = rgba(theme.secondary, 0.62);
    ctx.lineWidth = Math.max(1, bSize * 0.02);
    ctx.setLineDash([Math.max(2, bSize * 0.06), Math.max(2, bSize * 0.05)]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 1.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (theme.style === 'world_orbit') {
    for (const tilt of [-0.46, 0.46]) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.strokeStyle = rgba(tilt < 0 ? theme.primary : theme.secondary, 0.56 + pulse * 0.16);
      ctx.lineWidth = Math.max(1, bSize * 0.024);
      ctx.beginPath();
      ctx.ellipse(0, 0, maxR * 0.92, maxR * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  // 3. Smooth orbiting sparkle motes behind character (never flickering abruptly)
  const moteCount = compact ? 4 : 6;
  const moteOrbitR = maxR * 0.84;
  const moteSize = Math.max(1.5, bSize * 0.034);
  for (let i = 0; i < moteCount; i++) {
    const angle = t * (i % 2 === 0 ? 1.0 : -0.78) + (i * Math.PI * 2) / moteCount;
    const mx = cx + Math.cos(angle) * moteOrbitR;
    const my = cy + Math.sin(angle) * moteOrbitR * 0.86;
    const moteAlpha = 0.62 + 0.30 * Math.sin(t * 2.4 + i * 1.3);
    ctx.fillStyle = rgba(i % 2 === 0 ? theme.spark : theme.secondary, moteAlpha);
    ctx.beginPath();
    ctx.arc(mx, my, moteSize, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draws an animated multi-layered VFX aura strictly BEHIND a character sprite.
 */
export function drawCharacterBackVfxAura(
  ctx: CanvasRenderingContext2D,
  auraId: CrownAccessoryId | undefined,
  bx: number,
  by: number,
  bSize: number,
  timeMs?: number
): void {
  if (!auraId || auraId === 'none') return;
  const theme = VFX_AURA_THEMES[auraId];
  if (!theme) return;
  paintThemeAura(ctx, theme, bx, by, bSize, timeMs, 1);
}

const ASCENSION_AURA_THEMES: Record<ClassAscensionId, VfxAuraTheme> = {
  warden_spirit: { style: 'spirit_arcs', primary: '#10B981', secondary: '#22D3EE', core: '#065F46', spark: '#A7F3D0' },
  warden_druid: { style: 'world_orbit', primary: '#D97706', secondary: '#4ADE80', core: '#78350F', spark: '#FDE68A' },
  warrior_dreadnought: { style: 'sovereign_halo', primary: '#F59E0B', secondary: '#94A3B8', core: '#92400E', spark: '#FEF08A' },
  warrior_berserker: { style: 'flame_wings', primary: '#EF4444', secondary: '#F97316', core: '#991B1B', spark: '#FEF08A' },
  mage_astral_omnimancer: { style: 'astral_mandala', primary: '#A855F7', secondary: '#FBBF24', core: '#581C87', spark: '#F3E8FF' },
  mage_shadow_weaver: { style: 'world_orbit', primary: '#6366F1', secondary: '#2DD4BF', core: '#312E81', spark: '#CCFBF1' },
  rogue_nightblade: { style: 'spirit_arcs', primary: '#8B5CF6', secondary: '#84CC16', core: '#4C1D95', spark: '#ECFCCB' },
  rogue_crimson_duelist: { style: 'flame_wings', primary: '#E11D48', secondary: '#FB7185', core: '#881337', spark: '#FFE4E6' },
  shadowmancer_necro_sovereign: { style: 'spirit_arcs', primary: '#67E8F9', secondary: '#94A3B8', core: '#164E63', spark: '#ECFEFF' },
  shadowmancer_void_channeler: { style: 'astral_mandala', primary: '#6366F1', secondary: '#C084FC', core: '#1E1B4B', spark: '#E0E7FF' },
  monk_eight_limb: { style: 'solar_corona', primary: '#F59E0B', secondary: '#10B981', core: '#92400E', spark: '#FEF08A' },
  monk_astral: { style: 'astral_mandala', primary: '#22D3EE', secondary: '#818CF8', core: '#155E75', spark: '#ECFEFF' },
  sword_dancer_master_ansei: { style: 'sovereign_halo', primary: '#38BDF8', secondary: '#FDE047', core: '#075985', spark: '#E0F2FE' },
  sword_dancer_astral: { style: 'world_orbit', primary: '#818CF8', secondary: '#67E8F9', core: '#312E81', spark: '#E0F2FE' },
  blood_mage_crimson_lord: { style: 'sovereign_halo', primary: '#DC2626', secondary: '#FBBF24', core: '#7F1D1D', spark: '#FEE2E2' },
  blood_mage_reaver: { style: 'flame_wings', primary: '#EF4444', secondary: '#FB923C', core: '#7F1D1D', spark: '#FFEDD5' },
};

const DRUID_UNMORPHED_AURA_THEME: VfxAuraTheme = {
  style: 'world_orbit',
  primary: '#10B981',
  secondary: '#F59E0B',
  core: '#064E3B',
  spark: '#A7F3D0',
};

const DRUID_FORM_AURA_THEMES: Record<DruidFormId, VfxAuraTheme> = {
  bear: { style: 'world_orbit', primary: '#D97706', secondary: '#4ADE80', core: '#78350F', spark: '#FDE68A' },
  dire_wolf: { style: 'flame_wings', primary: '#EF4444', secondary: '#E2E8F0', core: '#7F1D1D', spark: '#FCA5A5' },
  storm_eagle: { style: 'solar_corona', primary: '#38BDF8', secondary: '#E0F2FE', core: '#075985', spark: '#BAE6FD' },
};

export interface AscensionAuraDrawOptions {
  druidForm?: DruidFormId | null;
  hpRatio?: number;
  spiritBladesCount?: number;
  reaveChargePct?: number;
  timeMs?: number;
}

/**
 * Draws the smooth animated Tier 10 Class Ascension VFX aura behind an HD Ascension sprite.
 */
export function drawAscensionBackVfxAura(
  ctx: CanvasRenderingContext2D,
  ascensionId: ClassAscensionId | undefined | null,
  bx: number,
  by: number,
  bSize: number,
  opts?: AscensionAuraDrawOptions
): void {
  if (!ascensionId) return;
  const theme =
    ascensionId === 'warden_druid'
      ? (opts?.druidForm ? DRUID_FORM_AURA_THEMES[opts.druidForm] : DRUID_UNMORPHED_AURA_THEME)
      : ASCENSION_AURA_THEMES[ascensionId];
  if (!theme) return;

  let intensity = 1;
  if (ascensionId === 'warrior_berserker' && typeof opts?.hpRatio === 'number') {
    intensity = 1 + Math.max(0, Math.min(0.65, (1 - opts.hpRatio) * 0.8));
  } else if (ascensionId === 'blood_mage_reaver' && typeof opts?.reaveChargePct === 'number') {
    intensity = 1 + Math.max(0, Math.min(0.55, (opts.reaveChargePct / 100) * 0.55));
  }

  paintThemeAura(ctx, theme, bx, by, bSize, opts?.timeMs, intensity);

  if (bSize < 28) return;
  const t = (opts?.timeMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now())) * 0.001;
  const cx = bx + bSize * 0.5;
  const cy = by + bSize * 0.5;
  const maxR = bSize * 0.45;

  ctx.save();
  if (ascensionId === 'mage_astral_omnimancer') {
    // Three smooth orbiting elemental spheres (Fire, Frost, Storm)
    const sphereColors = ['#EF4444', '#38BDF8', '#FACC15'];
    for (let i = 0; i < 3; i++) {
      const a = t * 1.15 + (i * Math.PI * 2) / 3;
      const sx = cx + Math.cos(a) * maxR * 0.86;
      const sy = cy + Math.sin(a) * maxR * 0.68;
      ctx.fillStyle = sphereColors[i];
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(2, bSize * 0.048), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = Math.max(0.8, bSize * 0.012);
      ctx.stroke();
    }
  } else if (ascensionId === 'sword_dancer_master_ansei') {
    // Orbiting luminous spirit-blades
    const bladeCount = Math.max(2, Math.min(6, opts?.spiritBladesCount ?? 3));
    for (let i = 0; i < bladeCount; i++) {
      const a = t * 1.1 + (i * Math.PI * 2) / bladeCount;
      const sx = cx + Math.cos(a) * maxR * 0.85;
      const sy = cy + Math.sin(a) * maxR * 0.78;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = Math.max(0.8, bSize * 0.012);
      const bl = Math.max(4, bSize * 0.11);
      const bw = Math.max(1.5, bSize * 0.025);
      ctx.beginPath();
      ctx.moveTo(0, -bl * 0.6);
      ctx.lineTo(bw, 0);
      ctx.lineTo(0, bl * 0.45);
      ctx.lineTo(-bw, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (ascensionId === 'monk_eight_limb') {
    // Gentle expanding golden ki ring
    const phase = (t * 0.55) % 1;
    const kr = maxR * (0.55 + phase * 0.42);
    ctx.strokeStyle = rgba('#FDE047', (1 - phase) * 0.55);
    ctx.lineWidth = Math.max(1, bSize * 0.022);
    ctx.beginPath();
    ctx.arc(cx, cy, kr, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

