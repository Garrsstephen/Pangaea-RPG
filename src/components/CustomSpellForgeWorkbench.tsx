import { useMemo, useState } from 'react';
import { Hammer, Sparkles } from '@/src/components/LucideIcons';
import type {
  HeroBuildState,
  SpellCatalystPartId,
  SpellCorePartId,
  SpellCraftPartId,
  SpellInscriptionPartId,
  SpellStonePartId,
} from '../types/game';
import {
  ALL_SPELL_CRAFT_PARTS,
  SPELL_CRAFT_CATALYST_CATALOG,
  SPELL_CRAFT_CORE_CATALOG,
  SPELL_CRAFT_INSCRIPTION_CATALOG,
  SPELL_CRAFT_PART_BY_ID,
  SPELL_CRAFT_STONE_CATALOG,
  compileCustomCraftedSpell,
  evaluateCustomSpellPreview,
  generateDefaultCraftedSpellName,
} from '../data/spellCraftingData';
import { SkillAttackTypeBadge, SkillTypeGlyph, getSkillClassification } from '../utils/elementVisuals';
import { getEffectiveAscensionId } from '../data/ascensionData';
import { PixelElementIcon } from './PixelUiIcons';

export interface CustomSpellForgeInput {
  name: string;
  core1Id: SpellCorePartId;
  core2Id: SpellCorePartId;
  stoneId: SpellStonePartId;
  inscriptionId: SpellInscriptionPartId;
  catalystId: SpellCatalystPartId;
}

interface CustomSpellForgeWorkbenchProps {
  hero: HeroBuildState;
  onForgeCustomSpell?: (input: CustomSpellForgeInput) => void;
}

export function CustomSpellForgeWorkbench({
  hero,
  onForgeCustomSpell,
}: CustomSpellForgeWorkbenchProps) {
  const partsBag = hero.spellCraftParts ?? {};
  const effectiveAscId = getEffectiveAscensionId(hero);

  const [core1Id, setCore1Id] = useState<SpellCorePartId>(SPELL_CRAFT_CORE_CATALOG[0].id);
  const [core2Id, setCore2Id] = useState<SpellCorePartId>(SPELL_CRAFT_CORE_CATALOG[4].id);
  const [stoneId, setStoneId] = useState<SpellStonePartId>(SPELL_CRAFT_STONE_CATALOG[1].id);
  const [inscriptionId, setInscriptionId] = useState<SpellInscriptionPartId>(
    SPELL_CRAFT_INSCRIPTION_CATALOG[0].id
  );
  const [catalystId, setCatalystId] = useState<SpellCatalystPartId>(
    SPELL_CRAFT_CATALYST_CATALOG[0].id
  );
  const [customName, setCustomName] = useState<string>('');

  const getOwnedQty = (partId: SpellCraftPartId): number => Math.max(0, Math.floor(partsBag[partId] ?? 0));

  const previewEval = useMemo(
    () =>
      evaluateCustomSpellPreview({
        core1Id,
        core2Id,
        stoneId,
        inscriptionId,
        catalystId,
        heroTier: hero.tier,
      }),
    [core1Id, core2Id, stoneId, inscriptionId, catalystId, hero.tier]
  );

  const defaultGeneratedName = useMemo(
    () =>
      generateDefaultCraftedSpellName({
        core1Id,
        core2Id,
        stoneId,
        inscriptionId,
        catalystId,
      }),
    [core1Id, core2Id, stoneId, inscriptionId, catalystId]
  );

  const previewSkill = useMemo(
    () =>
      compileCustomCraftedSpell({
        id: 'preview_custom_forge',
        name: customName.trim() || defaultGeneratedName,
        core1Id,
        core2Id,
        stoneId,
        inscriptionId,
        catalystId,
        forgedAtTier: Math.max(1, hero.tier),
        createdAt: 0,
      }),
    [
      customName,
      defaultGeneratedName,
      core1Id,
      core2Id,
      stoneId,
      inscriptionId,
      catalystId,
      hero.tier,
    ]
  );

  const previewClassification = useMemo(
    () => getSkillClassification(previewSkill, effectiveAscId),
    [previewSkill, effectiveAscId]
  );

  const totalOwnedPartsCount = useMemo(
    () => ALL_SPELL_CRAFT_PARTS.reduce((sum, part) => sum + getOwnedQty(part.id), 0),
    [partsBag]
  );

  const requiredCore1 = core1Id === core2Id ? 2 : 1;
  const hasCore1 = getOwnedQty(core1Id) >= requiredCore1;
  const hasCore2 = core1Id === core2Id ? getOwnedQty(core2Id) >= 2 : getOwnedQty(core2Id) >= 1;
  const hasStone = getOwnedQty(stoneId) >= 1;
  const hasInscription = getOwnedQty(inscriptionId) >= 1;
  const hasCatalyst = getOwnedQty(catalystId) >= 1;
  const canForge =
    Boolean(onForgeCustomSpell) &&
    hasCore1 &&
    hasCore2 &&
    hasStone &&
    hasInscription &&
    hasCatalyst;

  const missingParts: string[] = [];
  if (!hasCore1 || !hasCore2) {
    if (core1Id === core2Id) {
      missingParts.push(`2× ${SPELL_CRAFT_PART_BY_ID[core1Id].shortName} Core`);
    } else {
      if (!hasCore1) missingParts.push(`${SPELL_CRAFT_PART_BY_ID[core1Id].shortName} Core`);
      if (!hasCore2) missingParts.push(`${SPELL_CRAFT_PART_BY_ID[core2Id].shortName} Core`);
    }
  }
  if (!hasStone) missingParts.push(`${SPELL_CRAFT_PART_BY_ID[stoneId].shortName} Stone`);
  if (!hasInscription) missingParts.push(`${SPELL_CRAFT_PART_BY_ID[inscriptionId].shortName} Inscription`);
  if (!hasCatalyst) missingParts.push(`${SPELL_CRAFT_PART_BY_ID[catalystId].shortName} Catalyst`);

  const totalScaleWeight = Math.max(0.1, previewEval.atkWeight + previewEval.magWeight);
  const atkPct = Math.round((previewEval.atkWeight / totalScaleWeight) * 100);
  const magPct = 100 - atkPct;

  const handleForge = () => {
    if (!canForge || !onForgeCustomSpell) return;
    onForgeCustomSpell({
      name: customName.trim() || defaultGeneratedName,
      core1Id,
      core2Id,
      stoneId,
      inscriptionId,
      catalystId,
    });
    setCustomName('');
  };

  return (
    <section className="bg-[#121620] border border-amber-400/30 rounded-2xl p-4 sm:p-5 space-y-4 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-white/10 pb-3">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#FDE68A] flex items-center gap-2">
            <Hammer className="w-4 h-4 text-[#FACC15] shrink-0" />
            <span>5-Part Spell &amp; Skill Forge</span>
          </h3>
          <p className="text-xs text-[#9AA4B2] mt-0.5 leading-relaxed">
            Assemble <strong className="text-[#E2E8F0]">2 Damage Cores</strong> +{' '}
            <strong className="text-[#E2E8F0]">1 Effect Stone</strong> (determines{' '}
            <span className="text-[#FEF08A]">ATK</span> vs <span className="text-[#7DD3FC]">MAG</span>{' '}
            scale) + <strong className="text-[#E2E8F0]">1 Inscription</strong> (Offensive, Defensive,
            Support, or Summon) + <strong className="text-[#E2E8F0]">1 Binding Catalyst</strong>.
            Components drop rarely from monsters, chests, bosses, Archons, and raids.
          </p>
        </div>
        <span className="text-xs font-mono font-semibold text-[#FDE68A] bg-[#0B0E14] border border-amber-400/30 rounded-lg px-2.5 py-1 tabular-nums shrink-0">
          {totalOwnedPartsCount} Relics Held
        </span>
      </div>

      {/* Socket Selector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Left: Parts 1–5 Selectors */}
        <div className="space-y-3">
          {/* Part 1: Damage Core I */}
          <div className="bg-[#0C1018] border border-white/10 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#FDE68A]">
                Part 1 · Damage Core I
              </span>
              <span className="text-[11px] font-mono text-[#9AA4B2]">
                Owned: <strong className={hasCore1 ? 'text-emerald-300' : 'text-rose-300'}>{getOwnedQty(core1Id)}</strong>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {SPELL_CRAFT_CORE_CATALOG.map((core) => {
                const qty = getOwnedQty(core.id);
                const selected = core1Id === core.id;
                return (
                  <button
                    key={core.id}
                    type="button"
                    onClick={() => setCore1Id(core.id)}
                    style={
                      selected
                        ? { borderColor: core.accentHex, backgroundColor: `${core.accentHex}1F` }
                        : undefined
                    }
                    className={`min-h-[36px] px-2 py-1.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-1.5 cursor-pointer ${
                      selected
                        ? 'text-[#F8FAFC]'
                        : qty > 0
                          ? 'bg-[#141A26] border-white/15 text-[#CBD5E1] hover:border-white/30'
                          : 'bg-[#0E121B] border-white/10 text-[#64748B] hover:border-white/20'
                    }`}
                    title={core.description}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <PixelElementIcon element={core.element} className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[11px] font-semibold truncate">{core.shortName}</span>
                    </span>
                    <span className="text-[10px] font-mono tabular-nums shrink-0 opacity-85">
                      ×{qty}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Part 2: Damage Core II */}
          <div className="bg-[#0C1018] border border-white/10 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#FDE68A]">
                Part 2 · Damage Core II
              </span>
              <span className="text-[11px] font-mono text-[#9AA4B2]">
                {core1Id === core2Id ? 'Dual Resonance (2× req) · ' : ''}
                Owned: <strong className={hasCore2 ? 'text-emerald-300' : 'text-rose-300'}>{getOwnedQty(core2Id)}</strong>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {SPELL_CRAFT_CORE_CATALOG.map((core) => {
                const qty = getOwnedQty(core.id);
                const selected = core2Id === core.id;
                return (
                  <button
                    key={core.id}
                    type="button"
                    onClick={() => setCore2Id(core.id)}
                    style={
                      selected
                        ? { borderColor: core.accentHex, backgroundColor: `${core.accentHex}1F` }
                        : undefined
                    }
                    className={`min-h-[36px] px-2 py-1.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-1.5 cursor-pointer ${
                      selected
                        ? 'text-[#F8FAFC]'
                        : qty > 0
                          ? 'bg-[#141A26] border-white/15 text-[#CBD5E1] hover:border-white/30'
                          : 'bg-[#0E121B] border-white/10 text-[#64748B] hover:border-white/20'
                    }`}
                    title={core.description}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <PixelElementIcon element={core.element} className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[11px] font-semibold truncate">{core.shortName}</span>
                    </span>
                    <span className="text-[10px] font-mono tabular-nums shrink-0 opacity-85">
                      ×{qty}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Part 3: Effect Stone */}
          <div className="bg-[#0C1018] border border-white/10 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#7DD3FC]">
                Part 3 · Effect Stone (Delivery)
              </span>
              <span className="text-[11px] font-mono text-[#9AA4B2]">
                Owned: <strong className={hasStone ? 'text-emerald-300' : 'text-rose-300'}>{getOwnedQty(stoneId)}</strong>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {SPELL_CRAFT_STONE_CATALOG.map((stone) => {
                const qty = getOwnedQty(stone.id);
                const selected = stoneId === stone.id;
                return (
                  <button
                    key={stone.id}
                    type="button"
                    onClick={() => setStoneId(stone.id)}
                    style={
                      selected
                        ? { borderColor: stone.accentHex, backgroundColor: `${stone.accentHex}1F` }
                        : undefined
                    }
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'text-[#F8FAFC]'
                        : qty > 0
                          ? 'bg-[#141A26] border-white/15 text-[#CBD5E1] hover:border-white/30'
                          : 'bg-[#0E121B] border-white/10 text-[#64748B] hover:border-white/20'
                    }`}
                    title={stone.description}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold truncate">{stone.shortName}</span>
                      <span className="text-[10px] font-mono tabular-nums shrink-0">×{qty}</span>
                    </div>
                    <div className="text-[9.5px] font-mono text-[#94A3B8] mt-0.5 tabular-nums">
                      ATK+{stone.atkWeight} / MAG+{stone.magWeight}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Part 4 & 5: Inscription & Binding Catalyst */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Part 4: Inscription */}
            <div className="bg-[#0C1018] border border-white/10 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-emerald-300">
                  Part 4 · Inscription
                </span>
                <span className="text-[11px] font-mono text-[#9AA4B2]">
                  ×{getOwnedQty(inscriptionId)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SPELL_CRAFT_INSCRIPTION_CATALOG.map((ins) => {
                  const qty = getOwnedQty(ins.id);
                  const selected = inscriptionId === ins.id;
                  return (
                    <button
                      key={ins.id}
                      type="button"
                      onClick={() => setInscriptionId(ins.id)}
                      style={
                        selected
                          ? { borderColor: ins.accentHex, backgroundColor: `${ins.accentHex}22` }
                          : undefined
                      }
                      className={`min-h-[36px] px-2 py-1.5 rounded-lg border text-left transition-colors flex items-center justify-between gap-1 cursor-pointer ${
                        selected
                          ? 'text-[#F8FAFC]'
                          : qty > 0
                            ? 'bg-[#141A26] border-white/15 text-[#CBD5E1]'
                            : 'bg-[#0E121B] border-white/10 text-[#64748B]'
                      }`}
                      title={ins.description}
                    >
                      <span className="text-[11px] font-semibold truncate">{ins.shortName}</span>
                      <span className="text-[10px] font-mono tabular-nums">×{qty}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Part 5: Binding Catalyst */}
            <div className="bg-[#0C1018] border border-white/10 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-purple-300">
                  Part 5 · Catalyst
                </span>
                <span className="text-[11px] font-mono text-[#9AA4B2]">
                  ×{getOwnedQty(catalystId)}
                </span>
              </div>
              <div className="space-y-1.5">
                {SPELL_CRAFT_CATALYST_CATALOG.map((cat) => {
                  const qty = getOwnedQty(cat.id);
                  const selected = catalystId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCatalystId(cat.id)}
                      style={
                        selected
                          ? { borderColor: cat.accentHex, backgroundColor: `${cat.accentHex}20` }
                          : undefined
                      }
                      className={`w-full min-h-[34px] px-2.5 py-1 rounded-lg border text-left transition-colors flex items-center justify-between gap-1.5 cursor-pointer ${
                        selected
                          ? 'text-[#F8FAFC]'
                          : qty > 0
                            ? 'bg-[#141A26] border-white/15 text-[#CBD5E1]'
                            : 'bg-[#0E121B] border-white/10 text-[#64748B]'
                      }`}
                      title={cat.description}
                    >
                      <span className="text-[11px] font-semibold truncate">{cat.shortName}</span>
                      <span className="text-[10px] font-mono text-[#94A3B8] shrink-0">
                        {cat.traitLabel} · ×{qty}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Scale Evaluator + Compiled Preview + Forge Action */}
        <div className="bg-[#0C1018] border border-amber-400/25 rounded-xl p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            {/* Parts 1-3 ATK vs MAG Scale Bar */}
            <div className="bg-[#131926] border border-white/10 rounded-xl p-3 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs font-mono">
                <span className="text-[#FEF08A] font-semibold">
                  ATK Scale Weight: {previewEval.atkWeight}
                </span>
                <span className="text-[#7DD3FC] font-semibold">
                  MAG Scale Weight: {previewEval.magWeight}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden bg-[#090D16] border border-white/10 flex">
                <div
                  style={{ width: `${atkPct}%` }}
                  className="h-full bg-[#FDE68A] transition-all"
                />
                <div
                  style={{ width: `${magPct}%` }}
                  className="h-full bg-[#38BDF8] transition-all"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[#CBD5E1]">
                <span>
                  Parts 1–3 Output:{' '}
                  <strong
                    className={
                      previewEval.scalingStat === 'atk' ? 'text-[#FEF08A]' : 'text-[#7DD3FC]'
                    }
                  >
                    {previewEval.scalingBadgeLabel}
                  </strong>
                </span>
                <span className="text-[#9AA4B2]">
                  Role: <strong className="text-[#E2E8F0]">{previewEval.inscription.shortName}</strong>
                </span>
              </div>
            </div>

            {/* Live Compiled Spell / Skill Card */}
            <div className="bg-[#151B28] border border-white/15 rounded-xl p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <SkillTypeGlyph skill={previewSkill} size="lg" ascensionId={effectiveAscId} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h4 className="text-sm sm:text-base font-bold text-[#F8FAFC] leading-tight break-words">
                        {previewSkill.name}
                      </h4>
                      <SkillAttackTypeBadge
                        skill={previewSkill}
                        displayMode="label"
                        className="px-1.5 py-0.5 text-[9.5px] font-mono font-semibold leading-none"
                        symbolClassName="w-3.5 h-2.5"
                      />
                    </div>
                    <p className="text-[11px] font-mono text-[#9AA4B2] mt-0.5 tabular-nums">
                      <span className={previewClassification.roleTextClass}>
                        {previewClassification.kindLabel}
                      </span>
                      {' · '}Tier {previewEval.effectiveTier}{' · '}
                      {previewEval.core1.shortName}
                      {previewEval.core1.id !== previewEval.core2.id
                        ? ` + ${previewEval.core2.shortName}`
                        : ' (Resonant)'}{' '}
                      ({previewEval.scalingStat.toUpperCase()})
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono font-bold text-[#7DD3FC] tabular-nums shrink-0">
                  {previewEval.resourceCost} Res
                </span>
              </div>

              <p className="text-xs text-[#CBD5E1] leading-relaxed">{previewSkill.description}</p>

              <div className="pt-2 border-t border-white/10 text-[11px] font-mono text-[#94A3B8] space-y-1">
                <div>
                  Catalyst: <span className="text-[#E2E8F0]">{previewEval.catalyst.name}</span> —{' '}
                  {previewEval.catalyst.traitLabel}
                </div>
                <div>
                  Inscription: <span className="text-[#E2E8F0]">{previewEval.inscription.name}</span>
                </div>
              </div>
            </div>

            {/* Custom Name Input */}
            <div className="space-y-1">
              <label
                htmlFor="custom-spell-forge-name"
                className="text-[11px] font-mono uppercase tracking-wider text-[#9AA4B2] block"
              >
                Custom Ability Name (Optional)
              </label>
              <input
                id="custom-spell-forge-name"
                type="text"
                maxLength={34}
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={defaultGeneratedName}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#090D16] border border-white/15 focus:border-amber-400/60 focus:outline-none text-xs sm:text-sm text-[#F8FAFC] placeholder:text-[#64748B]"
              />
            </div>
          </div>

          {/* Forge Action */}
          <div className="pt-3 border-t border-white/10 space-y-2">
            {!canForge && missingParts.length > 0 && (
              <p className="text-[11px] font-mono text-rose-300 leading-snug">
                Missing parts: {missingParts.join(' · ')}
              </p>
            )}
            <button
              type="button"
              disabled={!canForge}
              onClick={handleForge}
              className={`w-full min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                canForge
                  ? 'bg-[#FACC15] hover:bg-[#FEF08A] text-[#090D16] cursor-pointer shadow-lg'
                  : 'bg-[#181E2B] border border-white/10 text-[#64748B] cursor-not-allowed'
              }`}
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                Forge {previewEval.skillKind === 'skill' ? 'Custom Skill' : 'Custom Spell'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
