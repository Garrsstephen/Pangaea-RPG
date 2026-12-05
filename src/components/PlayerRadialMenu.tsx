import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { LocalForgeEndgameSave, StygianRiftState } from '../data/forgeEndgameData';
import { WORLD_EVENT_CURRENCY_NAME } from '../data/worldEventData';
import { HeroBuildState } from '../types/game';
import { SpriteManager } from '../utils/SpriteManager';
import { SpriteKey } from '../utils/pixelSprites';
import { preloadHdUiIconSheets } from '../utils/sprites/hdUiIcons';
import { PixelSprite } from './PixelSprite';
import {
  PixelAetherMarkIcon,
  PixelAtlasMapIcon,
  PixelBackpackIcon,
  PixelBossSkullIcon,
  PixelCogIcon,
  PixelDeckCardsIcon,
  PixelEncyclopaediaIcon,
  PixelEquipmentIcon,
  PixelFloppyIcon,
  PixelGoldCoinIcon,
  PixelLineageCrestIcon,
  PixelPetIcon,
  PixelRuneCrestIcon,
  PixelSkillsStaffScrollIcon,
  PixelSoulFlameIcon,
  PixelStygianRiftIcon,
  PixelTrophyIcon,
  PixelWardrobeArmorIcon,
} from './PixelUiIcons';
import { PlayerMenuTab } from './PlayerScreenModal';

interface PlayerRadialMenuProps {
  isOpen: boolean;
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  activeStygianRift?: StygianRiftState | null;
  onSelectTab: (tab: PlayerMenuTab) => void;
  onClose: () => void;
  onManualSave?: () => void;
  onOpenOptions?: () => void;
  onOpenDeathsLedger?: () => void;
  onOpenStygianRift?: () => void;
}

type OrbitalIconKind =
  | 'equipment'
  | 'inventory'
  | 'skills'
  | 'pets'
  | 'deck_builder'
  | 'wardrobe'
  | 'settings'
  | 'atlas'
  | 'lineages'
  | 'achievements'
  | 'encyclopaedia';

interface OrbitalNodeDef {
  id: string;
  label: string;
  tab?: PlayerMenuTab;
  isSettings?: boolean;
  iconKind: OrbitalIconKind;
  angleDeg: number;
}

const ORBITAL_NODES: OrbitalNodeDef[] = [
  { id: 'equipment', tab: 'equipment', label: 'Equipment', iconKind: 'equipment', angleDeg: -90 },
  { id: 'inventory', tab: 'item_bag', label: 'Inventory', iconKind: 'inventory', angleDeg: -53 },
  { id: 'skills', tab: 'skills', label: 'Skills', iconKind: 'skills', angleDeg: -22 },
  { id: 'pets', tab: 'pets', label: 'Pets', iconKind: 'pets', angleDeg: 11 },
  { id: 'deck_builder', tab: 'deck_builder', label: 'Deck Builder', iconKind: 'deck_builder', angleDeg: 42 },
  { id: 'wardrobe', tab: 'appearance', label: 'Wardrobe', iconKind: 'wardrobe', angleDeg: 74 },
  { id: 'settings', label: 'Settings', isSettings: true, iconKind: 'settings', angleDeg: 106 },
  { id: 'atlas', tab: 'atlas', label: 'World Atlas', iconKind: 'atlas', angleDeg: 138 },
  { id: 'class', tab: 'loadout', label: 'Classes', iconKind: 'lineages', angleDeg: 169 },
  { id: 'bounties', tab: 'bounties', label: 'Achievements', iconKind: 'achievements', angleDeg: 202 },
  { id: 'encyclopaedia', tab: 'encyclopaedia', label: 'Encyclopaedia', iconKind: 'encyclopaedia', angleDeg: 233 },
];

function renderOrbitalMenuIcon(kind: OrbitalIconKind) {
  const iconCls = 'w-8 h-8 sm:w-11 sm:h-11 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]';
  switch (kind) {
    case 'equipment':
      return <PixelEquipmentIcon className={iconCls} />;
    case 'inventory':
      return <PixelBackpackIcon className={iconCls} />;
    case 'skills':
      return <PixelSkillsStaffScrollIcon className={iconCls} />;
    case 'pets':
      return <PixelPetIcon className={iconCls} />;
    case 'deck_builder':
      return <PixelDeckCardsIcon className={iconCls} />;
    case 'wardrobe':
      return <PixelWardrobeArmorIcon className={iconCls} />;
    case 'settings':
      return <PixelCogIcon className={iconCls} />;
    case 'atlas':
      return <PixelAtlasMapIcon className={iconCls} />;
    case 'lineages':
      return <PixelLineageCrestIcon className={iconCls} />;
    case 'achievements':
      return <PixelTrophyIcon className={iconCls} />;
    case 'encyclopaedia':
      return <PixelEncyclopaediaIcon className={iconCls} />;
  }
}

export function PlayerRadialMenu({
  isOpen,
  hero,
  forgeEndgame,
  activeStygianRift,
  onSelectTab,
  onClose,
  onManualSave,
  onOpenOptions,
  onOpenDeathsLedger,
  onOpenStygianRift,
}: PlayerRadialMenuProps) {
  const [savedFlash, setSavedFlash] = useState(false);
  const [viewport, setViewport] = useState(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1024, h: 768 }
  );

  useEffect(() => {
    const updateSize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    preloadHdUiIconSheets();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveClick = () => {
    onManualSave?.();
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  const activeHeroSprite = SpriteManager.resolveActiveSprite(hero) as SpriteKey;
  const soulsTotal = hero.souls ?? 150;
  const isTier10Endgame = hero.tier >= 10;
  const hasLiveRift = Boolean(
    isTier10Endgame && activeStygianRift && !activeStygianRift.completed
  );

  // Orbital geometry computed independently per axis so portraits maximize vertical orbit
  // while leaving generous outer edge clearance for wider chips (Encyclopaedia / Achievements / Deck Builder)
  const isNarrowWidth = viewport.w < 640;
  const isShortHeight = viewport.h < 620;
  const isCompactRadius = isNarrowWidth || isShortHeight;

  const horizontalMargin = isNarrowWidth ? 104 : 144;
  const orbitRadiusX = isNarrowWidth
    ? Math.max(114, Math.min(168, Math.floor((viewport.w - horizontalMargin) / 2)))
    : Math.max(150, Math.min(208, Math.floor((viewport.w - horizontalMargin) / 2)));

  const reservedTopH = viewport.w < 520 ? (isTier10Endgame ? 108 : 88) : 72;
  const reservedBottomH = isTier10Endgame ? (viewport.w < 520 ? 84 : 60) : 16;
  const stageVerticalOverhang = isNarrowWidth ? 114 : 136;
  const maxOrbitYFromViewport = Math.floor(
    (viewport.h - reservedTopH - reservedBottomH - stageVerticalOverhang) / 2
  );
  const orbitRadiusY = isNarrowWidth
    ? Math.max(122, Math.min(188, maxOrbitYFromViewport))
    : Math.max(138, Math.min(208, maxOrbitYFromViewport));

  const stageWidth = Math.min(
    viewport.w - 8,
    orbitRadiusX * 2 + (isNarrowWidth ? 96 : 132)
  );
  const stageHeight = orbitRadiusY * 2 + stageVerticalOverhang;

  const centerHubDiameter = isCompactRadius
    ? (orbitRadiusY < 142 ? 92 : 108)
    : (orbitRadiusY < 176 ? 138 : 164);
  const centerSpriteSize = Math.round(centerHubDiameter * 0.72);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B090A]/88 backdrop-blur-[4px] flex flex-col justify-between p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Orbital Player Hub"
    >
      {/* Top Bar: Framed Currencies Panel (Left) + Save & Exit "X" (Right) */}
      <div className="w-full max-w-6xl mx-auto z-50 flex flex-wrap items-center justify-between gap-2.5 shrink-0 pointer-events-auto">
        <div
          aria-label="Player Currencies"
          className="rpg-frame-stone rounded-xl px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0 text-xs font-mono tabular-nums shadow-lg"
        >
          <span className="inline-flex items-center gap-1.5 text-[#F6E2B3] font-bold">
            <PixelGoldCoinIcon className="w-4 h-4 shrink-0" />
            <span>{hero.gold.toLocaleString()}</span>
            <span className="text-[10px] uppercase tracking-wider text-[#D4A24C]/90 font-semibold">
              Gold
            </span>
          </span>
          <span className="text-white/20" aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 text-[#E9D5FF] font-bold">
            <PixelSoulFlameIcon className="w-4 h-4 shrink-0" />
            <span>{soulsTotal.toLocaleString()}</span>
            <span className="text-[10px] uppercase tracking-wider text-[#C084FC]/90 font-semibold">
              Souls
            </span>
          </span>
          <span className="text-white/20" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onSelectTab('event_shop')}
            title="Open Aether Reliquary Event Currency Shop"
            className="inline-flex items-center gap-1.5 text-rose-200 hover:text-white font-bold cursor-pointer hover:underline"
          >
            <PixelAetherMarkIcon className="w-4 h-4 shrink-0" />
            <span>{(hero.eventCurrency ?? 0).toLocaleString()}</span>
            <span className="text-[10px] uppercase tracking-wider text-rose-300/90 font-semibold">
              {WORLD_EVENT_CURRENCY_NAME}
            </span>
          </button>
          <span className="text-white/20" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => onSelectTab('item_bag')}
            title="View Boss & Raid Runes in Inventory"
            className="inline-flex items-center gap-1.5 text-amber-200 hover:text-white font-bold cursor-pointer hover:underline"
          >
            <PixelRuneCrestIcon className="w-4 h-4 shrink-0" />
            <span>{hero.bossRunes ?? 0}</span>
            <span className="text-[10px] uppercase tracking-wider text-amber-300/85 font-semibold">
              Boss
            </span>
            <span className="text-white/25">/</span>
            <span>{hero.raidRunes ?? 0}</span>
            <span className="text-[10px] uppercase tracking-wider text-cyan-300/85 font-semibold">
              Raid
            </span>
          </button>
          {isTier10Endgame && (
            <>
              <span className="text-white/20" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDeathsLedger?.();
                }}
                title="Open Death's Soul-Reaping Ledger"
                className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white font-bold cursor-pointer hover:underline"
              >
                <PixelSoulFlameIcon className="w-4 h-4 shrink-0" />
                <span>{(forgeEndgame?.reapedSouls ?? 0).toLocaleString()}</span>
                <span className="text-[10px] uppercase tracking-wider text-slate-300/90 font-semibold">
                  Reaped
                </span>
              </button>
              <span className="text-white/20" aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onSelectTab('astral_web')}
                title="Open Astral Constellation Web"
                className="inline-flex items-center gap-1.5 text-fuchsia-200 hover:text-white font-bold cursor-pointer hover:underline"
              >
                <PixelStygianRiftIcon className="w-4 h-4 shrink-0" />
                <span>{(forgeEndgame?.stygianShards ?? 0).toLocaleString()}</span>
                <span className="text-[10px] uppercase tracking-wider text-fuchsia-300/90 font-semibold">
                  Shards
                </span>
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {onManualSave && (
            <button
              type="button"
              onClick={handleSaveClick}
              aria-label="Save Game Now"
              title="Manual Save (Floppy Disk)"
              className={`min-h-[44px] px-3 py-2 rounded-lg flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                savedFlash
                  ? 'bg-emerald-500/25 border-2 border-emerald-400 text-emerald-200'
                  : 'rpg-btn-stone text-[#F6E2B3]'
              }`}
            >
              {savedFlash ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <PixelFloppyIcon className="w-4 h-4" />
              )}
              <span>{savedFlash ? 'Saved' : 'Save'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit Player Menu"
            title="Close Menu"
            className="w-11 h-11 rounded-full rpg-close-circle flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Circular Orbital Hub Stage */}
      <div className="flex-1 flex items-center justify-center py-2 sm:py-3">
        <div
          className="relative flex items-center justify-center pointer-events-auto select-none shrink-0 overflow-visible"
          style={{
            width: stageWidth,
            height: stageHeight,
          }}
        >
        {/* Subtle Decorative Chiseled Orbit Ring */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full border border-[#D4A24C]/25 shadow-[inset_0_0_40px_rgba(212,162,76,0.06),0_0_48px_rgba(0,0,0,0.45)]"
          style={{
            width: orbitRadiusX * 2,
            height: orbitRadiusY * 2,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full border border-dashed border-[#94A3B8]/18"
          style={{
            width: orbitRadiusX * 2 - 22,
            height: orbitRadiusY * 2 - 22,
          }}
        />

        {/* CENTRAL 3x SCALED STATUS HUB */}
        <div className="relative z-20 flex flex-col items-center">
          <button
            type="button"
            onClick={() => onSelectTab('status')}
            aria-label="Open Hero Status"
            style={{
              width: centerHubDiameter,
              height: centerHubDiameter,
              background:
                'radial-gradient(circle at 36% 24%, #4B3D30 0%, #241D18 64%, #110E0C 100%)',
            }}
            className="group rounded-full border-[3px] border-[#D4A24C] hover:border-[#FEF08A] ring-2 ring-[#090708] shadow-[0_0_42px_rgba(212,162,76,0.28),0_18px_38px_rgba(0,0,0,0.92),inset_0_2px_4px_rgba(255,255,255,0.22)] flex items-center justify-center transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer focus:outline-none"
          >
            <PixelSprite
              sprite={activeHeroSprite}
              size={centerSpriteSize}
              crownAccessory={hero.equippedCrownAccessory}
              showAura={false}
            />
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('status')}
            className="mt-1.5 flex flex-col items-center cursor-pointer focus:outline-none group"
          >
            <span className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] tracking-wide group-hover:text-[#FEF08A] drop-shadow-[0_2px_4px_rgba(0,0,0,0.98)] whitespace-nowrap">
              Status
            </span>
            <span className="rpg-chip-bronze px-2 py-[1px] mt-0.5 text-[10.5px] font-mono tabular-nums text-[#F6E2B3] whitespace-nowrap">
              Lv.{hero.level} · Tier {hero.tier}
            </span>
          </button>
        </div>

        {/* ORBITAL SUB-MENU NODES CENTERED EXACTLY ON THE ORBIT RING */}
        {ORBITAL_NODES.map((node) => {
          const rad = (node.angleDeg * Math.PI) / 180;
          const x = Math.round(Math.cos(rad) * orbitRadiusX);
          const y = Math.round(Math.sin(rad) * orbitRadiusY);
          const placeLabelAbove = node.angleDeg < -45 || node.angleDeg > 225;

          return (
            <button
              key={node.id}
              type="button"
              onClick={() => {
                if (node.isSettings) {
                  onClose();
                  onOpenOptions?.();
                  return;
                }
                if (node.tab) {
                  onSelectTab(node.tab);
                }
              }}
              style={{
                left: `calc(50% + ${x}px)`,
                top: `calc(50% + ${y}px)`,
                transform: 'translate(-50%, -50%)',
              }}
              className="group absolute z-10 w-[50px] h-[50px] sm:w-[70px] sm:h-[70px] flex items-center justify-center cursor-pointer focus:outline-none"
            >
              <div
                style={{
                  background:
                    'radial-gradient(circle at 34% 26%, #4A4039 0%, #26201C 68%, #151210 100%)',
                }}
                className="w-full h-full p-1.5 sm:p-2 rounded-full border-2 border-[#C4B5A3]/90 ring-2 ring-[#090708] shadow-[0_10px_24px_rgba(0,0,0,0.88),inset_0_1px_2px_rgba(255,255,255,0.22)] flex items-center justify-center transition-transform duration-150 group-hover:scale-110 group-hover:border-[#F6E2B3] group-active:scale-95"
              >
                {renderOrbitalMenuIcon(node.iconKind)}
              </div>

              <span
                className={`absolute left-1/2 -translate-x-1/2 ${
                  placeLabelAbove ? 'bottom-full mb-1.5 sm:mb-2' : 'top-full mt-1.5 sm:mt-2'
                } rpg-chip-stone px-1.5 sm:px-2 py-[2px] text-[10px] sm:text-xs font-semibold text-[#F5F5F4] tracking-tight whitespace-nowrap group-hover:text-[#F6E2B3] transition-colors shadow-[0_4px_12px_rgba(0,0,0,0.85)]`}
              >
                {node.label}
              </span>
            </button>
          );
        })}
        </div>
      </div>

      {/* Bottom Tier 10+ Endgame Shortcuts (Only shown when Hero reaches Tier 10) */}
      {isTier10Endgame && (
          <div className="w-full max-w-4xl mx-auto flex flex-wrap items-center justify-center gap-2 shrink-0 pointer-events-auto pb-1">
            <button
              type="button"
              onClick={() => onSelectTab('astral_web')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] rpg-btn-stone outline-fuchsia-400/75 hover:outline-fuchsia-300 text-xs font-mono font-bold text-fuchsia-200 cursor-pointer"
            >
              <PixelStygianRiftIcon className="w-4 h-4" />
              <span>Astral Web ({(hero.astralConstellation?.unlockedNodeIds ?? ['core_origin']).length} Nodes)</span>
            </button>
            {onOpenDeathsLedger && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDeathsLedger();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] rpg-btn-stone outline-slate-400/65 hover:outline-amber-300/75 text-xs font-mono font-bold text-slate-200 cursor-pointer"
              >
                <PixelBossSkullIcon className="w-4 h-4" />
                <span>Death&apos;s Ledger ({forgeEndgame?.reapedSouls ?? 0})</span>
              </button>
            )}
            {hasLiveRift && onOpenStygianRift && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenStygianRift();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] rpg-btn-stone outline-fuchsia-400/80 text-xs font-mono font-bold text-fuchsia-200 cursor-pointer animate-pulse motion-reduce:animate-none"
              >
                <PixelStygianRiftIcon className="w-4 h-4" />
                <span>Stygian Soul-Rift</span>
              </button>
            )}
          </div>
        )}
    </div>
  );
}
