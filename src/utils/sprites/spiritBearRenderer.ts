import { enforceHardAlphaAndCrispOutline, type TaggedSpriteCanvas } from './spriteEdgeCleaner';

/**
 * Generates a high-contrast painterly dark high-fantasy sprite for the Warden's
 * towering Antlered Spirit Bear summon wreathed in glowing emerald runes, vines,
 * weathered bronze bands, and swirling emerald spirit mist.
 * Native facing: RIGHT (+1).
 */
export function renderAntleredSpiritBearCanvas(size = 320): TaggedSpriteCanvas {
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

  const INK = '#090C14';

  // 1. Soft billowing emerald spirit mist aura behind towering frame
  const auraGrad = ctx.createRadialGradient(162, 166, 22, 162, 166, 138);
  auraGrad.addColorStop(0, 'rgba(16, 185, 129, 0.34)');
  auraGrad.addColorStop(0.55, 'rgba(20, 184, 166, 0.16)');
  auraGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = auraGrad;
  ctx.beginPath();
  ctx.arc(162, 166, 138, 0, Math.PI * 2);
  ctx.fill();

  // Rising ghostly mist wisps around base & back
  const mistWisps: Array<[number, number, number, number, number]> = [
    [68, 256, 44, 16, 0.42],
    [138, 266, 72, 18, 0.46],
    [224, 256, 48, 15, 0.38],
    [82, 158, 36, 52, 0.25],
    [216, 134, 42, 48, 0.24],
  ];
  for (const [mx, my, rx, ry, alpha] of mistWisps) {
    const mg = ctx.createRadialGradient(mx, my, 2, mx, my, Math.max(rx, ry));
    mg.addColorStop(0, `rgba(110, 231, 183, ${alpha})`);
    mg.addColorStop(0.55, `rgba(16, 185, 129, ${(alpha * 0.55).toFixed(3)})`);
    mg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(mx, my, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Back legs (far right & far left) with deep charcoal spectral fur + inked outline
  const drawLimb = (
    pts: Array<[number, number]>,
    fillTop: string,
    fillBot: string,
    clawX: number,
    clawY: number
  ) => {
    const lg = ctx.createLinearGradient(0, 150, 0, 268);
    lg.addColorStop(0, fillTop);
    lg.addColorStop(1, fillBot);
    ctx.fillStyle = lg;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Spectral claws
    ctx.fillStyle = '#A7F3D0';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    for (let c = 0; c < 3; c++) {
      const cx = clawX + c * 9;
      ctx.beginPath();
      ctx.moveTo(cx, clawY);
      ctx.lineTo(cx + 8, clawY + 7);
      ctx.lineTo(cx - 1, clawY + 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  };

  // Far back leg
  drawLimb(
    [
      [96, 178],
      [128, 178],
      [122, 232],
      [130, 255],
      [98, 257],
      [92, 224],
    ],
    '#142524',
    '#0E1A1E',
    102,
    253
  );

  // Far front leg
  drawLimb(
    [
      [204, 174],
      [236, 178],
      [246, 228],
      [256, 254],
      [220, 256],
      [206, 222],
    ],
    '#182E2C',
    '#112124',
    228,
    252
  );

  // 3. Towering hunched Spirit Bear torso (massive shoulder ridge + arched spine)
  const bodyGrad = ctx.createLinearGradient(70, 92, 240, 230);
  bodyGrad.addColorStop(0, '#1B3A35');
  bodyGrad.addColorStop(0.45, '#1D333A');
  bodyGrad.addColorStop(0.85, '#111D25');
  bodyGrad.addColorStop(1, '#0E171D');

  ctx.fillStyle = bodyGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(64, 176); // haunch back
  ctx.quadraticCurveTo(60, 140, 86, 124); // lower spine
  ctx.quadraticCurveTo(126, 98, 166, 92); // towering hump
  ctx.quadraticCurveTo(212, 86, 236, 114); // massive neck/shoulders
  ctx.quadraticCurveTo(250, 146, 238, 184); // chest
  ctx.quadraticCurveTo(206, 210, 152, 208); // belly
  ctx.quadraticCurveTo(96, 208, 64, 176);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Jagged fur tufts along shoulder ridge & spine with bright emerald rim highlights
  const rimFurGrad = ctx.createLinearGradient(88, 92, 230, 130);
  rimFurGrad.addColorStop(0, '#34D399');
  rimFurGrad.addColorStop(0.6, '#10B981');
  rimFurGrad.addColorStop(1, '#6EE7B7');
  ctx.fillStyle = '#21453F';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(106, 122);
  ctx.lineTo(118, 98);
  ctx.lineTo(132, 108);
  ctx.lineTo(148, 86);
  ctx.lineTo(164, 98);
  ctx.lineTo(180, 80);
  ctx.lineTo(194, 96);
  ctx.lineTo(214, 88);
  ctx.lineTo(222, 108);
  ctx.lineTo(202, 128);
  ctx.lineTo(154, 132);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Emerald rim accent on top spine crest
  ctx.strokeStyle = rimFurGrad;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(118, 100);
  ctx.lineTo(148, 88);
  ctx.lineTo(180, 82);
  ctx.lineTo(212, 90);
  ctx.stroke();

  // 4. Near hind leg & massive near foreleg
  drawLimb(
    [
      [70, 168],
      [112, 174],
      [104, 234],
      [114, 260],
      [74, 262],
      [66, 226],
    ],
    '#1F3D39',
    '#122628',
    82,
    257
  );

  drawLimb(
    [
      [172, 152],
      [216, 154],
      [224, 232],
      [238, 262],
      [194, 264],
      [180, 224],
    ],
    '#244842',
    '#142B2D',
    206,
    259
  );

  // 5. Ancient weathered bronze-gold shoulder pauldron & stone chest plate
  const bronzeGrad = ctx.createLinearGradient(178, 122, 224, 166);
  bronzeGrad.addColorStop(0, '#E2BE74');
  bronzeGrad.addColorStop(0.5, '#A97A39');
  bronzeGrad.addColorStop(1, '#5B3E1D');
  ctx.fillStyle = bronzeGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(176, 136);
  ctx.quadraticCurveTo(198, 118, 224, 132);
  ctx.quadraticCurveTo(228, 156, 206, 166);
  ctx.quadraticCurveTo(182, 164, 176, 136);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Silver filigree border on pauldron
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(202, 144, 12, -Math.PI * 0.85, Math.PI * 0.25);
  ctx.stroke();

  // 6. Swirling emerald runes etched on haunch, ribs, and shoulder
  const drawGlowingRune = (rx: number, ry: number, scaleR = 1) => {
    ctx.save();
    ctx.translate(rx, ry);
    ctx.scale(scaleR, scaleR);
    ctx.shadowColor = '#34D399';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#6EE7B7';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 14);
    ctx.moveTo(0, -9);
    ctx.lineTo(9, -2);
    ctx.lineTo(0, 5);
    ctx.moveTo(0, -4);
    ctx.lineTo(-8, 3);
    ctx.lineTo(0, 10);
    ctx.stroke();
    ctx.restore();
  };
  drawGlowingRune(96, 166, 0.95);
  drawGlowingRune(144, 148, 1.12);
  drawGlowingRune(201, 145, 0.72);

  // 7. Gnarled dark-inked vines & emerald leaves wrapping the spirit bear torso and leg
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5.4;
  ctx.beginPath();
  ctx.moveTo(86, 198);
  ctx.bezierCurveTo(122, 184, 148, 136, 182, 122);
  ctx.bezierCurveTo(206, 112, 222, 148, 212, 188);
  ctx.stroke();

  ctx.strokeStyle = '#2B5B38';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(86, 198);
  ctx.bezierCurveTo(122, 184, 148, 136, 182, 122);
  ctx.bezierCurveTo(206, 112, 222, 148, 212, 188);
  ctx.stroke();

  const vineLeaves: Array<[number, number, number]> = [
    [116, 180, -0.5],
    [142, 152, -0.9],
    [168, 128, 0.4],
    [206, 132, 0.8],
    [214, 174, 1.1],
  ];
  for (const [lx, ly, rot] of vineLeaves) {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = '#34D399';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(8, -7, 15, 0);
    ctx.quadraticCurveTo(8, 7, 0, 0);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // 8. Towering Great Bear Head (fierce snout facing right, glowing emerald eyes & breath)
  const headGrad = ctx.createLinearGradient(212, 92, 286, 154);
  headGrad.addColorStop(0, '#27524A');
  headGrad.addColorStop(0.55, '#1B363A');
  headGrad.addColorStop(1, '#101E24');

  ctx.fillStyle = headGrad;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(212, 110); // skull back
  ctx.quadraticCurveTo(234, 92, 260, 100); // brow ridge
  ctx.lineTo(286, 118); // snout bridge
  ctx.lineTo(284, 134); // nose tip
  ctx.lineTo(260, 136); // upper jaw
  ctx.lineTo(276, 148); // roaring lower jaw
  ctx.quadraticCurveTo(256, 158, 230, 150); // chin / beard tuft
  ctx.quadraticCurveTo(210, 144, 212, 110);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sharp fangs inside roaring maw
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(266, 134);
  ctx.lineTo(270, 142);
  ctx.lineTo(274, 134);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Forehead emerald rune & fierce blazing emerald eye
  drawGlowingRune(245, 108, 0.56);
  ctx.save();
  ctx.shadowColor = '#6EE7B7';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#A7F3D0';
  ctx.beginPath();
  ctx.ellipse(261, 114, 6.2, 3.3, -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Swirling emerald mist stream from mouth/nostrils
  const breathGrad = ctx.createLinearGradient(274, 132, 312, 146);
  breathGrad.addColorStop(0, 'rgba(110, 231, 183, 0.72)');
  breathGrad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = breathGrad;
  ctx.beginPath();
  ctx.moveTo(272, 134);
  ctx.quadraticCurveTo(298, 126, 310, 144);
  ctx.quadraticCurveTo(292, 154, 270, 142);
  ctx.closePath();
  ctx.fill();

  // 9. Huge ancient weathered stone-and-bronze Stag Antlers with glowing emerald rune tips
  const drawAntler = (baseX: number, baseY: number, flip = 1) => {
    const antGrad = ctx.createLinearGradient(baseX, baseY, baseX - 24 * flip, baseY - 82);
    antGrad.addColorStop(0, '#8A6B3E');
    antGrad.addColorStop(0.5, '#C8AD7F');
    antGrad.addColorStop(1, '#E2E8F0');
    ctx.fillStyle = antGrad;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(baseX - 18 * flip, baseY - 26);
    ctx.lineTo(baseX - 42 * flip, baseY - 24);
    ctx.lineTo(baseX - 26 * flip, baseY - 38);
    ctx.lineTo(baseX - 36 * flip, baseY - 62);
    ctx.lineTo(baseX - 16 * flip, baseY - 46);
    ctx.lineTo(baseX - 6 * flip, baseY - 78);
    ctx.lineTo(baseX + 8 * flip, baseY - 48);
    ctx.lineTo(baseX + 26 * flip, baseY - 64);
    ctx.lineTo(baseX + 16 * flip, baseY - 34);
    ctx.lineTo(baseX + 10 * flip, baseY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing emerald spirit-moss rune orb tucked in antler tines
    ctx.save();
    ctx.shadowColor = '#34D399';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#6EE7B7';
    ctx.beginPath();
    ctx.arc(baseX - 6 * flip, baseY - 68, 3.6, 0, Math.PI * 2);
    ctx.arc(baseX - 34 * flip, baseY - 56, 3.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawAntler(224, 98, 1);
  drawAntler(246, 98, -0.75);

  ctx.restore();

  return enforceHardAlphaAndCrispOutline(canvas, {
    painterly: true,
    outlineHex: '#090C14',
    reinforceDarkOutline: true,
    applyStylePass: true,
  });
}
