import { Check } from '@/src/components/LucideIcons';
import {
  HeroBuildState,
  LootItemInstance,
  PetDefinition,
  RaidIntensity,
  RiftMutatorId,
  SpellCraftPartId,
} from '../types/game';
import { getClassManaPotionConfig } from '../data/classData';
import { ENEMY_BESTIARY, EnemyTemplate } from '../data/combatData';
import {
  ConsumableDrops,
  RARITY_CONFIG,
  formatClassRestriction,
  getEquipmentTooltipText,
  getLootRarityDisplay,
  getWeaponSubtypeLabel,
  resolveItemRollPct,
  resolveLootInstanceTemplate,
} from '../data/lootData';
import {
  LocalForgeEndgameSave,
  SALVAGE_MATERIALS,
  type SalvageMaterialId,
  getTemplateRegionalSet,
} from '../data/forgeEndgameData';
import {
  RIFT_MUTATORS_BY_ID,
  getUltraMythicAwakeningRank,
} from '../data/endgameMasteryData';
import { PET_TYPE_META } from '../data/petData';
import { RAID_INTENSITY_CONFIG } from '../data/raidData';
import { getDungeonThemeMeta } from '../data/dungeonData';
import { applyXpGain } from '../data/worldData';
import {
  ARCANE_VELLUM_NAME,
  SPELL_CRAFT_PART_BY_ID,
  computeVictoryVellumReward,
} from '../data/spellCraftingData';
import { getEffectiveAscensionId } from '../data/ascensionData';
import { formatNumber } from '../utils/formatNumber';
import { ImmortalSpriteSvg } from './ImmortalSpriteSvg';
import { PixelSprite } from './PixelSprite';
import type { ImmortalId } from '../data/realmImmortalData';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import {
  PixelAetherMarkIcon,
  PixelEncyclopaediaIcon,
  PixelGoldCoinIcon,
  PixelLevelStarIcon,
  PixelScrollQuillIcon,
  PixelSoulFlameIcon,
  PixelSwordSlashIcon,
  PixelTrophyIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

interface CombatVictoryModalProps {
  hero: HeroBuildState;
  enemyTemplate: EnemyTemplate;
  finalXpReward: number;
  finalGoldReward?: number;
  isPreviouslySlain: boolean;
  isRaid?: boolean;
  raidIntensity?: RaidIntensity;
  isBossRuneSpawn?: boolean;
  dungeonInfo?: {
    dungeonId?: string;
    dungeonName: string;
    themeKind?: string;
    wave: number;
    totalWaves: number;
  };
  gauntletInfo?: {
    floor: number;
    isSanctuaryNext: boolean;
    isPhysicalFloor?: boolean;
    stairsUnlockedNow?: boolean;
  };
  droppedLoot: LootItemInstance[];
  droppedConsumables: ConsumableDrops;
  damageDealt: number;
  synergiesTriggered: number;
  autoSalvagedGold?: number;
  autoSalvagedCount?: number;
  worldEventMarks?: number;
  arcaneVellumGained?: number;
  tamedPet?: PetDefinition | null;
  beelzebubReckoning?: {
    turnsSurvived: number;
    peakEnrage: number;
    isNewRecord?: boolean;
    soulsGained: number;
    reapedSoulsGained: number;
    immortalId?: ImmortalId;
    immortalName?: string;
    realmName?: string;
    sealBroken?: boolean;
    sealJustBroken?: boolean;
    sealThreshold?: number;
    bestDamage?: number;
  };
  forgeEndgame?: LocalForgeEndgameSave;
  activeMutatorIds?: RiftMutatorId[];
  onClaim: () => void;
  onExitSequence?: () => void;
  onInspectEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
}

export function CombatVictoryModal({
  hero,
  enemyTemplate,
  finalXpReward,
  finalGoldReward,
  isPreviouslySlain,
  isRaid,
  raidIntensity,
  isBossRuneSpawn,
  dungeonInfo,
  gauntletInfo,
  droppedLoot,
  droppedConsumables,
  damageDealt,
  synergiesTriggered,
  autoSalvagedGold = 0,
  autoSalvagedCount = 0,
  worldEventMarks = 0,
  arcaneVellumGained,
  tamedPet = null,
  beelzebubReckoning,
  forgeEndgame,
  activeMutatorIds,
  onClaim,
  onExitSequence,
  onInspectEncyclopaedia,
}: CombatVictoryModalProps) {
  const goldGained = finalGoldReward ?? enemyTemplate.goldReward;
  const rawSoulTribute = enemyTemplate.isBoss
    ? Math.min(2400, 120 + enemyTemplate.tier * 180) * 2
    : Math.min(450, Math.max(20, Math.round(finalXpReward * 0.4)));
  const soulTribute = beelzebubReckoning
    ? beelzebubReckoning.soulsGained
    : isBossRuneSpawn
      ? Math.max(1, Math.round(rawSoulTribute * 0.5))
      : rawSoulTribute;
  const vellumAward =
    typeof arcaneVellumGained === 'number'
      ? arcaneVellumGained
      : beelzebubReckoning
        ? 0
        : computeVictoryVellumReward({
            enemyTier: enemyTemplate.tier,
            wasBoss: enemyTemplate.isBoss,
            isRaid,
            isDungeonEncounter: Boolean(dungeonInfo),
            isGauntletEncounter: Boolean(gauntletInfo),
            isBossRuneSpawn,
          });

  // Projected XP and Level check using exponential curve
  const { newLevel: projectedLevel, levelsGained } = applyXpGain(hero.level, hero.xp, finalXpReward);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn select-none">
      <div className="rpg-frame-bronze rounded-xl w-full max-w-2xl max-h-[92dvh] overflow-y-auto space-y-5 sm:space-y-6 p-4 sm:p-8 relative my-auto">
        {/* Decorative Header Glow */}
        <div
          className={`absolute top-0 left-0 right-0 h-1 ${
            beelzebubReckoning
              ? 'bg-gradient-to-r from-[#991B1B] via-[#FB923C] to-[#FDE047]'
              : 'bg-gradient-to-r from-[#D4A24C] via-[#38BDF8] to-[#C084FC]'
          }`}
        />

        {/* Victory / Infernal Reckoning Banner Title */}
        <div className="text-center space-y-2">
          <div
            className={`inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest ${
              beelzebubReckoning ? 'text-orange-300' : 'text-[#D4A24C]'
            }`}
          >
            <PixelTrophyIcon className="w-4 h-4" />
            <span>
              {beelzebubReckoning?.immortalName
                ? `Immortal Reckoning · ${beelzebubReckoning.realmName ?? 'Outer Realm'}`
                : beelzebubReckoning
                ? `Infernal Reckoning · Seventh Pit of Hell${
                    raidIntensity ? ` · ${RAID_INTENSITY_CONFIG[raidIntensity].shortLabel}` : ''
                  }`
                : dungeonInfo
                ? `${dungeonInfo.dungeonName} · Wave ${dungeonInfo.wave}/${dungeonInfo.totalWaves}`
                : isRaid
                ? `Pantheon Raid Vanquished${raidIntensity ? ` · ${RAID_INTENSITY_CONFIG[raidIntensity].shortLabel}` : ''}`
                : isBossRuneSpawn
                ? 'Rune-Summoned Boss Subdued'
                : enemyTemplate.isBoss
                ? 'World Boss Subdued'
                : 'Expedition Victory'}
            </span>
          </div>
          {beelzebubReckoning?.immortalId && (
            <div className="flex justify-center pt-1">
              <div className="w-20 h-20 rounded-xl border border-amber-400/50 bg-[#080B12] flex items-center justify-center overflow-hidden shadow-lg">
                <ImmortalSpriteSvg immortalId={beelzebubReckoning.immortalId} size={74} />
              </div>
            </div>
          )}
          <h2
            className={`text-2xl sm:text-3xl font-display font-extrabold ${
              beelzebubReckoning?.sealJustBroken
                ? 'text-[#34D399]'
                : beelzebubReckoning
                  ? 'text-orange-200'
                  : 'text-[#F6E2B3]'
            }`}
          >
            {beelzebubReckoning?.sealJustBroken
              ? `${beelzebubReckoning.realmName ?? 'Realm'} Seal Shattered!`
              : beelzebubReckoning
              ? beelzebubReckoning.immortalName
                ? 'Spoils Torn from an Immortal'
                : 'Spoils Torn from the Abyss'
              : dungeonInfo && dungeonInfo.wave >= dungeonInfo.totalWaves
              ? getDungeonThemeMeta(dungeonInfo.themeKind, dungeonInfo.dungeonId).archonTitle
              : dungeonInfo
              ? `Wave ${dungeonInfo.wave} Cleared`
              : 'Triumphant Victory'}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm text-[#9AA4B2]">
            {beelzebubReckoning ? (
              <p>
                {beelzebubReckoning.immortalName
                  ? 'Endured the Immortal DPS Trial against '
                  : 'Fell in glorious defiance against '}
                <span className="text-orange-200 font-semibold">{enemyTemplate.name}</span> after{' '}
                <span className="text-[#FDE047] font-semibold">
                  {beelzebubReckoning.turnsSurvived} turn{beelzebubReckoning.turnsSurvived === 1 ? '' : 's'}
                </span>{' '}
                (Peak Enrage ×{beelzebubReckoning.peakEnrage}).
              </p>
            ) : (
              <p>
                Successfully vanquished <span className="text-[#F6E2B3] font-semibold">{enemyTemplate.name}</span> (Lv.{enemyTemplate.level} {enemyTemplate.biome}).
              </p>
            )}
            {onInspectEncyclopaedia && ENEMY_BESTIARY[enemyTemplate.id] && (
              <button
                type="button"
                onClick={() =>
                  onInspectEncyclopaedia({
                    tab: 'bestiary',
                    enemyId: enemyTemplate.id,
                  })
                }
                title={`View ${enemyTemplate.name} in Bestiary`}
                aria-label={`View ${enemyTemplate.name} in Encyclopaedia`}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0D1017] hover:bg-[#1B2232] border border-white/15 text-[11px] font-mono text-[#CBD5E1] hover:text-[#38BDF8] cursor-pointer transition-colors"
              >
                <PixelEncyclopaediaIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Bestiary</span>
              </button>
            )}
          </div>
          {beelzebubReckoning && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {beelzebubReckoning.sealJustBroken && (
                <span className="px-2 py-0.5 rounded border border-emerald-400/75 bg-emerald-950/65 text-[10px] font-mono font-bold text-emerald-200">
                  REALM SEAL BROKEN · PINNACLE PROGRESS +1
                </span>
              )}
              {beelzebubReckoning.isNewRecord && (
                <span className="px-2 py-0.5 rounded border border-amber-400/70 bg-amber-950/60 text-[10px] font-mono font-bold text-[#FDE047]">
                  NEW DAMAGE RECORD
                </span>
              )}
              {typeof beelzebubReckoning.sealThreshold === 'number' ? (
                <span className="text-[11px] font-mono text-purple-200 tabular-nums">
                  Threshold: {formatNumber(damageDealt)} / {formatNumber(beelzebubReckoning.sealThreshold)} DMG
                  {beelzebubReckoning.sealBroken ? ' (Seal Broken)' : ''}
                </span>
              ) : (
                <span className="text-[11px] font-mono text-rose-300">
                  Rewards Scaled by Total Damage Dealt · Whole-Game Loot Pool (0.5× Drop Rates)
                </span>
              )}
            </div>
          )}
          {isBossRuneSpawn && !beelzebubReckoning && (
            <p className="text-[11px] font-mono text-rose-300">
              Boss Rune Encounter · 50% XP, Gold, Souls &amp; Materials · Mythic Drops Excluded
            </p>
          )}
          {activeMutatorIds && activeMutatorIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
              {activeMutatorIds.map((mId) => {
                const m = RIFT_MUTATORS_BY_ID[mId];
                if (!m) return null;
                return (
                  <span
                    key={mId}
                    style={{ borderColor: `${m.accentHex}88`, color: m.accentHex }}
                    className="px-2 py-0.5 rounded border bg-[#0C1018]/90 text-[10px] font-mono font-bold uppercase tracking-wider whitespace-nowrap"
                  >
                    {m.shortLabel}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Grid: XP, Gold, Souls, Arcane Vellum, Aether Marks & Battle Stats */}
        {(() => {
          const currencyCardCount =
            4 + (vellumAward > 0 ? 1 : 0) + (worldEventMarks > 0 ? 1 : 0);
          const gridColsClass =
            currencyCardCount >= 5 ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4';
          return (
            <div className={`grid ${gridColsClass} gap-3 font-mono tabular-nums`}>
              <div className="rpg-panel-recessed rounded-lg p-3.5 text-center space-y-1">
                <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                  <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" /> Total XP
                </p>
                <p className="text-lg font-bold text-[#38BDF8]">
                  +{formatNumber(finalXpReward)}
                </p>
                {isPreviouslySlain && (
                  <p className="text-[9px] text-[#D4A24C]">(+10% Slain Bonus)</p>
                )}
              </div>

              <div className="rpg-panel-recessed rounded-lg p-3.5 text-center space-y-1">
                <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                  <PixelGoldCoinIcon className="w-3.5 h-3.5 shrink-0" /> Gold Earned
                </p>
                <p className="text-lg font-bold text-[#FDE68A]">
                  +{formatNumber(goldGained)}g
                </p>
              </div>

              <div className="rpg-panel-recessed rounded-lg p-3.5 text-center space-y-1">
                <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                  <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" /> Souls Tribute
                </p>
                <p className="text-lg font-bold text-[#E9D5FF]">
                  +{formatNumber(soulTribute)}
                </p>
              </div>

              {vellumAward > 0 && (
                <div className="rpg-panel-recessed rounded-lg p-3.5 text-center space-y-1">
                  <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                    <PixelScrollQuillIcon className="w-3.5 h-3.5 shrink-0" /> {ARCANE_VELLUM_NAME}
                  </p>
                  <p className="text-lg font-bold text-[#7DD3FC]">
                    +{formatNumber(vellumAward)}
                  </p>
                </div>
              )}

              {worldEventMarks > 0 && (
                <div className="rpg-panel-recessed rounded-lg p-3.5 text-center space-y-1">
                  <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                    <PixelAetherMarkIcon className="w-3.5 h-3.5 shrink-0" /> Aether Marks
                  </p>
                  <p className="text-lg font-bold text-[#FBBF24]">
                    +{formatNumber(worldEventMarks)}
                  </p>
                </div>
              )}

              <div className="rpg-panel-recessed rounded-lg p-3.5 text-center space-y-1">
                <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                  <PixelSwordSlashIcon className="w-3.5 h-3.5 shrink-0" /> Damage Dealt
                </p>
                <p className="text-lg font-bold text-red-300">
                  {formatNumber(damageDealt)}
                </p>
              </div>
            </div>
          );
        })()}

        {/* Beelzebub / Immortal Reaped Souls Banner */}
        {beelzebubReckoning && beelzebubReckoning.reapedSoulsGained > 0 && (
          <div className="bg-gradient-to-r from-red-900/45 via-orange-900/30 to-amber-900/35 border-2 border-orange-500/55 rounded-lg p-3.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-orange-300 font-bold">
                {beelzebubReckoning.immortalName ? 'Immortal Soul Harvest' : 'Infernal Soul Harvest'}
              </p>
              <p className="text-xs text-[#E2E8F0]">
                Extracted directly from {beelzebubReckoning.immortalName ?? 'Beelzebub'} during the Damage-Push Trial.
              </p>
            </div>
            <span className="text-base font-mono font-extrabold text-[#FDE047] tabular-nums shrink-0 inline-flex items-center gap-1.5">
              <PixelSoulFlameIcon className="w-4 h-4 shrink-0" />
              <span>+{formatNumber(beelzebubReckoning.reapedSoulsGained)} Reaped Souls</span>
            </span>
          </div>
        )}

        {/* Level Up Notification if applicable */}
        {levelsGained > 0 && (
          <div className="bg-gradient-to-r from-amber-500/20 via-emerald-500/20 to-sky-500/20 border-2 border-amber-500/50 rounded-lg p-4 flex items-center gap-3">
            <PixelLevelStarIcon className="w-6 h-6 shrink-0 animate-bounce motion-reduce:animate-none" />
            <div>
              <p className="text-sm font-bold text-amber-300">Level Up! Hero Reached Level {projectedLevel}</p>
              <p className="text-xs text-[#C8D0DC]">All stats, HP, and class resources recovered to full — combat power and milestone tier ceilings have expanded.</p>
            </div>
          </div>
        )}

        {/* Wild Pet Tamed Banner (0.5% chance) */}
        {tamedPet && (() => {
          const petRarityStyle = RARITY_CONFIG[tamedPet.rarity];
          const petTypeMeta = PET_TYPE_META[tamedPet.petType];
          return (
            <div className={`rounded-lg border-2 ${petRarityStyle.borderClass} ${petRarityStyle.bgClass} p-3.5 flex items-center gap-3.5 shadow-lg`}>
              <div className={`w-12 h-12 rounded-lg border ${petRarityStyle.borderClass} bg-[#0B0E14] flex items-center justify-center shrink-0`}>
                <PixelSprite sprite={tamedPet.sprite} size={38} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-mono uppercase tracking-widest text-emerald-300 font-bold">
                  Wild Companion Tamed (0.5% Roll)!
                </p>
                <p className={`text-sm font-bold leading-snug break-words ${petRarityStyle.textClass}`}>
                  {tamedPet.name}
                </p>
                <p className="text-[11px] font-mono text-[#C8D0DC]">
                  Tier {tamedPet.tier} · {tamedPet.rarity} · {petTypeMeta.label} · Saved to Player → Pets
                </p>
              </div>
              {onInspectEncyclopaedia && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectEncyclopaedia({
                      tab: 'pets',
                      petId: tamedPet.id,
                    })
                  }
                  title={`View ${tamedPet.name} in Encyclopaedia`}
                  aria-label={`View ${tamedPet.name} in Encyclopaedia`}
                  className="w-8 h-8 rounded-lg bg-[#0D1017] hover:bg-[#1B2232] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <PixelEncyclopaediaIcon className="w-4 h-4" />
                </button>
              )}
            </div>
          );
        })()}

        {/* Earned Loot & Consumables Section */}
        <div className="space-y-3">
          {(() => {
            const manaCfg = getClassManaPotionConfig(hero.archetype);
            const totalManaDrops =
              (droppedConsumables.manaPotions ?? 0) + (droppedConsumables.energyPotions ?? 0);
            const cleansingCount = droppedConsumables.cleansingPotions ?? 0;
            const torchCount = droppedConsumables.torches ?? 0;
            const viewPotCount = droppedConsumables.viewDistancePotions ?? 0;
            const bossRuneCount = droppedConsumables.bossRunes ?? 0;
            const raidRuneCount = droppedConsumables.raidRunes ?? 0;
            const materialEntries = Object.entries(droppedConsumables.craftingMaterials ?? {}).filter(
              ([, qty]) => typeof qty === 'number' && qty > 0
            ) as Array<[SalvageMaterialId, number]>;
            const spellPartEntries = Object.entries(droppedConsumables.spellCraftParts ?? {}).filter(
              ([, qty]) => typeof qty === 'number' && qty > 0
            ) as Array<[SpellCraftPartId, number]>;
            const totalConsumables =
              droppedConsumables.healthPotions +
              totalManaDrops +
              cleansingCount +
              torchCount +
              viewPotCount +
              bossRuneCount +
              raidRuneCount;
            return (
              <>

                {/* Consumable, Rune & Crafting Material Drops Strip */}
                {(totalConsumables > 0 || materialEntries.length > 0 || spellPartEntries.length > 0) && (
                  <div className="flex flex-wrap items-center gap-2">
                    {droppedConsumables.healthPotions > 0 && (
                      <div className="px-3 py-2 rounded-lg border border-emerald-500/40 bg-emerald-950/35 flex items-center gap-2 text-xs font-mono text-emerald-200">
                        <PixelSprite sprite="item_health_potion" size={16} />
                        <span>+{droppedConsumables.healthPotions} Health Draught</span>
                      </div>
                    )}
                    {totalManaDrops > 0 && (
                      <div className="px-3 py-2 rounded-lg border border-sky-500/40 bg-sky-950/35 flex items-center gap-2 text-xs font-mono text-sky-200">
                        <PixelSprite sprite="item_mana_potion" size={16} />
                        <span>+{totalManaDrops} {manaCfg.shortName}</span>
                      </div>
                    )}
                    {cleansingCount > 0 && (
                      <div className="px-3 py-2 rounded-lg border border-teal-400/45 bg-teal-950/35 flex items-center gap-2 text-xs font-mono text-teal-200">
                        <PixelSprite sprite="item_cleansing_potion" size={16} />
                        <span>+{cleansingCount} Cleansing Potion</span>
                      </div>
                    )}
                    {torchCount > 0 && (
                      <div className="px-3 py-2 rounded-lg border border-orange-400/45 bg-orange-950/35 flex items-center gap-2 text-xs font-mono text-orange-200">
                        <PixelSprite sprite="item_torch" size={16} />
                        <span>+{torchCount} Torch (+3% View)</span>
                      </div>
                    )}
                    {viewPotCount > 0 && (
                      <div className="px-3 py-2 rounded-lg border border-cyan-400/45 bg-cyan-950/35 flex items-center gap-2 text-xs font-mono text-cyan-200">
                        <PixelSprite sprite="item_view_potion" size={16} />
                        <span>+{viewPotCount} View Distance Potion</span>
                      </div>
                    )}
                    {bossRuneCount > 0 && (
                      <div className="px-3 py-2 rounded-lg border border-rose-400/50 bg-rose-950/35 flex items-center gap-2 text-xs font-mono text-rose-200">
                        <PixelSprite sprite="item_boss_rune" size={16} />
                        <span>+{bossRuneCount} Boss Rune</span>
                      </div>
                    )}
                    {raidRuneCount > 0 && (
                      <div className="px-3 py-2 rounded-lg border border-[#D4A24C]/55 bg-[#241B0D] flex items-center gap-2 text-xs font-mono text-[#F6E2B3]">
                        <PixelSprite sprite="item_raid_rune" size={16} />
                        <span>+{raidRuneCount} Raid Rune</span>
                      </div>
                    )}
                    {materialEntries.map(([mId, qty]) => {
                      const meta = SALVAGE_MATERIALS[mId];
                      return (
                        <div
                          key={mId}
                          className="px-3 py-2 rounded-lg border border-indigo-400/45 bg-indigo-950/40 flex items-center gap-1.5 text-xs font-mono text-indigo-100"
                        >
                          <span>+{qty} {meta?.name ?? mId}</span>
                        </div>
                      );
                    })}
                    {spellPartEntries.map(([partId, qty]) => {
                      const part = SPELL_CRAFT_PART_BY_ID[partId];
                      return (
                        <div
                          key={partId}
                          style={
                            part
                              ? {
                                  borderColor: `${part.accentHex}88`,
                                  backgroundColor: `${part.accentHex}1F`,
                                  color: '#F8FAFC',
                                }
                              : undefined
                          }
                          className="px-3 py-2 rounded-lg border flex items-center gap-1.5 text-xs font-mono font-semibold"
                        >
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: part?.accentHex ?? '#FDE047' }}
                          />
                          <span>+{qty} {part?.name ?? partId}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {autoSalvagedCount > 0 && (
                  <div className="px-3 py-2 rounded-lg border border-amber-500/40 bg-[#1B160C] flex items-center justify-between gap-2 text-xs font-mono text-amber-200 tabular-nums">
                    <span>
                      Auto-Salvaged {autoSalvagedCount} lower-rarity {autoSalvagedCount === 1 ? 'item' : 'items'}
                    </span>
                    <span className="font-bold text-[#FDE68A]">+{formatNumber(autoSalvagedGold)}g</span>
                  </div>
                )}

                {droppedLoot.length === 0 ? (
                  <div className="rpg-panel-recessed rounded-lg p-4 text-center text-xs text-[#8892A0]">
                    {autoSalvagedCount > 0
                      ? 'All dropped gear was auto-salvaged into Gold based on your Options threshold.'
                      : 'No equipment pieces dropped from this encounter. Currency & consumables secured.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-48 overflow-y-auto pr-1">
                    {droppedLoot.map((drop) => {
                      const tpl = resolveLootInstanceTemplate(drop);
                      if (!tpl) return null;
                      const style = getLootRarityDisplay(tpl);
                      const rollPct = resolveItemRollPct(tpl, drop);
                      const regionalSet = getTemplateRegionalSet(tpl, drop.dropBiome);
                      const dTheme = tpl.isDungeonGear ? getDungeonThemeMeta(tpl.dungeonTheme) : null;
                      const activeHeroAscId = getEffectiveAscensionId(hero);
                      const awakenRank = tpl.isUltraMythic
                        ? getUltraMythicAwakeningRank(forgeEndgame, tpl.templateId)
                        : 0;
                      return (
                        <div
                          key={drop.instanceId}
                          title={getEquipmentTooltipText(tpl)}
                          className={`p-3 rounded-lg border ${
                            style.isUltraMythic
                              ? 'ultra-mythic-card border-[#E5988E]/80 shadow-[0_0_16px_rgba(232,164,154,0.28)]'
                              : tpl.isRaidGear
                              ? `border-[#D4A24C]/80 shadow-[0_0_12px_rgba(212,162,76,0.2)] ${style.bgClass}`
                              : dTheme
                              ? `${dTheme.borderClass} ${style.bgClass}`
                              : `${style.borderClass} ${style.bgClass}`
                          } flex items-center gap-3 shadow-md`}
                        >
                          <div className={`w-10 h-10 rounded-lg border ${style.borderClass} bg-[#0B0E14] flex items-center justify-center shrink-0`}>
                            <PixelSprite sprite={tpl.icon} size={30} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-1">
                              <p className={`text-xs font-bold leading-snug break-words ${style.textClass}`}>
                                {tpl.name}
                              </p>
                              <div className="flex items-center gap-1 shrink-0">
                                {style.isUltraMythic && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#E5988E]/20 border border-[#E5988E]/75 text-[9px] font-mono font-bold text-rose-gold">
                                    ULTRA-MYTHIC{awakenRank > 0 ? ` ${'★'.repeat(awakenRank)}` : ''}
                                  </span>
                                )}
                                {tpl.isRaidGear && (
                                  <span className="px-1.5 py-0.5 rounded bg-[#D4A24C]/25 border border-[#D4A24C]/65 text-[9px] font-mono font-bold text-[#F6E2B3]">
                                    RAID GEAR
                                  </span>
                                )}
                                {dTheme && (
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border ${dTheme.badgeClass}`}
                                  >
                                    {dTheme.shortBadge}
                                  </span>
                                )}
                                <span className={`text-[10px] font-mono font-semibold ${style.textClass}`}>
                                  {style.label} · {rollPct}%
                                </span>
                              </div>
                            </div>
                            <p className="text-[10px] font-mono text-[#A3ACB9]">
                              {tpl.slot === 'Weapon' || tpl.slot === 'Off-Hand' ? getWeaponSubtypeLabel(tpl) : tpl.slot} · {formatClassRestriction(tpl)} ·{' '}
                              <span style={{ color: regionalSet.accentHex }}>{regionalSet.name}</span>
                            </p>
                            {tpl.ascensionSynergy && (
                              <p
                                className={`text-[10px] font-mono mt-1 inline-flex items-center px-1.5 py-0.5 rounded border ${
                                  activeHeroAscId === tpl.ascensionSynergy.ascensionId
                                    ? 'bg-emerald-950/55 border-emerald-400/60 text-emerald-200'
                                    : 'bg-[#E5988E]/10 border-[#E5988E]/40 text-[#F4C2BA]'
                                }`}
                              >
                                {activeHeroAscId === tpl.ascensionSynergy.ascensionId
                                  ? `Ascension Synergy Active · ${tpl.ascensionSynergy.ascensionName}`
                                  : `Ascension Synergy: ${tpl.ascensionSynergy.ascensionName}`}
                              </p>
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
                              title={`View ${tpl.name} in Encyclopaedia`}
                              aria-label={`View ${tpl.name} in Encyclopaedia`}
                              className="w-7 h-7 rounded-md bg-[#0B0E14] hover:bg-[#1B2232] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            >
                              <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            );
          })()}
        </div>

        {/* Combat Telemetry Summary Row */}
        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-mono tabular-nums text-[#9AA4B2]">
          <span>Elemental Synergies Triggered</span>
          <span className="text-[#F6E2B3] font-bold">{synergiesTriggered}</span>
        </div>

        {/* Claim Button (+ Optional Direct Exit for Mid-Run Dungeons / Gauntlets) */}
        <div className="pt-2 flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={onClaim}
            className="flex-1 min-h-[46px] py-3 px-4 rounded-lg rpg-btn-bronze font-bold text-sm tracking-wide transition-transform active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4 shrink-0" />{' '}
            {beelzebubReckoning
              ? beelzebubReckoning.immortalName
                ? 'Claim Immortal Spoils & Return'
                : 'Claim Infernal Spoils & Return to Shrine'
              : dungeonInfo
                ? dungeonInfo.wave < dungeonInfo.totalWaves
                  ? `Fight Wave ${dungeonInfo.wave + 1} / ${dungeonInfo.totalWaves}`
                  : 'Claim Dungeon Victory'
                : gauntletInfo
                  ? gauntletInfo.isPhysicalFloor
                    ? gauntletInfo.stairsUnlockedNow
                      ? `Return to Floor ${gauntletInfo.floor} · Stairs Open!`
                      : `Return to Floor ${gauntletInfo.floor}`
                    : gauntletInfo.isSanctuaryNext
                      ? 'Enter Astral Sanctuary'
                      : `Enter Floor ${gauntletInfo.floor}`
                  : 'Claim Rewards & Return to Expedition'}
          </button>
          {onExitSequence &&
            ((dungeonInfo && dungeonInfo.wave < dungeonInfo.totalWaves) || gauntletInfo) && (
              <button
                type="button"
                onClick={onExitSequence}
                className="min-h-[46px] px-4 py-3 rounded-lg border border-white/15 bg-[#121621] hover:bg-[#1B2232] text-xs font-semibold text-[#CBD5E1] transition-colors cursor-pointer whitespace-nowrap"
              >
                {dungeonInfo ? 'Bank Spoils & Exit' : 'Bank & Exit Spire'}
              </button>
            )}
        </div>
      </div>
    </div>
  );
}
