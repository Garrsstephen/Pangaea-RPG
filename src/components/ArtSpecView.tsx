import { useEffect, useRef, useState } from 'react';
import { Grid, Pause, Play } from 'lucide-react';
import {
  ANCIENT_CIV_PALETTES,
  ANIMATION_TIMING_SPECS,
  AnimState,
  Direction4,
  MAP_LAYER_ARCHITECTURE,
  TILESET_CATALOG,
} from '../data/artSpecData';
import { ArchetypeId } from '../data/classData';
import {
  TileAssetId,
  drawCharacterFrame32,
  drawTileAsset16,
} from '../utils/tileArtRenderer';
import { subscribeHdHeroSpriteLoad } from '../utils/sprites/hdHeroSprites';
import {
  PixelEyeSightIcon,
  PixelLayersDeckIcon,
  PixelShieldGuardIcon,
  PixelSunIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

function SpritePreviewCanvas({
  archetype,
  dir,
  state,
  frame,
  scale,
  showGrid,
  showCollisionBox,
  showLightArrow,
}: {
  archetype: ArchetypeId;
  dir: Direction4;
  state: AnimState;
  frame: number;
  scale: number;
  showGrid: boolean;
  showCollisionBox: boolean;
  showLightArrow: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [hdRev, setHdRev] = useState(0);
  const pxSize = 32 * scale;

  useEffect(() => {
    return subscribeHdHeroSpriteLoad(() => setHdRev((r) => r + 1));
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, pxSize, pxSize);

    // Checkerboard dark neutral background
    for (let y = 0; y < 32; y += 4) {
      for (let x = 0; x < 32; x += 4) {
        ctx.fillStyle = (x / 4 + y / 4) % 2 === 0 ? '#11151E' : '#161B26';
        ctx.fillRect(x * scale, y * scale, 4 * scale, 4 * scale);
      }
    }

    drawCharacterFrame32(ctx, archetype, dir, state, frame, 0, 0, scale, {
      showCollisionBox,
      showLightArrow,
    });

    if (showGrid) {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 32; i++) {
        ctx.beginPath();
        ctx.moveTo(i * scale, 0);
        ctx.lineTo(i * scale, pxSize);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * scale);
        ctx.lineTo(pxSize, i * scale);
        ctx.stroke();
      }
    }
  }, [archetype, dir, state, frame, scale, pxSize, showGrid, showCollisionBox, showLightArrow, hdRev]);

  return (
    <canvas
      ref={ref}
      width={pxSize}
      height={pxSize}
      className="pixelated rounded border border-white/10 block"
    />
  );
}

function TilePreviewCanvas({
  tileId,
  animTick,
  scale = 3,
  autotileMask = 15,
}: {
  tileId: TileAssetId;
  animTick: number;
  scale?: number;
  autotileMask?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const size = 16 * scale;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, size, size);
    drawTileAsset16(ctx, tileId, animTick, 0, 0, scale, autotileMask);
  }, [tileId, animTick, scale, size, autotileMask]);

  return (
    <canvas
      ref={ref}
      width={size}
      height={size}
      className="pixelated rounded border border-white/10 block shrink-0"
    />
  );
}

export function ArtSpecView() {
  const [archetype, setArchetype] = useState<ArchetypeId>('warrior');
  const [dir, setDir] = useState<Direction4>('down');
  const [animState, setAnimState] = useState<AnimState>('walk');
  const [playing, setPlaying] = useState(true);
  const [currentFrame, setCurrentFrame] = useState(0);
  const [showGrid, setShowGrid] = useState(false);
  const [showCollisionBox, setShowCollisionBox] = useState(true);
  const [showLightArrow, setShowLightArrow] = useState(true);

  const [tileTick, setTileTick] = useState(0);
  const [autoNeighbors, setAutoNeighbors] = useState({ n: true, e: true, s: false, w: true });
  const [autoTerrain, setAutoTerrain] = useState<'grass' | 'water' | 'sand'>('grass');

  const [visibleLayers, setVisibleLayers] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
  });

  const layerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentSpec = ANIMATION_TIMING_SPECS.find((s) => s.state === animState)!;

  // Frame-accurate animation timer
  useEffect(() => {
    setCurrentFrame(0);
  }, [animState]);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setCurrentFrame((f) => (f + 1) % currentSpec.frameCount);
    }, currentSpec.frameDurationMs);
    return () => window.clearInterval(id);
  }, [playing, currentSpec]);

  // Animated tiles timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setTileTick((t) => (t + 1) % 12);
    }, 280);
    return () => window.clearInterval(id);
  }, []);

  // Render 5-Layer Stack Interactive Compositor Scene (8x5 tiles at 3x = 384x240)
  useEffect(() => {
    const canvas = layerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = 3;
    const tilePx = 16 * scale; // 48px
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0B0E14';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Layer 1: Bottom Water (cols 5..7)
    if (visibleLayers[1]) {
      for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 8; x++) {
          if (x >= 5) {
            drawTileAsset16(ctx, 'water', tileTick, x * tilePx, y * tilePx, scale, 15);
          }
        }
      }
    }

    // Layer 2: Base Terrain, Stone Road & Wooden Bridge
    if (visibleLayers[2]) {
      for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 8; x++) {
          if (x < 5) {
            drawTileAsset16(
              ctx,
              y === 2 ? 'stone_road' : 'grass',
              tileTick,
              x * tilePx,
              y * tilePx,
              scale,
              x === 4 ? 13 : 15
            );
          } else if (y === 2) {
            drawTileAsset16(ctx, 'bridge', tileTick, x * tilePx, y * tilePx, scale, 15);
          }
        }
      }
    }

    // Layer 3: Y-Sorted Props & 32x32 Character + 8x8 Base Collision Boxes
    if (visibleLayers[3]) {
      // Props above character
      drawTileAsset16(ctx, 'rock', tileTick, 1 * tilePx, 1 * tilePx, scale);
      drawTileAsset16(ctx, 'campfire', tileTick, 3 * tilePx, 1 * tilePx, scale);
      drawTileAsset16(ctx, 'chest', tileTick, 6 * tilePx, 1 * tilePx, scale);

      // Tree trunk base at (2, 2)
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(2 * tilePx + 6 * scale, 2 * tilePx + 10 * scale, 4 * scale, 5 * scale);

      // 32x32 Hero Sprite standing on road at tile (3, 2) -> aligned so bottom 8x8 footbox lands on tile
      drawCharacterFrame32(
        ctx,
        archetype,
        'right',
        'walk',
        currentFrame % 4,
        2 * tilePx + 24,
        1 * tilePx + 16,
        scale * 0.75,
        { showCollisionBox: true }
      );

      // Signpost & flowers below
      drawTileAsset16(ctx, 'signpost', tileTick, 4 * tilePx, 3 * tilePx, scale);
      drawTileAsset16(ctx, 'flowers', tileTick, 1 * tilePx, 3 * tilePx, scale);
    }

    // Layer 4: Overhanging Canopies (drawn over Layer 3 actors)
    if (visibleLayers[4]) {
      const drawCanopy = (gx: number, gy: number) => {
        const ox = gx * tilePx;
        const oy = gy * tilePx;
        ctx.fillStyle = 'rgba(27, 67, 50, 0.92)';
        ctx.fillRect(ox + 2 * scale, oy + 2 * scale, 12 * scale, 9 * scale);
        ctx.fillStyle = 'rgba(45, 106, 79, 0.95)';
        ctx.fillRect(ox + 3 * scale, oy + 1 * scale, 10 * scale, 8 * scale);
        ctx.fillStyle = '#52B788';
        ctx.fillRect(ox + 4 * scale, oy + 2 * scale, 5 * scale, 4 * scale);
      };
      drawCanopy(2, 2);
      drawCanopy(0, 0);
    }

    // Layer 5: Warm Campfire Glow & Atmospheric Vignette
    if (visibleLayers[5]) {
      const cx = 3 * tilePx + 24;
      const cy = 1 * tilePx + 24;
      const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 85);
      grad.addColorStop(0, 'rgba(249, 115, 22, 0.28)');
      grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle drifting ember motes
      ctx.fillStyle = 'rgba(253, 224, 71, 0.7)';
      ctx.fillRect(cx - 8 + (tileTick % 4) * 3, cy - 12 - (tileTick % 3) * 4, 3, 3);
      ctx.fillRect(cx + 6 - (tileTick % 3) * 2, cy - 18 - (tileTick % 4) * 3, 2, 2);
    }
  }, [visibleLayers, tileTick, archetype, currentFrame]);

  const autotileMask =
    (autoNeighbors.n ? 1 : 0) |
    (autoNeighbors.e ? 2 : 0) |
    (autoNeighbors.s ? 4 : 0) |
    (autoNeighbors.w ? 8 : 0);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs text-[#D4A24C] font-medium mb-1">
          Technical Art Direction · 64-Bit Retro Sprite & Tile Architecture
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#F3F4F6] text-balance">
          32×32 Sprite Animation Framework, 16×16 Autotiles & 5-Layer Map Stack
        </h2>
      </div>

      {/* SECTION 1: 32x32 Sprite Animation Studio */}
      <section className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg font-bold text-[#F3F4F6]">
              1. Sprite Animation Framework (32×32 px Frames)
            </h3>
            <p className="text-xs text-[#9AA4B2] mt-0.5">
              Top-left 45° key light, 1px dark outline (#111318), 8×8 base collision anchor at bottom center.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'warrior', label: 'Warrior' },
                { id: 'mage', label: 'Mage' },
                { id: 'rogue', label: 'Rogue' },
                { id: 'warden', label: 'Warden' },
                { id: 'shadowmancer', label: 'Shadowmancer' },
                { id: 'monk', label: 'Monk' },
                { id: 'sword_dancer', label: 'Sword-Dancer' },
                { id: 'blood_mage', label: 'Blood Mage' },
              ] as { id: ArchetypeId; label: string }[]
            ).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setArchetype(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                  archetype === id
                    ? 'bg-[#D4A24C] border-[#D4A24C] text-[#0D1017]'
                    : 'bg-[#0D1017] border-white/10 text-[#C8D0DC] hover:bg-[#1A202D]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Live Interactive Preview Box */}
          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 flex flex-col items-center space-y-4">
            <SpritePreviewCanvas
              archetype={archetype}
              dir={dir}
              state={animState}
              frame={currentFrame}
              scale={4}
              showGrid={showGrid}
              showCollisionBox={showCollisionBox}
              showLightArrow={showLightArrow}
            />

            <div className="w-full space-y-2 text-xs">
              <div className="flex items-center justify-between font-mono tabular-nums text-[#C8D0DC]">
                <span>Frame {currentFrame + 1} / {currentSpec.frameCount}</span>
                <span>{currentSpec.frameDurationMs}ms / frame</span>
              </div>

              <div className="flex items-center justify-center gap-1.5">
                {(['down', 'left', 'right', 'up'] as Direction4[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDir(d)}
                    className={`px-2.5 py-1 rounded border text-xs capitalize transition-colors ${
                      dir === d
                        ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#F6E2B3]'
                        : 'bg-[#141822] border-white/10 text-[#9AA4B2]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="px-2.5 py-1 rounded bg-[#1B2230] border border-white/10 text-[#F3F4F6] flex items-center gap-1"
                >
                  {playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {playing ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowCollisionBox((v) => !v)}
                  className={`px-2.5 py-1 rounded border flex items-center gap-1 ${
                    showCollisionBox
                      ? 'bg-[#EF4444]/15 border-[#EF4444]/50 text-[#FCA5A5]'
                      : 'bg-[#141822] border-white/10 text-[#9AA4B2]'
                  }`}
                >
                  <PixelShieldGuardIcon className="w-3 h-3" /> 8×8 Box
                </button>
                <button
                  type="button"
                  onClick={() => setShowGrid((v) => !v)}
                  className={`px-2.5 py-1 rounded border flex items-center gap-1 ${
                    showGrid
                      ? 'bg-[#4BA3C7]/15 border-[#4BA3C7]/50 text-[#BAE6FD]'
                      : 'bg-[#141822] border-white/10 text-[#9AA4B2]'
                  }`}
                >
                  <Grid className="w-3 h-3" /> Grid
                </button>
                <button
                  type="button"
                  onClick={() => setShowLightArrow((v) => !v)}
                  className={`px-2.5 py-1 rounded border flex items-center gap-1 ${
                    showLightArrow
                      ? 'bg-[#F59E0B]/15 border-[#F59E0B]/50 text-[#FDE68A]'
                      : 'bg-[#141822] border-white/10 text-[#9AA4B2]'
                  }`}
                >
                  <PixelSunIcon className="w-3 h-3" /> 45° Light
                </button>
              </div>
            </div>
          </div>

          {/* Animation States, Timings & Filmstrip */}
          <div className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ANIMATION_TIMING_SPECS.map((spec) => {
                const active = animState === spec.state;
                return (
                  <button
                    key={spec.state}
                    type="button"
                    onClick={() => setAnimState(spec.state)}
                    className={`p-3.5 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#D4A24C]/15 border-[#D4A24C]'
                        : 'bg-[#0D1017] border-white/10 hover:bg-[#19202D]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                      <span className="font-semibold text-[#F3F4F6]">{spec.label}</span>
                      <span className="text-[#D4A24C]">
                        {spec.frameCount}f · {spec.frameDurationMs}ms ({spec.totalCycleMs}ms)
                      </span>
                    </div>
                    <p className="text-xs text-[#9AA4B2] mt-1.5 leading-relaxed">
                      {spec.silhouetteNotes}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Filmstrip of Current Animation */}
            <div className="bg-[#0D1017] border border-white/10 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#C8D0DC]">
                  Frame-by-Frame Sheet ({currentSpec.label} · {dir.toUpperCase()})
                </span>
                <span className="font-mono text-[#9AA4B2]">Click any frame to scrub</span>
              </div>
              <div className="flex flex-wrap gap-3">
                {Array.from({ length: currentSpec.frameCount }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setCurrentFrame(idx);
                    }}
                    className={`p-1.5 rounded-lg border transition-colors ${
                      currentFrame === idx
                        ? 'border-[#D4A24C] bg-[#D4A24C]/10'
                        : 'border-white/10 bg-[#141822]'
                    }`}
                  >
                    <SpritePreviewCanvas
                      archetype={archetype}
                      dir={dir}
                      state={animState}
                      frame={idx}
                      scale={2}
                      showGrid={false}
                      showCollisionBox={showCollisionBox}
                      showLightArrow={false}
                    />
                    <span className="block text-[11px] font-mono text-center text-[#9AA4B2] mt-1">
                      F{idx} · {currentSpec.frameDurationMs}ms
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* 4-Direction Facing Reference */}
            <div className="bg-[#0D1017] border border-white/10 rounded-lg p-4 space-y-2.5">
              <span className="text-xs font-semibold text-[#C8D0DC]">
                4-Direction Layout Sheet (Down · Left · Right · Up)
              </span>
              <div className="flex flex-wrap gap-4">
                {(['down', 'left', 'right', 'up'] as Direction4[]).map((d) => (
                  <div key={d} className="flex flex-col items-center gap-1">
                    <SpritePreviewCanvas
                      archetype={archetype}
                      dir={d}
                      state={animState}
                      frame={currentFrame}
                      scale={2}
                      showGrid={false}
                      showCollisionBox={false}
                      showLightArrow={false}
                    />
                    <span className="text-[11px] font-mono uppercase text-[#9AA4B2]">{d}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Ancient Civilization Gear Palettes */}
        <div className="pt-4 border-t border-white/10 space-y-3">
          <h4 className="text-sm font-semibold text-[#F3F4F6]">
            Ancient Civilization 5-Ramp Gear Palettes (Outline · Shadow · Midtone · Highlight · Accent)
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            {ANCIENT_CIV_PALETTES.map((pal) => (
              <div key={pal.id} className="bg-[#0D1017] border border-white/10 rounded-lg p-3 space-y-2">
                <p className="text-xs font-semibold text-[#F3F4F6]">{pal.civilization}</p>
                <p className="text-[11px] text-[#9AA4B2] leading-snug">{pal.gearTheme}</p>
                <div className="flex items-center gap-1 pt-1">
                  {[pal.outline, pal.shadow, pal.midtone, pal.highlight, pal.accent].map((hex, i) => (
                    <span
                      key={i}
                      title={hex}
                      className="w-6 h-5 rounded border border-white/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: 16x16 Overworld Tileset & Autotiling */}
      <section className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-6">
        <div className="border-b border-white/10 pb-4">
          <h3 className="text-lg font-bold text-[#F3F4F6]">
            2. Overworld Tile-Set Specification (16×16 Base Grid)
          </h3>
          <p className="text-xs text-[#9AA4B2] mt-0.5">
            Seamless 4-bit autotiling transitions, pathways, static environmental props, and live animated tiles.
          </p>
        </div>

        {/* Live 16-tile Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TILESET_CATALOG.map((tile) => (
            <div
              key={tile.id}
              className="bg-[#0D1017] border border-white/10 rounded-lg p-3 flex items-start gap-3"
            >
              <TilePreviewCanvas tileId={tile.id as TileAssetId} animTick={tileTick} scale={3} />
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold text-[#F3F4F6] leading-snug break-words">{tile.name}</p>
                <p className="text-[11px] font-mono text-[#D4A24C]">
                  {tile.gridSize} · {tile.collisionBox}
                </p>
                <p className="text-[11px] text-[#9AA4B2] leading-snug">{tile.details}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Interactive 4-Bit Autotile Bitmask Tester */}
        <div className="bg-[#0D1017] border border-white/10 rounded-xl p-5 flex flex-wrap items-center justify-between gap-6">
          <div className="max-w-lg space-y-2">
            <h4 className="text-sm font-bold text-[#F3F4F6] flex items-center gap-2">
              <PixelXpSparkleIcon className="w-4 h-4" /> 4-Bit Autotiling Neighbor Bitmask Tester
            </h4>
            <p className="text-xs text-[#A3ACB9] leading-relaxed">
              Toggle North (1), East (2), South (4), and West (8) matching neighbors to preview how 16×16 shoreline
              and cliff edge bevels automatically adapt without manual tile painting.
            </p>
            <div className="flex items-center gap-2 pt-1">
              {(['grass', 'water', 'sand'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAutoTerrain(t)}
                  className={`px-3 py-1 rounded text-xs font-medium border capitalize ${
                    autoTerrain === t
                      ? 'bg-[#D4A24C] border-[#D4A24C] text-[#0D1017]'
                      : 'bg-[#141822] border-white/10 text-[#C8D0DC]'
                  }`}
                >
                  {t}
                </button>
              ))}
              <span className="text-xs font-mono text-[#D4A24C] ml-2">
                Bitmask: {autotileMask} (0b{autotileMask.toString(2).padStart(4, '0')})
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 items-center justify-items-center">
            <div />
            <button
              type="button"
              onClick={() => setAutoNeighbors((p) => ({ ...p, n: !p.n }))}
              className={`w-12 h-10 rounded text-xs font-mono border ${
                autoNeighbors.n
                  ? 'bg-[#2FB573]/20 border-[#2FB573] text-[#8CE0B4]'
                  : 'bg-[#141822] border-white/10 text-[#8892A0]'
              }`}
            >
              N:{autoNeighbors.n ? '1' : '0'}
            </button>
            <div />
            <button
              type="button"
              onClick={() => setAutoNeighbors((p) => ({ ...p, w: !p.w }))}
              className={`w-12 h-10 rounded text-xs font-mono border ${
                autoNeighbors.w
                  ? 'bg-[#2FB573]/20 border-[#2FB573] text-[#8CE0B4]'
                  : 'bg-[#141822] border-white/10 text-[#8892A0]'
              }`}
            >
              W:{autoNeighbors.w ? '1' : '0'}
            </button>
            <TilePreviewCanvas
              tileId={autoTerrain}
              animTick={tileTick}
              scale={4}
              autotileMask={autotileMask}
            />
            <button
              type="button"
              onClick={() => setAutoNeighbors((p) => ({ ...p, e: !p.e }))}
              className={`w-12 h-10 rounded text-xs font-mono border ${
                autoNeighbors.e
                  ? 'bg-[#2FB573]/20 border-[#2FB573] text-[#8CE0B4]'
                  : 'bg-[#141822] border-white/10 text-[#8892A0]'
              }`}
            >
              E:{autoNeighbors.e ? '1' : '0'}
            </button>
            <div />
            <button
              type="button"
              onClick={() => setAutoNeighbors((p) => ({ ...p, s: !p.s }))}
              className={`w-12 h-10 rounded text-xs font-mono border ${
                autoNeighbors.s
                  ? 'bg-[#2FB573]/20 border-[#2FB573] text-[#8CE0B4]'
                  : 'bg-[#141822] border-white/10 text-[#8892A0]'
              }`}
            >
              S:{autoNeighbors.s ? '1' : '0'}
            </button>
            <div />
          </div>
        </div>
      </section>

      {/* SECTION 3: 5-Layer Map Composition & 8x8 Collision */}
      <section className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-6">
        <div className="border-b border-white/10 pb-4">
          <h3 className="text-lg font-bold text-[#F3F4F6] flex items-center gap-2">
            <PixelLayersDeckIcon className="w-4 h-4" /> 3. 5-Layer Map Composition & 8×8 Collision Alignment
          </h3>
          <p className="text-xs text-[#9AA4B2] mt-0.5">
            45-degree top-down/isometric hybrid projection with Y-sorted Layer 3 entities anchored by 8×8 base hitboxes.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6 items-start">
          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#C8D0DC]">Live 5-Layer Compositor</span>
              <span className="font-mono text-[#9AA4B2]">384×240 px (3×)</span>
            </div>
            <canvas
              ref={layerCanvasRef}
              width={384}
              height={240}
              className="w-full h-auto pixelated rounded border border-white/10 block"
            />
            <p className="text-[11px] text-[#9AA4B2] leading-relaxed">
              Toggle layers on the right to isolate Layer 1 Water, Layer 2 Bridges/Roads, Layer 3 Y-Sorted Sprites (red 8×8 footbox), Layer 4 Overhanging Canopies, and Layer 5 Torch Lighting.
            </p>
          </div>

          <div className="space-y-2.5">
            {MAP_LAYER_ARCHITECTURE.map((layer) => {
              const enabled = visibleLayers[layer.layer];
              return (
                <div
                  key={layer.layer}
                  className={`p-4 rounded-lg border transition-colors ${
                    enabled ? 'bg-[#0D1017] border-white/10' : 'bg-[#0D1017]/40 border-white/5 opacity-60'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-[#F3F4F6]">{layer.name}</span>
                      <span className="text-[11px] font-mono text-[#D4A24C]">· {layer.zIndexRule}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setVisibleLayers((prev) => ({ ...prev, [layer.layer]: !prev[layer.layer] }))
                      }
                      className={`px-2.5 py-1 rounded text-xs border flex items-center gap-1 ${
                        enabled
                          ? 'bg-[#1D2433] border-white/15 text-[#F3F4F6]'
                          : 'bg-transparent border-white/10 text-[#8892A0]'
                      }`}
                    >
                      <PixelEyeSightIcon className="w-3 h-3" /> {enabled ? 'Visible' : 'Hidden'}
                    </button>
                  </div>
                  <p className="text-xs text-[#C8D0DC] mt-1.5">{layer.contents}</p>
                  <p className="text-[11px] text-[#9AA4B2] mt-1 font-mono">{layer.technicalNotes}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: Character Sprite Animation Framework & Class Equipment Design Standards */}
      <section className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-6">
        <div className="border-b border-white/10 pb-4">
          <h3 className="text-lg font-bold text-[#F3F4F6] flex items-center gap-2">
            <PixelShieldGuardIcon className="w-4 h-4" /> 4. Character Sprite Animation Framework & Class Equipment Design Standards
          </h3>
          <p className="text-xs text-[#9AA4B2] mt-0.5">
            Comprehensive 32×32 pixel art animation specifications and thematic equipment assignments for all lineages.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#D97736]">
              <PixelShieldGuardIcon className="w-4 h-4" />
              <span>Warrior Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Fighter ➔ Godslayer</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Heavy bronze and iron plate armor, crested helms, greaves, broadswords paired with shields, and 2H greatswords.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#4BA3C7]">
              <PixelXpSparkleIcon className="w-4 h-4" />
              <span>Mage Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Apprentice ➔ Prime Omnimancer</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Multi-layered ritual robes, scholar circlets, crystal wands, floating off-hand focuses, and T6–T10 Omnimancer tri-stat convergence staves.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#2FB573]">
              <PixelSunIcon className="w-4 h-4" />
              <span>Rogue Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Scout ➔ Shadow Hunter</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Dark leather cowls, stealth cloaks, 1H recurve bows with off-hand quivers, 2H crossbows, and obsidian daggers.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#14B8A6]">
              <PixelLayersDeckIcon className="w-4 h-4" />
              <span>Warden Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Grovekeeper ➔ Gaia Avatar</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Antlered druidic crowns, bark-weave mantles, totem staves, and up to 3 synchronized spirit companions.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#94A3B8]">
              <PixelXpSparkleIcon className="w-4 h-4" />
              <span>Shadowmancer Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Shadow Acolyte ➔ Shadowlord</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Ashen cowls, spectral wraith-shrouds, grim scythes and athames, and Ghost-pet combo execution focuses.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#F59E0B]">
              <PixelSunIcon className="w-4 h-4" />
              <span>Monk Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Novice ➔ Grandmaster</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Monastic sashes, wrapped martial vestments, 2H quarterstaves, and unarmed flow stance animations.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#38BDF8]">
              <PixelLayersDeckIcon className="w-4 h-4" />
              <span>Sword-Dancer Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Initiate ➔ Ansei</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Desert silks, luminous scimitars, orbiting spirit blades (Shehai), and parry-counter silhouettes.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#EF4444]">
              <PixelShieldGuardIcon className="w-4 h-4" />
              <span>Blood Mage Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Sanguimancer ➔ Nosferatu Archon</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Carpathian crimson regalia, blood-crystal scepters, hemomantic wards, and Tier 7–10 crest variants.
            </p>
          </div>
        </div>

        <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-white/15 text-[#D4A24C]">
                <th className="pb-2.5 pr-4">Lineage</th>
                <th className="pb-2.5 pr-4">Sprite Asset Key</th>
                <th className="pb-2.5 pr-4">Animation States</th>
                <th className="pb-2.5">Signature Silhouette</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-[#C8D0DC]">
              <tr>
                <td className="py-2.5 pr-4 text-[#D97736] font-bold">Warrior</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">warrior_t1_conscript ➔ warrior_t10_deicide</td>
                <td className="py-2.5 pr-4">Idle (4f), Walk (4f), Attack (3f), Shield Guard (2f)</td>
                <td className="py-2.5">Plate helm, cuirass, greaves, sabatons, broadsword &amp; shield</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#4BA3C7] font-bold">Mage (Omnimancer)</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">mage_t1_scribe ➔ mage_t10_prime_omnimancer</td>
                <td className="py-2.5 pr-4">Idle (4f), Walk (4f), Cast (4f), Float (2f)</td>
                <td className="py-2.5">Wizard hat/circlet, robes, T6–T10 prismatic Omnimancer halo, wand &amp; focus</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#2FB573] font-bold">Rogue</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">rogue_t1_pathfinder ➔ rogue_t10_eclipse</td>
                <td className="py-2.5 pr-4">Idle (4f), Walk (4f), Slash (3f), Stealth Evasion (2f)</td>
                <td className="py-2.5">Leather cowl, cloak, 1H bow &amp; quiver, 2H crossbow, daggers</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#14B8A6] font-bold">Warden</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">warden_t1_grovekeeper ➔ warden_t10_gaia_avatar</td>
                <td className="py-2.5 pr-4">Idle (4f), Walk (4f), Summon Pact (4f), Bark Ward (2f)</td>
                <td className="py-2.5">Antler crown, bark-mail, root greaves, totem staff &amp; 3 beasts</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#94A3B8] font-bold">Shadowmancer</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">shadowmancer_t1_acolyte ➔ shadowmancer_t10_astral_shadowlord</td>
                <td className="py-2.5 pr-4">Idle (4f), Walk (4f), Combo Slash (3f), Spectral Guard (2f)</td>
                <td className="py-2.5">Ash cowl, spectral shroud, scythe &amp; Ghost companion aura</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#F59E0B] font-bold">Monk</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">monk_t1_initiate ➔ monk_t10_nirvana_sovereign</td>
                <td className="py-2.5 pr-4">Idle (4f), Walk (4f), Palm Flurry (3f), Flow Guard (2f)</td>
                <td className="py-2.5">Headband, martial gi, unarmed palms &amp; 2H quarterstaves</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#38BDF8] font-bold">Sword-Dancer</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">sword_dancer_t1_initiate ➔ sword_dancer_t10_ansei</td>
                <td className="py-2.5 pr-4">Idle (4f), Walk (4f), Spin Cut (3f), Parry (2f)</td>
                <td className="py-2.5">Dune turban, star-silk vest, scimitar &amp; Shehai blades</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#EF4444] font-bold">Blood Mage</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">blood_mage_t7_sanguimancer ➔ blood_mage_t10_nosferatu_archon</td>
                <td className="py-2.5 pr-4">Idle (4f), Walk (4f), Blood Rite (4f), Crimson Ward (2f)</td>
                <td className="py-2.5">Crimson collar, obsidian cloak, blood chalice &amp; T7–T10 crest</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
