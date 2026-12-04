export type Direction4 = 'down' | 'left' | 'right' | 'up';
export type AnimState = 'idle' | 'walk' | 'attack' | 'hurt';

export interface AnimTimingSpec {
  state: AnimState;
  label: string;
  frameCount: number;
  frameDurationMs: number;
  totalCycleMs: number;
  silhouetteNotes: string;
}

export const ANIMATION_TIMING_SPECS: AnimTimingSpec[] = [
  {
    state: 'walk',
    label: 'Walk Cycle',
    frameCount: 4,
    frameDurationMs: 120,
    totalCycleMs: 480,
    silhouetteNotes:
      '4-beat stride (Contact A -> Passing -> Contact B -> Passing). Head bobs -1px on passing frames; weapon/cloak trails 1px opposite movement.',
  },
  {
    state: 'idle',
    label: 'Idle Breathing',
    frameCount: 2,
    frameDurationMs: 420,
    totalCycleMs: 840,
    silhouetteNotes:
      'Subtle 1px torso/shoulder settle without shifting foot anchors inside the 8x8 base collision box.',
  },
  {
    state: 'attack',
    label: 'Attack Strike',
    frameCount: 3,
    frameDurationMs: 100,
    totalCycleMs: 300,
    silhouetteNotes:
      'Frame 0: Anticipation wind-up (-2px lean). Frame 1: Extended smear arc (+4px reach, 1px bright highlight). Frame 2: Follow-through recovery.',
  },
  {
    state: 'hurt',
    label: 'Hurt Recoil',
    frameCount: 2,
    frameDurationMs: 140,
    totalCycleMs: 280,
    silhouetteNotes:
      'Frame 0: High-luminance white/crimson flash silhouette with 2px knockback offset. Frame 1: Stagger recovery tint.',
  },
];

export interface CivPaletteSpec {
  id: string;
  civilization: string;
  gearTheme: string;
  outline: string;
  shadow: string;
  midtone: string;
  highlight: string;
  accent: string;
}

export const ANCIENT_CIV_PALETTES: CivPaletteSpec[] = [
  {
    id: 'sumer',
    civilization: 'Sumerian / Mesopotamian',
    gearTheme: 'Hammered Bronze Scale, Lapis Lazuli & Reed Tunic',
    outline: '#111318',
    shadow: '#6E4920',
    midtone: '#B8843B',
    highlight: '#F2C97D',
    accent: '#2A6F97',
  },
  {
    id: 'mesoamerica',
    civilization: 'Mesoamerican (Maya / Toltec)',
    gearTheme: 'Quetzal Jade Plumes, Obsidian Edge & Jaguar Pelt',
    outline: '#101412',
    shadow: '#175438',
    midtone: '#2FB573',
    highlight: '#8CE0B4',
    accent: '#D99B38',
  },
  {
    id: 'vedic',
    civilization: 'Vedic / Indus Valley',
    gearTheme: 'Saffron Silk, Astral Brass Chakra & Stepwell Stone',
    outline: '#141118',
    shadow: '#8A3E1B',
    midtone: '#E07A38',
    highlight: '#F8BA78',
    accent: '#4BA3C7',
  },
  {
    id: 'zhou',
    civilization: 'Dynastic East Asian (Zhou)',
    gearTheme: 'Celadon Jade Lamellar, Lacquer Crimson & Aged Bronze',
    outline: '#101416',
    shadow: '#274E59',
    midtone: '#4BA3C7',
    highlight: '#A6DFEE',
    accent: '#B0463C',
  },
  {
    id: 'minoan',
    civilization: 'Minoan / Mycenaean',
    gearTheme: 'Caldera Crimson Mantle, Bull-Horn Helm & Orichalcum',
    outline: '#141010',
    shadow: '#6B2121',
    midtone: '#C94A4A',
    highlight: '#F08E86',
    accent: '#D4A24C',
  },
];

export interface MapLayerSpec {
  layer: number;
  name: string;
  zIndexRule: string;
  contents: string;
  technicalNotes: string;
  accentHex: string;
}

export const MAP_LAYER_ARCHITECTURE: MapLayerSpec[] = [
  {
    layer: 1,
    name: 'Layer 1 — Deep Basin & Water',
    zIndexRule: 'Static Z = 0',
    contents: 'Ocean abyss, riverbeds, animated 3-frame flowing water, and coastal foam rims.',
    technicalNotes: 'Renders underneath all terrain cliffs and wooden bridges so piers and shorelines overlap cleanly.',
    accentHex: '#2A628F',
  },
  {
    layer: 2,
    name: 'Layer 2 — Base Terrain & Pathways',
    zIndexRule: 'Static Z = 10',
    contents: '16x16 Grass, Sand, Plateau, and Mountain floors with 4-bit autotile edges, dirt paths, stone roads, and wooden bridges.',
    technicalNotes: 'Uses N/E/S/W bitmask (0–15) transitions with 1px top-left 45° bevel highlights on raised ridges.',
    accentHex: '#6A653A',
  },
  {
    layer: 3,
    name: 'Layer 3 — Y-Sorted Props & Actors',
    zIndexRule: 'Dynamic Z = bottomY (footbox center)',
    contents: '32x32 Player/NPC/Monster sprites, tree trunks, rocks, chests, campfires, signposts, and temple entrances.',
    technicalNotes: 'Depth-sorted every frame by the bottom 8x8 pixel collision box so sprites walk naturally behind trunks and in front of roots.',
    accentHex: '#D4A24C',
  },
  {
    layer: 4,
    name: 'Layer 4 — Overhanging Canopies & Roofs',
    zIndexRule: 'Static Z = 1000',
    contents: 'Upper 16x16 foliage crowns, ziggurat eaves, pagoda roofs, and stone archway lintels.',
    technicalNotes: 'Drawn after Layer 3 actors; fades to 45% opacity when the player 8x8 footbox enters an occluded tile behind canopy.',
    accentHex: '#2FB573',
  },
  {
    layer: 5,
    name: 'Layer 5 — Weather, Lighting & UI',
    zIndexRule: 'Overlay Z = 2000+',
    contents: 'Warm additive campfire/torch radial halos, drifting ash/rain particles, Fog-of-War shroud, and crisp pixel HUD.',
    technicalNotes: 'Preserves pixel-grid crispness via integer scaling while separating gameplay telemetry from the playable canvas.',
    accentHex: '#A78BFA',
  },
];

export interface TileSpecEntry {
  id: string;
  category: 'terrain' | 'pathway' | 'prop' | 'animated';
  name: string;
  gridSize: string;
  collisionBox: string;
  details: string;
}

export const TILESET_CATALOG: TileSpecEntry[] = [
  { id: 'grass', category: 'terrain', name: 'Alluvial Grass / Meadow', gridSize: '16x16', collisionBox: 'None (Walkable)', details: '3-tone olive/emerald dither with subtle 2px blade clusters.' },
  { id: 'water', category: 'animated', name: 'Flowing River / Sea', gridSize: '16x16 (3 frames)', collisionBox: 'Full 16x16 Solid', details: 'Horizontal wave crest shifts +2px per 280ms frame; bridged by planks.' },
  { id: 'sand', category: 'terrain', name: 'Aegean & Desert Sand', gridSize: '16x16', collisionBox: 'None (Walkable)', details: 'Warm ochre wind-ripples illuminated from top-left 45°.' },
  { id: 'mountain', category: 'terrain', name: 'Karst Cliff & Peak', gridSize: '16x16', collisionBox: 'Full 16x16 Solid', details: 'Stepped 45° bevel face with 2px dark base shadow and snow/ochre cap.' },
  { id: 'dirt_path', category: 'pathway', name: 'Caravan Dirt Path', gridSize: '16x16', collisionBox: 'None (1.0x Move)', details: 'Beaten clay soil with rounded pebble edges autotiled into grass.' },
  { id: 'stone_road', category: 'pathway', name: 'Flagstone Imperial Road', gridSize: '16x16', collisionBox: 'None (0.9x Move)', details: 'Ashlar limestone blocks with 1px mortar seams and top-left rim light.' },
  { id: 'bridge', category: 'pathway', name: 'Timber Plank Bridge', gridSize: '16x16', collisionBox: 'Rails 2px Solid', details: 'Spans Layer 1 water tiles with rope posts and plank shadow.' },
  { id: 'tree', category: 'prop', name: 'Ancient Cypress / Canopy Tree', gridSize: '16x32 (2 tiles)', collisionBox: '8x8 Trunk Base', details: 'Trunk on Layer 3; overhanging crown on Layer 4 for depth occlusion.' },
  { id: 'rock', category: 'prop', name: 'Weathered Basalt Boulder', gridSize: '16x16', collisionBox: '8x8 Lower Center', details: 'Top-left 45° specular facet with 2px ground contact shadow.' },
  { id: 'bush', category: 'prop', name: 'Wild Shrub & Berry Bush', gridSize: '16x16', collisionBox: '8x8 Base (Soft)', details: 'Clustered leaf spheres with crimson/amber berry highlights.' },
  { id: 'flowers', category: 'prop', name: 'Lotus & Meadow Wildflowers', gridSize: '16x16', collisionBox: 'None (Walkable)', details: 'High-contrast saffron, lapis, and ivory 3px blossoms.' },
  { id: 'signpost', category: 'prop', name: 'Carved Wayfinder Signpost', gridSize: '16x16', collisionBox: '8x8 Post Base', details: 'Interactive NPC/Lore trigger within 12px proximity of footbox.' },
  { id: 'chest', category: 'animated', name: 'Bronze-Bound Treasure Chest', gridSize: '16x16 (Sparkle)', collisionBox: '8x8 Lower Base', details: 'Periodic 4-frame 4-point star glint indicating unopened loot.' },
  { id: 'campfire', category: 'animated', name: 'Expedition Campfire', gridSize: '16x16 (3 frames)', collisionBox: '8x8 Ash Ring', details: '3-frame flame flicker + Layer 5 warm radial light pulse.' },
  { id: 'torch', category: 'animated', name: 'Ziggurat Brazier / Torch', gridSize: '16x16 (3 frames)', collisionBox: '8x8 Pedestal', details: 'Marks temple entrances and illuminates Fog-of-War radius.' },
  { id: 'portal', category: 'animated', name: 'Astral Obelisk Magic Rune', gridSize: '16x16 (4 frames)', collisionBox: '8x8 Stele Base', details: 'Rising cyan/gold rune motes signaling fast-travel or shrine heal.' },
];
