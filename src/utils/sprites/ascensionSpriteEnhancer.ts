// Pure 2D-Canvas vector enhancement pass for Tier 10 Class Ascension sprites (256x256 space).
// Adds crisp, anti-aliased signature silhouettes, weapons, shields, companions, extra arms, and halos
// cleanly layered behind and in front of cutout HD hero sprites with zero external dependencies.

import type { AscensionSpriteKey } from '../../data/ascensionData';

function drawGlowingCircle(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  fill: string,
  stroke?: string,
  lineWidth = 1.5
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function drawCurvedBlade(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  width: number,
  coreColor: string,
  edgeColor: string
): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.shadowColor = edgeColor;
  ctx.shadowBlur = 7;

  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = width + 3;
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

function drawStraightSword(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  length: number,
  bladeW: number,
  edgeColor: string,
  coreColor: string,
  hiltColor: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleRad);
  ctx.shadowColor = edgeColor;
  ctx.shadowBlur = 6;

  // Blade polygon tapering to tip
  ctx.beginPath();
  ctx.moveTo(-bladeW * 0.55, 0);
  ctx.lineTo(-bladeW * 0.42, -length * 0.84);
  ctx.lineTo(0, -length);
  ctx.lineTo(bladeW * 0.42, -length * 0.84);
  ctx.lineTo(bladeW * 0.55, 0);
  ctx.closePath();

  const bladeGrad = ctx.createLinearGradient(-bladeW, 0, bladeW, -length);
  bladeGrad.addColorStop(0, coreColor);
  bladeGrad.addColorStop(0.55, '#F8FAFC');
  bladeGrad.addColorStop(1, edgeColor);
  ctx.fillStyle = bladeGrad;
  ctx.fill();
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = edgeColor;
  ctx.stroke();

  // Fuller line
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(0, -length * 0.78);
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Crossguard & pommel
  ctx.fillStyle = hiltColor;
  ctx.strokeStyle = '#1E1B18';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-bladeW * 1.45, -4, bladeW * 2.9, 7, 3);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-3.2, 3, 6.4, 18, 2);
  ctx.fill();
  ctx.stroke();

  drawGlowingCircle(ctx, 0, 23, 5, hiltColor, '#FEF08A', 1.2);
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  color: string
): void {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = (i * Math.PI) / 4;
    const px = cx + Math.cos(a) * r;
    const py = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

function drawBackLayer(
  ctx: CanvasRenderingContext2D,
  key: AscensionSpriteKey,
  s: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  const cx = s * 0.5;

  switch (key) {
    case 'asc_warden_spirit': {
      // Astral emerald-cyan stag antlers branching behind hood
      ctx.strokeStyle = 'rgba(52, 211, 153, 0.85)';
      ctx.lineWidth = s * 0.022;
      ctx.lineCap = 'round';
      ctx.shadowColor = '#22D3EE';
      ctx.shadowBlur = 10;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + dir * s * 0.07, s * 0.25);
        ctx.quadraticCurveTo(cx + dir * s * 0.2, s * 0.14, cx + dir * s * 0.25, s * 0.06);
        ctx.moveTo(cx + dir * s * 0.16, s * 0.17);
        ctx.lineTo(cx + dir * s * 0.14, s * 0.08);
        ctx.moveTo(cx + dir * s * 0.21, s * 0.12);
        ctx.lineTo(cx + dir * s * 0.29, s * 0.11);
        ctx.stroke();
      }
      break;
    }

    case 'asc_warden_druid': {
      // Twin primal oak-and-amber stag antlers & emerald moon halo behind Druid Warden
      const haloGrad = ctx.createRadialGradient(cx, s * 0.36, s * 0.06, cx, s * 0.36, s * 0.34);
      haloGrad.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
      haloGrad.addColorStop(0.65, 'rgba(245, 158, 11, 0.16)');
      haloGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(cx, s * 0.36, s * 0.34, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = s * 0.026;
      ctx.lineCap = 'round';
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 8;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + dir * s * 0.06, s * 0.23);
        ctx.quadraticCurveTo(cx + dir * s * 0.21, s * 0.12, cx + dir * s * 0.27, s * 0.04);
        ctx.moveTo(cx + dir * s * 0.15, s * 0.16);
        ctx.lineTo(cx + dir * s * 0.13, s * 0.06);
        ctx.moveTo(cx + dir * s * 0.22, s * 0.1);
        ctx.lineTo(cx + dir * s * 0.31, s * 0.1);
        ctx.stroke();
      }
      break;
    }

    case 'asc_warden_druid_storm_eagle': {
      // Outstretched crackling sapphire-lightning wings behind eagle crest
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 12;
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + dir * s * 0.08, s * 0.44);
        ctx.quadraticCurveTo(cx + dir * s * 0.36, s * 0.18, cx + dir * s * 0.45, s * 0.26);
        ctx.quadraticCurveTo(cx + dir * s * 0.34, s * 0.42, cx + dir * s * 0.14, s * 0.52);
        ctx.closePath();
        const wg = ctx.createLinearGradient(cx, s * 0.25, cx + dir * s * 0.45, s * 0.45);
        wg.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
        wg.addColorStop(1, 'rgba(224, 242, 254, 0.82)');
        ctx.fillStyle = wg;
        ctx.fill();
        ctx.strokeStyle = '#E0F2FE';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      break;
    }

    case 'asc_mage_astral_omnimancer': {
      // Spinning golden Astrolabe Halo behind head
      const hy = s * 0.24;
      ctx.shadowColor = '#FBBF24';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#FBBF24';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, hy, s * 0.21, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(cx, hy, s * 0.165, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        drawFourPointStar(
          ctx,
          cx + Math.cos(a) * s * 0.21,
          hy + Math.sin(a) * s * 0.21,
          5.5,
          2,
          '#FEF08A'
        );
      }
      break;
    }

    case 'asc_rogue_nightblade': {
      // Twin ghostly violet-indigo Shadow Decoy silhouettes flanking left & right
      for (const dir of [-1, 1]) {
        const sx = cx + dir * s * 0.28;
        const sy = s * 0.52;
        ctx.save();
        ctx.shadowColor = '#8B5CF6';
        ctx.shadowBlur = 8;
        ctx.fillStyle = 'rgba(109, 40, 217, 0.42)';
        ctx.strokeStyle = 'rgba(167, 139, 250, 0.72)';
        ctx.lineWidth = 1.5;

        // Hooded head
        ctx.beginPath();
        ctx.arc(sx, sy - s * 0.2, s * 0.068, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Shadow cloak torso
        ctx.beginPath();
        ctx.moveTo(sx - s * 0.08, sy - s * 0.12);
        ctx.lineTo(sx + s * 0.08, sy - s * 0.12);
        ctx.lineTo(sx + s * 0.12, sy + s * 0.18);
        ctx.lineTo(sx - s * 0.12, sy + s * 0.18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Glowing lime decoy eyes
        drawGlowingCircle(ctx, sx - dir * 3.5, sy - s * 0.205, 2.2, '#A3E635');
        drawGlowingCircle(ctx, sx + dir * 3.5, sy - s * 0.205, 2.2, '#A3E635');
        ctx.restore();
      }
      break;
    }

    case 'asc_monk_eight_limb': {
      // 6 radiant golden spectral Ki arms fanned symmetrically (3 left, 3 right) behind shoulders
      const sy = s * 0.46;
      const armAngles = [-0.85, -0.38, 0.1];
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 9;
      for (const dir of [-1, 1]) {
        for (const a of armAngles) {
          const shoulderX = cx + dir * s * 0.09;
          const elbowX = cx + dir * s * (0.24 + Math.cos(a) * 0.06);
          const elbowY = sy + Math.sin(a) * s * 0.2;
          const palmX = cx + dir * s * (0.37 + Math.cos(a) * 0.05);
          const palmY = elbowY - s * 0.09 + a * s * 0.04;

          ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
          ctx.lineWidth = s * 0.036;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(shoulderX, sy);
          ctx.lineTo(elbowX, elbowY);
          ctx.lineTo(palmX, palmY);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(254, 240, 138, 0.92)';
          ctx.lineWidth = s * 0.016;
          ctx.stroke();

          drawGlowingCircle(ctx, palmX, palmY, s * 0.034, '#FEF08A', '#F59E0B', 1.6);
        }
      }
      break;
    }

    case 'asc_monk_astral': {
      // Concentric celestial cyan mandala halo behind head & shoulders
      const hy = s * 0.36;
      ctx.shadowColor = '#22D3EE';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.82)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, hy, s * 0.25, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(129, 140, 248, 0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(cx, hy, s * 0.19, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const px = cx + Math.cos(a) * s * 0.25;
        const py = hy + Math.sin(a) * s * 0.25;
        drawFourPointStar(ctx, px, py, 5, 2, '#ECFEFF');
      }
      break;
    }

    case 'asc_blood_mage_crimson_lord': {
      // Aureole chalice halo behind Crimson Lord head
      const hy = s * 0.28;
      ctx.shadowColor = '#DC2626';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, hy, s * 0.22, Math.PI * 0.12, Math.PI * 0.88, true);
      ctx.stroke();
      for (const a of [-2.4, -1.57, -0.74]) {
        drawGlowingCircle(
          ctx,
          cx + Math.cos(a) * s * 0.25,
          hy + Math.sin(a) * s * 0.25,
          s * 0.028,
          '#EF4444',
          '#FEF08A',
          1.4
        );
      }
      break;
    }

    default:
      break;
  }

  ctx.restore();
}

function drawFrontLayer(
  ctx: CanvasRenderingContext2D,
  key: AscensionSpriteKey,
  s: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  const cx = s * 0.5;

  switch (key) {
    case 'asc_warden_druid': {
      // Three floating Primal Beast Sigil Orbs (Bear Amber, Wolf Crimson, Eagle Storm)
      const orbs: { x: number; y: number; fill: string; ring: string }[] = [
        { x: s * 0.17, y: s * 0.62, fill: '#D97706', ring: '#FDE68A' },
        { x: s * 0.83, y: s * 0.62, fill: '#EF4444', ring: '#FCA5A5' },
        { x: cx, y: s * 0.11, fill: '#38BDF8', ring: '#E0F2FE' },
      ];
      for (const o of orbs) {
        ctx.shadowColor = o.fill;
        ctx.shadowBlur = 8;
        drawGlowingCircle(ctx, o.x, o.y, s * 0.032, o.fill, o.ring, 1.8);
      }
      break;
    }

    case 'asc_warden_druid_bear': {
      // Tectonic amber-stone rune pauldrons & mossy spikes
      for (const dir of [-1, 1]) {
        const px = cx + dir * s * 0.24;
        const py = s * 0.44;
        ctx.save();
        ctx.shadowColor = '#D97706';
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(px - dir * s * 0.08, py - s * 0.04);
        ctx.lineTo(px + dir * s * 0.09, py - s * 0.07);
        ctx.lineTo(px + dir * s * 0.08, py + s * 0.08);
        ctx.lineTo(px - dir * s * 0.06, py + s * 0.05);
        ctx.closePath();
        ctx.fillStyle = '#B45309';
        ctx.fill();
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        drawGlowingCircle(ctx, px, py, s * 0.018, '#4ADE80', '#ECFDF5', 1);
        ctx.restore();
      }
      break;
    }

    case 'asc_warden_druid_dire_wolf': {
      // Crimson-ember predator slash marks & glowing scarlet fang glints
      ctx.shadowColor = '#EF4444';
      ctx.shadowBlur = 8;
      drawCurvedBlade(ctx, s * 0.12, s * 0.72, s * 0.26, s * 0.44, s * 0.14, s * 0.56, 3.2, '#FCA5A5', '#EF4444');
      drawCurvedBlade(ctx, s * 0.88, s * 0.72, s * 0.74, s * 0.44, s * 0.86, s * 0.56, 3.2, '#FCA5A5', '#EF4444');
      break;
    }

    case 'asc_warrior_dreadnought': {
      // Oversized Obsidian-and-Gold Bastion Tower Shield on left-front side
      const sx = s * 0.21;
      const sy = s * 0.54;
      const sw = s * 0.24;
      const sh = s * 0.46;
      ctx.save();
      ctx.shadowColor = '#F59E0B';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(sx - sw * 0.48, sy - sh * 0.42);
      ctx.lineTo(sx, sy - sh * 0.52);
      ctx.lineTo(sx + sw * 0.48, sy - sh * 0.42);
      ctx.lineTo(sx + sw * 0.44, sy + sh * 0.24);
      ctx.lineTo(sx, sy + sh * 0.52);
      ctx.lineTo(sx - sw * 0.44, sy + sh * 0.24);
      ctx.closePath();

      const shieldGrad = ctx.createLinearGradient(sx - sw * 0.5, sy - sh * 0.5, sx + sw * 0.5, sy + sh * 0.5);
      shieldGrad.addColorStop(0, '#334155');
      shieldGrad.addColorStop(0.5, '#0F172A');
      shieldGrad.addColorStop(1, '#1E293B');
      ctx.fillStyle = shieldGrad;
      ctx.fill();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      // Golden Aegis Cross & Sun Boss
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(sx, sy - sh * 0.38);
      ctx.lineTo(sx, sy + sh * 0.38);
      ctx.moveTo(sx - sw * 0.34, sy - sh * 0.04);
      ctx.lineTo(sx + sw * 0.34, sy - sh * 0.04);
      ctx.stroke();
      drawGlowingCircle(ctx, sx, sy - sh * 0.04, s * 0.036, '#F59E0B', '#FEF08A', 1.8);
      ctx.restore();
      break;
    }

    case 'asc_warrior_berserker': {
      // Twin Massive Two-Handed Crimson-Forged Greatswords in both hands
      drawStraightSword(ctx, s * 0.22, s * 0.68, -0.48, s * 0.54, 13, '#EF4444', '#CBD5E1', '#B45309');
      drawStraightSword(ctx, s * 0.78, s * 0.68, 0.48, s * 0.54, 13, '#F97316', '#CBD5E1', '#B45309');
      break;
    }

    case 'asc_mage_astral_omnimancer': {
      // Tri-Elemental orbiting orbs cleanly in front lower corners
      drawGlowingCircle(ctx, s * 0.18, s * 0.64, s * 0.035, '#EF4444', '#FEF08A', 1.6);
      drawGlowingCircle(ctx, s * 0.82, s * 0.64, s * 0.035, '#38BDF8', '#E0F2FE', 1.6);
      drawGlowingCircle(ctx, cx, s * 0.84, s * 0.035, '#FACC15', '#FEF9C3', 1.6);
      break;
    }

    case 'asc_mage_shadow_weaver': {
      // Twin curved obsidian-and-cyan Twilight Rune-Daggers in both hands
      drawCurvedBlade(ctx, s * 0.22, s * 0.62, s * 0.07, s * 0.4, s * 0.1, s * 0.56, 5.2, '#E0F2FE', '#2DD4BF');
      drawCurvedBlade(ctx, s * 0.78, s * 0.62, s * 0.93, s * 0.4, s * 0.9, s * 0.56, 5.2, '#E0F2FE', '#6366F1');
      drawGlowingCircle(ctx, s * 0.22, s * 0.62, 4.5, '#6366F1', '#A5B4FC', 1.5);
      drawGlowingCircle(ctx, s * 0.78, s * 0.62, 4.5, '#2DD4BF', '#A5F3FC', 1.5);
      break;
    }

    case 'asc_rogue_nightblade': {
      // Twin venomous lime-edged Nightblades
      drawCurvedBlade(ctx, s * 0.27, s * 0.64, s * 0.13, s * 0.45, s * 0.15, s * 0.58, 4.5, '#ECFCCB', '#84CC16');
      drawCurvedBlade(ctx, s * 0.73, s * 0.64, s * 0.87, s * 0.45, s * 0.85, s * 0.58, 4.5, '#ECFCCB', '#84CC16');
      break;
    }

    case 'asc_rogue_crimson_duelist': {
      // Gilded Crimson Rose Rapier held forward with ornate guard
      drawStraightSword(ctx, s * 0.76, s * 0.66, 0.62, s * 0.54, 7.5, '#F43F5E', '#F8FAFC', '#FBBF24');
      drawGlowingCircle(ctx, s * 0.76, s * 0.66, 7.5, '#BE123C', '#FDE047', 1.8);
      break;
    }

    case 'asc_shadowmancer_void_channeler': {
      // Swirling Abyssal Black Hole Singularity core over chest
      const vx = cx;
      const vy = s * 0.51;
      ctx.save();
      ctx.shadowColor = '#A855F7';
      ctx.shadowBlur = 14;

      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(vx, vy, s * 0.14, s * 0.055, -0.35, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#818CF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(vx, vy, s * 0.12, s * 0.048, 0.5, 0, Math.PI * 2);
      ctx.stroke();

      drawGlowingCircle(ctx, vx, vy, s * 0.052, '#090514', '#E879F9', 2);
      ctx.restore();
      break;
    }

    case 'asc_monk_astral': {
      // Third-eye starlight bindu glint on forehead
      drawFourPointStar(ctx, cx, s * 0.255, 6.5, 2.2, '#ECFEFF');
      break;
    }

    case 'asc_sword_dancer_master_ansei': {
      // Luminous azure Shehai Spirit-Blade gripped + flanking floating Shehai blades
      drawStraightSword(ctx, s * 0.81, s * 0.68, 0.42, s * 0.52, 8.5, '#38BDF8', '#E0F2FE', '#FDE047');
      drawCurvedBlade(ctx, s * 0.18, s * 0.48, s * 0.14, s * 0.22, s * 0.12, s * 0.35, 3.6, '#FFFFFF', '#38BDF8');
      drawCurvedBlade(ctx, s * 0.88, s * 0.44, s * 0.91, s * 0.2, s * 0.93, s * 0.32, 3.6, '#FFFFFF', '#FDE047');
      break;
    }

    case 'asc_sword_dancer_astral': {
      // Cosmic Nebula Star-Sabre + sweeping crescent slash arc
      drawStraightSword(ctx, s * 0.78, s * 0.68, 0.52, s * 0.56, 9, '#818CF8', '#E0F2FE', '#67E8F9');
      ctx.save();
      ctx.shadowColor = '#67E8F9';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, s * 0.5, s * 0.39, -Math.PI * 0.42, Math.PI * 0.28);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'asc_blood_mage_crimson_lord': {
      // Hovering Ruby Blood-Orbs orbiting hands
      drawGlowingCircle(ctx, s * 0.18, s * 0.56, s * 0.04, '#DC2626', '#FBBF24', 1.8);
      drawGlowingCircle(ctx, s * 0.82, s * 0.56, s * 0.04, '#DC2626', '#FBBF24', 1.8);
      break;
    }

    case 'asc_blood_mage_reaver': {
      // Massive Jagged Crimson Abyssal Executioner Scythe spanning diagonally
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Scythe shaft
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(s * 0.18, s * 0.88);
      ctx.lineTo(s * 0.77, s * 0.14);
      ctx.stroke();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Massive crescent crimson-steel scythe blade
      ctx.shadowColor = '#EF4444';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(s * 0.74, s * 0.15);
      ctx.quadraticCurveTo(s * 0.42, s * 0.02, s * 0.18, s * 0.24);
      ctx.quadraticCurveTo(s * 0.44, s * 0.18, s * 0.68, s * 0.25);
      ctx.closePath();

      const scytheGrad = ctx.createLinearGradient(s * 0.2, s * 0.1, s * 0.76, s * 0.22);
      scytheGrad.addColorStop(0, '#FCA5A5');
      scytheGrad.addColorStop(0.45, '#DC2626');
      scytheGrad.addColorStop(1, '#1E293B');
      ctx.fillStyle = scytheGrad;
      ctx.fill();
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
      break;
    }

    default:
      break;
  }

  ctx.restore();
}

export function enhanceAscensionCanvas(
  source: HTMLCanvasElement,
  ascKey: AscensionSpriteKey
): HTMLCanvasElement {
  const size = Math.max(256, source.width || 256);
  const out = document.createElement('canvas');
  out.width = size;
  out.height = size;
  const ctx = out.getContext('2d');
  if (!ctx) return source;

  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) {
    ctx.imageSmoothingQuality = 'high';
  }

  ctx.drawImage(source, 0, 0, size, size);
  drawBackLayer(ctx, ascKey, size);
  drawFrontLayer(ctx, ascKey, size);
  return out;
}
