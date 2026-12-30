import type { ReactNode } from 'react';
import {
  ARCHETYPE_TREES,
  ArchetypeId,
  SkillDefinition,
  getAdaptedSkillCost,
  getSkillCooldownTurns,
  getSkillTacticalRole,
  getSkillTravelArchetype,
} from '../data/classData';
import { CLASS_CODEX_LORE, CRIMSON_MOON_DLC_ENABLED } from '../data/classCodexData';
import {
  ELEMENTAL_MYTHOS_SYNERGIES,
  ENEMY_BESTIARY,
  EnemyTemplate,
  STATUS_EFFECT_CATALOG,
  formatStatModifierBadgeText,
  getEnemyAffinities,
} from '../data/combatData';
import {
  AncestralEchoDefinition,
  ECHO_CHARGE_CRIT_OR_WEAKNESS,
  ECHO_CHARGE_STANDARD_ACTION,
  ECHO_FLAVOR_CATEGORY_LABELS,
  ECHO_FRAGMENT_ROLE_LABELS,
  LINEAGE_PROFICIENCIES,
  RESONANCE_LINE_GUIDES,
  getEchoLineageSynergyBadges,
  getSkillLineageSynergyBadges,
  isAncestralFragmentUnlocked,
} from '../data/lineageData';
import {
  computeHeroTotalStats,
  computeWeaponRuleBonuses,
  formatClassRestriction,
  getArmourPieceProfile,
  getBalancedBaseLootStats,
  getEnemyEncounterLootPools,
  getItemWeaponStatPolicy,
  getLootRarityDisplay,
  getWeaponPassiveSummary,
  getWeaponSubtypeLabel,
  isUltraMythicItem,
} from '../data/lootData';
import {
  PET_MAX_BLOCK_PCT,
  PET_ROLE_META,
  PET_TYPE_META,
  SHADOWMANCER_GHOST_PET_BUFF_PCT,
  computePetCombatValues,
  getPetDisplayName,
} from '../data/petData';
import {
  SPECIALISATION_BRACKET_META,
  SPECIALISATION_BY_ID,
  SPECIALISATION_SKILL_BY_ID,
  SpecialisationDefinition,
  getSpecCostReductionFraction,
} from '../data/specialisationData';
import { BIOMES } from '../data/worldData';
import { getEffectiveAscensionId } from '../data/ascensionData';
import {
  MAX_SKILL_SOUL_RANK,
  getRankedSkillDefinition,
  getSkillRankUpgradeCost,
  getSkillSoulPotencyMetrics,
  getSkillSoulRank,
  isSkillRankableWithSouls,
} from '../data/soulSkillLeveling';
import type {
  ClassAscensionId,
  HeroBuildState,
  LootItemTemplate,
  LootRarity,
  PetDefinition,
} from '../types/game';
import {
  ELEMENT_VISUALS,
  getSkillClassification,
  isChainSkill,
  isHolyThemedSkill,
  isMultiHitArrowsSkill,
  resolveMultiHitPartSpecs,
} from './elementVisuals';
import { getSkillAttackTypeDisplay, resolveSkillTargetingProfile } from './skillTargeting';
import { getCraftableSpellRecipe, SPELL_CRAFT_PART_BY_ID } from '../data/spellCraftingData';
import { STATUS_TAXONOMY_MAP, getStatusSourceDisplay } from '../data/combatTaxonomy';
import type { SpriteKey } from './pixelSprites';
import { PIXEL_SPRITES } from './pixelSprites';
import { isHdHeroSpriteKey } from './sprites/hdHeroSprites';
import type { PlayableClassEncyclopaediaEntry } from './SpriteManager';
import {
  CardBackSection,
  CardBulletLine,
  CardGemTheme,
  CardStatCell,
  CardTierHeader,
  EncyclopaediaCardData,
  elementToGemTheme,
  toRomanNumeral,
} from '../components/EncyclopaediaCardModal';

const BESTIARY_SPRITE_ALIASES: Record<string, SpriteKey> = {
  ymir_vane_glacial_regent: 'torngarsuk_boss',
  rime_frostbound_stalker: 'thule_frost_stalker',
  rime_glacial_wisp: 'ghost_lantern_wisp',
  rime_rimeguard_sentinel: 'glacier_wight',
  yule_goliath: 'yule_goliath',
  rime_bruiser: 'rime_bruiser',
};

export function resolveBestiarySpriteKey(enemyId: string): SpriteKey {
  if (enemyId in BESTIARY_SPRITE_ALIASES) {
    return BESTIARY_SPRITE_ALIASES[enemyId];
  }
  return (
    enemyId in PIXEL_SPRITES || isHdHeroSpriteKey(enemyId) ? enemyId : 'warrior'
  ) as SpriteKey;
}

export interface UnifiedEffectCardInput {
  id: string;
  group: string;
  groupLabel: string;
  title: string;
  shortBadge: string;
  durationSummary: string;
  description: string;
  stackingRule: string;
  cleanseRule: string;
  colorHex: string;
  statusId?: string;
  direction?: 'up' | 'down';
  sources: {
    id: string;
    name: string;
    detail: string;
    kind: string;
  }[];
  icon: ReactNode;
}

function rarityToGemTheme(
  rarityOrItem: LootRarity | Pick<LootItemTemplate, 'rarity' | 'isUltraMythic'>
): CardGemTheme {
  if (typeof rarityOrItem !== 'string') {
    if (isUltraMythicItem(rarityOrItem)) return 'rosegold';
    return rarityToGemTheme(rarityOrItem.rarity);
  }
  switch (rarityOrItem) {
    case 'Mythic':
      return 'astral';
    case 'Ornate':
      return 'curse';
    case 'Legendary':
      return 'fire';
    case 'Advanced':
      return 'water';
    case 'Standard':
      return 'emerald';
    default:
      return 'physical';
  }
}

export function buildSkillCardData(
  rawSk: SkillDefinition,
  hero: HeroBuildState,
  purchasedSet: Set<string>,
  unlockedSubSet: Set<string>,
  unlockedSpecSet: Set<string>,
  equippedSkillSet: Set<string>,
  ascensionIdOverride?: ClassAscensionId | null
): EncyclopaediaCardData {
  const isRankable = isSkillRankableWithSouls(rawSk);
  const soulRank = isRankable ? getSkillSoulRank(hero.skillRanks, rawSk.id) : 1;
  const sk = soulRank > 1 ? getRankedSkillDefinition(rawSk, soulRank) : rawSk;
  const soulPotency = getSkillSoulPotencyMetrics(soulRank);
  const nextRankCost = isRankable ? getSkillRankUpgradeCost(soulRank) : null;
  const elVis = ELEMENT_VISUALS[sk.element];
  const resolvedAscId =
    ascensionIdOverride !== undefined ? ascensionIdOverride : getEffectiveAscensionId(hero);
  const skInfo = getSkillClassification(sk, resolvedAscId);
  const basis = skInfo.scalingShortTag;
  const hasCostReduction = getSpecCostReductionFraction(hero);
  const weaponSpellCostPct = computeWeaponRuleBonuses(hero).spellCostModifierPct;
  const adaptedCost = getAdaptedSkillCost(sk, hero.archetype, hasCostReduction, resolvedAscId, weaponSpellCostPct, {
    heroTier: hero.tier,
    skillRank: soulRank,
  });
  const isShop = sk.source === 'shop';
  const isCrafted = sk.source === 'crafted';
  const isSpec = sk.source === 'specialisation';
  const craftedRecipe = isCrafted ? getCraftableSpellRecipe(sk.id) : undefined;
  const attackTypeDisplay = getSkillAttackTypeDisplay(sk);
  const targetingProfile = resolveSkillTargetingProfile(sk);
  const isHoly = isHolyThemedSkill(sk);
  const isMultiArrows = isMultiHitArrowsSkill(sk);
  const isChain = isChainSkill(sk);
  const multiHitParts = isMultiArrows ? resolveMultiHitPartSpecs(sk) : [];
  const parentSpec = isSpec ? SPECIALISATION_BY_ID[sk.milestoneId] : undefined;
  const isUnlocked =
    isShop
      ? purchasedSet.has(sk.id)
      : isCrafted
      ? (hero.craftedSpellIds ?? []).includes(sk.id)
      : isSpec
      ? unlockedSpecSet.has(sk.milestoneId) && hero.tier >= (parentSpec?.minTier ?? sk.tierUnlock)
      : true;
  const isEquipped = equippedSkillSet.has(sk.id);

  const tierRoman = toRomanNumeral(sk.tierUnlock);
  const isSummon = Boolean(sk.summon);
  const archetypeLabel =
    sk.archetype === 'blood_mage'
      ? 'Blood Mage'
      : sk.archetype === 'mage'
      ? 'Omnimancer'
      : sk.archetype === 'shadowmancer'
      ? 'Shadowmancer'
      : sk.archetype === 'monk'
      ? 'Monk'
      : sk.archetype === 'sword_dancer'
      ? 'Sword-Dancer'
      : sk.archetype === 'skald'
      ? 'Skald'
      : sk.archetype === 'universal'
      ? sk.allowedArchetypes?.length
        ? sk.allowedArchetypes.map((a) => ARCHETYPE_TREES[a]?.title.split(' ')[0] ?? a).join(' · ')
        : 'Shared'
      : sk.archetype.charAt(0).toUpperCase() + sk.archetype.slice(1);

  const kindLabel = isSummon
    ? `Summon ${skInfo.kindLabel}`
    : `${skInfo.subtype} ${skInfo.supportGroupLabel}`;

  const subtitle = isShop
    ? `Tier ${tierRoman} ${kindLabel}`
    : isCrafted
    ? `Tier ${tierRoman} Crafted Spell · ${kindLabel}`
    : isSpec
    ? `Tier ${tierRoman} ${parentSpec?.name ?? 'Sub-Class'} · ${kindLabel}`
    : `${archetypeLabel} · Rank ${soulRank}/${MAX_SKILL_SOUL_RANK} · ${kindLabel}`;

  const frontBullets: CardBulletLine[] = [];

  const tacticalRoleLabel = getSkillTacticalRole(sk).replace(/_/g, ' ');
  const travelLabel = getSkillTravelArchetype(sk).replace(/_/g, ' ');

  if (sk.summon) {
    const costParts: string[] = [];
    if (sk.hpCostPct && sk.hpCostPct > 0) {
      costParts.push(`${Math.round(sk.hpCostPct * 100)}% Max HP`);
    }
    if (adaptedCost > 0) {
      costParts.push(`${adaptedCost} ${sk.resourceLabel}`);
    }
    frontBullets.push({
      label: 'Summoning Cost',
      text: `${costParts.length > 0 ? costParts.join(' · ') : 'Free Cast'}`,
    });
    frontBullets.push({
      label: 'Persistence',
      text: `Until Slain (${Math.round(sk.summon.guardSharePct * 100)}% Intercept)`,
    });

    const summonSubBullets: { label: string; text: string }[] = [];
    if (sk.summon.aiToolkit && sk.summon.aiToolkit.length > 0) {
      for (const ai of sk.summon.aiToolkit) {
        if (ai.syphonTargetHpPct) {
          summonSubBullets.push({
            label: ai.name,
            text: `Drains ${Math.round(ai.syphonTargetHpPct * 100)}% of target's HP per hit, healing the Blood Mage.`,
          });
        } else if (ai.critOneUpAllSummonsAndHero) {
          summonSubBullets.push({
            label: ai.name,
            text: 'Grants +15% Critical Strike Chance to all summoned creatures and the hero.',
          });
        } else {
          const extras: string[] = [ai.powerMult > 0 ? `${Math.round(ai.powerMult * 100)}% Volley strike` : 'Bolster Rite'];
          if (ai.selfBuffStatMod) {
            extras.push(`+${ai.selfBuffStatMod.pct}% Hero ${ai.selfBuffStatMod.stat.toUpperCase()}`);
          }
          if (ai.grantComboStacks) {
            extras.push(`+${ai.grantComboStacks} Shadow Combo${ai.grantComboStacks > 1 ? 's' : ''}`);
          }
          if (ai.wardGainPct) extras.push(`+${Math.round(ai.wardGainPct * 100)}% Ward`);
          if (ai.healHeroPct) extras.push(`+${Math.round(ai.healHeroPct * 100)}% Hero HP`);
          if (ai.bonusStatus) extras.push(`Applies ${STATUS_EFFECT_CATALOG[ai.bonusStatus]?.label ?? ai.bonusStatus}`);
          summonSubBullets.push({
            label: ai.name,
            text: extras.join(' · '),
          });
        }
      }
    } else {
      const auraText = sk.summon.auraStat
        ? `+${sk.summon.auraStat.pct}% ${sk.summon.auraStat.stat.toUpperCase()} aura`
        : `${Math.round(sk.summon.powerMultiplier * 100)}% Volley power`;
      const hitStatus = sk.summon.statusOnHit
        ? ` · ${Math.round(sk.summon.statusOnHit.chance * 100)}% ${STATUS_EFFECT_CATALOG[sk.summon.statusOnHit.id].label}`
        : '';
      summonSubBullets.push({
        label: sk.summon.spawnCount === 2 ? `2× ${sk.summon.name}` : sk.summon.name,
        text: `${auraText}${hitStatus}`,
      });
    }

    frontBullets.push({
      label: 'Skills',
      text: sk.summon.spawnCount === 2 ? 'Twin Companion Pact' : `${sk.summon.role.toUpperCase()} Pact`,
      subBullets: summonSubBullets,
    });
  } else {
    const costLabel =
      sk.hpCostPct && sk.hpCostPct > 0
        ? `${Math.round(sk.hpCostPct * 100)}% Max HP${adaptedCost > 0 ? ` + ${adaptedCost} ${sk.resourceLabel}` : ''}`
        : `${adaptedCost} ${sk.resourceLabel}`;
    frontBullets.push({
      label: 'Cast Cost',
      text: `${costLabel}`,
    });
    frontBullets.push({
      label: 'Role & Attack Type',
      text: `${attackTypeDisplay.label} · ${tacticalRoleLabel.toUpperCase()} · ${skInfo.subtype} · Scales: ${skInfo.scalingLabel} · Motion: ${travelLabel}`,
    });
    if (isMultiArrows && multiHitParts.length > 0) {
      frontBullets.push({
        label: 'Arrowhead Points',
        text: multiHitParts.map((p, i) => `Hit ${i + 1}: ${p.label}`).join(' · '),
      });
    } else if (isChain) {
      frontBullets.push({
        label: 'Chain Ricochet',
        text: `Bounces across up to ${targetingProfile.chainTargets} enemies (${Math.round(targetingProfile.chainDecayPct * 100)}% per bounce).`,
      });
    } else if (targetingProfile.mode === 'cleave' && sk.powerMultiplier > 0) {
      frontBullets.push({
        label: 'Slashing Cleave',
        text: `Full strike on primary target + ${Math.round(targetingProfile.splashPct * 100)}% sweeping splash to all other enemies.`,
      });
    } else if (targetingProfile.mode === 'aoe' && sk.powerMultiplier > 0) {
      frontBullets.push({
        label: 'Area Impact',
        text: `${skInfo.subtype === 'Crush' ? 'Downward pummel & shockwave' : 'All-enemy wave'} (${Math.round(targetingProfile.aoeScale * 100)}% vs secondary foes).`,
      });
    }
    frontBullets.push({
      label: 'Potency',
      text:
        sk.powerMultiplier > 0
          ? `${Math.round(sk.powerMultiplier * 100)}% ${skInfo.subtype} (${basis})`
          : sk.wardDamageAbsorbPct
          ? sk.channeledWardTurns
            ? `${sk.wardDamageAbsorbPct}% DMG Absorbed (${sk.channeledWardTurns}T Channeled · ${basis})`
            : `${sk.wardDamageAbsorbPct}% DMG Absorbed (${sk.wardDurationTurns ?? 2}T Ward · ${basis})`
          : sk.healPct
          ? `Restores ${Math.round(sk.healPct * 100)}% Max HP (${basis})`
          : `${skInfo.subtype} Support (${basis})`,
    });

    const effectParts: string[] = [];
    if (sk.wardDamageAbsorbPct) {
      effectParts.push(
        sk.channeledWardTurns
          ? `Channeled ${sk.channeledWardTurns} Turns · ${sk.wardDamageAbsorbPct}% Ward Absorb`
          : `Ward Barrier: ${sk.wardDamageAbsorbPct}% DMG Absorbed (${sk.wardDurationTurns ?? 2}T)`
      );
    }
    if (sk.wardGainPct) {
      effectParts.push(`+${Math.round(sk.wardGainPct * 100)}% Max Ward (RES-Scaled)`);
    }
    if (sk.comboBuilder) {
      effectParts.push(
        `+${sk.comboBuilder.stacks} Combo${sk.comboBuilder.bonusOnCrit ? ` (+${sk.comboBuilder.bonusOnCrit} on Crit)` : ''}`
      );
    }
    if (sk.comboFinisher) {
      effectParts.push(
        `Finisher: +${sk.comboFinisher.damageBonusPctPerStack}% DMG & +${sk.comboFinisher.critChancePerStack}% Crit / Combo`
      );
    }
    if (sk.appliesStatus) {
      effectParts.push(
        `${Math.round((sk.statusChance ?? 1) * 100)}% ${getStatusSourceDisplay(sk.appliesStatus)}`
      );
    }
    if (sk.secondaryStatus) {
      effectParts.push(
        `${Math.round(sk.secondaryStatus.chance * 100)}% ${getStatusSourceDisplay(sk.secondaryStatus.id)}`
      );
    }
    if (sk.ignoresStunResistance) {
      effectParts.push('Ignores Stun Resistance (Stuns Raids)');
    }
    if (sk.selfBuff) {
      effectParts.push(sk.selfBuff === 'shadow_evade' ? 'Shadow Evade (2T)' : 'Ward Guard (2T)');
    }
    if (sk.statModifiers && sk.statModifiers.length > 0) {
      effectParts.push(
        sk.statModifiers
          .map((m) => {
            const chanceTag = m.chance !== undefined && m.chance < 1 ? ` (${Math.round(m.chance * 100)}%)` : '';
            return `${m.target === 'self' ? 'Hero' : 'Enemy'} ${formatStatModifierBadgeText(m)}${chanceTag}`;
          })
          .join(', ')
      );
    }
    if (sk.packCommand) {
      effectParts.push(`+${sk.packCommand.perSummonBonusPct}%/Summon`);
    }
    frontBullets.push({
      label: effectParts.length > 0 ? 'Effects' : 'Scaling',
      text: effectParts.length > 0 ? effectParts.join(' · ') : `${basis} · ${elVis.label} Aspect`,
    });
  }

  const customOriginParts = sk.craftedComponents
    ? [
        SPELL_CRAFT_PART_BY_ID[sk.craftedComponents.core1Id]?.name,
        SPELL_CRAFT_PART_BY_ID[sk.craftedComponents.core2Id]?.name,
        SPELL_CRAFT_PART_BY_ID[sk.craftedComponents.stoneId]?.name,
        SPELL_CRAFT_PART_BY_ID[sk.craftedComponents.inscriptionId]?.name,
        SPELL_CRAFT_PART_BY_ID[sk.craftedComponents.catalystId]?.name,
      ].filter(Boolean)
    : [];

  const originLabel = isShop
    ? 'Arcanum Shop'
    : sk.craftedComponents
      ? `5-Part Spell & Skill Forge (${customOriginParts.join(' + ')})`
      : isCrafted
        ? `Arcane Spell Crafting (${craftedRecipe?.vellumCost ?? 0} Arcane Vellum)`
        : isSpec
          ? `Sub-Class: ${parentSpec?.name ?? 'Specialisation'}`
          : `${ARCHETYPE_TREES[sk.archetype as ArchetypeId].title}`;
  const lineageBadges = getSkillLineageSynergyBadges(sk, hero.archetype);
  const activeLineage = LINEAGE_PROFICIENCIES[hero.archetype];
  const matchingSynergies = ELEMENTAL_MYTHOS_SYNERGIES.filter((r) => r.triggerElement === sk.element);

  const backSections: CardBackSection[] = [
    {
      heading: 'Provenance & Heritage',
      items: [
        { title: 'Origin', detail: originLabel },
        ...(isRankable
          ? [
              {
                title: 'Soul Skill Leveling',
                detail:
                  soulRank >= MAX_SKILL_SOUL_RANK
                    ? `Rank ${soulRank}/${MAX_SKILL_SOUL_RANK} (Max Mastery) · +${soulPotency.damagePotencyBonusPct}% Damage, +${soulPotency.sustainPotencyBonusPct}% Heal/Ward`
                    : `Rank ${soulRank}/${MAX_SKILL_SOUL_RANK}${
                        soulRank > 1
                          ? ` (+${soulPotency.damagePotencyBonusPct}% Damage, +${soulPotency.sustainPotencyBonusPct}% Heal/Ward)`
                          : ' (Base Potency)'
                      } · Next Rank: ${nextRankCost?.toLocaleString() ?? '—'} Souls`,
              },
            ]
          : []),
        {
          title: `Lineage (${activeLineage.title})`,
          detail:
            lineageBadges.length > 0
              ? lineageBadges.join(' · ')
              : 'Universal Resonance Alignment',
        },
        {
          title: 'Type, Role & Motion',
          detail: `${skInfo.supportGroupLabel} · ${tacticalRoleLabel.toUpperCase()} · Motion: ${travelLabel} · ${skInfo.scalingLabel} — ${skInfo.scalingFormulaNote}`,
        },
      ],
    },
  ];

  if (matchingSynergies.length > 0) {
    backSections.push({
      heading: 'Elemental Synergy Lore',
      items: matchingSynergies.map((syn) => ({
        title: syn.name,
        detail: `Resonates against targets afflicted with ${syn.requiredStatus.toUpperCase()}.`,
        accentColor: '#FDE68A',
      })),
    });
  }

  const hangTagValue =
    isCrafted && craftedRecipe
      ? `${craftedRecipe.vellumCost} Vellum`
      : isShop && sk.goldCost !== undefined
      ? `${sk.goldCost.toLocaleString()} G`
      : adaptedCost > 0
      ? `${adaptedCost} ${sk.resourceLabel}`
      : sk.hpCostPct
      ? `${Math.round(sk.hpCostPct * 100)}% HP`
      : isRankable
      ? `Rank ${soulRank}/${MAX_SKILL_SOUL_RANK}`
      : `Tier ${tierRoman}`;

  const spriteKey =
    sk.summon && sk.summon.sprite in PIXEL_SPRITES
      ? (sk.summon.sprite as SpriteKey)
      : undefined;

  const frontStatCells: CardStatCell[] = [
    isRankable
      ? {
          label: 'Soul Rank',
          value: `Rank ${soulRank}/${MAX_SKILL_SOUL_RANK}`,
          sublabel:
            soulRank >= MAX_SKILL_SOUL_RANK
              ? `Max (+${soulPotency.damagePotencyBonusPct}% DMG)`
              : soulRank > 1
              ? `+${soulPotency.damagePotencyBonusPct}% DMG · Next ${nextRankCost?.toLocaleString()}`
              : `Next: ${nextRankCost?.toLocaleString()} Souls`,
          tone: 'amber',
        }
      : {
          label: 'Tier',
          value: `Tier ${tierRoman}`,
          sublabel: `Lv. ${sk.levelReq ?? 1}+ Req`,
          tone: 'amber',
        },
    {
      label: 'Potency',
      value:
        sk.powerMultiplier > 0
          ? `${Math.round(sk.powerMultiplier * 100)}%`
          : sk.healPct
          ? `+${Math.round(sk.healPct * 100)}% HP`
          : 'Utility',
      sublabel: basis,
      tone: 'crimson',
    },
    {
      label: 'Cost',
      value:
        sk.hpCostPct && sk.hpCostPct > 0
          ? `${Math.round(sk.hpCostPct * 100)}% HP`
          : `${adaptedCost}`,
      sublabel: sk.hpCostPct && sk.hpCostPct > 0 ? 'Max HP Pact' : sk.resourceLabel,
      tone: 'violet',
    },
  ];

  const secondaryElLabel =
    sk.secondaryElement && sk.secondaryElement !== sk.element
      ? ELEMENT_VISUALS[sk.secondaryElement]?.label
      : null;
  const aspectSublabel = `${isHoly ? 'Holy (White & Gold)' : elVis.label}${
    secondaryElLabel ? ` + ${secondaryElLabel}` : ''
  }`;

  return {
    id: `skill-${sk.id}`,
    title: sk.name,
    subtitle,
    romanTier: isRankable ? `R${soulRank}` : tierRoman,
    gemTheme: isHoly ? 'holy' : elementToGemTheme(sk.element),
    statusText: isEquipped ? 'Equipped in Loadout' : isUnlocked ? 'Unlocked' : 'Locked',
    hangTagValue,
    visual: spriteKey
      ? { kind: 'sprite', sprite: spriteKey, aura: false }
      : {
          kind: 'skill',
          skill: sk,
          ascensionId: resolvedAscId,
          sublabel: aspectSublabel,
        },
    headerSkill: { skill: sk, ascensionId: resolvedAscId },
    frontStatCells,
    frontBullets,
    frontFlipLabel: 'Lore',
    backTierHeader: {
      tierLabel: isRankable
        ? `Rank ${soulRank}/${MAX_SKILL_SOUL_RANK} · ${kindLabel}`
        : `Tier ${tierRoman} (${sk.tierUnlock}/10) · ${kindLabel}`,
      rankLabel: archetypeLabel,
      weaknessLabel: `${aspectSublabel} Aspect`,
    },
    backSummary: sk.description,
    backSections,
  };
}

export function buildEchoCardData(
  echo: AncestralEchoDefinition,
  hero: HeroBuildState,
  equippedEchoSet: Set<string>
): EncyclopaediaCardData {
  const elVis = ELEMENT_VISUALS[echo.element];
  const echoBadges = getEchoLineageSynergyBadges(echo, hero.archetype);
  const isFragmentUnlocked = isAncestralFragmentUnlocked(echo, hero.unlockedSubClasses);
  const isEquipped = equippedEchoSet.has(echo.id);
  const roleLabel = ECHO_FRAGMENT_ROLE_LABELS[echo.fragmentRole];
  const flavorLabel = ECHO_FLAVOR_CATEGORY_LABELS[echo.flavorCategory];
  const pairedLines = RESONANCE_LINE_GUIDES.filter((g) => g.roles.includes(echo.fragmentRole));
  const activeLineage = LINEAGE_PROFICIENCIES[hero.archetype];

  const frontStatCells: CardStatCell[] = [
    {
      label: 'Uses',
      value: `${echo.usesPerBattle} / Fight`,
      sublabel: echo.freeTurn ? 'Free Turn' : 'Action Cost',
      tone: 'violet',
    },
    {
      label: 'Role',
      value: roleLabel,
      sublabel: flavorLabel,
      tone: 'amber',
    },
    {
      label: 'Charge',
      value: `+${ECHO_CHARGE_STANDARD_ACTION}% / +${ECHO_CHARGE_CRIT_OR_WEAKNESS}%`,
      sublabel: 'Action / Crit',
      tone: 'sky',
    },
  ];

  const frontBullets: CardBulletLine[] = [
    {
      label: 'Resonance Role',
      text: `${roleLabel} (${echo.usesPerBattle}/Fight${echo.freeTurn ? ' · Free Turn' : ''})`,
    },
    {
      label: `Lineage (${activeLineage.title})`,
      text: echoBadges.length > 0 ? echoBadges.join(' · ') : 'Base Resonance',
    },
  ];

  const backSections: CardBackSection[] = [
    {
      heading: 'Ancestral Origin',
      items: [
        {
          title: echo.sourceClassTitle,
          detail: `${flavorLabel} Resonance Fragment`,
          rightText: elVis.label,
        },
      ],
    },
    ...pairedLines.map((line) => ({
      heading: `${line.lineName} · ${line.ultimateName}`,
      prose: `${line.peakRule} Partial Cast (<100%): ${line.partialRule}`,
      items: [
        {
          title: 'Resonance Pairing',
          detail: line.pairingLabel,
          accentColor: line.accentHex,
        },
      ],
    })),
  ];

  return {
    id: `echo-${echo.id}`,
    title: echo.name,
    subtitle: `Ancestral Echo · ${echo.title}`,
    romanTier: '∞',
    gemTheme: 'curse',
    statusText: isEquipped ? 'Slotted Echo' : isFragmentUnlocked ? 'Unlocked Fragment' : `Unlock ${echo.sourceClassTitle}`,
    hangTagValue: `${echo.usesPerBattle}/Fight`,
    visual: { kind: 'element', element: echo.element, sublabel: elVis.label },
    frontStatCells,
    frontBullets,
    frontFlipLabel: 'Lore',
    backSummary: echo.description,
    backSections,
  };
}

export function buildEnemyCardData(
  enemy: EnemyTemplate,
  killCount: number
): EncyclopaediaCardData {
  const discovered = killCount > 0;
  const biomeInfo = BIOMES[enemy.biome];
  const weakVis = ELEMENT_VISUALS[enemy.weakness];
  const enemyPools = getEnemyEncounterLootPools({
    id: enemy.id,
    tier: enemy.tier,
    isBoss: enemy.isBoss,
    biome: enemy.biome,
  });
  const mythics = [...enemyPools.ultraMythicPool, ...enemyPools.mythicPool];
  const gearSeen = new Set<string>();
  const gear = [...enemyPools.normalPool, ...enemyPools.trophyPool].filter((item) => {
    if (item.rarity === 'Mythic' || gearSeen.has(item.templateId)) return false;
    gearSeen.add(item.templateId);
    return true;
  });
  const nonMythicRarityRange =
    enemyPools.tier === 'realm_boss_or_raid' || enemyPools.tier === 'event_raid'
      ? 'Standard → Ornate'
      : 'Basic → Ornate';
  const soulsDrop = enemy.isBoss
    ? Math.min(2400, 120 + enemy.tier * 180) * 2
    : Math.min(450, Math.max(20, Math.round(enemy.xpReward * 0.4)));

  const spriteKey = resolveBestiarySpriteKey(enemy.id);
  const tierRoman = toRomanNumeral(enemy.tier);

  const enemyAffinities = getEnemyAffinities(enemy);
  const affSummaryParts: string[] = [`Weak: ${weakVis.label} (+25%)`];
  if (enemyAffinities.resistantElements.length > 0) {
    affSummaryParts.push(
      `Resists: ${enemyAffinities.resistantElements.map((el) => ELEMENT_VISUALS[el].shortLabel).join('/')}`
    );
  }
  if (enemyAffinities.immuneElements.length > 0) {
    affSummaryParts.push(
      `Element Immune: ${enemyAffinities.immuneElements.map((el) => ELEMENT_VISUALS[el].shortLabel).join('/')}`
    );
  }
  if (enemyAffinities.statusImmunities.length > 0) {
    affSummaryParts.push(
      `Status Immune: ${enemyAffinities.statusImmunities.map((st) => STATUS_EFFECT_CATALOG[st]?.label ?? st).join('/')}`
    );
  }

  const frontBullets: CardBulletLine[] = discovered
    ? [
        {
          label: 'Region & Habitat',
          text: `${biomeInfo?.countryLabel ?? 'Unknown Region'}${enemy.habitat ? ` · ${enemy.habitat}` : ''}`,
        },
        {
          label: 'Classification',
          text: `${enemy.category ?? 'Entity'}${enemy.isBoss ? ' · Apex Boss' : ''}${
            enemy.faction ? ` · ${enemy.faction}` : ''
          }`,
        },
        {
          label: 'Affinities',
          text: affSummaryParts.join(' · '),
        },
        {
          label: 'Lore',
          text: enemy.lore ?? 'Ancient regional entity of Pangaea Aeterna.',
        },
      ]
    : [
        {
          label: 'Habitat',
          text: `${biomeInfo?.countryLabel ?? 'Unknown Region'}${enemy.habitat ? ` · ${enemy.habitat}` : ''}`,
        },
        {
          label: 'Classification',
          text: `${enemy.category ?? 'Entity'}${enemy.isBoss ? ' · Apex Boss' : ''}`,
        },
        {
          label: 'Status',
          text: 'Defeat this entity in combat to unseal its stats, weakness, and loot table.',
        },
      ];

  const sigEl = ELEMENT_VISUALS[enemy.signatureSkill.element];
  const sigStatus = enemy.signatureSkill.appliesStatus
    ? STATUS_EFFECT_CATALOG[enemy.signatureSkill.appliesStatus]?.label
    : undefined;
  const combatPowerIndex = Math.round(
    enemy.hp * 0.12 + enemy.atk * 2.4 + enemy.mag * 2.2 + enemy.def * 1.8 + enemy.spd * 1.5
  );

  const backTierHeader: CardTierHeader = {
    tierLabel: `Tier ${tierRoman} (${enemy.tier}/10) · ${enemy.isBoss ? 'Apex Boss' : 'Bestiary Mob'}`,
    rankLabel: `Lv. ${enemy.level}${enemy.category ? ` · ${enemy.category}` : ''}`,
    habitatLabel: `${biomeInfo?.countryLabel ?? 'Unknown Region'}${
      enemy.habitat ? ` · ${enemy.habitat}` : ''
    }`,
    weaknessLabel: discovered ? `Weak: ${weakVis.label} (+25%)` : 'Sealed Weakness',
  };

  const backStatCells: CardStatCell[] = [
    {
      label: 'HP',
      value: discovered ? enemy.hp.toLocaleString() : '???',
      sublabel: 'Vitality Pool',
      tone: 'emerald',
    },
    {
      label: 'Attack',
      value: discovered ? enemy.atk.toLocaleString() : '???',
      sublabel: 'Physical ATK',
      tone: 'crimson',
    },
    {
      label: 'Tier',
      value: `Tier ${tierRoman} (${enemy.tier})`,
      sublabel: `Lv. ${enemy.level} ${enemy.isBoss ? 'Boss' : 'Mob'}`,
      tone: 'amber',
    },
    {
      label: 'Magic',
      value: discovered ? enemy.mag.toLocaleString() : '???',
      sublabel: 'Arcane MAG',
      tone: 'violet',
    },
    {
      label: 'Defense',
      value: discovered ? enemy.def.toLocaleString() : '???',
      sublabel: 'Armor DEF',
      tone: 'sky',
    },
    {
      label: 'Speed',
      value: discovered ? enemy.spd.toLocaleString() : '???',
      sublabel: 'Turn SPD',
      tone: 'obsidian',
    },
  ];

  const backSections: CardBackSection[] = [];
  if (discovered) {
    const profileItems: CardBackSection['items'] = [
      {
        title: `Signature: ${enemy.signatureSkill.name}`,
        detail: `${sigEl.label} Strike · ${Math.round(enemy.signatureSkill.multiplier * 100)}% Scaling${
          sigStatus ? ` · Applies ${sigStatus}` : ''
        }`,
        rightText: `${Math.round(enemy.signatureSkill.multiplier * 100)}%`,
        accentColor: sigEl.accentHex,
      },
      {
        title: 'Tactical Weakness',
        detail: `${weakVis.label} Element exploits this foe`,
        rightText: '+25% DMG',
        accentColor: weakVis.accentHex,
      },
      ...(enemyAffinities.resistantElements.length > 0
        ? [
            {
              title: 'Elemental Resistances',
              detail: `${enemyAffinities.resistantElements
                .map((el) => ELEMENT_VISUALS[el].label)
                .join(', ')} attacks deal half damage`,
              rightText: '-50% DMG',
              accentColor: '#F59E0B',
            },
          ]
        : []),
      ...(enemyAffinities.immuneElements.length > 0
        ? [
            {
              title: 'Elemental Immunities',
              detail: `Completely immune to ${enemyAffinities.immuneElements
                .map((el) => ELEMENT_VISUALS[el].label)
                .join(', ')} damage`,
              rightText: '0% DMG',
              accentColor: '#EF4444',
            },
          ]
        : []),
      ...(enemyAffinities.statusImmunities.length > 0
        ? [
            {
              title: 'Status Immunities',
              detail: `Cannot be afflicted with ${enemyAffinities.statusImmunities
                .map((st) => STATUS_EFFECT_CATALOG[st]?.label ?? st)
                .join(', ')}`,
              rightText: 'Immune',
              accentColor: '#FB7185',
            },
          ]
        : []),
      {
        title: 'Threat Rating',
        detail: enemy.faction ? `Allegiance: ${enemy.faction}` : 'Regional Combat Threat Index',
        rightText: `${combatPowerIndex.toLocaleString()} PWR`,
      },
    ];

    if (enemy.bossPhases && enemy.bossPhases.length > 0) {
      for (const ph of enemy.bossPhases) {
        profileItems.push({
          title: `Phase ${ph.phase}: ${ph.title} (≤${ph.hpThresholdPct}% HP)`,
          detail: ph.mechanic,
          rightText: `+${ph.atkBoostPct}% ATK · +${ph.spdBoost} SPD`,
          accentColor: '#FDBA74',
        });
      }
    }

    backSections.push({
      heading: enemy.isBoss ? 'Boss Arsenal & Phase Escalation' : 'Combat Profile & Signature Move',
      items: profileItems,
    });

    backSections.push({
      heading: 'Encounter Bounties',
      items: [
        { title: 'Experience Yield', rightText: `+${enemy.xpReward.toLocaleString()} XP`, accentColor: '#93C5FD' },
        { title: 'Gold Bounty', rightText: `+${enemy.goldReward.toLocaleString()} G`, accentColor: '#FDE68A' },
        { title: 'Soul Yield', rightText: `+${soulsDrop.toLocaleString()} Souls`, accentColor: '#C084FC' },
        { title: 'Species Slain', rightText: `${killCount.toLocaleString()}×`, accentColor: '#34D399' },
      ],
    });

    if (mythics.length > 0) {
      backSections.push({
        heading: 'Mythic Relics',
        items: mythics.map((m) => {
          const mStyle = getLootRarityDisplay(m);
          return {
            title: m.name,
            detail: `${mStyle.label} · ${m.slot} · ${formatClassRestriction(m)}`,
            rightText: m.isUltraMythic
              ? 'Ultra-Mythic'
              : m.isRaidMythic
                ? 'Raid Mythic'
                : 'Mythic Drop',
            accentColor: mStyle.hex,
          };
        }),
      });
    }
    backSections.push({
      heading: `${enemy.isBoss ? 'Boss Gear Drop Pool' : 'Mob Gear Drop Pool'} (${gear.length} · ${nonMythicRarityRange})`,
      items: gear.map((item) => ({
        title: item.name,
        detail: `${nonMythicRarityRange} · ${item.slot} · ${formatClassRestriction(item)}`,
        rightText: nonMythicRarityRange,
        accentColor: '#EF4444',
      })),
    });
  } else {
    backSections.push({
      heading: 'Sealed Bestiary Record',
      prose: `Seek this ${enemy.isBoss ? 'boss' : 'creature'} across ${biomeInfo?.countryLabel ?? 'Pangaea Aeterna'} to unseal its HP, Attack, Defense, Signature Skill, and drop table.`,
      items: [],
    });
  }

  return {
    id: `enemy-${enemy.id}`,
    title: discovered ? enemy.name : 'Undiscovered Entity',
    subtitle: `${enemy.category ?? 'Entity'}${enemy.isBoss ? ' Boss' : ''} · ${biomeInfo?.countryLabel ?? 'Unknown Region'}`,
    romanTier: enemy.isBoss ? `${tierRoman}★` : tierRoman,
    gemTheme: enemy.isBoss ? 'astral' : elementToGemTheme(enemy.weakness),
    statusText: discovered ? `Discovered · Slain ${killCount.toLocaleString()}×` : 'Undiscovered Entity',
    hangTagValue: enemy.isBoss ? 'Apex Boss' : enemy.category ?? `Tier ${tierRoman}`,
    visual: { kind: 'sprite', sprite: spriteKey, undiscovered: !discovered, aura: enemy.isBoss },
    frontBullets,
    frontFlipLabel: 'Stats',
    backTierHeader,
    backStatCells,
    backSections,
  };
}

export function buildEffectCardData(eff: UnifiedEffectCardInput): EncyclopaediaCardData {
  const gemTheme: CardGemTheme =
    eff.group === 'perm_buff'
      ? 'emerald'
      : eff.group === 'temp_buff'
      ? 'water'
      : eff.group === 'perm_debuff'
      ? 'blood'
      : eff.group === 'temp_debuff'
      ? 'fire'
      : eff.statusId === 'burning'
      ? 'fire'
      : eff.statusId === 'drenched' || eff.statusId === 'slowed' || eff.statusId === 'shielded' || eff.statusId === 'guard_stance'
      ? 'water'
      : eff.statusId === 'venom' || eff.statusId === 'shadow_evade' || eff.statusId === 'summon_companion'
      ? 'emerald'
      : eff.statusId === 'cursed'
      ? 'curse'
      : eff.statusId === 'suspended'
      ? 'astral'
      : eff.statusId === 'stunned'
      ? 'storm'
      : 'blood';

  const isPermanent = eff.durationSummary.includes('Entire Battle') || eff.durationSummary.includes('∞');
  const statusTax =
    eff.statusId && eff.statusId in STATUS_TAXONOMY_MAP
      ? STATUS_TAXONOMY_MAP[eff.statusId as keyof typeof STATUS_TAXONOMY_MAP]
      : undefined;

  return {
    id: `effect-${eff.id}`,
    title: eff.title,
    subtitle: eff.groupLabel,
    romanTier: isPermanent ? '∞' : 'III',
    gemTheme,
    statusText: `${eff.sources.length} Known Source${eff.sources.length === 1 ? '' : 's'}`,
    hangTagValue: eff.shortBadge,
    visual: {
      kind: 'effect',
      icon: eff.icon,
      accentHex: eff.colorHex,
      badgeText: eff.shortBadge,
    },
    frontBullets: [
      ...(statusTax
        ? [
            {
              label: 'Type & Scaling',
              text: `${statusTax.categoryLabel} · Source: ${statusTax.sourceDisplay} · Scales: ${statusTax.scalingLabel}`,
            },
          ]
        : []),
      { label: 'Duration & Range', text: eff.durationSummary },
      { label: 'Combat Rule', text: eff.description },
      { label: 'Stacking & Cleanse', text: `${eff.stackingRule} ${eff.cleanseRule}` },
    ],
    backSummary: eff.description,
    backSections: [
      {
        heading: `Granted / Inflicted By (${eff.sources.length})`,
        items:
          eff.sources.length > 0
            ? eff.sources.map((s) => ({
                title: s.name,
                detail: s.kind,
                rightText: s.detail,
              }))
            : [{ title: 'Core Combat Stance / Inherent Rule', detail: eff.cleanseRule }],
      },
    ],
  };
}

export function buildClassCardData(
  c: PlayableClassEncyclopaediaEntry,
  options?: { isLocked?: boolean }
): EncyclopaediaCardData {
  const codex = CLASS_CODEX_LORE[c.archetype];
  const isLocked = Boolean(options?.isLocked);
  const gemTheme: CardGemTheme =
    c.archetype === 'blood_mage'
      ? 'blood'
      : c.archetype === 'mage'
      ? 'water'
      : c.archetype === 'rogue'
      ? 'wind'
      : c.archetype === 'warden'
      ? 'emerald'
      : c.archetype === 'shadowmancer'
      ? 'astral'
      : c.archetype === 'monk' || c.archetype === 'skald'
      ? 'storm'
      : c.archetype === 'sword_dancer'
      ? 'water'
      : 'fire';

  const soulCostLabel =
    c.soulCost === 0
      ? c.tier === 1
        ? 'Free Starter'
        : 'Free (Crimson Quest)'
      : `${c.soulCost.toLocaleString()} Souls`;

  return {
    id: `class-${c.id}`,
    title: c.subClassName || (c.tier === 1 || c.archetype === 'blood_mage' ? codex.className : c.name),
    subtitle: `${codex.lineageName} · Tier ${toRomanNumeral(c.tier)} · Lv. ${c.levelReq}+`,
    romanTier: toRomanNumeral(c.tier),
    gemTheme,
    statusText: isLocked
      ? codex.unlockTag ?? 'Unlocked'
      : `${codex.lineageName} · Lv. ${c.levelReq}+ · ${soulCostLabel}`,
    hangTagValue: isLocked ? 'Open' : c.soulCost === 0 ? 'Free' : `${c.soulCost.toLocaleString()} Souls`,
    visual: { kind: 'sprite', sprite: c.spriteKey, aura: false },
    frontBullets: [
      { label: 'Unlock Req', text: `Hero Level ${c.levelReq}+ · Cost: ${soulCostLabel}` },
      { label: 'Lineage Focus', text: c.branchFocus },
      { label: 'Signature Skill', text: c.unlockedSkillName },
    ],
    frontFlipLabel: 'Stats',
    codexLore: {
      lineageName: codex.lineageName,
      origin: codex.origin,
      creed: codex.creed,
    },
    lockedState: isLocked
      ? {
          badgeText: codex.unlockTag ?? 'Open Lineage',
          unlockBannerText:
            `All ${CRIMSON_MOON_DLC_ENABLED ? 10 : 9} Lineages are unlocked from creation.${CRIMSON_MOON_DLC_ENABLED ? ' Speak with Van Helsing in Vladivostok to claim his Crimson Covenant bounty.' : ''}`,
        }
      : undefined,
    backTierHeader: {
      tierLabel: `Tier ${toRomanNumeral(c.tier)} (${c.tier}/10) · ${codex.lineageName}`,
      rankLabel: `Lv. ${c.levelReq}+ · ${soulCostLabel}`,
      habitatLabel: c.statFocus,
    },
    backStatCells: [
      { label: 'HP', value: c.baseStats.hp.toLocaleString(), sublabel: 'Base Pool', tone: 'emerald' },
      { label: 'Attack', value: c.baseStats.atk.toLocaleString(), sublabel: 'Base ATK', tone: 'crimson' },
      { label: 'Unlock', value: `Lv. ${c.levelReq}+`, sublabel: soulCostLabel, tone: 'amber' },
      { label: 'Magic', value: c.baseStats.mag.toLocaleString(), sublabel: 'Base MAG', tone: 'violet' },
      { label: 'Defense', value: c.baseStats.def.toLocaleString(), sublabel: 'Base DEF', tone: 'sky' },
      { label: 'Speed', value: c.baseStats.spd.toLocaleString(), sublabel: `Crit ${c.baseStats.crit}%`, tone: 'obsidian' },
    ],
    backSections: [
      {
        heading: 'Lineage Stats & Mastery',
        items: [
          { title: 'Unlock Requirement', detail: `Level ${c.levelReq}+`, rightText: soulCostLabel },
          { title: 'Stat Focus', detail: c.statFocus },
          { title: 'Signature Passive', detail: c.signaturePassive },
          { title: 'Signature Skill', detail: c.unlockedSkillName },
          { title: 'Branch Focus', detail: c.branchFocus },
        ],
      },
    ],
  };
}

export function buildSpecialisationCardData(sp: SpecialisationDefinition): EncyclopaediaCardData {
  const spSkills = sp.skillIds
    .map((id) => SPECIALISATION_SKILL_BY_ID[id])
    .filter((sk): sk is SkillDefinition => Boolean(sk));
  const bracketLabel = SPECIALISATION_BRACKET_META[sp.bracket].tierRangeLabel;

  return {
    id: `spec-${sp.id}`,
    title: sp.name,
    subtitle: `${sp.flavorLabel} · Universal Sub-Class (${bracketLabel})`,
    romanTier: toRomanNumeral(sp.minTier),
    gemTheme: 'curse',
    statusText: `Requires Tier ${sp.minTier}+ · ${sp.soulCost.toLocaleString()} Souls`,
    hangTagValue: `Tier ${toRomanNumeral(sp.minTier)}+`,
    visual: { kind: 'sprite', sprite: sp.sprite, aura: false },
    frontBullets: [
      { label: 'Identity', text: sp.flavorLabel },
      { label: 'Lore', text: sp.lore },
      { label: 'Order Passive', text: sp.passiveName },
    ],
    frontFlipLabel: 'Stats',
    backTierHeader: {
      tierLabel: `Tier ${toRomanNumeral(sp.minTier)}+ · Universal Sub-Class`,
      rankLabel: bracketLabel,
      weaknessLabel: `${sp.soulCost.toLocaleString()} Souls`,
    },
    backStatCells: [
      { label: 'HP Bonus', value: `+${sp.passiveStats.hpBonus}`, sublabel: 'Passive', tone: 'emerald' },
      { label: 'Attack', value: `+${sp.passiveStats.atk}`, sublabel: 'Passive ATK', tone: 'crimson' },
      { label: 'Tier', value: `Tier ${toRomanNumeral(sp.minTier)}+`, sublabel: bracketLabel, tone: 'amber' },
      { label: 'Magic', value: `+${sp.passiveStats.mag}`, sublabel: 'Passive MAG', tone: 'violet' },
      { label: 'Defense', value: `+${sp.passiveStats.def}`, sublabel: 'Passive DEF', tone: 'sky' },
      { label: 'Speed', value: `+${sp.passiveStats.spd}`, sublabel: `Crit +${sp.passiveStats.crit}%`, tone: 'obsidian' },
    ],
    backSections: [
      {
        heading: 'Passive Stat Bonuses',
        items: [
          {
            title: sp.passiveName,
            detail: `${sp.passiveDescription} · ATK +${sp.passiveStats.atk} · MAG +${sp.passiveStats.mag} · DEF +${sp.passiveStats.def} · SPD +${sp.passiveStats.spd} · CRIT +${sp.passiveStats.crit}%`,
            rightText: `HP +${sp.passiveStats.hpBonus}`,
          },
        ],
      },
      {
        heading: 'Sub-Class Skills (3)',
        items: spSkills.map((sk) => ({
          title: sk.name,
          detail: sk.description,
          rightText: `T${sk.tierUnlock}`,
          accentColor: '#F6E2B3',
        })),
      },
    ],
  };
}

export function buildWeaponCardData(weapon: LootItemTemplate): EncyclopaediaCardData {
  const spriteKey = (weapon.icon in PIXEL_SPRITES ? weapon.icon : 'warrior') as SpriteKey;
  const minTier = weapon.minTier ?? 1;
  const classText = formatClassRestriction(weapon);
  const rStyle = getLootRarityDisplay(weapon);
  const armourProfile = getArmourPieceProfile(weapon);
  const weaponPolicy = getItemWeaponStatPolicy(weapon);
  const stats = getBalancedBaseLootStats(weapon);
  const slotDisplay = armourProfile
    ? `${armourProfile.slotLabel} (${armourProfile.sizeLabel})`
    : weapon.slot === 'Weapon'
      ? getWeaponSubtypeLabel(weapon)
      : weapon.slot;

  const statSummary = armourProfile
    ? [
        `DEF +${stats.def}`,
        ...(stats.hpBonus ? [`HP +${stats.hpBonus}`] : []),
        ...(stats.wardBonus ? [`WARD +${stats.wardBonus}`] : []),
        ...(stats.resBonus ? [`RES +${stats.resBonus}%`] : []),
        ...(stats.spd > 0 ? [`SPD +${stats.spd}`] : []),
        ...(stats.crit > 0 ? [`CRIT +${stats.crit}%`] : []),
        ...(stats.atk > 0 ? [`ATK +${stats.atk}`] : []),
        ...(stats.mag > 0 ? [`MAG +${stats.mag}`] : []),
      ]
    : [
        ...(stats.atk > 0 ? [`ATK +${stats.atk}`] : []),
        ...(stats.mag > 0 ? [`MAG +${stats.mag}`] : []),
        ...(stats.def > 0 ? [`DEF +${stats.def}`] : []),
        ...(stats.spd > 0 ? [`SPD +${stats.spd}`] : []),
        ...(stats.crit > 0 ? [`CRIT +${stats.crit}%`] : []),
        ...(stats.hpBonus ? [`HP +${stats.hpBonus}`] : []),
        ...(stats.wardBonus ? [`WARD +${stats.wardBonus}`] : []),
        ...(stats.resBonus ? [`RES +${stats.resBonus}%`] : []),
      ];

  const frontBullets: CardBulletLine[] = [
    { label: 'Equippable By', text: `${classText} · ${slotDisplay}` },
    { label: 'Stat Bonuses', text: statSummary.length > 0 ? statSummary.join(' · ') : 'Utility Relic' },
  ];
  if (weaponPolicy) {
    frontBullets.push({
      label: weaponPolicy.isHybridCapped
        ? `Hybrid Damage Cap (${weaponPolicy.hybridCapPct ?? 80}% Max)`
        : `${weaponPolicy.subtypeLabel} Stat Isolation`,
      text: weaponPolicy.isHybridCapped
        ? `${weaponPolicy.ruleSummary} (Base ATK ${weaponPolicy.rawAtkBeforeCap} → ${weaponPolicy.cappedAtk} · Base MAG ${weaponPolicy.rawMagBeforeCap} → ${weaponPolicy.cappedMag})`
        : weaponPolicy.ruleSummary,
    });
  }
  const passiveSummary = getWeaponPassiveSummary(weapon);
  if (passiveSummary?.mainRule) {
    frontBullets.push({
      label: 'Main-Hand Passive',
      text: passiveSummary.mainRule,
    });
  }
  if (passiveSummary?.offRule) {
    frontBullets.push({
      label: weapon.slot === 'Off-Hand' ? 'Off-Hand Passive' : 'Off-Hand Rule',
      text: passiveSummary.offRule,
    });
  }
  if (passiveSummary?.synergyRule) {
    frontBullets.push({
      label: 'Pairing Synergy',
      text: passiveSummary.synergyRule,
    });
  }
  if (weapon.mythicAbility) {
    frontBullets.push({
      label: weapon.mythicAbility.title,
      text: weapon.mythicAbility.description,
    });
  }
  if (weapon.ascensionSynergy) {
    frontBullets.push({
      label: `Path Resonance (${weapon.ascensionSynergy.ascensionName})`,
      text: weapon.ascensionSynergy.description,
    });
  }

  const isMythicTier = weapon.rarity === 'Mythic' || rStyle.isUltraMythic;
  const displayRarityLabel = rStyle.isUltraMythic
    ? 'Ultra-Mythic'
    : isMythicTier
    ? 'Mythic'
    : 'Base';

  const sourceDetail =
    weapon.isRaidMythic
      ? rStyle.isUltraMythic
        ? 'Pantheon Raid & Pinnacle Ultra-Mythic Drop (Tier 10+)'
        : 'Pantheon Raid & Boss Mythic Drop (Tier 7+)'
      : weapon.rarity === 'Mythic'
      ? 'Sovereign Boss & World Reliquary Mythic Drop'
      : weapon.isRaidGear
      ? 'Dropped in Pantheon Raid Encounters'
      : weapon.isDungeonGear
      ? `Dungeon Exclusive (${weapon.dungeonTheme ?? 'Ancient Sanctum'})`
      : weapon.isWorldEventGear
      ? 'World Event Currency Exchange'
      : weapon.biome
      ? `Regional Armory Drop (${BIOMES[weapon.biome]?.countryLabel ?? weapon.biome})`
      : 'Pangaea Aeterna Armory Pool';

  const weaponSections: CardBackSection[] = [
    {
      heading: 'Provenance & Drop Source',
      items: [
        { title: 'Origin', detail: sourceDetail },
        { title: 'Class Affinity', detail: `${classText} · ${slotDisplay}` },
        ...(!isMythicTier
          ? [{ title: 'Drop Rarities', detail: 'Rolls Basic (White) → Ornate (Red)' }]
          : []),
      ],
    },
  ];
  if (passiveSummary && (passiveSummary.mainRule || passiveSummary.offRule || passiveSummary.synergyRule)) {
    weaponSections.push({
      heading: 'Weapon Passives & Pairings',
      items: [
        ...(passiveSummary.mainRule
          ? [{ title: 'Main-Hand Passive', detail: passiveSummary.mainRule, accentColor: '#34D399' }]
          : []),
        ...(passiveSummary.offRule
          ? [
              {
                title: weapon.slot === 'Off-Hand' ? 'Off-Hand Passive' : 'Off-Hand Rule',
                detail: passiveSummary.offRule,
                accentColor: '#38BDF8',
              },
            ]
          : []),
        ...(passiveSummary.synergyRule
          ? [{ title: 'Pairing Synergy', detail: passiveSummary.synergyRule, accentColor: '#FBBF24' }]
          : []),
      ],
    });
  }
  if (weapon.mythicAbility) {
    weaponSections.push({
      heading: rStyle.isUltraMythic ? 'Ultra-Mythic Heritage' : 'Mythic Relic Heritage',
      items: [
        {
          title: weapon.mythicAbility.title,
          detail: rStyle.isUltraMythic
            ? `Pinnacle relic forged exclusively for ${classText}.`
            : `Sacred raid relic bound exclusively to ${classText}.`,
          accentColor: rStyle.hex,
        },
        ...(weapon.ascensionSynergy
          ? [
              {
                title: `Path Resonance: ${weapon.ascensionSynergy.ascensionName}`,
                detail: weapon.ascensionSynergy.description,
                accentColor: '#34D399',
              },
            ]
          : []),
      ],
    });
  }

  const frontStatCells: CardStatCell[] = armourProfile
    ? [
        { label: 'Defense', value: `+${stats.def}`, sublabel: `${armourProfile.sizeLabel} DEF`, tone: 'sky' },
        {
          label: 'HP / Ward',
          value: `+${(stats.hpBonus ?? 0) + (stats.wardBonus ?? 0)}`,
          sublabel: `HP ${stats.hpBonus ?? 0} · W ${stats.wardBonus ?? 0}`,
          tone: 'emerald',
        },
        { label: 'Tier', value: `Tier ${toRomanNumeral(minTier)}`, sublabel: displayRarityLabel, tone: 'amber' },
        {
          label: 'Resist / Util',
          value: stats.resBonus ? `+${stats.resBonus}% RES` : `+${stats.spd} SPD`,
          sublabel: `SPD +${stats.spd} · Crit +${stats.crit}%`,
          tone: 'obsidian',
        },
        { label: 'Attack', value: `+${stats.atk}`, sublabel: 'Minor ATK', tone: 'crimson' },
        { label: 'Magic', value: `+${stats.mag}`, sublabel: 'Minor MAG', tone: 'violet' },
      ]
    : [
        { label: 'Attack', value: `+${stats.atk}`, sublabel: 'Weapon ATK', tone: 'crimson' },
        { label: 'Magic', value: `+${stats.mag}`, sublabel: 'Arcane MAG', tone: 'violet' },
        { label: 'Tier', value: `Tier ${toRomanNumeral(minTier)}`, sublabel: displayRarityLabel, tone: 'amber' },
        { label: 'Defense', value: `+${stats.def}`, sublabel: 'Armor DEF', tone: 'sky' },
        {
          label: 'HP / Ward',
          value: `+${(stats.hpBonus ?? 0) + (stats.wardBonus ?? 0)}`,
          sublabel: `HP ${stats.hpBonus ?? 0} · W ${stats.wardBonus ?? 0}`,
          tone: 'emerald',
        },
        { label: 'Speed', value: `+${stats.spd}`, sublabel: `Crit +${stats.crit}%`, tone: 'obsidian' },
      ];

  return {
    id: `weapon-${weapon.templateId}`,
    title: weapon.name,
    subtitle: `${displayRarityLabel} ${slotDisplay} · Tier ${toRomanNumeral(minTier)}`,
    romanTier: toRomanNumeral(minTier),
    gemTheme: rarityToGemTheme(weapon),
    statusText: `${displayRarityLabel} · ${classText}`,
    hangTagValue:
      rStyle.isUltraMythic
        ? 'Ultra-Mythic'
        : weapon.isRaidMythic
        ? 'Raid Mythic'
        : weapon.rarity === 'Mythic'
        ? 'Boss Mythic'
        : `T${minTier} ${weapon.slot}`,
    visual: {
      kind: 'sprite',
      sprite: spriteKey,
      aura: weapon.rarity === 'Mythic' || weapon.rarity === 'Legendary',
    },
    frontStatCells,
    frontBullets,
    frontFlipLabel: 'Lore',
    backTierHeader: {
      tierLabel: `Tier ${toRomanNumeral(minTier)} (${minTier}/10) · ${displayRarityLabel} ${weapon.slot}`,
      rankLabel: classText,
    },
    backSummary: weapon.lore,
    backSections: weaponSections,
  };
}

export interface CardGameRuleEntry {
  id: string;
  title: string;
  subtitle: string;
  romanTier: string;
  gemTheme: CardGemTheme;
  badgeText: string;
  accentHex: string;
  sprite: SpriteKey;
  hangTagValue: string;
  summary: string;
  keyPoints: { label: string; text: string }[];
  statCells: CardStatCell[];
  sections: CardBackSection[];
}

export const CARD_GAME_RULE_ENTRIES: CardGameRuleEntry[] = [
  {
    id: 'card-rule-core-clash',
    title: 'Chronicles of Aether: Soulbound — 6 Prize Cards',
    subtitle: 'Soulbound Chronicles Core Duel Rules',
    romanTier: 'I',
    gemTheme: 'emerald',
    badgeText: 'CORE RULES',
    accentHex: '#34D399',
    sprite: 'npc_card_duelist',
    hangTagValue: '6 Prize Cards',
    summary:
      'Challenge Regional Champions in Chronicles of Aether: Soulbound — 42-card tactical battles with a 5-card Bench, 1 Energy per turn, Trainers, and 6 Prize Cards!',
    keyPoints: [
      {
        label: 'Opening 7 & 6 Prize Cards',
        text: 'Both duelists shuffle their 42-card decks, draw 7 cards (guaranteed a Creature), set aside 6 face-down Prize Cards, and send out 1 Active Creature plus up to 5 Benched Creatures.',
      },
      {
        label: '1 Energy Attachment Per Turn',
        text: 'Draw 1 card at the start of your turn. Attach 1 Elemental or Double Colorless Energy card from hand to any Active or Benched Creature to unlock its Attacks.',
      },
      {
        label: 'Attacking Ends Your Turn',
        text: 'Choose an attack on your Active Creature once Energy costs are met. Exploiting Elemental Weakness deals ×2 damage while Resistance reduces damage by -20.',
      },
      {
        label: '3 Paths to Victory',
        text: 'Win by claiming all 6 Prize Cards through Knockouts, knocking out your opponent when their Bench is empty, or forcing a rival Deck-Out.',
      },
    ],
    statCells: [
      { label: 'Deck Size', value: '42 Cards', sublabel: 'Creatures · Trainers · Energy', tone: 'emerald' },
      { label: 'Prize Goal', value: '6 Prizes', sublabel: '1 Claimed Per KO', tone: 'sky' },
      { label: 'Bench Cap', value: 'Active + 5', sublabel: 'Switch or Retreat', tone: 'amber' },
      { label: 'Energy/Turn', value: '1 Attach', sublabel: 'Double Colorless = ×2', tone: 'crimson' },
      { label: 'Weakness', value: '×2 DMG', sublabel: 'Resistance -20', tone: 'violet' },
      { label: 'First Turn', value: 'No Attack', sublabel: 'Setup Turn 1 Rule', tone: 'obsidian' },
    ],
    sections: [
      {
        heading: 'Turn Sequence Checklist',
        items: [
          {
            title: '1. Draw & Bench Creatures',
            detail: 'Draw 1 card automatically. Place any Creature cards from your hand onto empty Bench slots (up to 5).',
            rightText: 'Unlimited',
          },
          {
            title: '2. Attach 1 Energy & Play Trainers',
            detail: 'Attach 1 Energy card to your Active or Benched Creatures, play Item/Supporter Trainers, or Retreat.',
            rightText: '1 Energy/Turn',
          },
          {
            title: '3. Attack & Claim Prizes',
            detail: 'Click an unlocked move on your Active card (Turn 2+) to strike, inflict status, and claim Prize Cards on Knockouts!',
            rightText: 'Ends Turn',
          },
        ],
      },
    ],
  },
  {
    id: 'card-rule-deck-building',
    title: '42-Card Deck Building & Card Collecting',
    subtitle: 'Collectible Binder & Deck Limits',
    romanTier: 'II',
    gemTheme: 'astral',
    badgeText: '42-CARD DECK',
    accentHex: '#FBBF24',
    sprite: 'celtic_woad_raider',
    hangTagValue: '42 Cards',
    summary:
      'Build up to 3 saved 42-card decks from your collected Creature cards, Companion Pets, Trainers, and Elemental Energy.',
    keyPoints: [
      {
        label: 'Companion Pet Cards (Max 4)',
        text: 'Every Pet you buy from a Spell Shop or tame wild (0.5%) unlocks up to 4 collectible Creature card copies (1/deck for Mythic Pets).',
      },
      {
        label: 'Monster Kill Stacks (Max 4)',
        text: 'Slaying wild monsters unlocks 1 collectible card stack per kill, up to the classic 4-copy limit per 42-card deck.',
      },
      {
        label: 'Boss (Max 3) & Raid (Max 1)',
        text: 'Defeated regional Bosses can be slotted up to 3 copies per deck; cleared Raid Apex titans are capped at 1 copy per deck.',
      },
      {
        label: 'Free Starters, Trainers & Energy',
        text: 'Every player starts with 5 Starter Creature sets (4 copies each), 10 Trainer Cards (4 copies each), and Elemental + Double Colorless Energy.',
      },
    ],
    statCells: [
      { label: 'Deck Size', value: '42 Cards', sublabel: 'Exact Requirement', tone: 'amber' },
      { label: 'Pet Cap', value: 'Max 4', sublabel: '1 for Mythic Pets', tone: 'sky' },
      { label: 'Add Cap', value: 'Max 4', sublabel: '1 Kill = 1 Copy', tone: 'emerald' },
      { label: 'Boss Cap', value: 'Max 3', sublabel: 'Per Boss Card', tone: 'crimson' },
      { label: 'Raid Cap', value: 'Max 1', sublabel: 'Apex Limit', tone: 'violet' },
      { label: 'Energy Cap', value: '16 / 4', sublabel: 'Basic / Double CLR', tone: 'obsidian' },
    ],
    sections: [
      {
        heading: 'Deck Construction Tips',
        items: [
          {
            title: 'Recommended 42-Card Ratio',
            detail: 'Aim for ~16–18 Creatures, ~8–10 Trainers (Potions, Scholar’s Codex, Hunter’s Horn, Switch), and ~14–16 matching Energy cards.',
            rightText: '18 / 9 / 15',
            accentColor: '#6EE7B7',
          },
          {
            title: 'Auto-Build 42 & Auto-Fill',
            detail: 'Select a Biome Affinity on any preset and click Auto-Build 42 to generate an optimized deck from your collected cards automatically.',
            rightText: 'Auto-Build',
          },
        ],
      },
    ],
  },
  {
    id: 'card-rule-keywords',
    title: 'Trainers, Status Conditions & Retreat',
    subtitle: 'Tactical TCG Mechanics',
    romanTier: 'III',
    gemTheme: 'fire',
    badgeText: 'MECHANICS',
    accentHex: '#F97316',
    sprite: 'apep_boss',
    hangTagValue: 'Weakness ×2',
    summary:
      'Master Retreating wounded fighters, disruptive Trainers like Gale Summons, and status afflictions between turns.',
    keyPoints: [
      {
        label: 'Weakness (×2) & Resistance (-20)',
        text: 'Check the bottom strip of every Creature card: matching an enemy’s Weakness doubles your attack damage!',
      },
      {
        label: 'Retreat & Tactical Switch',
        text: 'Once per turn, discard attached Energy equal to your Active Creature’s Retreat Cost to swap with a healthy Benched card—or use Tactical Switch for free.',
      },
      {
        label: 'Special Conditions',
        text: 'Burn deals 20 dmg between turns, Poison deals 10 dmg, Paralysis prevents attacking/retreating for 1 turn, and Sleep stalls until waking.',
      },
    ],
    statCells: [
      { label: 'Weakness', value: '×2 DMG', sublabel: 'Elemental Counter', tone: 'amber' },
      { label: 'Resistance', value: '-20 DMG', sublabel: 'Elemental Shield', tone: 'sky' },
      { label: 'Retreat', value: '0–3 Cost', sublabel: 'Swap w/ Bench', tone: 'emerald' },
      { label: 'Burn/Poison', value: '20 / 10', sublabel: 'Between Turns', tone: 'crimson' },
      { label: 'Paralyze', value: '1 Turn', sublabel: 'Blocks Attack', tone: 'violet' },
      { label: 'Trainers', value: '10 Cards', sublabel: 'Heal · Draw · Gust', tone: 'obsidian' },
    ],
    sections: [
      {
        heading: 'Key Trainer Cards',
        items: [
          {
            title: 'Hunter’s Horn & Scholar’s Codex',
            detail: 'Search your 42-card deck for any Creature card or draw 3 cards immediately to keep momentum.',
            rightText: 'Search / Draw',
          },
          {
            title: 'Gale Summons & Vanguard Banner',
            detail: 'Force a weak Benched opponent into Active or add +30 Attack Damage to clinch a Prize Card Knockout.',
            rightText: 'Tactical KO',
            accentColor: '#FBBF24',
          },
        ],
      },
    ],
  },
  {
    id: 'card-rule-duelists-rewards',
    title: 'Regional Soulbound Champions & Rewards',
    subtitle: '14 Biome Champions & Doubled Soul Spoils',
    romanTier: 'XIV',
    gemTheme: 'curse',
    badgeText: 'CHAMPIONS',
    accentHex: '#C084FC',
    sprite: 'duelist_celestial_master',
    hangTagValue: '14 Biomes',
    summary:
      'Challenge a Regional Champion of Chronicles of Aether: Soulbound across all 14 realms—from Stonehenge to Rome, Atlantis, and Uluru—for exclusive cosmetics, stat buffs, Gold, and doubled Souls.',
    keyPoints: [
      {
        label: 'Biome-Locked 42-Card Decks',
        text: 'Every Soulbound Chronicles Champion fields a full 42-card deck featuring creatures, bosses, and raids native to their region.',
      },
      {
        label: 'Cosmetic Skins & VFX Auras',
        text: 'Your first victory against each Champion permanently unlocks a unique Duelist Outfit Skin or Back VFX Aura in Appearance.',
      },
      {
        label: 'Timed Victory Stat Buffs',
        text: 'Every victory grants or refreshes a 20–30 minute stat blessing (+ATK, +MAG, +DEF, +SPD, +CRIT, or +Max HP) active across Pangaea.',
      },
    ],
    statCells: [
      { label: 'Duelists', value: '14 NPCs', sublabel: '1 Per Biome', tone: 'violet' },
      { label: 'Cosmetics', value: '13+ Items', sublabel: 'Skins · Auras', tone: 'amber' },
      { label: 'Buff Time', value: '20–30m', sublabel: 'Live Stat Bonus', tone: 'emerald' },
      { label: 'Gold Spoils', value: '220–1,350', sublabel: 'Per Victory', tone: 'crimson' },
      { label: 'Souls', value: '70–500', sublabel: 'Doubled Rewards', tone: 'sky' },
      { label: 'Rematch', value: 'Unlimited', sublabel: 'Refresh Buffs', tone: 'obsidian' },
    ],
    sections: [
      {
        heading: 'How to Challenge Duelists',
        items: [
          {
            title: 'Overworld Duelist Markers',
            detail: 'Look for ♠ Soulbound Chronicles Champions stationed near each biome’s Spell Shop. Walk within range or tap them on the map.',
            rightText: 'Overworld',
          },
          {
            title: 'Regional Duelists Directory',
            detail: 'Open Deck Builder → Regional Champions (14) to track wins, view exact coordinates, preview rewards, and challenge nearby opponents.',
            rightText: 'Directory',
            accentColor: '#34D399',
          },
        ],
      },
    ],
  },
];

export function buildCardGameRuleCardData(rule: CardGameRuleEntry): EncyclopaediaCardData {
  return {
    id: rule.id,
    title: rule.title,
    subtitle: rule.subtitle,
    romanTier: rule.romanTier,
    gemTheme: rule.gemTheme,
    statusText: `Card Clash Rulebook · ${rule.badgeText}`,
    hangTagValue: rule.hangTagValue,
    visual: {
      kind: 'sprite',
      sprite: rule.sprite,
      aura: true,
    },
    frontBullets: rule.keyPoints.map((kp) => ({
      label: kp.label,
      text: kp.text,
    })),
    backTierHeader: {
      tierLabel: `Card Clash Manual · Section ${rule.romanTier}`,
      rankLabel: rule.badgeText,
      habitatLabel: 'NPC Duelist Mini-Game',
    },
    backStatCells: rule.statCells,
    backSummary: rule.summary,
    backSections: rule.sections,
  };
}

export function buildPetCardData(
  pet: PetDefinition,
  isUnlocked: boolean,
  hero: HeroBuildState
): EncyclopaediaCardData {
  const heroStats = computeHeroTotalStats(hero);
  const lineageProf = LINEAGE_PROFICIENCIES[hero.archetype];
  const maxHeroWard = Math.max(
    25,
    Math.round(heroStats.maxHp * 0.45 * lineageProf.wardPotencyMultiplier) + heroStats.ward
  );
  const vals = computePetCombatValues(pet, heroStats, maxHeroWard, hero.archetype);
  const roleMeta = PET_ROLE_META[pet.role];
  const typeMeta = PET_TYPE_META[pet.petType];
  const elVis = ELEMENT_VISUALS[pet.element];
  const displayName = isUnlocked ? getPetDisplayName(pet, hero.petCustomNames) : pet.name;
  const biomeLabel = pet.biome ? BIOMES[pet.biome]?.countryLabel ?? pet.biome : 'Pangaea';

  const frontBullets: CardBulletLine[] = [
    {
      label: 'Combat Strike',
      text: `${vals.attackPowerPct}% of Hero ATK/MAG (~${vals.estimatedHitDamage.toLocaleString()} ${elVis.shortLabel} DMG)`,
    },
  ];

  const utilityParts: string[] = [];
  if (vals.auraBuff) utilityParts.push(`+${vals.auraBuff.pct}% ${vals.auraBuff.stat.toUpperCase()} Aura`);
  if (vals.tempBuff) utilityParts.push(`T.+${vals.tempBuff.pct}% ${vals.tempBuff.stat.toUpperCase()} (${vals.tempBuff.turns}T)`);
  if (vals.startWardAmount > 0) utilityParts.push(`+${vals.startWardAmount.toLocaleString()} Start Ward`);
  if (vals.wardPerTurnAmount > 0) utilityParts.push(`+${vals.wardPerTurnAmount.toLocaleString()} Ward/Turn`);
  if (vals.healPerTurnAmount > 0) utilityParts.push(`+${vals.healPerTurnAmount.toLocaleString()} HP/Turn`);
  if (vals.enemyDebuff) utilityParts.push(`-${vals.enemyDebuff.pct}% Enemy ${vals.enemyDebuff.stat.toUpperCase()} (${vals.enemyDebuff.turns}T)`);
  if (pet.statusOnHit) utilityParts.push(`${Math.round(pet.statusOnHit.chance * 100)}% ${pet.statusOnHit.id.toUpperCase()}`);

  if (utilityParts.length > 0) {
    frontBullets.push({
      label: 'Abilities',
      text: utilityParts.join(' · '),
    });
  }

  frontBullets.push({
    label: 'Guard & Scaling',
    text: `Invulnerable · ${vals.blockChancePct}% Block (max ${PET_MAX_BLOCK_PCT}%) · Adopts live Base Stats & T. Buffs${
      pet.petType === 'ghost'
        ? ` · +${SHADOWMANCER_GHOST_PET_BUFF_PCT}% Shadowmancer Ghost Pact${vals.synergyActive ? ' (ACTIVE)' : ''}`
        : ''
    }`,
  });

  const tamableNames = (pet.tamableEnemyIds ?? []).map((enemyId) => {
    const enemy = ENEMY_BESTIARY[enemyId];
    return enemy
      ? `${enemy.name} (Lv.${enemy.level}${enemy.isBoss ? ' Boss' : ''})`
      : enemyId;
  });

  const backSections: CardBackSection[] = [
    {
      heading: 'How to Obtain',
      items: [
        ...(pet.shopPriceGold
          ? [
              {
                title: `${biomeLabel} Spell Shop`,
                detail: `Requires Tier ${pet.tier}. Purchase directly from the regional vendor.`,
                rightText: `${pet.shopPriceGold.toLocaleString()} Gold`,
                accentColor: '#FBBF24',
              },
            ]
          : [
              {
                title: 'Wild-Tame Exclusive',
                detail: 'Not sold in biome shops — can only be tamed in battle.',
                rightText: '0.5% Drop',
                accentColor: '#C084FC',
              },
            ]),
        ...(tamableNames.length > 0
          ? tamableNames.map((enemyLabel) => ({
              title: enemyLabel,
              detail: 'Defeating this enemy triggers a 0.5% wild tame roll if unowned.',
              rightText: '0.5% Tame',
              accentColor: '#34D399',
            }))
          : []),
      ],
    },
    {
      heading: 'Companion Mechanics',
      items: [
        {
          title: `Role: ${roleMeta.label}`,
          detail: roleMeta.summary,
          rightText: typeMeta.label,
          accentColor: roleMeta.accentHex,
        },
        ...(pet.petType === 'ghost'
          ? [
              {
                title: 'Shadowmancer Ghost Pact',
                detail: `Shadowmancers amplify all Ghost pet strikes, buffs, debuffs, Ward, and healing by +${SHADOWMANCER_GHOST_PET_BUFF_PCT}%.`,
                rightText: '+50% Pact',
                accentColor: '#A78BFA',
              },
            ]
          : []),
      ],
    },
  ];

  const frontStatCells: CardStatCell[] = [
    { label: 'Specialization', value: roleMeta.label, sublabel: typeMeta.label, tone: 'emerald' },
    { label: 'Strike Power', value: `${vals.attackPowerPct}%`, sublabel: `~${vals.estimatedHitDamage.toLocaleString()} DMG`, tone: 'crimson' },
    { label: 'Block Chance', value: `${vals.blockChancePct}%`, sublabel: `Cap ${PET_MAX_BLOCK_PCT}%`, tone: 'sky' },
    {
      label: 'Ward Bonus',
      value: vals.wardPerTurnAmount > 0 ? `+${vals.wardPerTurnAmount}/T` : vals.startWardAmount > 0 ? `+${vals.startWardAmount}` : 'None',
      sublabel: vals.startWardAmount > 0 ? `Start +${vals.startWardAmount}` : 'Barrier',
      tone: 'violet',
    },
    {
      label: 'Heal / Turn',
      value: vals.healPerTurnAmount > 0 ? `+${vals.healPerTurnAmount}` : 'None',
      sublabel: pet.healPerTurnPct ? `${pet.healPerTurnPct}% Max HP` : 'No Heal',
      tone: 'emerald',
    },
    {
      label: 'Acquisition',
      value: pet.shopPriceGold ? `${pet.shopPriceGold.toLocaleString()}g` : 'Wild Only',
      sublabel: '0.5% Tame Roll',
      tone: 'amber',
    },
  ];

  return {
    id: `pet_${pet.id}`,
    title: displayName,
    subtitle: `${pet.rarity} ${typeMeta.label} · ${roleMeta.label}`,
    romanTier: toRomanNumeral(pet.tier),
    gemTheme: rarityToGemTheme(pet.rarity),
    statusText: isUnlocked
      ? displayName !== pet.name
        ? `Unlocked · Species: ${pet.name}`
        : 'Unlocked Companion'
      : `Locked · ${biomeLabel}`,
    hangTagValue: `${vals.blockChancePct}% BLK`,
    visual: {
      kind: 'sprite',
      sprite: pet.sprite,
      aura: vals.synergyActive || pet.rarity === 'Legendary' || pet.rarity === 'Mythic',
    },
    frontStatCells,
    frontBullets,
    frontFlipLabel: 'Lore',
    backTierHeader: {
      tierLabel: `Tier ${pet.tier} ${pet.rarity} Companion`,
      rankLabel: `${roleMeta.label} · ${typeMeta.label}`,
      habitatLabel: biomeLabel,
    },
    backSummary: pet.lore,
    backSections,
  };
}


