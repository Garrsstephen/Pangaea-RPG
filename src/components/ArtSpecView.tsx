import { useEffect, useRef, useState } from 'react';
import { Swords, RotateCw } from '@/src/components/LucideIcons';
import {
  ANCIENT_CIV_PALETTES,
  MAP_LAYER_ARCHITECTURE,
  TILESET_CATALOG,
} from '../data/artSpecData';
import { ArchetypeId } from '../data/classData';
import { drawPixelSprite, SpriteKey } from '../utils/pixelSprites';
import { getHdEnvCanvas } from '../utils/sprites/hdEnvironmentSprites';
import { shouldFlipSpriteForCombatSide } from '../utils/sprites/spriteFacing';
import { TileAssetId, drawTileAsset16 } from '../utils/tileArtRenderer';
import { PixelSprite } from './PixelSprite';
import {
  PixelEyeSightIcon,
  PixelLayersDeckIcon,
  PixelShieldGuardIcon,
  PixelSunIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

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
  const [facingSide, setFacingSide] = useState<'left' | 'right'>('left');
  const [lungeSeq, setLungeSeq] = useState(0);
  const [lungeActive, setLungeActive] = useState(false);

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

  useEffect(() => {
    if (lungeSeq <= 0) return;
    setLungeActive(true);
    const id = window.setTimeout(() => setLungeActive(false), 380);
    return () => window.clearTimeout(id);
  }, [lungeSeq]);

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
      const hdChest = getHdEnvCanvas('prop_chest_closed');
      if (hdChest) {
        ctx.drawImage(
          hdChest,
          6 * tilePx - tilePx * 0.2,
          1 * tilePx - tilePx * 0.25,
          tilePx * 1.4,
          tilePx * 1.4
        );
      } else {
        drawTileAsset16(ctx, 'chest', tileTick, 6 * tilePx, 1 * tilePx, scale);
      }

      // Tree trunk base at (2, 2)
      ctx.fillStyle = '#5C3A21';
      ctx.fillRect(2 * tilePx + 6 * scale, 2 * tilePx + 10 * scale, 4 * scale, 5 * scale);

      // Full Hero Sprite standing on road at tile (3, 2) with 8x8 base collision box
      const heroX = 2 * tilePx + 24;
      const heroY = 1 * tilePx + 16;
      const heroSize = Math.round(32 * scale * 0.75);
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.fillRect(heroX + Math.round(heroSize * 0.25), heroY + Math.round(heroSize * 0.88), Math.round(heroSize * 0.5), Math.max(2, Math.round(heroSize * 0.08)));
      drawPixelSprite(ctx, archetype as SpriteKey, heroX, heroY, heroSize);
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = Math.max(1, scale * 0.6);
      ctx.strokeRect(heroX + Math.round(heroSize * 0.375), heroY + Math.round(heroSize * 0.75), Math.round(heroSize * 0.25), Math.round(heroSize * 0.25));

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
  }, [visibleLayers, tileTick, archetype]);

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
          Technical Art Direction · HD Single-Sprite & Tile Architecture
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#F3F4F6] text-balance">
          Full-Sprite Combat Presentation, 16×16 Autotiles & 5-Layer Map Stack
        </h2>
      </div>

      {/* SECTION 1: Full-Sprite Motion & Combat Flair */}
      <section className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-lg font-bold text-[#F3F4F6]">
              1. Full-Sprite Presentation & Combat Flair
            </h3>
            <p className="text-xs text-[#9AA4B2] mt-0.5">
              Crisp single-image sprites with subtle idle breathing float and clean directional lunge & impact flair.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'warrior', label: 'Warrior' },
                { id: 'mage', label: 'Omnimancer' },
                { id: 'rogue', label: 'Rogue' },
                { id: 'warden', label: 'Warden' },
                { id: 'shadowmancer', label: 'Shadowmancer' },
                { id: 'monk', label: 'Monk' },
                { id: 'sword_dancer', label: 'Sword-Dancer' },
                { id: 'exorcist', label: 'Exorcist' },
                { id: 'blood_mage', label: 'Blood Mage' },
                { id: 'skald', label: 'Skald' },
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
            <div className="w-32 h-32 rounded-lg bg-[#141822] border border-white/10 flex items-center justify-center overflow-hidden">
              <div
                key={lungeActive ? `lunge-${lungeSeq}` : 'idle'}
                className={
                  lungeActive
                    ? facingSide === 'left'
                      ? 'animate-sprite-lunge-right'
                      : 'animate-sprite-lunge-left'
                    : 'animate-float-slow'
                }
              >
                <PixelSprite
                  sprite={archetype as SpriteKey}
                  size={108}
                  showAura={false}
                  flipX={shouldFlipSpriteForCombatSide(archetype, facingSide)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setLungeSeq((s) => s + 1)}
                className="px-2.5 py-1 rounded bg-[#1B2230] border border-[#D4A24C]/50 text-[#F6E2B3] flex items-center gap-1 text-xs cursor-pointer"
              >
                <Swords className="w-3 h-3" /> Test Lunge
              </button>
              <button
                type="button"
                onClick={() => setFacingSide((f) => (f === 'left' ? 'right' : 'left'))}
                className="px-2.5 py-1 rounded bg-[#141822] border border-white/10 text-[#C8D0DC] flex items-center gap-1 text-xs cursor-pointer"
              >
                <RotateCw className="w-3 h-3" /> {facingSide === 'left' ? 'Facing Right' : 'Facing Left'}
              </button>
            </div>
          </div>

          {/* Full-Sprite Motion Spec Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg border bg-[#0D1017] border-white/10">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-semibold text-[#F3F4F6]">Idle Breathing</span>
                <span className="text-[#D4A24C]">2.8s · Smooth Float</span>
              </div>
              <p className="text-xs text-[#9AA4B2] mt-1.5 leading-relaxed">
                Single full-sprite gentle vertical float (-3px) and subtle breathing scale with no part slicing or frame swapping.
              </p>
            </div>
            <div className="p-3.5 rounded-lg border bg-[#0D1017] border-white/10">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-semibold text-[#F3F4F6]">Attack Flair</span>
                <span className="text-[#D4A24C]">0.36s · Directional Lunge</span>
              </div>
              <p className="text-xs text-[#9AA4B2] mt-1.5 leading-relaxed">
                Quick directional thrust toward the target and smooth return to idle, paired with crisp slash/projectile/elemental burst VFX.
              </p>
            </div>
            <div className="p-3.5 rounded-lg border bg-[#0D1017] border-white/10">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-semibold text-[#F3F4F6]">Impact Recoil</span>
                <span className="text-[#D4A24C]">0.34s · Flash &amp; Shake</span>
              </div>
              <p className="text-xs text-[#9AA4B2] mt-1.5 leading-relaxed">
                Brief luminance impact flash and tight directional shake on hit before settling cleanly back to idle.
              </p>
            </div>
            <div className="p-3.5 rounded-lg border bg-[#0D1017] border-white/10">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-semibold text-[#F3F4F6]">Defense &amp; Evade</span>
                <span className="text-[#D4A24C]">0.36s · Brace / Sidestep</span>
              </div>
              <p className="text-xs text-[#9AA4B2] mt-1.5 leading-relaxed">
                Clean ward brace flash or quick horizontal sidestep flare while keeping full-sprite silhouette crisp.
              </p>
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
            <h4 className="text-sm font-bold text-[#F3F4F6]">Fighter ➔ Warlord</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Heavy bronze and iron plate armor, crested helms, greaves, broadswords paired with shields, and 2H greatswords.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#4BA3C7]">
              <PixelXpSparkleIcon className="w-4 h-4" />
              <span>Omnimancer Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Apprentice ➔ Archon</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Multi-layered ritual robes, scholar circlets, crystal wands, floating off-hand focuses, and T6–T10 Omnimancer tri-stat convergence staves.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#2FB573]">
              <PixelSunIcon className="w-4 h-4" />
              <span>Rogue Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Scout ➔ Nightblade</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Dark leather cowls, stealth cloaks, 1H recurve bows with off-hand quivers, 2H crossbows, and obsidian daggers.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#14B8A6]">
              <PixelLayersDeckIcon className="w-4 h-4" />
              <span>Warden Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Initiate ➔ Archdruid</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Antlered druidic crowns, bark-weave mantles, totem staves, and up to 3 synchronized spirit companions.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#94A3B8]">
              <PixelXpSparkleIcon className="w-4 h-4" />
              <span>Shadowmancer Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Acolyte ➔ Phantom</h4>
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
            <h4 className="text-sm font-bold text-[#F3F4F6]">Fencer ➔ Sword Saint</h4>
            <p className="text-xs text-[#9AA4B2] leading-relaxed">
              Desert silks, luminous scimitars, orbiting spirit blades (Shehai), and parry-counter silhouettes.
            </p>
          </div>

          <div className="bg-[#0D1017] border border-white/10 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#EF4444]">
              <PixelShieldGuardIcon className="w-4 h-4" />
              <span>Blood Mage Lineage</span>
            </div>
            <h4 className="text-sm font-bold text-[#F3F4F6]">Blood Acolyte ➔ Blood Lord</h4>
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
                <th className="pb-2.5 pr-4">Motion &amp; Flair</th>
                <th className="pb-2.5">Signature Silhouette</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-[#C8D0DC]">
              <tr>
                <td className="py-2.5 pr-4 text-[#D97736] font-bold">Warrior</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">warrior_t1_conscript ➔ warrior_t10_deicide</td>
                <td className="py-2.5 pr-4">Full-Sprite Idle Float, Attack Lunge, Shield Brace</td>
                <td className="py-2.5">Plate helm, cuirass, greaves, sabatons, broadsword &amp; shield</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#4BA3C7] font-bold">Mage (Omnimancer)</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">mage_t1_scribe ➔ mage_t10_pangaean</td>
                <td className="py-2.5 pr-4">Full-Sprite Idle Float, Cast Surge, Elemental Projectile</td>
                <td className="py-2.5">Wizard hat/circlet, robes, T6–T10 prismatic Omnimancer halo, wand &amp; focus</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#2FB573] font-bold">Rogue</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">rogue_t1_pathfinder ➔ rogue_t10_eclipse</td>
                <td className="py-2.5 pr-4">Full-Sprite Idle Float, Quick Lunge, Dodge Sidestep</td>
                <td className="py-2.5">Leather cowl, cloak, 1H bow &amp; quiver, 2H crossbow, daggers</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#14B8A6] font-bold">Warden</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">warden_t1_grovekeeper ➔ warden_t10_gaia_avatar</td>
                <td className="py-2.5 pr-4">Full-Sprite Idle Float, Summon Flair, Bark Ward</td>
                <td className="py-2.5">Antler crown, bark-mail, root greaves, totem staff &amp; 3 beasts</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#94A3B8] font-bold">Shadowmancer</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">shadowmancer_t1_acolyte ➔ shadowmancer_t10_astral_shadowlord</td>
                <td className="py-2.5 pr-4">Full-Sprite Idle Float, Hex Surge, Spectral Guard</td>
                <td className="py-2.5">Ash cowl, spectral shroud, scythe &amp; Ghost companion aura</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#F59E0B] font-bold">Monk</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">monk_t1_initiate ➔ monk_t10_nirvana_sovereign</td>
                <td className="py-2.5 pr-4">Full-Sprite Idle Float, Palm Thrust, Flow Brace</td>
                <td className="py-2.5">Headband, martial gi, unarmed palms &amp; 2H quarterstaves</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#38BDF8] font-bold">Sword-Dancer</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">sword_dancer_t1_initiate ➔ sword_dancer_t10_ansei</td>
                <td className="py-2.5 pr-4">Full-Sprite Idle Float, Dash Slash, Parry Flair</td>
                <td className="py-2.5">Dune turban, star-silk vest, scimitar &amp; Shehai blades</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#EF4444] font-bold">Blood Mage</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">blood_mage_t7_sanguimancer ➔ blood_mage_t10_nosferatu_archon</td>
                <td className="py-2.5 pr-4">Full-Sprite Idle Float, Blood Surge, Crimson Ward</td>
                <td className="py-2.5">Crimson collar, obsidian cloak, blood chalice &amp; T7–T10 crest</td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 text-[#FBBF24] font-bold">Skald</td>
                <td className="py-2.5 pr-4 text-[#38BDF8]">skald_t1_rhymer ➔ skald_t10_master_skald</td>
                <td className="py-2.5 pr-4">Full-Sprite Idle Float, Heavy Cleave, Harmonic Surge</td>
                <td className="py-2.5">Fur mantle, rune-lamellar, bearded battle-axe &amp; grand war-horn</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
