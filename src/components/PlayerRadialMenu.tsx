import { useEffect, useState } from 'react';
import { Check, X } from 'lucide-react';
import type { LocalForgeEndgameSave, StygianRiftState } from '../data/forgeEndgameData';
import { WORLD_EVENT_CURRENCY_NAME } from '../data/worldEventData';
import { HeroBuildState } from '../types/game';
import { SpriteManager } from '../utils/SpriteManager';
import { SpriteKey } from '../utils/pixelSprites';
import { PixelSprite } from './PixelSprite';
import {
  PixelAetherMarkIcon,
  PixelAstralSpireIcon,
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
  PixelPaleBastionIcon,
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
  onOpenShatteredGauntlet?: () => void;
  onOpenDeathsLedger?: () => void;
  onOpenPaleBastion?: () => void;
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
  { id: 'inventory', tab: 'item_bag', label: 'Inventory', iconKind: 'inventory', angleDeg: -57 },
  { id: 'skills', tab: 'skills', label: 'Skills', iconKind: 'skills', angleDeg: -25 },
  { id: 'pets', tab: 'pets', label: 'Pets', iconKind: 'pets', angleDeg: 8 },
  { id: 'deck_builder', tab: 'deck_builder', label: 'Deck Builder', iconKind: 'deck_builder', angleDeg: 41 },
  { id: 'wardrobe', tab: 'appearance', label: 'Wardrobe', iconKind: 'wardrobe', angleDeg: 74 },
  { id: 'settings', label: 'Settings', isSettings: true, iconKind: 'settings', angleDeg: 106 },
  { id: 'atlas', tab: 'atlas', label: 'World Atlas', iconKind: 'atlas', angleDeg: 139 },
  { id: 'class', tab: 'loadout', label: 'Classes', iconKind: 'lineages', angleDeg: 172 },
  { id: 'bounties', tab: 'bounties', label: 'Achievements', iconKind: 'achievements', angleDeg: 205 },
  { id: 'encyclopaedia', tab: 'encyclopaedia', label: 'Encyclopaedia', iconKind: 'encyclopaedia', angleDeg: 237 },
];

function renderOrbitalMenuIcon(kind: OrbitalIconKind) {
  const iconCls = 'w-7 h-7 sm:w-9 sm:h-9';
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
  onOpenShatteredGauntlet,
  onOpenDeathsLedger,
  onOpenPaleBastion,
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

  // Orbital geometry clamped cleanly inside both viewport width & height (including short landscape screens)
  const isCompactViewport = viewport.w < 640 || viewport.h < 620;
  const orbitRadiusX = isCompactViewport
    ? Math.max(102, Math.min(132, Math.floor((viewport.w - 112) / 2)))
    : Math.min(196, Math.floor((viewport.w - 140) / 2));
  const orbitRadiusY = isCompactViewport
    ? Math.max(108, Math.min(148, Math.floor((viewport.h - 156) / 2)))
    : Math.min(196, Math.floor((viewport.h - 164) / 2));
  const stageWidth = Math.min(viewport.w - 8, orbitRadiusX * 2 + (isCompactViewport ? 92 : 120));
  const stageHeight = orbitRadiusY * 2 + (isCompactViewport ? 96 : 116);
  const orbitalSpriteSize = isCompactViewport ? 28 : 38;
  // Central Status Icon rendered ~3x larger than orbital navigation sprites
  const centerSpriteSize = isCompactViewport ? 76 : orbitalSpriteSize * 3;
  const soulsTotal = hero.souls ?? 150;
  const isTier10Endgame = hero.tier >= 10;
  const hasLiveRift = Boolean(
    isTier10Endgame && activeStygianRift && !activeStygianRift.completed
  );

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
      <div className="flex-1 flex items-center justify-center py-3 sm:py-4">
        <div
          className="relative flex items-center justify-center pointer-events-auto select-none shrink-0"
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
              background:
                'radial-gradient(circle at 36% 24%, #4B3D30 0%, #241D18 64%, #110E0C 100%)',
            }}
            className={`group rounded-full border-[3px] border-[#D4A24C] hover:border-[#FEF08A] ring-2 ring-[#090708] shadow-[0_0_42px_rgba(212,162,76,0.28),0_18px_38px_rgba(0,0,0,0.92),inset_0_2px_4px_rgba(255,255,255,0.22)] flex items-center justify-center transition-transform duration-150 hover:scale-105 active:scale-95 cursor-pointer focus:outline-none ${
              isCompactViewport ? 'w-[104px] h-[104px]' : 'w-[164px] h-[164px]'
            }`}
          >
            <PixelSprite
              sprite={activeHeroSprite}
              size={centerSpriteSize}
              crownAccessory={hero.equippedCrownAccessory}
              showAura={true}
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

        {/* ORBITAL SUB-MENU NODES AROUND THE CENTRAL 3x STATUS HUB */}
        {ORBITAL_NODES.map((node) => {
          const rad = (node.angleDeg * Math.PI) / 180;
          const x = Math.round(Math.cos(rad) * orbitRadiusX);
          const y = Math.round(Math.sin(rad) * orbitRadiusY);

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
              className="group absolute z-10 min-w-[44px] min-h-[44px] flex flex-col items-center text-center cursor-pointer focus:outline-none"
            >
              <div
                style={{
                  background:
                    'radial-gradient(circle at 34% 26%, #4A4039 0%, #26201C 68%, #151210 100%)',
                }}
                className="w-[52px] h-[52px] sm:w-[68px] sm:h-[68px] rounded-full border-2 border-[#C4B5A3]/90 ring-2 ring-[#090708] shadow-[0_10px_24px_rgba(0,0,0,0.88),inset_0_1px_2px_rgba(255,255,255,0.22)] flex items-center justify-center transition-transform duration-150 group-hover:scale-110 group-hover:border-[#F6E2B3] group-active:scale-95"
              >
                {renderOrbitalMenuIcon(node.iconKind)}
              </div>

              <span className="-mt-1 rpg-chip-stone px-1.5 py-[1px] text-[10.5px] sm:text-xs font-semibold text-[#F5F5F4] tracking-tight whitespace-nowrap group-hover:text-[#F6E2B3] transition-colors">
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
            {onOpenShatteredGauntlet && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShatteredGauntlet();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] rpg-btn-stone outline-purple-400/65 hover:outline-purple-300 text-xs font-mono font-bold text-[#E9D5FF] cursor-pointer"
              >
                <PixelAstralSpireIcon className="w-4 h-4" />
                <span>
                  {hero.gauntletActiveRun?.active
                    ? `Shattered Gauntlet · F${hero.gauntletActiveRun.floor}`
                    : 'Astral Spire'}
                </span>
              </button>
            )}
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
            {onOpenPaleBastion && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenPaleBastion();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] rpg-btn-stone outline-cyan-400/60 hover:outline-cyan-300 text-xs font-mono font-bold text-cyan-200 cursor-pointer"
              >
                <PixelPaleBastionIcon className="w-4 h-4" />
                <span>Pale Bastion</span>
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
