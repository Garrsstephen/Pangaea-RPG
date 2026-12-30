import { useEffect } from 'react';
import { X } from '@/src/components/LucideIcons';
import { ArchetypeId, getClassManaPotionConfig } from '../data/classData';
import { ClassAscensionId, LootItemInstance, SpellCraftPartId } from '../types/game';
import {
  ConsumableDrops,
  formatClassRestriction,
  getEquipmentTooltipText,
  getLootRarityDisplay,
  getWeaponSubtypeLabel,
  resolveLootInstanceTemplate,
} from '../data/lootData';
import { SPELL_CRAFT_PART_BY_ID } from '../data/spellCraftingData';
import { BiomeId, BIOMES } from '../data/worldData';
import { PixelSprite } from './PixelSprite';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import {
  PixelEncyclopaediaIcon,
  PixelGoldCoinIcon,
  PixelLootChestIcon,
  PixelSoulFlameIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

export interface ChestRewardPayload {
  chestId: string;
  label: string;
  biomeId: BiomeId;
  zoneTier: number;
  gold: number;
  souls: number;
  consumables: ConsumableDrops;
  gearDrops: LootItemInstance[];
  autoSalvagedGold?: number;
  autoSalvagedCount?: number;
}

interface ChestRewardModalProps {
  reward: ChestRewardPayload;
  heroArchetype?: ArchetypeId;
  heroAscensionId?: ClassAscensionId | null;
  onClose: () => void;
  onInspectEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

function formatItemStatsSummary(drop: LootItemInstance): string {
  const tpl = resolveLootInstanceTemplate(drop);
  if (!tpl) return '';
  const s = tpl.baseStats;
  const parts: string[] = [];
  if (s.atk) parts.push(`+${s.atk} ATK`);
  if (s.mag) parts.push(`+${s.mag} MAG`);
  if (s.def) parts.push(`+${s.def} DEF`);
  if (s.resBonus) parts.push(`+${s.resBonus} RES`);
  if (s.hpBonus) parts.push(`+${s.hpBonus} HP`);
  if (s.wardBonus) parts.push(`+${s.wardBonus} Ward`);
  if (s.crit) parts.push(`+${s.crit}% CRIT`);
  if (s.spd) parts.push(`+${s.spd} SPD`);
  if (s.viewDistanceBonusPct) parts.push(`+${s.viewDistanceBonusPct}% View`);
  return parts.join(' · ');
}

export function ChestRewardModal({
  reward,
  heroArchetype = 'mage',
  heroAscensionId,
  onClose,
  onInspectEncyclopaedia,
}: ChestRewardModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const biomeName = BIOMES[reward.biomeId]?.name ?? reward.biomeId;
  const manaCfg = getClassManaPotionConfig(heroArchetype);
  const {
    healthPotions = 0,
    manaPotions = 0,
    energyPotions = 0,
    cleansingPotions = 0,
    torches = 0,
    viewDistancePotions = 0,
    bossRunes = 0,
    raidRunes = 0,
    spellCraftParts,
  } = reward.consumables;
  const totalManaDrops = manaPotions + energyPotions;
  const spellPartEntries = Object.entries(spellCraftParts ?? {}).filter(
    ([, qty]) => typeof qty === 'number' && qty > 0
  ) as Array<[SpellCraftPartId, number]>;
  const totalSpellParts = spellPartEntries.reduce((sum, [, q]) => sum + q, 0);

  const totalConsumables =
    healthPotions +
    totalManaDrops +
    cleansingPotions +
    torches +
    viewDistancePotions +
    bossRunes +
    raidRunes +
    totalSpellParts;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fadeIn select-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="chest-reward-heading"
    >
      <div
        className="rpg-frame-bronze rounded-xl w-full max-w-lg overflow-hidden p-5 sm:p-6 space-y-5 relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="rpg-close-circle w-11 h-11 absolute top-4 right-4 flex items-center justify-center cursor-pointer"
          aria-label="Close treasure chest summary"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Header with 64-bit Treasure Chest Sprite */}
        <div className="flex items-center gap-4 pr-12">
          <div className="w-16 h-16 rounded-xl rpg-panel-recessed flex items-center justify-center shrink-0">
            <PixelSprite sprite="item_treasure_chest" size={48} showAura showSparkles />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#D4A24C]">
              Treasure Cache Opened
            </p>
            <h2
              id="chest-reward-heading"
              className="text-xl sm:text-2xl font-display font-bold text-[#F3ECE0] leading-tight break-words"
            >
              {reward.label}
            </h2>
            <p className="text-xs font-mono text-[#9AA4B2] mt-0.5">
              {biomeName} · Tier {reward.zoneTier} Spoils
            </p>
          </div>
        </div>

        {/* Currency Gains */}
        <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
          <div className="rpg-panel-recessed rounded-lg p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#241B0D] border border-[#D4A24C]/40 flex items-center justify-center shrink-0">
              <PixelGoldCoinIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#9AA4B2]">Gold Coins</p>
              <p className="text-base sm:text-lg font-bold text-[#FDE68A]">
                +{reward.gold.toLocaleString()}g
              </p>
            </div>
          </div>

          <div className="rpg-panel-recessed rounded-lg p-3.5 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#1A1328] border border-[#A855F7]/35 flex items-center justify-center shrink-0">
              <PixelSoulFlameIcon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#9AA4B2]">Souls Found</p>
              <p className="text-base sm:text-lg font-bold text-[#E9D5FF]">
                +{reward.souls.toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* Consumables & Runes Section */}
        {totalConsumables > 0 && (
          <div className="space-y-2.5">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#C8D0DC] flex items-center gap-2">
              <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" />
              <span>Provisions &amp; Runes ({totalConsumables})</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono tabular-nums text-xs">
              {healthPotions > 0 && (
                <div className="rpg-panel-recessed rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-[#E2E8F0]">
                  <span className="flex items-center gap-2 min-w-0">
                    <PixelSprite sprite="item_health_potion" size={18} />
                    <span className="leading-tight break-words">Health Draught</span>
                  </span>
                  <span className="font-bold text-emerald-300 shrink-0">+{healthPotions}</span>
                </div>
              )}
              {totalManaDrops > 0 && (
                <div className="rpg-panel-recessed rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-[#E2E8F0]">
                  <span className="flex items-center gap-2 min-w-0">
                    <PixelSprite sprite="item_mana_potion" size={18} />
                    <span className="leading-tight break-words">{manaCfg.shortName}</span>
                  </span>
                  <span className="font-bold text-sky-300 shrink-0">+{totalManaDrops}</span>
                </div>
              )}
              {cleansingPotions > 0 && (
                <div className="rpg-panel-recessed rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-[#E2E8F0]">
                  <span className="flex items-center gap-2 min-w-0">
                    <PixelSprite sprite="item_cleansing_potion" size={18} />
                    <span className="leading-tight break-words">Cleansing Potion</span>
                  </span>
                  <span className="font-bold text-teal-300 shrink-0">+{cleansingPotions}</span>
                </div>
              )}
              {torches > 0 && (
                <div className="rpg-panel-recessed rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-[#E2E8F0]">
                  <span className="flex items-center gap-2 min-w-0">
                    <PixelSprite sprite="item_torch" size={18} />
                    <span className="leading-tight break-words">Torch (+3% View)</span>
                  </span>
                  <span className="font-bold text-orange-300 shrink-0">+{torches}</span>
                </div>
              )}
              {viewDistancePotions > 0 && (
                <div className="rpg-panel-recessed rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-[#E2E8F0]">
                  <span className="flex items-center gap-2 min-w-0">
                    <PixelSprite sprite="item_view_potion" size={18} />
                    <span className="leading-tight break-words">View Distance Potion</span>
                  </span>
                  <span className="font-bold text-cyan-300 shrink-0">+{viewDistancePotions}</span>
                </div>
              )}
              {bossRunes > 0 && (
                <div className="rpg-panel-recessed rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-[#E2E8F0]">
                  <span className="flex items-center gap-2 min-w-0">
                    <PixelSprite sprite="item_boss_rune" size={18} />
                    <span className="leading-tight break-words">Boss Rune</span>
                  </span>
                  <span className="font-bold text-rose-300 shrink-0">+{bossRunes}</span>
                </div>
              )}
              {raidRunes > 0 && (
                <div className="rpg-panel-recessed rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-[#E2E8F0]">
                  <span className="flex items-center gap-2 min-w-0">
                    <PixelSprite sprite="item_raid_rune" size={18} />
                    <span className="leading-tight break-words">Raid Rune</span>
                  </span>
                  <span className="font-bold text-[#F6E2B3] shrink-0">+{raidRunes}</span>
                </div>
              )}
              {spellPartEntries.map(([partId, qty]) => {
                const part = SPELL_CRAFT_PART_BY_ID[partId];
                return (
                  <div
                    key={partId}
                    style={
                      part
                        ? { borderColor: `${part.accentHex}70` }
                        : undefined
                    }
                    className="rpg-panel-recessed rounded-lg px-3 py-2 border flex items-center justify-between gap-2 text-[#F8FAFC]"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: part?.accentHex ?? '#FDE047' }}
                      />
                      <span className="leading-tight break-words">{part?.name ?? partId}</span>
                    </span>
                    <span className="font-bold text-[#FDE68A] shrink-0">+{qty}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Equipment & Relics Section */}
        <div className="space-y-2.5">
          <h3 className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#C8D0DC] flex items-center gap-2">
            <PixelLootChestIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Equipment Discovered ({reward.gearDrops.length})</span>
          </h3>

          {(reward.autoSalvagedCount ?? 0) > 0 && (
            <div className="px-3 py-2 rounded-lg border border-amber-500/40 bg-[#1B160C] flex items-center justify-between gap-2 text-xs font-mono text-amber-200 tabular-nums">
              <span>
                Auto-Salvaged {reward.autoSalvagedCount} lower-rarity{' '}
                {reward.autoSalvagedCount === 1 ? 'item' : 'items'}
              </span>
              <span className="font-bold text-[#FDE68A]">
                +{(reward.autoSalvagedGold ?? 0).toLocaleString()}g
              </span>
            </div>
          )}

          {reward.gearDrops.length === 0 ? (
            <div className="rpg-panel-recessed rounded-lg p-3.5 text-center text-xs text-[#9AA4B2]">
              {(reward.autoSalvagedCount ?? 0) > 0
                ? 'Discovered chest gear was auto-salvaged into Gold per your Options threshold.'
                : 'No equipment sealed inside this chest — currencies and provisions added to your pack.'}
            </div>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {reward.gearDrops.map((drop) => {
                const tpl = resolveLootInstanceTemplate(drop);
                if (!tpl) return null;
                const style = getLootRarityDisplay(tpl);
                const statsSummary = formatItemStatsSummary(drop);
                return (
                  <div
                    key={drop.instanceId}
                    title={getEquipmentTooltipText(tpl)}
                    className={`p-3 rounded-lg border ${
                      style.isUltraMythic
                        ? 'ultra-mythic-card border-[#E5988E]/80'
                        : tpl.isRaidGear
                        ? `border-[#D4A24C]/75 ${style.bgClass}`
                        : `${style.borderClass} ${style.bgClass}`
                    } flex items-center gap-3`}
                  >
                    <div
                      className={`w-11 h-11 rounded-lg border ${style.borderClass} bg-[#0B0E14] flex items-center justify-center shrink-0`}
                    >
                      <PixelSprite sprite={tpl.icon} size={34} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className={`text-sm font-bold leading-snug break-words ${style.textClass}`}>
                          {tpl.name}
                        </p>
                        <span className={`text-[11px] font-mono font-semibold shrink-0 ${style.textClass}`}>
                          {style.label}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#A3ACB9] mt-0.5">
                        {tpl.slot === 'Weapon' || tpl.slot === 'Off-Hand' ? getWeaponSubtypeLabel(tpl) : tpl.slot} · {formatClassRestriction(tpl)}
                        {tpl.isRaidGear ? ' · Raid Gear' : ''}
                      </p>
                      {statsSummary && (
                        <p className="text-[11px] font-mono tabular-nums text-[#F3ECE0] mt-1">
                          {statsSummary}
                        </p>
                      )}
                      {tpl.ascensionSynergy && (
                        <div
                          className={`mt-1.5 px-2 py-1 rounded border text-[10px] font-mono ${
                            heroAscensionId === tpl.ascensionSynergy.ascensionId
                              ? 'bg-emerald-950/50 border-emerald-400/55 text-emerald-200'
                              : 'bg-[#E5988E]/10 border-[#E5988E]/40 text-[#F4C2BA]'
                          }`}
                        >
                          <span className="font-bold">
                            {heroAscensionId === tpl.ascensionSynergy.ascensionId
                              ? `Path Resonance Active · ${tpl.ascensionSynergy.ascensionName}`
                              : `Path Resonance: ${tpl.ascensionSynergy.ascensionName}`}
                          </span>{' '}
                          <span className="text-[#DDE3EE]">— {tpl.ascensionSynergy.description}</span>
                        </div>
                      )}
                    </div>
                    {onInspectEncyclopaedia && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEncyclopaedia({
                            tab: 'weapons',
                            templateId: tpl.templateId,
                          })
                        }
                        title="View gear entry in Encyclopaedia"
                        aria-label={`View ${tpl.name} in Encyclopaedia`}
                        className="w-8 h-8 rounded-lg bg-[#0D1017] hover:bg-[#1B2232] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                      >
                        <PixelEncyclopaediaIcon className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Confirm CTA */}
        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[46px] py-3 rounded-lg rpg-btn-sage font-bold text-sm tracking-wide transition-transform active:scale-95 cursor-pointer"
        >
          Collect Spoils
        </button>
      </div>
    </div>
  );
}
