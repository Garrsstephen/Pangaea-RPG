import type { ClassAscensionId, CrownAccessoryId, DruidFormId } from '../../types/game';
import type { VfxQuality } from '../performanceSettings';

export type VfxAuraStyle =
  | 'cape_cloak'
  | 'particle_swarm'
  | 'awakening_particles'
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
  vfx_cape_crimson: {
    style: 'cape_cloak',
    primary: '#991B1B',
    secondary: '#DC2626',
    core: '#450A0A',
    spark: '#FCA5A5',
  },
  vfx_cape_shadow: {
    style: 'cape_cloak',
    primary: '#1E1B4B',
    secondary: '#6366F1',
    core: '#090C14',
    spark: '#C7D2FE',
  },
  vfx_cape_sovereign: {
    style: 'cape_cloak',
    primary: '#1E3A8A',
    secondary: '#D97706',
    core: '#0F172A',
    spark: '#FEF08A',
  },
  vfx_particles_stardust: {
    style: 'particle_swarm',
    primary: '#38BDF8',
    secondary: '#C084FC',
    core: '#0284C7',
    spark: '#F0F9FF',
  },
  vfx_particles_ember: {
    style: 'particle_swarm',
    primary: '#F97316',
    secondary: '#EF4444',
    core: '#7C2D12',
    spark: '#FEF08A',
  },
  vfx_particles_awakening: {
    style: 'awakening_particles',
    primary: '#FACC15',
    secondary: '#38BDF8',
    core: '#B45309',
    spark: '#FEF9C3',
  },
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

function getEffectiveScreenPx(ctx: CanvasRenderingContext2D, bSize: number): number {
  if (typeof ctx.getTransform === 'function') {
    const m = ctx.getTransform();
    const scale = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
    if (Number.isFinite(scale) && scale > 0) {
      return bSize * scale;
    }
  }
  return bSize;
}

function drawStarFlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  haloColor: string,
  coreColor: string,
  alpha: number,
  rot = 0
): void {
  if (alpha <= 0.02 || r <= 0.4) return;
  ctx.save();
  ctx.translate(x, y);
  if (rot !== 0) ctx.rotate(rot);

  // Soft bloom behind star
  const bloomR = r * 1.45;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, bloomR);
  g.addColorStop(0, rgba(haloColor, alpha * 0.55));
  g.addColorStop(0.5, rgba(haloColor, alpha * 0.16));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, bloomR, 0, Math.PI * 2);
  ctx.fill();

  // Sharp 4-point needle star
  const pinch = r * 0.24;
  ctx.fillStyle = rgba(haloColor, alpha * 0.92);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(pinch * 0.4, -pinch * 0.4, r, 0);
  ctx.quadraticCurveTo(pinch * 0.4, pinch * 0.4, 0, r);
  ctx.quadraticCurveTo(-pinch * 0.4, pinch * 0.4, -r, 0);
  ctx.quadraticCurveTo(-pinch * 0.4, -pinch * 0.4, 0, -r);
  ctx.closePath();
  ctx.fill();

  // Incandescent bright center
  ctx.fillStyle = rgba(coreColor, Math.min(1, alpha * 1.05));
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.6, r * 0.25), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLuminousOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  bodyColor: string,
  sparkColor: string,
  alpha: number,
  withHalo = true
): void {
  if (alpha <= 0.02 || r <= 0.4) return;
  ctx.save();
  if (withHalo) {
    const halo = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.5);
    halo.addColorStop(0, rgba(bodyColor, alpha * 0.48));
    halo.addColorStop(0.6, rgba(bodyColor, alpha * 0.14));
    halo.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark contrast outline
  ctx.fillStyle = `rgba(9, 12, 20, ${(alpha * 0.78).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, r + Math.max(0.45, r * 0.22), 0, Math.PI * 2);
  ctx.fill();

  // Shaded sphere gradient
  const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.12, x, y, r);
  grad.addColorStop(0, rgba('#FFFFFF', alpha));
  grad.addColorStop(0.35, rgba(sparkColor, alpha));
  grad.addColorStop(1, rgba(bodyColor, alpha));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawEngravedRuneGlyph(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  glowColor: string,
  glyphIdx: number,
  inkAlpha = 0.85,
  sparkColor?: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const traceGlyph = () => {
    ctx.beginPath();
    switch (glyphIdx % 4) {
      case 0:
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r);
        ctx.moveTo(0, -r * 0.65);
        ctx.lineTo(r * 0.72, -r * 0.05);
        ctx.lineTo(0, r * 0.55);
        break;
      case 1:
        ctx.moveTo(-r * 0.55, -r * 0.85);
        ctx.lineTo(r * 0.55, r * 0.85);
        ctx.moveTo(r * 0.55, -r * 0.85);
        ctx.lineTo(-r * 0.55, r * 0.85);
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r);
        break;
      case 2:
        ctx.moveTo(-r * 0.5, -r);
        ctx.lineTo(r * 0.55, -r * 0.25);
        ctx.lineTo(-r * 0.5, r * 0.5);
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r);
        break;
      default:
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.6, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r * 0.6, 0);
        ctx.closePath();
        break;
    }
  };

  // Subtle aura bloom behind rune
  const bloom = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.45);
  bloom.addColorStop(0, glowColor);
  bloom.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha *= 0.28;
  ctx.fillStyle = bloom;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  traceGlyph();
  ctx.strokeStyle = `rgba(9, 12, 20, ${inkAlpha})`;
  ctx.lineWidth = Math.max(1.8, r * 0.58);
  ctx.stroke();

  traceGlyph();
  ctx.strokeStyle = glowColor;
  ctx.lineWidth = Math.max(1.0, r * 0.28);
  ctx.stroke();

  if (sparkColor) {
    traceGlyph();
    ctx.strokeStyle = sparkColor;
    ctx.lineWidth = Math.max(0.5, r * 0.12);
    ctx.stroke();
  }
  ctx.restore();
}

function paintThemeAura(
  ctx: CanvasRenderingContext2D,
  theme: VfxAuraTheme,
  bx: number,
  by: number,
  bSize: number,
  timeMs?: number,
  intensity = 1,
  vfxQuality: VfxQuality = 'high'
): void {
  const t = (timeMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now())) * 0.001;
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.2);
  const pulseSlow = 0.5 + 0.5 * Math.sin(t * 1.3);

  const cx = bx + bSize * 0.5;
  const cy = by + bSize * 0.52;
  const maxR = bSize * 0.48;
  const ringR = bSize * (0.31 + pulse * 0.015);
  const effectivePx = getEffectiveScreenPx(ctx, bSize);
  const compact = effectivePx < 28;
  const rich = vfxQuality === 'high' && effectivePx >= 48;
  const isMinimal = vfxQuality === 'minimal';

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (theme.style === 'cape_cloak') {
    const wave = Math.sin(t * 2.5) * bSize * 0.044;
    const wave2 = Math.cos(t * 3.1) * bSize * 0.022;
    const hemLift = Math.cos(t * 2.0) * bSize * 0.018;
    const topY = by + bSize * 0.33;
    const botY = by + bSize * 0.91 + hemLift;
    const shoulderW = bSize * 0.21;
    const hemW = bSize * 0.36;

    // Subtle atmospheric sheen behind cape
    if (!isMinimal) {
      const capeHalo = ctx.createRadialGradient(cx, cy + bSize * 0.08, bSize * 0.06, cx, cy + bSize * 0.08, maxR * 0.98);
      capeHalo.addColorStop(0, rgba(theme.secondary, 0.16 * intensity));
      capeHalo.addColorStop(0.65, rgba(theme.primary, 0.08 * intensity));
      capeHalo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = capeHalo;
      ctx.beginPath();
      ctx.arc(cx, cy + bSize * 0.08, maxR * 0.98, 0, Math.PI * 2);
      ctx.fill();
    }

    // Outer billowing silhouette with sculpted cloth gradient
    const traceOuterCape = () => {
      ctx.beginPath();
      ctx.moveTo(cx - shoulderW, topY);
      ctx.quadraticCurveTo(cx, topY - bSize * 0.045, cx + shoulderW, topY);
      ctx.bezierCurveTo(
        cx + hemW * 0.58 + wave * 0.35,
        by + bSize * 0.50,
        cx + hemW * 0.96 + wave * 0.8 + wave2 * 0.25,
        by + bSize * 0.72,
        cx + hemW + wave + wave2 * 0.35,
        botY
      );
      ctx.bezierCurveTo(
        cx + hemW * 0.35 + wave * 0.65,
        botY + bSize * 0.045,
        cx - hemW * 0.35 + wave * 0.45,
        botY + bSize * 0.038 - wave2 * 0.2,
        cx - hemW + wave - wave2 * 0.25,
        botY - hemLift * 0.35
      );
      ctx.bezierCurveTo(
        cx - hemW * 0.92 + wave * 0.75,
        by + bSize * 0.70,
        cx - hemW * 0.58 + wave * 0.35,
        by + bSize * 0.50,
        cx - shoulderW,
        topY
      );
      ctx.closePath();
    };

    const capeGrad = ctx.createLinearGradient(cx, topY, cx + wave * 0.5, botY);
    capeGrad.addColorStop(0, theme.primary);
    capeGrad.addColorStop(0.58, rgba(theme.primary, 0.95));
    capeGrad.addColorStop(1, theme.core);

    traceOuterCape();
    ctx.fillStyle = capeGrad;
    ctx.fill();

    ctx.strokeStyle = '#080B13';
    ctx.lineWidth = Math.max(1.0, bSize * 0.028);
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Inner contrasting cloak shadow lining
    ctx.fillStyle = rgba(theme.core, 0.76);
    ctx.beginPath();
    ctx.moveTo(cx - shoulderW * 0.68, topY + bSize * 0.05);
    ctx.lineTo(cx + shoulderW * 0.68, topY + bSize * 0.05);
    ctx.quadraticCurveTo(cx + hemW * 0.65 + wave * 0.75, by + bSize * 0.68, cx + hemW * 0.72 + wave * 0.85, botY - bSize * 0.022);
    ctx.quadraticCurveTo(cx + wave * 0.55, botY - bSize * 0.06, cx - hemW * 0.72 + wave * 0.85, botY - bSize * 0.022);
    ctx.quadraticCurveTo(cx - hemW * 0.65 + wave * 0.75, by + bSize * 0.68, cx - shoulderW * 0.68, topY + bSize * 0.05);
    ctx.closePath();
    ctx.fill();

    // Sculpted vertical fabric pleats & specular fabric ridges
    if (!compact) {
      const pleats = [-0.46, 0, 0.46];
      for (let p = 0; p < pleats.length; p++) {
        const pxRatio = pleats[p];
        const sx = cx + shoulderW * pxRatio * 0.75;
        const ex = cx + hemW * pxRatio * 0.78 + wave * 0.88;
        const ctrlX = (sx + ex) * 0.5 + wave * 0.35;
        const ctrlY = (topY + botY) * 0.52;

        ctx.strokeStyle = rgba('#06080F', 0.46);
        ctx.lineWidth = Math.max(0.8, bSize * 0.022);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, topY + bSize * 0.08);
        ctx.quadraticCurveTo(ctrlX, ctrlY, ex, botY - bSize * 0.03);
        ctx.stroke();

        ctx.strokeStyle = rgba(theme.secondary, rich ? 0.36 : 0.24);
        ctx.lineWidth = Math.max(0.6, bSize * 0.013);
        ctx.beginPath();
        ctx.moveTo(sx + bSize * 0.014, topY + bSize * 0.09);
        ctx.quadraticCurveTo(ctrlX + bSize * 0.014, ctrlY, ex + bSize * 0.016, botY - bSize * 0.035);
        ctx.stroke();
      }
    }

    // Metallic / luminous embroidered lower hem border with animated shimmer sweep
    const hemGrad = ctx.createLinearGradient(cx - hemW + wave, botY, cx + hemW + wave, botY);
    const shimmerStop = 0.2 + 0.6 * (0.5 + 0.5 * Math.sin(t * 1.9));
    hemGrad.addColorStop(0, rgba(theme.secondary, 0.82));
    hemGrad.addColorStop(Math.max(0.05, shimmerStop - 0.14), rgba(theme.secondary, 0.92));
    hemGrad.addColorStop(shimmerStop, rgba(theme.spark, 0.98));
    hemGrad.addColorStop(Math.min(0.95, shimmerStop + 0.14), rgba(theme.secondary, 0.92));
    hemGrad.addColorStop(1, rgba(theme.secondary, 0.82));

    ctx.strokeStyle = hemGrad;
    ctx.lineWidth = Math.max(1.1, bSize * 0.028);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - hemW * 0.90 + wave - wave2 * 0.2, botY - bSize * 0.016 - hemLift * 0.25);
    ctx.bezierCurveTo(
      cx - hemW * 0.32 + wave * 0.45,
      botY + bSize * 0.024,
      cx + hemW * 0.32 + wave * 0.65,
      botY + bSize * 0.028,
      cx + hemW * 0.90 + wave + wave2 * 0.3,
      botY - bSize * 0.016
    );
    ctx.stroke();

    // Inner filigree hem line when rich
    if (rich) {
      ctx.strokeStyle = rgba(theme.spark, 0.48);
      ctx.lineWidth = Math.max(0.7, bSize * 0.011);
      ctx.beginPath();
      ctx.moveTo(cx - hemW * 0.78 + wave * 0.9, botY - bSize * 0.048);
      ctx.quadraticCurveTo(cx + wave * 0.55, botY - bSize * 0.012, cx + hemW * 0.78 + wave * 0.9, botY - bSize * 0.048);
      ctx.stroke();
    }

    // High-collar / shoulder mantle rim highlight
    ctx.strokeStyle = rgba(theme.spark, 0.82);
    ctx.lineWidth = Math.max(0.9, bSize * 0.022);
    ctx.beginPath();
    ctx.moveTo(cx - shoulderW * 0.92, topY + bSize * 0.012);
    ctx.quadraticCurveTo(cx, topY - bSize * 0.036, cx + shoulderW * 0.92, topY + bSize * 0.012);
    ctx.stroke();

    ctx.restore();
    return;
  }

  if (theme.style === 'particle_swarm') {
    const glowR = maxR * 0.95;
    const softGlow = ctx.createRadialGradient(cx, cy, glowR * 0.08, cx, cy, glowR);
    softGlow.addColorStop(0, rgba(theme.primary, (0.28 + pulse * 0.08) * intensity));
    softGlow.addColorStop(0.55, rgba(theme.secondary, 0.14 * intensity));
    softGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = softGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
    ctx.fill();

    // Soft rising ribbon trails & layered bokeh motes
    const pCount = isMinimal ? 6 : compact ? 8 : rich ? 16 : 12;
    for (let i = 0; i < pCount; i++) {
      const seed = (i * 1.6180339) % 1;
      const speed = 0.34 + seed * 0.36;
      const life = ((t * speed + seed * 4.3) % 1);
      const swayAmp = maxR * (0.34 + seed * 0.56);
      const px = cx + Math.sin(t * (1.2 + seed * 0.8) + i * 2.15) * swayAmp;
      const py = by + bSize * (0.94 - life * 0.88);
      const fade = Math.sin(life * Math.PI);
      const alpha = fade * (0.76 + 0.22 * Math.sin(t * 4.2 + i));
      const pr = Math.max(1.1, bSize * (0.022 + (i % 3) * 0.009));

      // Tapered upward motion trail behind ascending particle
      if (!isMinimal && !compact && i % 2 === 0) {
        const tailLen = bSize * (0.075 + seed * 0.055) * fade;
        const tailX = cx + Math.sin(t * (1.2 + seed * 0.8) + i * 2.15 - 0.18) * swayAmp;
        const tailY = py + tailLen;
        const trailGrad = ctx.createLinearGradient(px, py, tailX, tailY);
        trailGrad.addColorStop(0, rgba(theme.spark, alpha * 0.72));
        trailGrad.addColorStop(0.5, rgba(theme.primary, alpha * 0.38));
        trailGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = trailGrad;
        ctx.lineWidth = Math.max(0.9, pr * 0.9);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo((px + tailX) * 0.5, (py + tailY) * 0.5, tailX, tailY);
        ctx.stroke();
      }

      if (i % 4 === 0 && !compact) {
        drawStarFlare(
          ctx,
          px,
          py,
          pr * 1.9,
          i % 8 === 0 ? theme.primary : theme.secondary,
          theme.spark,
          alpha,
          t * 0.6 + i
        );
      } else {
        drawLuminousOrb(
          ctx,
          px,
          py,
          pr * 0.85,
          i % 2 === 0 ? theme.primary : theme.secondary,
          theme.spark,
          alpha * 0.92,
          !isMinimal
        );
      }
    }

    ctx.restore();
    return;
  }

  if (theme.style === 'awakening_particles') {
    const rot = t * 0.85;
    // Luminous awakening core bloom
    const coreGlow = ctx.createRadialGradient(cx, cy, maxR * 0.05, cx, cy, maxR * 0.98);
    coreGlow.addColorStop(0, rgba(theme.spark, (0.28 + pulse * 0.10) * intensity));
    coreGlow.addColorStop(0.45, rgba(theme.primary, (0.22 + pulse * 0.08) * intensity));
    coreGlow.addColorStop(0.82, rgba(theme.secondary, 0.10 * intensity));
    coreGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * 0.98, 0, Math.PI * 2);
    ctx.fill();

    // Vertical ascending awakening light filaments
    if (!isMinimal && !compact) {
      for (let f = -2; f <= 2; f++) {
        const fx = cx + f * bSize * 0.13 + Math.sin(t * 1.6 + f) * bSize * 0.015;
        const fyBot = by + bSize * 0.88;
        const fyTop = by + bSize * (0.14 + Math.abs(f) * 0.06 - pulseSlow * 0.05);
        const fGrad = ctx.createLinearGradient(fx, fyBot, fx, fyTop);
        fGrad.addColorStop(0, 'rgba(0,0,0,0)');
        fGrad.addColorStop(0.35, rgba(f % 2 === 0 ? theme.primary : theme.secondary, 0.22));
        fGrad.addColorStop(0.75, rgba(theme.spark, 0.34));
        fGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = fGrad;
        ctx.lineWidth = Math.max(0.9, bSize * 0.014);
        ctx.beginPath();
        ctx.moveTo(fx, fyBot);
        ctx.lineTo(fx, fyTop);
        ctx.stroke();
      }
    }

    // Dual counter-rotating celestial rings with arc segments and ticks
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.strokeStyle = rgba(theme.primary, 0.78);
    ctx.lineWidth = Math.max(1.2, bSize * 0.025);
    ctx.setLineDash([Math.max(2.5, bSize * 0.11), Math.max(2, bSize * 0.06)]);
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    if (rich) {
      ctx.setLineDash([]);
      ctx.strokeStyle = rgba(theme.spark, 0.48);
      ctx.lineWidth = Math.max(0.8, bSize * 0.012);
      const ticks = 16;
      for (let k = 0; k < ticks; k++) {
        const a = (k * Math.PI * 2) / ticks;
        const rIn = maxR * 0.92;
        const rOut = maxR * (k % 2 === 0 ? 0.99 : 0.95);
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
        ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
        ctx.stroke();
      }
    }

    ctx.rotate(-rot * 1.7);
    ctx.strokeStyle = rgba(theme.secondary, 0.68);
    ctx.lineWidth = Math.max(1.0, bSize * 0.018);
    ctx.setLineDash([Math.max(2, bSize * 0.05), Math.max(2, bSize * 0.065)]);
    ctx.beginPath();
    ctx.arc(0, 0, maxR * 0.74, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Comet-tailed orbiting awakening spheres (back depth arc: sin(a) < 0; all if minimal)
    const orbCount = isMinimal ? 4 : compact ? 5 : 6;
    for (let i = 0; i < orbCount; i++) {
      const a = rot * 1.2 + (i * Math.PI * 2) / orbCount;
      if (!isMinimal && Math.sin(a) >= 0) continue; // front half drawn in foreground pass!
      const ox = cx + Math.cos(a) * maxR * 0.88;
      const oy = cy + Math.sin(a) * maxR * 0.88;
      const r = Math.max(1.8, bSize * 0.036);

      if (!isMinimal) {
        const trailArc = 0.42;
        ctx.strokeStyle = rgba(i % 2 === 0 ? theme.primary : theme.secondary, 0.42);
        ctx.lineWidth = Math.max(1.0, r * 0.95);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(cx, cy, maxR * 0.88, a - trailArc, a);
        ctx.stroke();
      }

      drawLuminousOrb(
        ctx,
        ox,
        oy,
        r,
        i % 2 === 0 ? theme.primary : theme.secondary,
        theme.spark,
        0.95,
        !isMinimal
      );
    }

    ctx.restore();
    return;
  }

  // 1. Multi-stop volumetric radial core glow behind character silhouette
  const backGlow = ctx.createRadialGradient(cx, cy, maxR * 0.05, cx, cy, maxR * 1.02);
  backGlow.addColorStop(0, rgba(theme.spark, (0.24 + pulse * 0.08) * intensity));
  backGlow.addColorStop(0.24, rgba(theme.primary, (0.40 + pulse * 0.12) * intensity));
  backGlow.addColorStop(0.58, rgba(theme.core, (0.24 + pulse * 0.08) * intensity));
  backGlow.addColorStop(0.84, rgba(theme.secondary, 0.11 * intensity));
  backGlow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = backGlow;
  ctx.beginPath();
  ctx.arc(cx, cy, maxR * 1.02, 0, Math.PI * 2);
  ctx.fill();

  // 2. Style-specific multi-layered animated back-silhouette geometry
  if (theme.style === 'astral_mandala') {
    const rot = t * 0.52;
    // Outer ring with fine astrolabe degree notches
    ctx.strokeStyle = rgba(theme.primary, 0.68 + pulse * 0.18);
    ctx.lineWidth = Math.max(1.1, bSize * 0.025);
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 1.14, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rgba(theme.spark, 0.42);
    ctx.lineWidth = Math.max(0.7, bSize * 0.011);
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 1.26, 0, Math.PI * 2);
    ctx.stroke();

    if (rich) {
      const notches = 24;
      for (let n = 0; n < notches; n++) {
        const a = rot * 0.5 + (n * Math.PI * 2) / notches;
        const r1 = ringR * 1.16;
        const r2 = ringR * (n % 3 === 0 ? 1.32 : 1.23);
        ctx.strokeStyle = rgba(n % 3 === 0 ? theme.spark : theme.primary, 0.45);
        ctx.lineWidth = Math.max(0.7, bSize * 0.01);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
        ctx.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
        ctx.stroke();
      }
    }

    // Sacred hexagram triangles + vertex starlight nodes
    for (let tri = 0; tri < 2; tri++) {
      ctx.strokeStyle = rgba(tri === 0 ? theme.secondary : theme.primary, 0.58 + pulseSlow * 0.18);
      ctx.lineWidth = Math.max(1.0, bSize * 0.018);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (tri === 0 ? -rot : rot * 0.7) + tri * (Math.PI / 3) + (i * Math.PI * 2) / 3;
        const px = cx + Math.cos(a) * ringR * 1.24;
        const py = cy + Math.sin(a) * ringR * 1.24;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      if (!isMinimal && !compact) {
        for (let i = 0; i < 3; i++) {
          const a = (tri === 0 ? -rot : rot * 0.7) + tri * (Math.PI / 3) + (i * Math.PI * 2) / 3;
          const px = cx + Math.cos(a) * ringR * 1.24;
          const py = cy + Math.sin(a) * ringR * 1.24;
          drawStarFlare(ctx, px, py, Math.max(2.0, bSize * 0.036), theme.secondary, theme.spark, 0.85, a);
        }
      }
    }
  } else if (theme.style === 'flame_wings') {
    const sway = Math.sin(t * 2.8) * bSize * 0.02;
    const flutter = Math.cos(t * 4.4) * bSize * 0.012;
    const layers = isMinimal ? 2 : 3;
    for (const side of [-1, 1] as const) {
      for (let layer = 0; layer < layers; layer++) {
        const spread = layer === 0 ? 1.04 : layer === 1 ? 0.78 : 0.54;
        const wingGrad = ctx.createLinearGradient(
          cx + side * bSize * 0.06,
          cy + bSize * 0.14,
          cx + side * bSize * 0.44 * spread,
          cy - bSize * (0.36 * spread)
        );
        if (layer === 0) {
          wingGrad.addColorStop(0, rgba(theme.core, 0.55));
          wingGrad.addColorStop(0.55, rgba(theme.primary, 0.52 + pulse * 0.12));
          wingGrad.addColorStop(1, rgba(theme.secondary, 0.28));
        } else if (layer === 1) {
          wingGrad.addColorStop(0, rgba(theme.primary, 0.56));
          wingGrad.addColorStop(0.6, rgba(theme.secondary, 0.62 + pulse * 0.14));
          wingGrad.addColorStop(1, rgba(theme.spark, 0.35));
        } else {
          wingGrad.addColorStop(0, rgba(theme.secondary, 0.6));
          wingGrad.addColorStop(0.65, rgba(theme.spark, 0.78));
          wingGrad.addColorStop(1, rgba('#FFFFFF', 0.55));
        }

        ctx.fillStyle = wingGrad;
        ctx.beginPath();
        ctx.moveTo(cx + side * bSize * 0.07, cy + bSize * 0.15);
        ctx.quadraticCurveTo(
          cx + side * bSize * 0.46 * spread,
          cy + bSize * 0.01 + sway,
          cx + side * bSize * 0.42 * spread,
          cy - bSize * (0.35 * spread) - sway + flutter * (layer + 1) * 0.4
        );
        ctx.quadraticCurveTo(
          cx + side * bSize * 0.24 * spread,
          cy - bSize * 0.16,
          cx + side * bSize * 0.06,
          cy - bSize * 0.02
        );
        ctx.closePath();
        ctx.fill();
      }
    }
  } else if (theme.style === 'solar_corona') {
    const rayCount = isMinimal ? 8 : compact ? 10 : rich ? 16 : 12;
    const baseRot = t * 0.42;
    for (let i = 0; i < rayCount; i++) {
      const a = baseRot + (i * Math.PI * 2) / rayCount;
      const isMajor = i % 2 === 0;
      const innerR = ringR * 0.68;
      const outerR = maxR * (isMajor ? 0.98 : 0.82);
      const sx = cx + Math.cos(a) * innerR;
      const sy = cy + Math.sin(a) * innerR;
      const ex = cx + Math.cos(a) * outerR;
      const ey = cy + Math.sin(a) * outerR;

      const rayGrad = ctx.createLinearGradient(sx, sy, ex, ey);
      rayGrad.addColorStop(0, rgba(theme.spark, isMajor ? 0.86 : 0.58));
      rayGrad.addColorStop(0.55, rgba(theme.secondary, 0.55 + pulse * 0.16));
      rayGrad.addColorStop(1, 'rgba(0,0,0,0)');

      ctx.strokeStyle = rayGrad;
      ctx.lineWidth = Math.max(1.0, bSize * (isMajor ? 0.028 : 0.016));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
    }

    ctx.strokeStyle = rgba(theme.primary, 0.78);
    ctx.lineWidth = Math.max(1.3, bSize * 0.028);
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rgba(theme.spark, 0.64);
    ctx.lineWidth = Math.max(0.8, bSize * 0.012);
    ctx.beginPath();
    ctx.arc(cx, cy, ringR * 0.88, 0, Math.PI * 2);
    ctx.stroke();
  } else if (theme.style === 'spirit_arcs') {
    const breathe = Math.sin(t * 2.1) * bSize * 0.018;
    for (const side of [-1, 1] as const) {
      // Soft outer spectral glow ribbon
      ctx.strokeStyle = rgba(theme.primary, 0.32 + pulse * 0.12);
      ctx.lineWidth = Math.max(2.4, bSize * 0.068);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + side * bSize * 0.09, cy + bSize * 0.13);
      ctx.quadraticCurveTo(
        cx + side * bSize * 0.43,
        cy - bSize * 0.02,
        cx + side * bSize * 0.35,
        cy - bSize * 0.36 + breathe
      );
      ctx.stroke();

      // Core ribbon
      ctx.strokeStyle = rgba(theme.primary, 0.76 + pulse * 0.16);
      ctx.lineWidth = Math.max(1.4, bSize * 0.032);
      ctx.beginPath();
      ctx.moveTo(cx + side * bSize * 0.09, cy + bSize * 0.13);
      ctx.quadraticCurveTo(
        cx + side * bSize * 0.43,
        cy - bSize * 0.02,
        cx + side * bSize * 0.35,
        cy - bSize * 0.36 + breathe
      );
      ctx.stroke();

      // Secondary inner spark ribbon
      ctx.strokeStyle = rgba(theme.spark, 0.72);
      ctx.lineWidth = Math.max(0.9, bSize * 0.018);
      ctx.beginPath();
      ctx.moveTo(cx + side * bSize * 0.14, cy + bSize * 0.05);
      ctx.quadraticCurveTo(
        cx + side * bSize * 0.33,
        cy - bSize * 0.14,
        cx + side * bSize * 0.24,
        cy - bSize * 0.40 - breathe
      );
      ctx.stroke();
    }
  } else if (theme.style === 'sovereign_halo') {
    const rot = t * 0.5;
    // Imperial vertical light pillar behind hero
    if (!isMinimal) {
      const pillar = ctx.createLinearGradient(cx, by + bSize * 0.05, cx, by + bSize * 0.92);
      pillar.addColorStop(0, 'rgba(0,0,0,0)');
      pillar.addColorStop(0.32, rgba(theme.spark, 0.18));
      pillar.addColorStop(0.65, rgba(theme.primary, 0.14));
      pillar.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pillar;
      ctx.fillRect(cx - bSize * 0.14, by + bSize * 0.05, bSize * 0.28, bSize * 0.87);
    }

    for (const side of [-1, 1] as const) {
      const wingGrad = ctx.createLinearGradient(cx, cy, cx + side * bSize * 0.45, cy - bSize * 0.36);
      wingGrad.addColorStop(0, rgba(theme.primary, 0.30 + pulse * 0.10));
      wingGrad.addColorStop(1, rgba(theme.spark, 0.14));
      ctx.fillStyle = wingGrad;
      ctx.beginPath();
      ctx.moveTo(cx + side * bSize * 0.08, cy + bSize * 0.06);
      ctx.quadraticCurveTo(
        cx + side * bSize * 0.46,
        cy - bSize * 0.11,
        cx + side * bSize * 0.38,
        cy - bSize * 0.36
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

    const haloY = cy - bSize * 0.06;
    ctx.strokeStyle = rgba(theme.primary, 0.78);
    ctx.lineWidth = Math.max(1.3, bSize * 0.026);
    ctx.beginPath();
    ctx.arc(cx, haloY, ringR * 0.98, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rgba(theme.spark, 0.56);
    ctx.lineWidth = Math.max(0.7, bSize * 0.011);
    ctx.beginPath();
    ctx.arc(cx, haloY, ringR * 0.84, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, haloY);
    ctx.rotate(rot);
    ctx.strokeStyle = rgba(theme.secondary, 0.70);
    ctx.lineWidth = Math.max(1.0, bSize * 0.02);
    ctx.setLineDash([Math.max(2, bSize * 0.07), Math.max(2, bSize * 0.05)]);
    ctx.beginPath();
    ctx.arc(0, 0, ringR * 1.20, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (theme.style === 'world_orbit') {
    // 3D Back arcs (PI -> 2*PI) strictly behind sprite so front arcs cross cleanly in front!
    const tilts = [-0.44, 0.44];
    for (let idx = 0; idx < tilts.length; idx++) {
      const tilt = tilts[idx];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);
      ctx.strokeStyle = rgba(idx === 0 ? theme.primary : theme.secondary, 0.58 + pulse * 0.16);
      ctx.lineWidth = Math.max(1.1, bSize * 0.024);
      ctx.beginPath();
      ctx.ellipse(0, 0, maxR * 0.94, maxR * 0.40, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      // Back-depth planetary node on this orbital ring
      const orbAngle = t * (idx === 0 ? 1.1 : -0.95) + idx * 2.2;
      if (Math.sin(orbAngle) < 0) {
        const ox = Math.cos(orbAngle) * maxR * 0.94;
        const oy = Math.sin(orbAngle) * maxR * 0.40;
        drawLuminousOrb(
          ctx,
          ox,
          oy,
          Math.max(1.6, bSize * 0.032),
          idx === 0 ? theme.primary : theme.secondary,
          theme.spark,
          0.76,
          !isMinimal
        );
      }
      ctx.restore();
    }
  }

  // 3. Smooth orbiting engraved ancient runes & luminous motes behind character
  const moteCount = isMinimal ? 3 : compact ? 4 : rich ? 8 : 6;
  const moteOrbitR = maxR * 0.85;
  const moteSize = Math.max(2.0, bSize * 0.04);
  for (let i = 0; i < moteCount; i++) {
    const angle = t * (i % 2 === 0 ? 1.0 : -0.78) + (i * Math.PI * 2) / moteCount;
    const mx = cx + Math.cos(angle) * moteOrbitR;
    const my = cy + Math.sin(angle) * moteOrbitR * 0.86;
    const moteAlpha = 0.68 + 0.26 * Math.sin(t * 2.4 + i * 1.3);
    if (!isMinimal && !compact && i % 2 === 0) {
      drawEngravedRuneGlyph(
        ctx,
        mx,
        my,
        Math.max(3.0, bSize * 0.055),
        rgba(theme.spark, moteAlpha),
        i,
        0.78,
        rgba('#FFFFFF', moteAlpha * 0.72)
      );
    } else {
      drawLuminousOrb(
        ctx,
        mx,
        my,
        moteSize * 0.78,
        i % 2 === 0 ? theme.primary : theme.secondary,
        theme.spark,
        moteAlpha,
        !isMinimal
      );
    }
  }

  ctx.restore();
}

function paintThemeFrontAura(
  ctx: CanvasRenderingContext2D,
  theme: VfxAuraTheme,
  bx: number,
  by: number,
  bSize: number,
  timeMs?: number,
  vfxQuality: VfxQuality = 'high'
): void {
  if (vfxQuality === 'minimal') return;
  const effectivePx = getEffectiveScreenPx(ctx, bSize);
  if (effectivePx < 24) return;

  const t = (timeMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now())) * 0.001;
  const cx = bx + bSize * 0.5;
  const cy = by + bSize * 0.52;
  const maxR = bSize * 0.48;
  const rich = vfxQuality === 'high' && effectivePx >= 48;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  if (theme.style === 'cape_cloak') {
    // Luminous shoulder clasp glints & gentle lower-hem dust motes in front
    const topY = by + bSize * 0.345;
    const shoulderW = bSize * 0.175;
    const claspR = Math.max(1.3, bSize * 0.025);
    const shimmer = 0.72 + 0.28 * Math.sin(t * 2.8);

    for (const side of [-1, 1] as const) {
      const gx = cx + side * shoulderW;
      drawLuminousOrb(ctx, gx, topY, claspR, theme.secondary, theme.spark, 0.85 * shimmer, true);
      if (rich) {
        drawStarFlare(
          ctx,
          gx,
          topY,
          claspR * 1.9,
          theme.secondary,
          '#FFFFFF',
          0.52 * shimmer,
          t * 0.5 * side
        );
      }
    }

    // Subtle rising sparks framing lower sides of cape
    const sparkCount = rich ? 4 : 2;
    for (let i = 0; i < sparkCount; i++) {
      const life = (t * (0.45 + i * 0.11) + i * 0.37) % 1;
      const side = i % 2 === 0 ? -1 : 1;
      const sx = cx + side * bSize * (0.28 + 0.08 * Math.sin(t * 1.8 + i));
      const sy = by + bSize * (0.86 - life * 0.38);
      const a = Math.sin(life * Math.PI) * 0.65;
      drawStarFlare(ctx, sx, sy, Math.max(1.6, bSize * 0.03), theme.secondary, theme.spark, a, t + i);
    }
    ctx.restore();
    return;
  }

  if (theme.style === 'particle_swarm') {
    // Foreground drifting bokeh motes & sharp 4-point sparkles along character edges
    const fgCount = rich ? 6 : 3;
    for (let i = 0; i < fgCount; i++) {
      const seed = ((i + 3) * 0.6180339) % 1;
      const life = (t * (0.38 + seed * 0.28) + seed * 2.9) % 1;
      const side = i % 2 === 0 ? 1 : -1;
      const px = cx + side * bSize * (0.24 + 0.18 * Math.sin(t * 1.4 + i * 1.9));
      const py = by + bSize * (0.86 - life * 0.72);
      const alpha = Math.sin(life * Math.PI) * 0.88;
      const pr = Math.max(1.3, bSize * (0.025 + (i % 2) * 0.01));

      if (i % 2 === 0) {
        drawStarFlare(ctx, px, py, pr * 2.0, theme.primary, '#FFFFFF', alpha, t * 0.9 + i);
      } else {
        drawLuminousOrb(ctx, px, py, pr * 0.9, theme.secondary, theme.spark, alpha * 0.85, true);
      }
    }
    ctx.restore();
    return;
  }

  if (theme.style === 'awakening_particles') {
    const rot = t * 0.85;
    // Foreground-half comet-tailed orbs (sin(a) >= 0) so particles truly orbit IN FRONT & BEHIND hero!
    const orbCount = rich ? 6 : 4;
    for (let i = 0; i < orbCount; i++) {
      const a = rot * 1.2 + (i * Math.PI * 2) / orbCount;
      if (Math.sin(a) < 0) continue;
      const ox = cx + Math.cos(a) * maxR * 0.88;
      const oy = cy + Math.sin(a) * maxR * 0.88;
      const r = Math.max(2.0, bSize * 0.038);

      const trailArc = 0.36;
      ctx.strokeStyle = rgba(theme.spark, 0.45);
      ctx.lineWidth = Math.max(1.0, r * 0.85);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * 0.88, a - trailArc, a);
      ctx.stroke();

      drawLuminousOrb(
        ctx,
        ox,
        oy,
        r,
        i % 2 === 0 ? theme.primary : theme.secondary,
        theme.spark,
        0.96,
        true
      );
      if (rich && i % 2 === 0) {
        drawStarFlare(ctx, ox, oy, r * 1.85, theme.spark, '#FFFFFF', 0.62, rot);
      }
    }
    ctx.restore();
    return;
  }

  if (theme.style === 'world_orbit') {
    // Foreground 3D orbital ring halves (0 -> PI) + front-depth moons crossing in front of hero
    const tilts = [-0.44, 0.44];
    for (let idx = 0; idx < tilts.length; idx++) {
      const tilt = tilts[idx];
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(tilt);

      const arcGrad = ctx.createLinearGradient(-maxR * 0.94, 0, maxR * 0.94, 0);
      arcGrad.addColorStop(0, rgba(idx === 0 ? theme.primary : theme.secondary, 0.25));
      arcGrad.addColorStop(0.5, rgba(theme.spark, 0.82));
      arcGrad.addColorStop(1, rgba(idx === 0 ? theme.primary : theme.secondary, 0.25));

      ctx.strokeStyle = arcGrad;
      ctx.lineWidth = Math.max(1.2, bSize * 0.024);
      ctx.beginPath();
      ctx.ellipse(0, 0, maxR * 0.94, maxR * 0.40, 0, 0, Math.PI);
      ctx.stroke();

      const orbAngle = t * (idx === 0 ? 1.1 : -0.95) + idx * 2.2;
      if (Math.sin(orbAngle) >= 0) {
        const ox = Math.cos(orbAngle) * maxR * 0.94;
        const oy = Math.sin(orbAngle) * maxR * 0.40;
        drawLuminousOrb(
          ctx,
          ox,
          oy,
          Math.max(1.9, bSize * 0.036),
          idx === 0 ? theme.primary : theme.secondary,
          theme.spark,
          0.96,
          true
        );
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // Remaining mystical themes (astral_mandala, flame_wings, solar_corona, spirit_arcs, sovereign_halo):
  // Subtle foreground rim sparkles & rising glints along the outer aura perimeter
  const sparkleCount = rich ? 4 : 2;
  for (let i = 0; i < sparkleCount; i++) {
    const a = t * (i % 2 === 0 ? 0.72 : -0.58) + (i * Math.PI * 2) / sparkleCount;
    const rad = maxR * (0.78 + 0.10 * Math.sin(t * 2.1 + i));
    const sx = cx + Math.cos(a) * rad;
    const sy = cy + Math.sin(a) * rad * 0.88;
    const pulseAlpha = 0.48 + 0.42 * (0.5 + 0.5 * Math.sin(t * 3.1 + i * 1.7));
    drawStarFlare(
      ctx,
      sx,
      sy,
      Math.max(1.8, bSize * 0.038),
      i % 2 === 0 ? theme.primary : theme.secondary,
      theme.spark,
      pulseAlpha,
      t * 0.8 + i
    );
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
  timeMs?: number,
  vfxQuality: VfxQuality = 'high'
): void {
  if (!auraId || auraId === 'none') return;
  const theme = VFX_AURA_THEMES[auraId];
  if (!theme) return;
  paintThemeAura(ctx, theme, bx, by, bSize, timeMs, 1, vfxQuality);
}

/**
 * Draws synchronized foreground VFX highlights (sparkles, clasps, front orbital rings & particles)
 * IN FRONT of the character sprite for depth-layered visual quality.
 */
export function drawCharacterFrontVfxAura(
  ctx: CanvasRenderingContext2D,
  auraId: CrownAccessoryId | undefined,
  bx: number,
  by: number,
  bSize: number,
  timeMs?: number,
  vfxQuality: VfxQuality = 'high'
): void {
  if (!auraId || auraId === 'none') return;
  const theme = VFX_AURA_THEMES[auraId];
  if (!theme) return;
  paintThemeFrontAura(ctx, theme, bx, by, bSize, timeMs, vfxQuality);
}

const ASCENSION_AURA_THEMES: Record<ClassAscensionId, VfxAuraTheme> = {
  warden_spirit: { style: 'spirit_arcs', primary: '#10B981', secondary: '#6EE7B7', core: '#065F46', spark: '#A7F3D0' },
  warden_druid: { style: 'world_orbit', primary: '#D97706', secondary: '#4ADE80', core: '#78350F', spark: '#FDE68A' },
  warrior_dreadnought: { style: 'sovereign_halo', primary: '#F59E0B', secondary: '#94A3B8', core: '#92400E', spark: '#FEF08A' },
  warrior_berserker: { style: 'flame_wings', primary: '#EF4444', secondary: '#F97316', core: '#991B1B', spark: '#FEF08A' },
  mage_astral_omnimancer: { style: 'astral_mandala', primary: '#38BDF8', secondary: '#FBBF24', core: '#1E3A8A', spark: '#F0F9FF' },
  mage_shadow_weaver: { style: 'world_orbit', primary: '#6366F1', secondary: '#2DD4BF', core: '#312E81', spark: '#CCFBF1' },
  rogue_nightblade: { style: 'spirit_arcs', primary: '#8B5CF6', secondary: '#84CC16', core: '#4C1D95', spark: '#ECFCCB' },
  rogue_crimson_duelist: { style: 'flame_wings', primary: '#E11D48', secondary: '#FB7185', core: '#881337', spark: '#FFE4E6' },
  shadowmancer_necro_sovereign: { style: 'spirit_arcs', primary: '#22D3EE', secondary: '#A855F7', core: '#164E63', spark: '#ECFEFF' },
  shadowmancer_void_channeler: { style: 'astral_mandala', primary: '#6366F1', secondary: '#C084FC', core: '#1E1B4B', spark: '#E0E7FF' },
  monk_eight_limb: { style: 'solar_corona', primary: '#F59E0B', secondary: '#FDE047', core: '#92400E', spark: '#FEF08A' },
  monk_astral: { style: 'astral_mandala', primary: '#22D3EE', secondary: '#F59E0B', core: '#155E75', spark: '#ECFEFF' },
  sword_dancer_master_ansei: { style: 'sovereign_halo', primary: '#38BDF8', secondary: '#C084FC', core: '#075985', spark: '#E0F2FE' },
  sword_dancer_astral: { style: 'world_orbit', primary: '#818CF8', secondary: '#67E8F9', core: '#312E81', spark: '#E0F2FE' },
  blood_mage_elder: { style: 'sovereign_halo', primary: '#DC2626', secondary: '#F87171', core: '#450A0A', spark: '#FECACA' },
  blood_mage_ward_mage: { style: 'world_orbit', primary: '#E11D48', secondary: '#64748B', core: '#7F1D1D', spark: '#FFE4E6' },
  blood_mage_crimson_lord: { style: 'sovereign_halo', primary: '#DC2626', secondary: '#F87171', core: '#450A0A', spark: '#FECACA' },
  exorcist_grace: { style: 'sovereign_halo', primary: '#FDE68A', secondary: '#FFFBEB', core: '#B45309', spark: '#FEF3C7' },
  exorcist_damnation: { style: 'flame_wings', primary: '#F97316', secondary: '#DC2626', core: '#450A0A', spark: '#FED7AA' },
  blood_mage_reaver: { style: 'world_orbit', primary: '#E11D48', secondary: '#64748B', core: '#7F1D1D', spark: '#FFE4E6' },
  skald_harmonic: { style: 'astral_mandala', primary: '#FACC15', secondary: '#38BDF8', core: '#1E3A8A', spark: '#FEF08A' },
  skald_iron_horn: { style: 'flame_wings', primary: '#EF4444', secondary: '#94A3B8', core: '#450A0A', spark: '#FECACA' },
};

const DRUID_UNMORPHED_AURA_THEME: VfxAuraTheme = {
  style: 'world_orbit',
  primary: '#10B981',
  secondary: '#F59E0B',
  core: '#064E3B',
  spark: '#A7F3D0',
};

const DRUID_FORM_AURA_THEMES: Record<DruidFormId, VfxAuraTheme> = {
  bear: { style: 'world_orbit', primary: '#10B981', secondary: '#D4A24C', core: '#064E3B', spark: '#A7F3D0' },
  dire_wolf: { style: 'flame_wings', primary: '#EF4444', secondary: '#E2E8F0', core: '#7F1D1D', spark: '#FCA5A5' },
  storm_eagle: { style: 'solar_corona', primary: '#38BDF8', secondary: '#E0F2FE', core: '#075985', spark: '#BAE6FD' },
};

export interface AscensionAuraDrawOptions {
  druidForm?: DruidFormId | null;
  hpRatio?: number;
  spiritBladesCount?: number;
  reaveChargePct?: number;
  timeMs?: number;
  vfxQuality?: VfxQuality;
}

/**
 * Draws the smooth animated dark-fantasy Ascension VFX aura strictly behind an entity sprite.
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
  }

  paintThemeAura(ctx, theme, bx, by, bSize, opts?.timeMs, intensity, opts?.vfxQuality ?? 'high');

  const effectivePx = getEffectiveScreenPx(ctx, bSize);
  if (effectivePx < 28) return;
  const t = (opts?.timeMs ?? (typeof performance !== 'undefined' ? performance.now() : Date.now())) * 0.001;
  const cx = bx + bSize * 0.5;
  const cy = by + bSize * 0.5;
  const maxR = bSize * 0.45;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (ascensionId === 'mage_astral_omnimancer') {
    const sphereColors = ['#EF4444', '#38BDF8', '#A855F7', '#BAE6FD', '#FACC15'];
    for (let i = 0; i < 5; i++) {
      const a = t * 1.05 + (i * Math.PI * 2) / 5;
      const sx = cx + Math.cos(a) * maxR * 0.88;
      const sy = cy + Math.sin(a) * maxR * 0.72;
      drawLuminousOrb(ctx, sx, sy, Math.max(2.2, bSize * 0.044), sphereColors[i], '#FFFFFF', 0.96, true);
    }
  } else if (ascensionId === 'sword_dancer_master_ansei' || ascensionId === 'sword_dancer_astral') {
    const bladeCount = 4;
    for (let i = 0; i < bladeCount; i++) {
      const a = t * 1.1 + (i * Math.PI * 2) / bladeCount;
      const sx = cx + Math.cos(a) * maxR * 0.86;
      const sy = cy + Math.sin(a) * maxR * 0.78;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(a + Math.PI * 0.5);
      ctx.fillStyle = i % 2 === 0 ? '#38BDF8' : '#C084FC';
      ctx.strokeStyle = '#090C14';
      ctx.lineWidth = Math.max(1.4, bSize * 0.02);
      const bl = Math.max(5, bSize * 0.12);
      const bw = Math.max(1.8, bSize * 0.028);
      ctx.beginPath();
      ctx.moveTo(0, -bl * 0.62);
      ctx.lineTo(bw, 0);
      ctx.lineTo(0, bl * 0.45);
      ctx.lineTo(-bw, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.fill();
      ctx.restore();
    }
  } else if (
    ascensionId === 'blood_mage_elder' ||
    ascensionId === 'blood_mage_crimson_lord'
  ) {
    for (let i = 0; i < 4; i++) {
      const a = -t * 0.85 + (i * Math.PI) / 2;
      const sx = cx + Math.cos(a) * maxR * 0.84;
      const sy = cy + Math.sin(a) * maxR * 0.74;
      drawEngravedRuneGlyph(ctx, sx, sy, Math.max(3.8, bSize * 0.065), '#F87171', i, 0.92, '#FECACA');
    }
  } else if (
    ascensionId === 'blood_mage_ward_mage' ||
    ascensionId === 'blood_mage_reaver'
  ) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.8);
    ctx.strokeStyle = rgba('#DC2626', 0.48 + pulse * 0.3);
    ctx.lineWidth = Math.max(1.8, bSize * 0.032);
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * (0.76 + pulse * 0.08), 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = rgba('#FCA5A5', 0.35 + pulse * 0.25);
    ctx.lineWidth = Math.max(1, bSize * 0.015);
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * (0.64 + pulse * 0.06), 0, Math.PI * 2);
    ctx.stroke();
  } else if (ascensionId === 'warden_spirit' || (ascensionId === 'warden_druid' && opts?.druidForm === 'bear')) {
    for (let i = 0; i < 4; i++) {
      const a = t * 0.65 + (i * Math.PI) / 2;
      const rx = cx + Math.cos(a) * maxR * 0.8;
      const ry = cy + Math.sin(a) * maxR * 0.72;
      drawEngravedRuneGlyph(ctx, rx, ry, Math.max(3.4, bSize * 0.06), '#6EE7B7', i, 0.88, '#ECFDF5');
    }
  } else if (ascensionId === 'monk_eight_limb' || ascensionId === 'monk_astral') {
    const phase = (t * 0.58) % 1;
    ctx.strokeStyle = rgba(theme.primary, 0.5);
    ctx.lineWidth = Math.max(1.5, bSize * 0.024);
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * (0.68 + phase * 0.2), phase * Math.PI * 2, phase * Math.PI * 2 + Math.PI * 1.1);
    ctx.stroke();
    const kr = maxR * (0.55 + phase * 0.42);
    ctx.strokeStyle = rgba('#FDE047', (1 - phase) * 0.58);
    ctx.lineWidth = Math.max(1.2, bSize * 0.024);
    ctx.beginPath();
    ctx.arc(cx, cy, kr, 0, Math.PI * 2);
    ctx.stroke();
  } else if (ascensionId === 'skald_harmonic') {
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.5);
    ctx.strokeStyle = rgba('#FACC15', 0.45 + pulse * 0.25);
    ctx.lineWidth = Math.max(1.6, bSize * 0.025);
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * (0.76 + pulse * 0.06), 0, Math.PI * 2);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const a = t * 0.9 + (i * Math.PI) / 2;
      const rx = cx + Math.cos(a) * maxR * 0.85;
      const ry = cy + Math.sin(a) * maxR * 0.72;
      drawEngravedRuneGlyph(ctx, rx, ry, Math.max(3.6, bSize * 0.06), '#38BDF8', i, 0.9, '#E0F2FE');
    }
  } else if (ascensionId === 'skald_iron_horn') {
    const wave = (t * 0.7) % 1;
    ctx.strokeStyle = rgba('#EF4444', (1 - wave) * 0.65);
    ctx.lineWidth = Math.max(2, bSize * 0.03);
    ctx.beginPath();
    ctx.arc(cx, cy, maxR * (0.55 + wave * 0.38), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

