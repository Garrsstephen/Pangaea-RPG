import { useState } from 'react';
import { CheckCircle2, Crown, Flame, Shield, Sparkles, Trophy } from '@/src/components/LucideIcons';
import type {
  ConsumableDrops,
  HeroBuildState,
  LootItemInstance,
  SpellCraftPartId,
} from '../types/game';
import type { ImmortalEncounterDef } from '../data/realmImmortalData';
import type { ThroneRealmId } from '../data/realmThemes';
import { getRealmTheme } from '../data/realmThemes';
import {
  STANDARD_THRONE_REALM_IDS,
  countDefeatedStandardRealms,
  getRealmShrineByRealmId,
  hasDefeatedAllStandardRealms,
} from '../data/realmShrinesData';
import {
  getEquipmentTooltipText,
  getLootRarityDisplay,
  getWeaponSubtypeLabel,
  resolveLootInstanceTemplate,
  scaleLootStats,
} from '../data/lootData';
import { SALVAGE_MATERIALS, type SalvageMaterialId } from '../data/forgeEndgameData';
import { SPELL_CRAFT_PART_BY_ID } from '../data/spellCraftingData';
import { ImmortalSpriteSvg } from './ImmortalSpriteSvg';
import { formatNumber } from '../utils/formatNumber';
import { combatAudio } from '../audio/combatAudio';

interface RealmGodBestedModalProps {
  hero: HeroBuildState;
  immortalDef: ImmortalEncounterDef;
  realmId: ThroneRealmId;
  droppedLoot: LootItemInstance[];
  droppedConsumables?: ConsumableDrops;
  finalXpReward: number;
  finalGoldReward: number;
  damageDealt: number;
  defeatedStandardRealms: string[];
  claimedRealmBlessings: string[];
  onClaimShrineBlessing: (realmId: ThroneRealmId) => void;
  onContinue: () => void;
}

export function RealmGodBestedModal({
  hero,
  immortalDef,
  realmId,
  droppedLoot,
  droppedConsumables,
  finalXpReward,
  finalGoldReward,
  damageDealt,
  defeatedStandardRealms,
  claimedRealmBlessings,
  onClaimShrineBlessing,
  onContinue,
}: RealmGodBestedModalProps) {
  const theme = getRealmTheme(realmId);
  const shrine = getRealmShrineByRealmId(realmId);
  const alreadyClaimedInitially = claimedRealmBlessings.includes(realmId);
  const [claimedNow, setClaimedNow] = useState(alreadyClaimedInitially);

  // Project progress including this newly bested realm so player sees accurate X/17 count immediately
  const projectedDefeated = defeatedStandardRealms.includes(realmId)
    ? defeatedStandardRealms
    : [...defeatedStandardRealms, realmId];
  const standardCount = countDefeatedStandardRealms(projectedDefeated);
  const allSeventeenDone = hasDefeatedAllStandardRealms(projectedDefeated);
  const isFirstTimeBested = !defeatedStandardRealms.includes(realmId);

  const handleClaimShrine = () => {
    if (claimedNow) return;
    combatAudio.playProfile('ward', { volumeScale: 0.9 });
    setClaimedNow(true);
    onClaimShrineBlessing(realmId);
  };

  const primaryArtifactName = shrine?.mythicArtifactName ?? 'Mythological Artifact';

  return (
    <div
      className="rounded-2xl bg-[#0B0F1A] border-2 shadow-2xl overflow-hidden text-slate-100"
      style={{
        borderColor: `${theme.palette.primaryHex}AA`,
        boxShadow: `0 0 48px ${theme.palette.crestGlow}`,
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`${immortalDef.name} Bested`}
    >
      {/* Top Banner */}
      <div
        className="px-4 py-4 sm:px-6 sm:py-5 border-b border-white/12 flex flex-col sm:flex-row items-center gap-4"
        style={{
          background: `linear-gradient(125deg, ${theme.palette.crestGlow}40, #0D1220 55%, ${theme.palette.primaryHex}24)`,
        }}
      >
        <div
          className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-[#070A12] border-2 flex items-center justify-center shrink-0 overflow-hidden shadow-lg"
          style={{ borderColor: `${theme.palette.primaryHex}AA` }}
        >
          <ImmortalSpriteSvg immortalId={immortalDef.id} size={80} />
        </div>
        <div className="min-w-0 text-center sm:text-left space-y-1 flex-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-[10px] font-mono uppercase tracking-wider">
            <span
              className="px-2 py-0.5 rounded border font-bold"
              style={{
                borderColor: `${theme.palette.primaryHex}88`,
                color: theme.palette.primaryHex,
                backgroundColor: 'rgba(7,10,18,0.85)',
              }}
            >
              Realm God Bested · 1% HP Yield
            </span>
            {isFirstTimeBested && (
              <span className="px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-400/60 text-emerald-200 font-bold">
                First Victory!
              </span>
            )}
          </div>
          <h2 className="text-lg sm:text-2xl font-display font-bold text-[#F8FAFC] leading-tight">
            {immortalDef.name} Yields the Throne!
          </h2>
          <p className="text-xs font-mono text-slate-300">
            {theme.realmName} · {immortalDef.title} · {formatNumber(damageDealt)} Damage Inflicted
          </p>
        </div>
      </div>

      {/* Body Content */}
      <div className="p-4 sm:p-5 space-y-4 max-h-[68vh] overflow-y-auto">
        {/* Realm God Yield Dialogue & Tier 10 Mythic Artifact Hook */}
        <div
          className="rounded-xl border p-3.5 bg-[#101626] space-y-2"
          style={{ borderColor: `${theme.palette.primaryHex}55` }}
        >
          <p className="text-xs sm:text-[13px] text-[#F1F5F9] italic leading-relaxed">
            &ldquo;Enough, mortal! You have bested my standard mantle and forced me to a single
            heartbeat of ruin. Take these spoils from my armory and drink of my Shrine&apos;s
            blessing — yet know this: to wrest <strong className="not-italic text-amber-300">{primaryArtifactName}</strong>{' '}
            from my grasp, you must ascend to <strong className="not-italic text-amber-200">Tier 10</strong> and
            endure my uncapped <strong className="not-italic text-rose-300">Damage-Push Trial</strong>.&rdquo;
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-mono text-amber-200/90">
            <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>
              Tier 10 Damage-Push Mythic Artifact:{' '}
              <strong className="text-[#FDE68A]">{primaryArtifactName}</strong>
            </span>
          </div>
        </div>

        {/* Permanent +5% Realm Shrine Blessing Claim Panel */}
        {shrine && (
          <div
            className="rounded-xl border p-3.5 sm:p-4 space-y-2.5"
            style={{
              background: claimedNow
                ? 'linear-gradient(120deg, rgba(6,78,59,0.34), rgba(15,21,36,0.95))'
                : 'linear-gradient(120deg, rgba(146,64,14,0.36), rgba(15,21,36,0.95))',
              borderColor: claimedNow ? 'rgba(52,211,153,0.65)' : 'rgba(251,191,36,0.75)',
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="min-w-0 space-y-0.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{shrine.shrineName}</span>
                </p>
                <p className="text-sm font-bold text-white">
                  Permanent Blessing:{' '}
                  <span className="text-emerald-300">{shrine.shortLabel}</span>
                </p>
                <p className="text-[11px] text-slate-300">{shrine.description}</p>
              </div>
              {claimedNow ? (
                <div className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[44px] rounded-lg bg-emerald-950/80 border border-emerald-400/60 text-emerald-200 font-mono text-xs font-bold shrink-0">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Blessing Active ✓</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleClaimShrine}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 via-yellow-400 to-emerald-400 hover:brightness-110 text-[#070B12] font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg cursor-pointer shrink-0"
                >
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>Claim Permanent {shrine.shortLabel}</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Unified Realm Boss / Raid Loot & Material Spoils */}
        <div className="rounded-xl bg-[#111624] border border-white/10 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-sky-300" />
              <span>Realm Boss / Raid Spoils ({droppedLoot.length} gear)</span>
            </p>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-amber-300 font-bold">+{formatNumber(finalGoldReward)}g</span>
              <span className="text-sky-300 font-bold">+{formatNumber(finalXpReward)} XP</span>
            </div>
          </div>

          {((droppedConsumables?.craftingMaterials &&
            Object.entries(droppedConsumables.craftingMaterials).some(
              ([, qty]) => typeof qty === 'number' && qty > 0
            )) ||
            (droppedConsumables?.spellCraftParts &&
              Object.entries(droppedConsumables.spellCraftParts).some(
                ([, qty]) => typeof qty === 'number' && qty > 0
              ))) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {Object.entries(droppedConsumables.craftingMaterials ?? {}).map(([mId, qty]) => {
                if (typeof qty !== 'number' || qty <= 0) return null;
                const meta = SALVAGE_MATERIALS[mId as SalvageMaterialId];
                return (
                  <span
                    key={mId}
                    className="px-2 py-1 rounded-md border border-indigo-400/45 bg-indigo-950/45 text-[11px] font-mono text-indigo-100"
                  >
                    +{qty} {meta?.name ?? mId}
                  </span>
                );
              })}
              {Object.entries(droppedConsumables.spellCraftParts ?? {}).map(([pId, qty]) => {
                if (typeof qty !== 'number' || qty <= 0) return null;
                const part = SPELL_CRAFT_PART_BY_ID[pId as SpellCraftPartId];
                return (
                  <span
                    key={pId}
                    style={
                      part
                        ? {
                            borderColor: `${part.accentHex}88`,
                            backgroundColor: `${part.accentHex}22`,
                            color: '#F8FAFC',
                          }
                        : undefined
                    }
                    className="px-2 py-1 rounded-md border text-[11px] font-mono font-semibold"
                  >
                    +{qty} {part?.name ?? pId}
                  </span>
                );
              })}
            </div>
          )}

          {droppedLoot.length > 0 ? (
            <div className="grid grid-cols-1 gap-2">
              {droppedLoot.map((item) => {
                const tpl = resolveLootInstanceTemplate(item);
                if (!tpl) return null;
                const rarityDisplay = getLootRarityDisplay(tpl);
                const scaled = scaleLootStats(tpl, hero.tier, hero.level);
                const statBits = [
                  scaled.atk > 0 ? `ATK +${scaled.atk}` : null,
                  scaled.mag > 0 ? `MAG +${scaled.mag}` : null,
                  scaled.def > 0 ? `DEF +${scaled.def}` : null,
                  scaled.hpBonus > 0 ? `HP +${scaled.hpBonus}` : null,
                  scaled.wardBonus > 0 ? `WARD +${scaled.wardBonus}` : null,
                  scaled.spd > 0 ? `SPD +${scaled.spd}` : null,
                  scaled.crit > 0 ? `CRIT +${scaled.crit}%` : null,
                ].filter(Boolean);

                return (
                  <div
                    key={item.instanceId}
                    title={getEquipmentTooltipText(tpl)}
                    className={`rounded-lg border p-2.5 ${
                      rarityDisplay.isUltraMythic
                        ? 'ultra-mythic-card border-[#E5988E]/80 shadow-[0_0_16px_rgba(232,164,154,0.28)]'
                        : `${rarityDisplay.borderClass} ${rarityDisplay.bgClass}`
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className={`font-bold text-xs ${rarityDisplay.textClass}`}>
                        {tpl.name}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {rarityDisplay.isUltraMythic && (
                          <span className="px-1.5 py-0.5 rounded bg-[#E5988E]/20 border border-[#E5988E]/75 text-[9px] font-mono font-bold text-rose-gold">
                            ULTRA-MYTHIC
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-black/50 border border-white/15 text-[10px] font-mono text-slate-200">
                          {rarityDisplay.label} · {tpl.slot === 'Weapon' || tpl.slot === 'Off-Hand' ? getWeaponSubtypeLabel(tpl) : tpl.slot}
                        </span>
                      </div>
                    </div>
                    {statBits.length > 0 && (
                      <p className="text-[11px] font-mono text-slate-200 mt-1">
                        {statBits.join(' · ')}
                      </p>
                    )}
                    <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{tpl.lore}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400">Gold, experience, and provisions secured.</p>
          )}
        </div>

        {/* Iceland Realm Room 17-Boss Progression Bar */}
        {realmId !== 'iceland' && (
          <div className="rounded-xl bg-[#0E1525] border border-sky-400/35 p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-sky-200 font-bold flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>Iceland Realm Room Unlock</span>
              </span>
              <span className="text-amber-200 font-bold tabular-nums">
                {standardCount}/{STANDARD_THRONE_REALM_IDS.length} Standard Bosses Bested
              </span>
            </div>
            <div className="h-2 rounded-full bg-black/60 border border-white/10 overflow-hidden">
              <div
                className="h-full transition-all duration-500 bg-gradient-to-r from-sky-400 via-indigo-400 to-amber-300"
                style={{
                  width: `${Math.min(100, Math.round((standardCount / STANDARD_THRONE_REALM_IDS.length) * 100))}%`,
                }}
              />
            </div>
            {allSeventeenDone && (
              <p className="text-[11px] font-semibold text-amber-200">
                ⚡ All 17 Standard Realm Gods have yielded! The Iceland · Glacial Caldera Throne
                Room (Thor) is now unlocked!
              </p>
            )}
          </div>
        )}
      </div>

      {/* Footer CTA */}
      <div className="px-4 py-3.5 sm:px-6 border-t border-white/12 bg-[#080B14] flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
        {shrine && !claimedNow && (
          <button
            type="button"
            onClick={() => {
              handleClaimShrine();
              onContinue();
            }}
            className="min-h-[44px] px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-500 hover:brightness-110 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Claim +5% Shrine &amp; Continue</span>
          </button>
        )}
        <button
          type="button"
          onClick={onContinue}
          className="min-h-[44px] px-5 py-2 rounded-lg bg-gradient-to-r from-amber-600 to-amber-500 hover:brightness-110 text-[#070B12] font-bold text-xs flex items-center justify-center gap-1.5 shadow-lg cursor-pointer"
        >
          <Trophy className="w-4 h-4 shrink-0" />
          <span>Claim Spoils &amp; Continue</span>
        </button>
      </div>
    </div>
  );
}
