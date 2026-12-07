import { useRef } from 'react';
import { Direction4 } from '../../data/artSpecData';
import { ARCHETYPE_TREES, getAvailableTierAdvancement } from '../../data/classData';
import type { LocalForgeEndgameSave } from '../../data/forgeEndgameData';
import { getHeroMaxResource } from '../../data/lootData';
import { getXpProgressPct } from '../../data/worldData';
import { HeroBuildState } from '../../types/game';
import { PixelSprite } from '../PixelSprite';
import {
  PixelBackpackIcon,
  PixelHeartVitalIcon,
  PixelResourceOrbIcon,
  PixelTierUpArrowIcon,
} from '../PixelUiIcons';
import { SpriteManager } from '../../utils/SpriteManager';
import { SpriteKey } from '../../utils/pixelSprites';
import { useResolvedUiLayout } from '../../utils/uiLayoutSettings';
import type { PlayerMenuTab } from '../PlayerScreenModal';

interface PlayerDockProps {
  hero: HeroBuildState;
  heroDir: Direction4;
  forgeEndgame?: LocalForgeEndgameSave | null;
  onOpenPlayerTab: (tab: PlayerMenuTab) => void;
  onHoldItemsRefill: () => void;
}

export function PlayerDock({
  hero,
  forgeEndgame,
  onOpenPlayerTab,
  onHoldItemsRefill,
}: PlayerDockProps) {
  const holdTimerRef = useRef<number | null>(null);
  const uiLayout = useResolvedUiLayout();
  const compact = uiLayout.compactHud || uiLayout.isMobile;

  const heroVisual = SpriteManager.resolveVisualKey(hero) as SpriteKey;

  const handleMouseDown = () => {
    holdTimerRef.current = window.setTimeout(() => {
      onHoldItemsRefill();
    }, 600); // Hold for 600ms to refill health & resource using potions
  };

  const handleMouseUp = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const tree = ARCHETYPE_TREES[hero.archetype];
  const hpPct = Math.max(0, Math.min(100, (hero.hp / Math.max(1, hero.maxHp)) * 100));
  const maxResource = getHeroMaxResource(hero, forgeEndgame);
  const currentResource =
    hero.archetype === 'blood_mage'
      ? hero.hp
      : Math.max(0, Math.min(maxResource, hero.resource ?? maxResource));
  const resourcePct =
    hero.archetype === 'blood_mage'
      ? hpPct
      : Math.max(0, Math.min(100, (currentResource / Math.max(1, maxResource)) * 100));
  const xpPct = getXpProgressPct(hero.level, hero.xp);
  const availableTierAdvancement = getAvailableTierAdvancement(hero);
  const isLowHp = hpPct < 25;
  const isLowResource = resourcePct < 25;
  const barWidthCls = compact
    ? 'max-w-[104px] p-1 space-y-1'
    : uiLayout.isTablet
      ? 'max-w-[144px] p-1.5 space-y-1'
      : 'max-w-[172px] p-1.5 sm:p-2 space-y-1 sm:space-y-1.5';

  return (
    <div
      className={`w-full max-w-full flex items-end justify-center pointer-events-auto pb-1 min-w-0 ${
        compact ? 'gap-1 px-0.5' : 'gap-1.5 sm:gap-3 px-0.5 sm:px-2'
      }`}
    >
      {/* HEALTH BAR TO THE LEFT OF THE PLAYER BUTTON */}
      <div
        aria-label={`Health ${hero.hp} of ${hero.maxHp}`}
        className={`flex-1 min-w-0 rpg-frame-stone rounded-[6px] ${barWidthCls}`}
      >
        <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-mono text-[#F3F4F6] min-w-0">
          <PixelHeartVitalIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span className="tabular-nums font-bold text-rose-200 leading-tight text-right break-all sm:break-normal drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
            {hero.hp}/{hero.maxHp}
          </span>
        </div>
        <div
          className={`h-2.5 sm:h-3 rpg-gauge-track rounded-[3px] overflow-hidden ${
            isLowHp ? 'hud-low-hp-track' : ''
          }`}
        >
          <div
            className={`relative h-full bg-gradient-to-b from-rose-400 via-red-600 to-red-900 transition-all duration-200 ${
              isLowHp ? 'hud-low-vital-fill' : ''
            }`}
            style={{ width: `${hpPct}%` }}
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-white/35" />
          </div>
        </div>
      </div>

      {/* CENTER BOTTOM: CHISELED HERO MEDALLION WITH XP BAR & ITEM BAG BUTTON ABOVE */}
      <div className="flex flex-col items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onOpenPlayerTab('item_bag')}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleMouseDown}
          onTouchEnd={handleMouseUp}
          title="Item Bag (Consumables) — Hold down to refill using potions!"
          aria-label="Open Item Bag or Hold to Refill"
          className="px-2 sm:px-2.5 py-0.5 rounded-[4px] rpg-btn-stone text-[9.5px] sm:text-[10px] font-mono font-bold text-[#F6E2B3] flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer select-none tabular-nums"
        >
          <PixelBackpackIcon className="w-3.5 h-3.5 shrink-0" />
          <span>Items ({hero.potions})</span>
        </button>

        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => onOpenPlayerTab('menu')}
            aria-label="Open Navigation Hub"
            title="Open Character & Arsenal Menu"
            className={`group relative rounded-[8px] rpg-frame-bronze hover:outline-[#FEF08A] flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer shrink-0 overflow-hidden ${
              compact
                ? 'w-[52px] h-[52px]'
                : uiLayout.isTablet
                  ? 'w-[62px] h-[62px]'
                  : 'w-[58px] h-[58px] sm:w-[70px] sm:h-[70px]'
            }`}
          >
            <div className="absolute inset-[3px] rounded-[4px] bg-[radial-gradient(circle_at_50%_38%,#342B2D_0%,#191416_70%,#0D0A0B_100%)] border border-[#090708] pointer-events-none" />
            <PixelSprite
              sprite={heroVisual}
              size={compact ? 38 : 44}
              crownAccessory={hero.equippedCrownAccessory}
              className={compact ? 'w-9 h-9 z-10' : 'w-11 h-11 sm:w-12 sm:h-12 z-10'}
            />
            {/* Crisp bottom pixel XP progress strip inside the portrait bevel */}
            <div className="absolute inset-x-[4px] bottom-[4px] h-[4px] bg-[#090708] border border-[#3B3235] z-20 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#D4A24C] via-[#FDE047] to-[#FEF9C3] transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </button>

          {availableTierAdvancement && (
            <button
              type="button"
              onClick={() => onOpenPlayerTab('loadout')}
              aria-label={`Tier ${availableTierAdvancement.tier} Advancement Available`}
              title={`Tier ${availableTierAdvancement.tier} Advancement Available (${availableTierAdvancement.name} · Lv.${availableTierAdvancement.levelReq}+ reached) — Click to open Classes`}
              className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 sm:w-6 sm:h-6 rounded-[4px] rpg-chip-bronze border-[#FDE047] shadow-[0_0_10px_rgba(253,224,71,0.65)] flex items-center justify-center text-[#FDE047] hover:scale-110 active:scale-95 transition-transform cursor-pointer"
            >
              <PixelTierUpArrowIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </button>
          )}
        </div>

        <span className="rpg-chip-bronze px-2 py-[1px] text-[10px] font-mono font-bold text-[#F6E2B3] tabular-nums leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          Lv.{hero.level}
        </span>
      </div>

      {/* RESOURCE BAR TO THE RIGHT OF THE PLAYER BUTTON */}
      <div
        aria-label={
          hero.archetype === 'blood_mage'
            ? `${tree.resourceName} ${hero.hp} of ${hero.maxHp}`
            : `${tree.resourceName} ${currentResource} of ${maxResource}`
        }
        className={`flex-1 min-w-0 rpg-frame-stone rounded-[6px] ${barWidthCls}`}
      >
        <div className="flex items-center justify-between gap-1 text-[9px] sm:text-[10px] font-mono text-[#F3F4F6] min-w-0">
          <PixelResourceOrbIcon
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
            colorHex={tree.accentHex}
          />
          <span
            className="tabular-nums font-bold leading-tight text-right break-all sm:break-normal drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]"
            style={{ color: tree.accentHex }}
          >
            {hero.archetype === 'blood_mage' ? `HP-CAST` : `${currentResource}/${maxResource}`}
          </span>
        </div>
        <div
          className={`h-2.5 sm:h-3 rpg-gauge-track rounded-[3px] overflow-hidden ${
            isLowResource ? 'hud-low-resource-track' : ''
          }`}
        >
          <div
            className={`relative h-full transition-all duration-200 ${
              isLowResource ? 'hud-low-vital-fill' : ''
            }`}
            style={{ width: `${resourcePct}%`, backgroundColor: tree.accentHex }}
          >
            <div className="absolute inset-x-0 top-0 h-[2px] bg-white/35" />
          </div>
        </div>
      </div>
    </div>
  );
}
