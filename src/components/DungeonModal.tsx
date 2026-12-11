import { useEffect } from 'react';
import { Check, X } from 'lucide-react';
import {
  ARCHETYPE_TREES,
  CLASS_RESOURCE_BAR_THEMES,
  getClassManaPotionConfig,
} from '../data/classData';
import {
  ActiveDungeonRunState,
  DUNGEON_TOTAL_WAVES,
  StonehengeDungeonDef,
  buildDungeonWaveSpec,
  getDungeonThemeMeta,
} from '../data/dungeonData';
import { ENEMY_BESTIARY } from '../data/combatData';
import { getHeroMaxResource, getLootRarityDisplay, getLootTemplate, resolveLootInstanceTemplate, scaleLootStats } from '../data/lootData';
import { ActivityLoadoutId, HeroBuildState } from '../types/game';
import type { ApplyActivityLoadoutResult } from '../utils/activityLoadouts';
import { ActivityLoadoutQuickBar } from './ActivityLoadoutQuickBar';
import { PixelSprite } from './PixelSprite';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import {
  PixelEncyclopaediaIcon,
  PixelGoldCoinIcon,
  PixelHeartVitalIcon,
  PixelLightningBoltIcon,
  PixelShieldGuardIcon,
  PixelSoulFlameIcon,
  PixelSwordSlashIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

interface DungeonModalProps {
  mode: 'briefing' | 'intermission' | 'complete';
  dungeon: StonehengeDungeonDef;
  hero: HeroBuildState;
  activeRun: ActiveDungeonRunState | null;
  onClose: () => void;
  onStartDungeon: () => void;
  onAdvanceWave: () => void;
  onRetreatDungeon: () => void;
  onUsePotion: (type: 'health' | 'mana' | 'energy') => void;
  onInspectEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
  onSaveActivityLoadout?: (presetId: ActivityLoadoutId) => void;
  onApplyActivityLoadout?: (presetId: ActivityLoadoutId) => ApplyActivityLoadoutResult | void;
}

export function DungeonModal({
  mode,
  dungeon,
  hero,
  activeRun,
  onClose,
  onStartDungeon,
  onAdvanceWave,
  onRetreatDungeon,
  onUsePotion,
  onInspectEncyclopaedia,
  onSaveActivityLoadout,
  onApplyActivityLoadout,
}: DungeonModalProps) {
  useEffect(() => {
    if (mode !== 'briefing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

  const themeMeta = getDungeonThemeMeta(dungeon.themeKind);
  const clearCount = hero.dungeonClears?.[dungeon.id] ?? 0;
  const maxScaledTier = Math.min(10, Math.max(1, hero.tier + 1));

  const bossWaveSpec = buildDungeonWaveSpec(dungeon, DUNGEON_TOTAL_WAVES, hero.tier, hero.level);
  const bossTemplate = ENEMY_BESTIARY[dungeon.bossEnemyId];

  const nextWaveNumber = activeRun ? Math.min(DUNGEON_TOTAL_WAVES, activeRun.currentWave + 1) : 1;
  const nextWaveSpec = activeRun
    ? buildDungeonWaveSpec(
        dungeon,
        nextWaveNumber,
        activeRun.startHeroTier,
        activeRun.startHeroLevel
      )
    : null;

  const archTree = ARCHETYPE_TREES[hero.archetype];
  const resTheme = CLASS_RESOURCE_BAR_THEMES[hero.archetype];
  const manaCfg = getClassManaPotionConfig(hero.archetype);
  const resourceMax = getHeroMaxResource(hero);
  const currentResource = Math.min(resourceMax, hero.resource ?? resourceMax);
  const hpPct = Math.max(0, Math.min(100, Math.round((hero.hp / Math.max(1, hero.maxHp)) * 100)));
  const resPct =
    hero.archetype === 'blood_mage'
      ? hpPct
      : Math.max(0, Math.min(100, Math.round((currentResource / Math.max(1, resourceMax)) * 100)));

  const accentBadgeClass = themeMeta.badgeClass;
  const accentTagText = themeMeta.shortBadge;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-md flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto select-none"
      role="dialog"
      aria-modal="true"
      aria-label={dungeon.name}
    >
      <div className="rpg-frame-bronze rounded-xl w-full max-w-2xl max-h-[92dvh] overflow-y-auto p-4 sm:p-6 space-y-5 relative my-auto">
        <div
          className="absolute top-0 left-0 right-0 h-1"
          style={{
            background: themeMeta.gradient,
          }}
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded border text-[10px] font-mono font-bold uppercase tracking-wider ${accentBadgeClass}`}
              >
                {dungeon.themeKind} · 20-Wave Gauntlet
              </span>
              {clearCount > 0 && (
                <span className="px-2 py-0.5 rounded border border-[#D4A24C]/55 bg-[#241B0D] text-[10px] font-mono font-bold text-[#F6E2B3] tabular-nums">
                  Clears: {clearCount}
                </span>
              )}
            </div>
            <h2 className="text-xl sm:text-2xl font-display font-extrabold text-[#F6E2B3] leading-tight">
              {dungeon.name}
            </h2>
            <p className="text-xs font-mono text-[#9AA4B2]">{dungeon.subtitle}</p>
          </div>

          {mode === 'briefing' && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dungeon briefing"
              className="min-w-[44px] min-h-[44px] rounded-lg border border-white/15 bg-[#121621] hover:bg-[#1B2232] text-[#CBD5E1] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* MODE 1: BRIEFING */}
        {mode === 'briefing' && (
          <>
            <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">{dungeon.lore}</p>

            {/* Scaling & Milestone Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rpg-panel-recessed rounded-lg p-3 space-y-1">
                <p className="text-[10px] font-mono uppercase text-[#8892A0]">Wave Escalation</p>
                <p className="font-bold text-[#F6E2B3] tabular-nums">
                  Wave 1 → Wave 20
                </p>
                <p className="text-[11px] text-[#9AA4B2] tabular-nums">
                  Scales up to <span className="text-amber-300 font-semibold">Tier {maxScaledTier}</span> (+1 Tier)
                </p>
              </div>
              <div className="rpg-panel-recessed rounded-lg p-3 space-y-1">
                <p className="text-[10px] font-mono uppercase text-[#8892A0]">Leyline Recovery</p>
                <p className="font-bold text-emerald-300 tabular-nums">+15% HP / +25% Res</p>
                <p className="text-[11px] text-[#9AA4B2]">
                  Restored automatically after every cleared wave
                </p>
              </div>
              <div className="rpg-panel-recessed rounded-lg p-3 space-y-1">
                <p className="text-[10px] font-mono uppercase text-[#8892A0]">Themed Spoils</p>
                <p className="font-bold text-[#38BDF8]">Waves 5, 10, 15 &amp; 20</p>
                <p className="text-[11px] text-[#9AA4B2]">
                  Stronger than Overland Boss drops; guaranteed on Wave 20
                </p>
              </div>
            </div>

            {/* Wave 20 Archon Boss Preview */}
            <div className="rpg-panel-recessed rounded-lg p-3.5 border border-[#D4A24C]/40 flex items-center gap-3.5">
              <div className="w-16 h-16 rounded-lg border border-[#D4A24C]/55 bg-[#090D16] flex items-center justify-center shrink-0">
                <PixelSprite sprite={dungeon.bossSprite} size={52} />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-rose-950/70 border border-rose-400/55 text-[10px] font-mono font-bold text-rose-200">
                    WAVE 20 ARCHON
                  </span>
                  <span className="text-[11px] font-mono text-amber-300 tabular-nums">
                    Tier {bossWaveSpec.tier} · Lv.{bossWaveSpec.level}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-bold text-[#F6E2B3] leading-snug break-words">
                  {bossWaveSpec.displayName}
                </h3>
                <p className="text-[11px] text-[#9AA4B2]">
                  Weakness:{' '}
                  <span className="text-[#38BDF8] font-mono uppercase">
                    {bossTemplate?.weakness ?? 'arcane'}
                  </span>{' '}
                  · Retreat anytime between waves keeping all cleared wave rewards.
                </p>
              </div>
              {onInspectEncyclopaedia && bossTemplate && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectEncyclopaedia({
                      tab: 'bestiary',
                      enemyId: dungeon.bossEnemyId,
                    })
                  }
                  title={`View ${bossWaveSpec.displayName} in Bestiary`}
                  aria-label={`View ${bossWaveSpec.displayName} in Encyclopaedia`}
                  className="w-9 h-9 rounded-lg bg-[#0D1017] hover:bg-[#1B2232] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <PixelEncyclopaediaIcon className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Featured Dungeon Vault Loot */}
            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4A24C]">
                Featured {dungeon.themeKind} Treasures
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {dungeon.featuredLootIds.slice(0, 4).map((tid) => {
                  const tpl = getLootTemplate(tid);
                  if (!tpl) return null;
                  const style = getLootRarityDisplay(tpl);
                  const scaled = scaleLootStats(tpl, maxScaledTier, bossWaveSpec.level);
                  return (
                    <div
                      key={tpl.templateId}
                      className={`p-2.5 rounded-lg border ${style.isUltraMythic ? 'ultra-mythic-card' : style.bgClass} ${style.borderClass} flex items-center gap-2.5`}
                    >
                      <div className={`w-10 h-10 rounded-lg border ${style.borderClass} bg-[#090C14] flex items-center justify-center shrink-0`}>
                        <PixelSprite sprite={tpl.icon} size={30} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <p className={`text-xs font-bold leading-snug break-words ${style.textClass}`}>{tpl.name}</p>
                          <span className={`px-1 py-0.5 rounded border text-[8px] font-mono font-bold shrink-0 ${accentBadgeClass}`}>
                            {accentTagText}
                          </span>
                        </div>
                        <p className="text-[10px] font-mono text-[#9AA4B2] tabular-nums leading-snug break-words">
                          {tpl.slot} ·{' '}
                          {scaled.atk > 0 ? `ATK +${scaled.atk} ` : ''}
                          {scaled.mag > 0 ? `MAG +${scaled.mag} ` : ''}
                          {scaled.def > 0 ? `DEF +${scaled.def} ` : ''}
                          {scaled.hpBonus > 0 ? `HP +${scaled.hpBonus}` : ''}
                        </p>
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
                          className="w-7 h-7 rounded-md bg-[#090C14] hover:bg-[#1B2232] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                        >
                          <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {onSaveActivityLoadout && onApplyActivityLoadout && (
              <ActivityLoadoutQuickBar
                hero={hero}
                onSaveLoadout={onSaveActivityLoadout}
                onApplyLoadout={onApplyActivityLoadout}
                recommendedPresetId="dungeon_gauntlet"
                compact
              />
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onStartDungeon}
                className="flex-1 min-h-[46px] px-4 py-3 rounded-lg rpg-btn-bronze font-bold text-sm text-[#0D1017] flex items-center justify-center gap-2 cursor-pointer"
              >
                <PixelSwordSlashIcon className="w-4 h-4 shrink-0" /> Enter Dungeon (Wave 1/20)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[46px] px-5 py-3 rounded-lg border border-white/15 bg-[#121621] hover:bg-[#1B2232] text-xs font-semibold text-[#CBD5E1] cursor-pointer"
              >
                Step Back
              </button>
            </div>
          </>
        )}

        {/* MODE 2: INTERMISSION BETWEEN WAVES */}
        {mode === 'intermission' && activeRun && nextWaveSpec && (
          <>
            {/* Wave Progress Bar */}
            <div className="rpg-panel-recessed rounded-lg p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="text-emerald-300 font-bold">
                  Wave {activeRun.wavesCleared} / {DUNGEON_TOTAL_WAVES} Cleared
                </span>
                <span className="text-[#9AA4B2]">
                  Leyline Restored +15% HP &amp; +25% {archTree.resourceName}
                </span>
              </div>
              <div className="w-full h-2.5 rounded bg-[#090C14] border border-white/10 overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{
                    width: `${Math.round((activeRun.wavesCleared / DUNGEON_TOTAL_WAVES) * 100)}%`,
                    background: themeMeta.progressGradient,
                  }}
                />
              </div>
            </div>

            {onSaveActivityLoadout && onApplyActivityLoadout && (
              <ActivityLoadoutQuickBar
                hero={hero}
                onSaveLoadout={onSaveActivityLoadout}
                onApplyLoadout={onApplyActivityLoadout}
                recommendedPresetId="dungeon_gauntlet"
                compact
              />
            )}

            {/* Hero Vitals & Quick Potions */}
            <div className="rpg-panel-recessed rounded-lg p-3.5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono tabular-nums">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-300 flex items-center gap-1">
                      <PixelHeartVitalIcon className="w-3.5 h-3.5 shrink-0" /> Hero Health
                    </span>
                    <span className="text-[#F3F4F6] font-bold">
                      {hero.hp.toLocaleString()} / {hero.maxHp.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 rounded bg-[#090C14] border border-white/10 overflow-hidden">
                    <div className="h-full bg-emerald-500" style={{ width: `${hpPct}%` }} />
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className={`flex items-center gap-1 ${resTheme.textColorClass}`}>
                      <PixelLightningBoltIcon className="w-3.5 h-3.5 shrink-0" /> {archTree.resourceName}
                    </span>
                    <span className="text-[#F3F4F6] font-bold">
                      {hero.archetype === 'blood_mage'
                        ? 'HP-Cast'
                        : `${currentResource} / ${resourceMax}`}
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded bg-[#090C14] border border-white/10 overflow-hidden">
                    <div
                      className="h-full transition-all"
                      style={{
                        width: `${resPct}%`,
                        background: resTheme.fillGradient,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Quick Intermission Potions */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/10">
                <button
                  type="button"
                  disabled={hero.potions <= 0 || hero.hp >= hero.maxHp}
                  onClick={() => onUsePotion('health')}
                  className="min-h-[44px] px-3 py-1.5 rounded-lg border border-emerald-500/45 bg-emerald-950/40 hover:bg-emerald-900/50 disabled:opacity-40 text-xs font-mono text-emerald-200 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed tabular-nums"
                >
                  <PixelSprite sprite="item_health_potion" size={16} />
                  <span>Health ({hero.potions})</span>
                </button>
                <button
                  type="button"
                  disabled={
                    !manaCfg.usesManaPotion ||
                    (hero.manaPotions ?? 0) <= 0 ||
                    currentResource >= resourceMax
                  }
                  onClick={() => onUsePotion('mana')}
                  title={manaCfg.usesManaPotion ? manaCfg.restoreLabel : manaCfg.disabledReason}
                  style={
                    manaCfg.usesManaPotion
                      ? { borderColor: `${resTheme.accentHex}75` }
                      : undefined
                  }
                  className="min-h-[44px] px-3 py-1.5 rounded-lg border border-white/15 bg-[#121723] hover:bg-[#192030] disabled:opacity-40 text-xs font-mono text-[#E2E8F0] flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed tabular-nums"
                >
                  <PixelSprite sprite="item_mana_potion" size={16} />
                  <span>
                    {manaCfg.usesManaPotion
                      ? `${manaCfg.shortName} (${hero.manaPotions ?? 0})`
                      : `${manaCfg.shortName} (Unused)`}
                  </span>
                </button>
              </div>
            </div>

            {/* Upcoming Wave Preview */}
            <div
              className={`rpg-panel-recessed rounded-lg p-3.5 border flex items-center gap-3.5 ${
                nextWaveSpec.isBoss
                  ? 'border-rose-400/60 bg-rose-950/20'
                  : nextWaveSpec.isEliteWave
                  ? 'border-amber-400/55'
                  : 'border-white/12'
              }`}
            >
              <div className="w-14 h-14 rounded-lg border border-white/15 bg-[#090C14] flex items-center justify-center shrink-0">
                <PixelSprite sprite={nextWaveSpec.sprite} size={46} />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold ${
                      nextWaveSpec.isBoss
                        ? 'bg-rose-950/75 border-rose-400/60 text-rose-200'
                        : nextWaveSpec.isEliteWave
                        ? 'bg-amber-950/75 border-amber-400/60 text-amber-200'
                        : accentBadgeClass
                    }`}
                  >
                    {nextWaveSpec.isBoss
                      ? 'FINAL WAVE 20 BOSS'
                      : nextWaveSpec.isEliteWave
                      ? `ELITE WARDEN WAVE ${nextWaveSpec.wave}/20`
                      : `NEXT: WAVE ${nextWaveSpec.wave}/20`}
                  </span>
                  <span className="text-[11px] font-mono text-[#38BDF8] tabular-nums">
                    Tier {nextWaveSpec.tier} · Lv.{nextWaveSpec.level}
                  </span>
                </div>
                <p className="text-sm font-bold text-[#F6E2B3] leading-snug break-words">{nextWaveSpec.displayName}</p>
                <p className="text-[11px] text-[#9AA4B2]">
                  {nextWaveSpec.isBoss
                    ? `Guaranteed ${dungeon.themeKind} gear drop on victory!`
                    : nextWaveSpec.isEliteWave
                    ? `High chance for exclusive ${dungeon.themeKind} gear.`
                    : `Escalating wave guardian (${Math.round(nextWaveSpec.powerMult * 100)}% wave intensity).`}
                </p>
              </div>
              {onInspectEncyclopaedia && ENEMY_BESTIARY[nextWaveSpec.enemyId] && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectEncyclopaedia({
                      tab: 'bestiary',
                      enemyId: nextWaveSpec.enemyId,
                    })
                  }
                  title={`View ${nextWaveSpec.displayName} in Bestiary`}
                  aria-label={`View ${nextWaveSpec.displayName} in Encyclopaedia`}
                  className="w-8 h-8 rounded-lg bg-[#090C14] hover:bg-[#1B2232] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  <PixelEncyclopaediaIcon className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Cumulative Spoils */}
            <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums text-xs">
              <div className="rpg-panel-recessed rounded-lg p-2">
                <span className="text-[9px] uppercase text-[#8892A0] block">XP Banked</span>
                <span className="text-[#38BDF8] font-bold">+{activeRun.totalXpEarned.toLocaleString()}</span>
              </div>
              <div className="rpg-panel-recessed rounded-lg p-2">
                <span className="text-[9px] uppercase text-[#8892A0] block">Gold Banked</span>
                <span className="text-[#FDE68A] font-bold">+{activeRun.totalGoldEarned.toLocaleString()}g</span>
              </div>
              <div className="rpg-panel-recessed rounded-lg p-2">
                <span className="text-[9px] uppercase text-[#8892A0] block">Souls Banked</span>
                <span className="text-[#E9D5FF] font-bold">+{activeRun.totalSoulsEarned.toLocaleString()}</span>
              </div>
              <div className="rpg-panel-recessed rounded-lg p-2">
                <span className="text-[9px] uppercase text-[#8892A0] block">Gear Earned</span>
                <span className="text-[#F6E2B3] font-bold">{activeRun.earnedLoot.length}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={onAdvanceWave}
                className="flex-1 min-h-[46px] px-4 py-3 rounded-lg rpg-btn-bronze font-bold text-sm text-[#0D1017] flex items-center justify-center gap-2 cursor-pointer"
              >
                <PixelSwordSlashIcon className="w-4 h-4 shrink-0" /> Fight Wave {nextWaveSpec.wave} / {DUNGEON_TOTAL_WAVES}
              </button>
              <button
                type="button"
                onClick={onRetreatDungeon}
                className="min-h-[46px] px-4 py-3 rounded-lg border border-white/15 bg-[#121621] hover:bg-[#1B2232] text-xs font-semibold text-[#CBD5E1] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <PixelShieldGuardIcon className="w-4 h-4 shrink-0" /> Bank Spoils &amp; Exit Dungeon
              </button>
            </div>
          </>
        )}

        {/* MODE 3: 20-WAVE VICTORY COMPLETE */}
        {mode === 'complete' && activeRun && (
          <>
            <div className="rpg-panel-recessed rounded-lg p-4 border border-[#D4A24C]/55 text-center space-y-1.5">
              <p className="text-xs font-mono uppercase tracking-widest text-[#D4A24C]">
                All {DUNGEON_TOTAL_WAVES} Waves Conquered
              </p>
              <h3 className="text-xl sm:text-2xl font-display font-extrabold text-[#F6E2B3]">
                {dungeon.name} Cleared!
              </h3>
              <p className="text-xs text-[#9AA4B2]">
                Vanquished {bossWaveSpec.displayName} and secured the ancient {dungeon.themeKind} hoard.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center font-mono tabular-nums">
              <div className="rpg-panel-recessed rounded-lg p-3 space-y-1">
                <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                  <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" /> Total XP
                </p>
                <p className="text-base font-bold text-[#38BDF8]">
                  +{activeRun.totalXpEarned.toLocaleString()}
                </p>
              </div>
              <div className="rpg-panel-recessed rounded-lg p-3 space-y-1">
                <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                  <PixelGoldCoinIcon className="w-3.5 h-3.5 shrink-0" /> Gold
                </p>
                <p className="text-base font-bold text-[#FDE68A]">
                  +{activeRun.totalGoldEarned.toLocaleString()}g
                </p>
              </div>
              <div className="rpg-panel-recessed rounded-lg p-3 space-y-1">
                <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                  <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" /> Souls
                </p>
                <p className="text-base font-bold text-[#E9D5FF]">
                  +{activeRun.totalSoulsEarned.toLocaleString()}
                </p>
              </div>
              <div className="rpg-panel-recessed rounded-lg p-3 space-y-1">
                <p className="text-[10px] uppercase text-[#8892A0] flex items-center justify-center gap-1">
                  <PixelSwordSlashIcon className="w-3.5 h-3.5 shrink-0" /> Damage
                </p>
                <p className="text-base font-bold text-red-300">
                  {activeRun.totalDamageDealt.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Earned Dungeon Haul */}
            <div className="space-y-2">
              <p className="text-[11px] font-mono uppercase text-[#38BDF8]">
                Expedition Vault Spoils ({activeRun.earnedLoot.length} Gear Pieces)
              </p>
              {activeRun.earnedLoot.length === 0 ? (
                <div className="rpg-panel-recessed rounded-lg p-3 text-xs text-[#9AA4B2] text-center">
                  Gold, XP, and Souls secured in your ledger.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-52 overflow-y-auto pr-1">
                  {activeRun.earnedLoot.map((inst) => {
                    const tpl = resolveLootInstanceTemplate(inst);
                    if (!tpl) return null;
                    const style = getLootRarityDisplay(tpl);
                    return (
                      <div
                        key={inst.instanceId}
                        className={`p-2.5 rounded-lg border ${
                          style.isUltraMythic
                            ? 'ultra-mythic-card border-[#E5988E]/80'
                            : tpl.isDungeonGear
                            ? `${getDungeonThemeMeta(tpl.dungeonTheme).borderClass} ${style.bgClass}`
                            : `${style.borderClass} ${style.bgClass}`
                        } flex items-center gap-2.5`}
                      >
                        <div className={`w-10 h-10 rounded-lg border ${style.borderClass} bg-[#090C14] flex items-center justify-center shrink-0`}>
                          <PixelSprite sprite={tpl.icon} size={28} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center justify-between gap-1">
                            <p className={`text-xs font-bold leading-snug break-words ${style.textClass}`}>{tpl.name}</p>
                            {tpl.isDungeonGear && (
                              <span className={`px-1 py-0.5 rounded border text-[8px] font-mono font-bold shrink-0 ${accentBadgeClass}`}>
                                {accentTagText}
                              </span>
                            )}
                          </div>
                          <p className={`text-[10px] font-mono ${style.isUltraMythic ? 'text-rose-gold' : 'text-[#9AA4B2]'}`}>
                            {style.label} · {tpl.slot}
                          </p>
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
                            className="w-7 h-7 rounded-md bg-[#090C14] hover:bg-[#1B2232] border border-white/15 text-[#9AA4B2] hover:text-[#38BDF8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                          >
                            <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onRetreatDungeon}
              className="w-full min-h-[46px] py-3 rounded-lg rpg-btn-bronze font-bold text-sm text-[#0D1017] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" /> Claim Triumph &amp; Return
            </button>
          </>
        )}
      </div>
    </div>
  );
}
