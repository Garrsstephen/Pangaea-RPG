import type {
  CardBulletLine,
  CardGemTheme,
  EncyclopaediaCardData,
} from '../components/EncyclopaediaCardModal';
import {
  elementToGemTheme,
  toRomanNumeral,
} from '../components/EncyclopaediaCardModal';
import {
  PixelAetherMarkIcon,
  PixelLootChestIcon,
  PixelRuneCrestIcon,
  PixelSalvageMaterialIcon,
  PixelTrophyIcon,
} from '../components/PixelUiIcons';
import { VfxAuraPreview } from '../components/VfxAuraPreview';
import {
  AchievementDefinition,
  TieredAchievementTrack,
  getTieredMilestoneReward,
  getTieredMilestoneTarget,
  getTieredUnlockId,
} from '../data/achievementData';
import { ARCHETYPE_TREES, ArchetypeId, getAllArchetypeMilestones } from '../data/classData';
import { LINEAGE_PROFICIENCIES } from '../data/lineageData';
import { WEATHER_CATALOG } from '../data/combatData';
import { NpcDuelistDef } from '../data/duelistCardData';
import {
  RuneSpec,
  SALVAGE_MATERIALS,
  SalvageMaterialDef,
  SalvageMaterialId,
} from '../data/forgeEndgameData';
import { getLootTemplate } from '../data/lootData';
import {
  RaidBossDefinition,
  clampValidRaidEncounterTier,
  getRaidIntensityConfig,
} from '../data/raidData';
import { CrownAccessoryDefinition } from '../data/wardrobeData';
import { BIOMES } from '../data/worldData';
import {
  WORLD_EVENT_CURRENCY_NAME,
  WorldEventDefinition,
  WorldEventExchangeOffer,
} from '../data/worldEventData';
import {
  BountyQuest,
  EquipmentSlot,
  HeroBuildState,
  HeroSpriteSkinId,
  PersistentRaidState,
  RaidIntensity,
  RoamingEntity,
} from '../types/game';
import { SpriteKey, PIXEL_SPRITES } from './pixelSprites';
import { buildWeaponCardData } from './encyclopaediaCardBuilders';

function formatTimerShort(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function resolveSpriteOrFallback(key: string, fallback: SpriteKey = 'warrior'): SpriteKey {
  return (key in PIXEL_SPRITES ? key : fallback) as SpriteKey;
}

// =============================================================================
// 1. INVENTORY — CONSUMABLES, MATERIALS, RUNES & ACTIVE SIEGES
// =============================================================================

export type ConsumableCardKind = 'health' | 'mana' | 'cleansing' | 'torch' | 'view_potion';

export function buildConsumableCardData(params: {
  kind: ConsumableCardKind;
  quantity: number;
  hero: HeroBuildState;
  manaCfg: {
    potionName: string;
    shortName: string;
    resourceName: string;
    usesManaPotion: boolean;
    disabledReason: string;
  };
  viewInfo: {
    totalPct: number;
    torchSecs: number;
    viewPotionSecs: number;
  };
}): EncyclopaediaCardData {
  const { kind, quantity, hero, manaCfg, viewInfo } = params;
  const activeAfflictions = hero.overworldAfflictions ?? [];

  if (kind === 'health') {
    return {
      id: 'inv_health_potion',
      title: 'Reed-Honey Health Potion',
      subtitle: 'Field Alchemical Draught · Recovery',
      romanTier: 'I',
      gemTheme: 'blood',
      statusText: `Owned: ×${quantity}`,
      hangTagValue: `${quantity}`,
      visual: { kind: 'sprite', sprite: 'item_health_potion', aura: quantity > 0 },
      frontStatCells: [
        { label: 'Restore', value: '42% Max HP', tone: 'emerald' },
        { label: 'Quantity', value: `×${quantity}`, tone: 'amber' },
      ],
      frontBullets: [
        {
          label: 'Immediate Effect',
          text: 'Restores 42% of your Maximum HP when consumed in the overworld or during turn-based combat.',
        },
        {
          label: 'Hero Vitals',
          text: `Current HP: ${hero.hp.toLocaleString()} / ${hero.maxHp.toLocaleString()}.`,
        },
      ],
      backSections: [
        {
          heading: 'Alchemy & Field Use',
          prose:
            'Brewed from reed-blossom honey and ironwort. Usable both while exploring Europe and in combat.',
          items: [
            { title: 'Restocks At', detail: 'Town Shops, Campfires & Shrines' },
            { title: 'Combat Action', detail: 'Consumes your turn to heal 42% HP' },
          ],
        },
      ],
    };
  }

  if (kind === 'mana') {
    return {
      id: 'inv_mana_potion',
      title: manaCfg.potionName,
      subtitle: `${ARCHETYPE_TREES[hero.archetype].title} Resource Draught`,
      romanTier: 'I',
      gemTheme: manaCfg.usesManaPotion ? 'water' : 'physical',
      statusText: `Owned: ×${quantity}`,
      hangTagValue: `${quantity}`,
      visual: { kind: 'sprite', sprite: 'item_mana_potion', aura: manaCfg.usesManaPotion && quantity > 0 },
      frontStatCells: [
        {
          label: 'Resource',
          value: manaCfg.usesManaPotion ? '+65% / Full' : 'Unused',
          tone: manaCfg.usesManaPotion ? 'sky' : 'crimson',
        },
        { label: 'Quantity', value: `×${quantity}`, tone: 'amber' },
      ],
      frontBullets: manaCfg.usesManaPotion
        ? [
            {
              label: 'Out of Combat',
              text: `Restores ${manaCfg.resourceName} completely to maximum capacity.`,
            },
            {
              label: 'In Combat',
              text: `Restores +65% ${manaCfg.resourceName} and grants +15% MAG for 2 turns.`,
            },
          ]
        : [
            {
              label: 'Class Restriction',
              text: manaCfg.disabledReason,
            },
            {
              label: 'Cross-Class Storage',
              text: `Stored safely (×${quantity}) in case you change to a Mana, Chi, or Shadow lineage.`,
            },
          ],
      backSections: [
        {
          heading: 'Class Resonance Notes',
          items: [
            {
              title: 'Compatible Lineages',
              detail: 'Omnimancer, Rogue, Warden, Shadowmancer, Monk, Sword-Dancer, Exorcist & Skald',
            },
            {
              title: 'Incompatible Lineages',
              detail: 'Warrior (Stance Poise & Bruiser Grit) & Blood Mage (Blood Reservoir)',
            },
          ],
        },
      ],
    };
  }

  if (kind === 'cleansing') {
    return {
      id: 'inv_cleansing_potion',
      title: 'Purifying Cleansing Potion',
      subtitle: 'Sacred Panacea · Debuff Purge',
      romanTier: 'II',
      gemTheme: 'emerald',
      statusText:
        activeAfflictions.length > 0
          ? `Owned: ×${quantity} · ${activeAfflictions.length} Active`
          : `Owned: ×${quantity}`,
      hangTagValue: `${quantity}`,
      visual: { kind: 'sprite', sprite: 'item_cleansing_potion', aura: quantity > 0 },
      frontStatCells: [
        { label: 'Purge', value: 'All Debuffs', tone: 'emerald' },
        { label: 'Stun Safe', value: 'Usable', tone: 'sky' },
      ],
      frontBullets: [
        {
          label: 'Cleanse',
          text: 'Immediately removes Drenched, Stun, Bleed, Maimed, Poison, Burn, and stat curses.',
        },
        {
          label: 'Stun Override',
          text: 'Can be consumed during combat even while Stunned or incapacitated.',
        },
      ],
      backSections: [
        {
          heading: 'Field & Combat Coverage',
          items: [
            {
              title: 'Overworld Afflictions',
              detail:
                activeAfflictions.length > 0
                  ? `${activeAfflictions.length} active affliction(s) ready to purge`
                  : 'None currently active on hero',
            },
            {
              title: 'Source',
              detail: 'Apothecaries, Relic Peddlers & Expedition Coffers',
            },
          ],
        },
      ],
    };
  }

  if (kind === 'torch') {
    return {
      id: 'inv_torch',
      title: 'Resin Exploration Torch',
      subtitle: 'Field Gear · Sight Extension',
      romanTier: 'I',
      gemTheme: 'fire',
      statusText:
        viewInfo.torchSecs > 0
          ? `Active · ${formatTimerShort(viewInfo.torchSecs)}`
          : `Owned: ×${quantity}`,
      hangTagValue: `${quantity}`,
      visual: { kind: 'sprite', sprite: 'item_torch', aura: viewInfo.torchSecs > 0 },
      frontStatCells: [
        { label: 'Sight Bonus', value: '+3% Radius', tone: 'amber' },
        { label: 'Duration', value: '30:00', tone: 'sky' },
      ],
      frontBullets: [
        {
          label: 'Fog of War & Rings',
          text: 'Grants +3% View Distance across both Fog of War reveal and proximity rings for 30 minutes.',
        },
        {
          label: 'Current Status',
          text:
            viewInfo.torchSecs > 0
              ? `Burning brightly (${formatTimerShort(viewInfo.torchSecs)} remaining). Consuming another refreshes the 30-minute timer.`
              : `Extinguished. Stacks with View Distance Potions (total active bonus: +${viewInfo.totalPct}%).`,
        },
      ],
      backSections: [
        {
          heading: 'Expedition Notes',
          items: [
            { title: 'Stacks With', detail: 'View Distance Potion (+20%) & Sight Equipment' },
            { title: 'Duration', detail: '30 minutes of active world exploration' },
          ],
        },
      ],
    };
  }

  return {
    id: 'inv_view_potion',
    title: 'View Distance Potion',
    subtitle: 'Alchemical Sight · Cartographer Elixir',
    romanTier: 'III',
    gemTheme: 'astral',
    statusText:
      viewInfo.viewPotionSecs > 0
        ? `Active · ${formatTimerShort(viewInfo.viewPotionSecs)}`
        : `Owned: ×${quantity}`,
    hangTagValue: `${quantity}`,
    visual: { kind: 'sprite', sprite: 'item_view_potion', aura: viewInfo.viewPotionSecs > 0 },
    frontStatCells: [
      { label: 'Sight Bonus', value: '+20% Radius', tone: 'sky' },
      { label: 'Duration', value: '30:00', tone: 'amber' },
    ],
    frontBullets: [
      {
        label: 'Far-Sight Reveal',
        text: 'Grants +20% View Distance across Fog of War exploration and landmark/chest detection rings for 30 minutes.',
      },
      {
        label: 'Current Status',
        text:
          viewInfo.viewPotionSecs > 0
            ? `Active (${formatTimerShort(viewInfo.viewPotionSecs)} remaining). Total sight bonus: +${viewInfo.totalPct}%.`
            : 'Inactive. Drink to spot distant shrines, peddlers, and roaming bosses quickly.',
      },
    ],
    backSections: [
      {
        heading: 'Synergy & Stacking',
        items: [
          { title: 'Stacks With', detail: 'Resin Exploration Torch (+3%) & Sight Relics' },
          { title: 'Ideal Use', detail: 'Hunting World Event Bosses & Distant Obelisks' },
        ],
      },
    ],
  };
}

export function buildSalvageMaterialCardData(
  mat: SalvageMaterialDef,
  qty: number
): EncyclopaediaCardData {
  return {
    id: `mat_${mat.id}`,
    title: mat.name,
    subtitle: `${mat.zoneGroup} Reagent`,
    romanTier: mat.id === 'void_star_fragments' ? 'X' : 'V',
    gemTheme: mat.id === 'void_star_fragments' ? 'curse' : 'earth',
    statusText: `In Bag: ×${qty.toLocaleString()}`,
    hangTagValue: `×${qty}`,
    visual: {
      kind: 'effect',
      icon: <PixelSalvageMaterialIcon materialId={mat.id} className="w-16 h-16" />,
      accentHex: mat.accentHex,
      badgeText: mat.shortName,
    },
    frontStatCells: [
      { label: 'Owned', value: `×${qty.toLocaleString()}`, tone: qty > 0 ? 'emerald' : 'obsidian' },
      { label: 'Family', value: mat.zoneGroup, tone: 'amber' },
    ],
    frontBullets: [
      { label: 'Description', text: mat.description },
      { label: 'Drop Zones', text: mat.europeanDropZones },
    ],
    backSections: [
      {
        heading: 'Acquisition & Forging',
        items: [
          {
            title: 'Salvaging Gear',
            detail: 'Salvage equipment from Equipment → Armory Bag to recover regional reagents.',
          },
          {
            title: 'Rune Forge Use',
            detail: 'Spend inside Equipment → Rune Forge to etch permanent runes into gear slots.',
          },
        ],
      },
    ],
  };
}

export function buildBossRuneCardData(
  heroTier: number,
  ownedCount: number,
  isAscended = false
): EncyclopaediaCardData {
  const minT = isAscended ? 12 : Math.max(1, Math.min(10, heroTier - 1));
  const maxT = isAscended ? 12 : Math.max(1, Math.min(10, heroTier + 1));
  const tierLabel = isAscended ? 'T12 (Lv.300)' : `T${minT}–T${maxT}`;
  return {
    id: 'inv_boss_rune',
    title: 'Boss Summoning Rune',
    subtitle: `Act Summoning Pad Offering · ${tierLabel}`,
    romanTier: toRomanNumeral(isAscended ? 12 : heroTier),
    gemTheme: 'blood',
    statusText: `Owned: ×${ownedCount}`,
    hangTagValue: `×${ownedCount}`,
    visual: { kind: 'sprite', sprite: 'item_boss_rune', aura: ownedCount > 0 },
    frontStatCells: [
      { label: 'Tier Band', value: tierLabel, tone: 'crimson' },
      { label: 'Owned', value: `×${ownedCount}`, tone: 'amber' },
    ],
    frontBullets: [
      {
        label: isAscended ? 'Ascension Tier 12 Summon' : 'Act Summoning Pad',
        text: isAscended
          ? 'Spend at any Act Summoning Pad to bind a chosen zone boss scaled to Apex Tier 12 (Level 300) onto the dais.'
          : 'Spend at any Act Summoning Pad to choose and summon an Act or zone boss onto the dais.',
      },
      {
        label: 'Persistent Until Killed',
        text: 'A summoned boss stays bound on the Act Summoning Pad until slain. Grants 50% XP, Gold, Souls, and Material rewards; excludes Mythics.',
      },
    ],
    backSections: [
      {
        heading: 'Boss Rune Rules',
        items: [
          { title: 'Spawn Location', detail: 'Act Summoning Pad inside any campaign zone' },
          { title: 'Mythic Exclusion', detail: 'Seek natural overworld bosses or Raids for Mythic drops' },
        ],
      },
    ],
  };
}

export function buildRaidRuneCardData(
  heroTier: number,
  ownedCount: number,
  intensity: RaidIntensity,
  isAscended = false
): EncyclopaediaCardData {
  const minT = isAscended ? 12 : clampValidRaidEncounterTier(heroTier - 1);
  const maxT = isAscended ? 12 : clampValidRaidEncounterTier(heroTier + 1);
  const tierLabel = isAscended ? 'T12 (Lv.300)' : `T${minT}–T${maxT}`;
  const cfg = getRaidIntensityConfig(intensity);
  return {
    id: 'inv_raid_rune',
    title: 'Pantheon Raid Summoning Rune',
    subtitle: `Act Summoning Pad Siege · ${tierLabel}`,
    romanTier: toRomanNumeral(Math.max(1, minT)),
    gemTheme: 'astral',
    statusText: `Owned: ×${ownedCount}`,
    hangTagValue: `×${ownedCount}`,
    visual: { kind: 'sprite', sprite: 'item_raid_rune', aura: ownedCount > 0 },
    frontStatCells: [
      { label: 'Tier Band', value: tierLabel, tone: 'violet' },
      { label: 'Intensity', value: cfg.shortLabel, tone: 'amber' },
    ],
    frontBullets: [
      {
        label: isAscended ? 'Ascension Apex Siege (Tier 12)' : 'Act Summoning Pad Siege',
        text: isAscended
          ? 'Spend at any Act Summoning Pad to bind a chosen Pantheon Raid Boss at Tier 12 (Level 300) onto the pad until defeated.'
          : 'Spend at any Act Summoning Pad to choose and summon an Act Pantheon Raid Boss onto the pad until defeated.',
      },
      {
        label: `Active Mode: ${cfg.label}`,
        text: `${cfg.hpBonusPct === cfg.dmgBonusPct ? `+${cfg.hpBonusPct}% Boss HP & DMG` : `+${cfg.hpBonusPct}% Boss HP · +${cfg.dmgBonusPct}% DMG`} · ${cfg.lootSummary} · ${cfg.currencySummary}`,
      },
    ],
    backSections: [
      {
        heading: 'Persistent Siege Mechanics',
        items: [
          { title: 'Stays on Pad', detail: 'Remains bound on the Act Summoning Pad and keeps Raid HP across attempts until slain' },
          { title: 'Intensity Modifier', detail: 'Change Raid Intensity in Runes & Tomes or at the Act Summoning Pad' },
        ],
      },
    ],
  };
}

export function buildActiveSiegeCardData(
  siege: PersistentRaidState,
  bossDef: RaidBossDefinition
): EncyclopaediaCardData {
  const hpPct = Math.max(0, Math.min(100, Math.round((siege.currentHp / Math.max(1, siege.maxHp)) * 100)));
  const cfg = getRaidIntensityConfig(siege.raidIntensity);
  return {
    id: `siege_${siege.bossId}`,
    title: bossDef.name,
    subtitle: `${bossDef.subtitle} · Persistent Raid Siege`,
    romanTier: toRomanNumeral(siege.tier),
    gemTheme: elementToGemTheme(bossDef.element),
    statusText: `T${siege.tier} · ${hpPct}% HP`,
    hangTagValue: `${hpPct}%`,
    visual: { kind: 'sprite', sprite: bossDef.sprite, aura: true },
    frontStatCells: [
      { label: 'HP Left', value: `${hpPct}%`, tone: 'crimson' },
      { label: 'Attempts', value: `#${siege.attempts}`, tone: 'amber' },
    ],
    frontBullets: [
      {
        label: 'Siege Vitals',
        text: `${siege.currentHp.toLocaleString()} / ${siege.maxHp.toLocaleString()} HP · ${cfg.shortLabel} Intensity.`,
      },
      {
        label: 'Active Hazards',
        text: `Enrage Stacks: ×${siege.enrageStacks} · Shield Gate: ${siege.currentShieldGateHp > 0 ? `${siege.currentShieldGateHp.toLocaleString()} HP` : 'Broken'}.`,
      },
      {
        label: 'Signature Ability',
        text: `${bossDef.signatureSkill} — ${bossDef.signatureEffect}`,
      },
    ],
    backSections: [
      {
        heading: 'Pantheon Lore & Weaknesses',
        prose: bossDef.lore,
        items: [
          { title: 'Element & Weakness', detail: `${bossDef.element.toUpperCase()} · Weak to ${bossDef.weakness.toUpperCase()}` },
          { title: 'Weather Blessing', detail: `${bossDef.weatherSynergy.blessingTitle}: ${bossDef.weatherSynergy.blessingEffect}` },
        ],
      },
    ],
  };
}

// =============================================================================
// 2. EQUIPMENT — RUNE FORGE DETAIL CARD
// =============================================================================

export function buildRuneSpecCardData(params: {
  rune: RuneSpec;
  salvageMaterials: Partial<Record<SalvageMaterialId, number>>;
  selectedSlot: EquipmentSlot;
  alreadySocketedInSlot: boolean;
  canAfford: boolean;
}): EncyclopaediaCardData {
  const { rune, salvageMaterials, selectedSlot, alreadySocketedInSlot, canAfford } = params;
  const costItems = Object.entries(rune.cost).map(([mId, need]) => {
    const def = SALVAGE_MATERIALS[mId as SalvageMaterialId];
    const have = salvageMaterials[mId as SalvageMaterialId] ?? 0;
    return {
      title: def?.name ?? mId,
      detail: def?.europeanDropZones ?? '',
      rightText: `${have}/${need ?? 0}`,
      accentColor: have >= (need ?? 0) ? '#34D399' : '#FB7185',
    };
  });

  const statList: string[] = [];
  if (rune.statBonuses.atk) statList.push(`ATK +${rune.statBonuses.atk}`);
  if (rune.statBonuses.mag) statList.push(`MAG +${rune.statBonuses.mag}`);
  if (rune.statBonuses.def) statList.push(`DEF +${rune.statBonuses.def}`);
  if (rune.statBonuses.spd) statList.push(`SPD +${rune.statBonuses.spd}`);
  if (rune.statBonuses.crit) statList.push(`CRIT +${rune.statBonuses.crit}%`);
  if (rune.statBonuses.hpBonus) statList.push(`HP +${rune.statBonuses.hpBonus}`);
  if (rune.statBonuses.wardBonus) statList.push(`WARD +${rune.statBonuses.wardBonus}`);

  return {
    id: `rune_${rune.id}`,
    title: rune.name,
    subtitle: `${rune.subtitle} · ${alreadySocketedInSlot ? `Socketed (${selectedSlot})` : `Target: ${selectedSlot}`}`,
    romanTier: 'VI',
    gemTheme: 'astral',
    statusText: alreadySocketedInSlot ? 'Socketed' : canAfford ? 'Ready to Forge' : 'Need Materials',
    visual: {
      kind: 'effect',
      icon: <PixelRuneCrestIcon className="w-16 h-16" />,
      accentHex: rune.accentHex,
      badgeText: rune.recommendedSlots.join(' / '),
    },
    frontStatCells: [
      { label: 'Target Slot', value: selectedSlot, tone: 'sky' },
      { label: 'Materials', value: canAfford ? 'Ready' : 'Missing', tone: canAfford ? 'emerald' : 'crimson' },
    ],
    frontBullets: [
      { label: 'Rune Power', text: rune.effectSummary },
      { label: 'Stat Bonuses', text: statList.join(' · ') || 'Special Passive Bonus' },
      { label: 'Recommended Slots', text: rune.recommendedSlots.join(', ') },
    ],
    backSections: [
      {
        heading: 'Forging Materials Required',
        items: costItems,
      },
      {
        heading: 'Runic Anvil Note',
        prose: 'Socketed runes bind directly to the equipment slot itself and remain active whenever gear is swapped.',
        items: [],
      },
    ],
  };
}

// =============================================================================
// 3. WARDROBE — SKINS & VFX AURAS
// =============================================================================

export function buildSkinCardData(params: {
  skinId: HeroSpriteSkinId;
  title: string;
  subtitle: string;
  tier: number;
  gemTheme: CardGemTheme;
  unlocked: boolean;
  active: boolean;
  requirementLabel: string;
  progressText: string;
  categoryLabel: string;
  previewSprite?: SpriteKey;
}): EncyclopaediaCardData {
  const {
    skinId,
    title,
    subtitle,
    tier,
    gemTheme,
    unlocked,
    active,
    requirementLabel,
    progressText,
    categoryLabel,
    previewSprite,
  } = params;
  const spriteKey = resolveSpriteOrFallback(previewSprite ?? skinId, 'warrior');

  return {
    id: `skin_${skinId}`,
    title,
    subtitle: `${categoryLabel} · ${subtitle}`,
    romanTier: toRomanNumeral(Math.max(1, tier)),
    gemTheme,
    statusText: active ? 'Equipped' : unlocked ? 'Unlocked' : 'Locked',
    hangTagValue: `T${tier}`,
    visual: {
      kind: 'sprite',
      sprite: spriteKey,
      undiscovered: !unlocked,
      aura: false,
    },
    frontStatCells: [
      { label: 'Tier', value: `T${tier}`, tone: 'amber' },
      { label: 'Status', value: active ? 'Active' : unlocked ? 'Ready' : 'Locked', tone: active ? 'emerald' : unlocked ? 'sky' : 'crimson' },
    ],
    frontBullets: [
      { label: 'Origin / Attire', text: subtitle },
      { label: 'Unlock Condition', text: requirementLabel },
      { label: 'Your Progress', text: progressText },
    ],
    backSections: [
      {
        heading: 'Wardrobe Projection Rules',
        items: [
          { title: 'Cosmetic Override', detail: 'Appears across Overworld movement, Combat arena, and Hero card.' },
          { title: 'Auto-Match Tier', detail: 'Reset anytime in Wardrobe to match your active Class Tier sprite.' },
        ],
      },
    ],
    lockedState: !unlocked
      ? {
          badgeText: 'Locked Regalia',
          unlockBannerText: `${requirementLabel} (${progressText})`,
        }
      : undefined,
  };
}

export function buildCrownAuraCardData(params: {
  aura: CrownAccessoryDefinition;
  unlocked: boolean;
  active: boolean;
  progressText: string;
}): EncyclopaediaCardData {
  const { aura, unlocked, active, progressText } = params;
  return {
    id: `aura_${aura.id}`,
    title: aura.name,
    subtitle: `Back VFX Aura · Tier ${aura.tier}`,
    romanTier: toRomanNumeral(Math.max(1, aura.tier)),
    gemTheme: 'astral',
    statusText: active ? 'Active Aura' : unlocked ? 'Unlocked' : 'Locked',
    hangTagValue: `T${aura.tier}`,
    visual: {
      kind: 'effect',
      icon: <VfxAuraPreview auraId={aura.id} size={84} unlocked={unlocked} />,
      accentHex: aura.accentHex,
      badgeText: `VFX Aura · T${aura.tier}`,
    },
    frontStatCells: [
      { label: 'Tier', value: `T${aura.tier}`, tone: 'amber' },
      { label: 'Status', value: active ? 'Equipped' : unlocked ? 'Ready' : 'Locked', tone: active ? 'emerald' : unlocked ? 'sky' : 'crimson' },
    ],
    frontBullets: [
      { label: 'Visual Effect', text: aura.subtitle },
      { label: 'Unlock Condition', text: aura.unlockRequirementLabel },
      { label: 'Your Progress', text: progressText },
    ],
    backSections: [
      {
        heading: 'Back Aura Layering',
        items: [
          { title: 'Independent Layer', detail: 'Stacks behind any Class Tier sprite or Special Regalia skin.' },
        ],
      },
    ],
    lockedState: !unlocked
      ? {
          badgeText: 'Locked Aura',
          unlockBannerText: aura.unlockRequirementLabel,
        }
      : undefined,
  };
}

// =============================================================================
// 4. ACHIEVEMENTS, BOUNTIES & WORLD EVENTS
// =============================================================================

export function buildTieredTrackCardData(
  track: TieredAchievementTrack,
  hero: HeroBuildState,
  unlockedSet: Set<string>
): EncyclopaediaCardData {
  const currentVal = track.getValue(hero);
  const rows: { title: string; detail: string; rightText: string; accentColor?: string }[] = [];
  let completedTiers = 0;
  let nextTarget = 0;
  let nextReward = 0;

  for (let tier = 1; tier <= track.maxTier; tier++) {
    const target = getTieredMilestoneTarget(track.baseMilestone, tier);
    const reward = getTieredMilestoneReward(track.baseRewardSouls, tier);
    const done = unlockedSet.has(getTieredUnlockId(track.id, tier)) || currentVal >= target;
    if (done) {
      completedTiers = tier;
    } else if (nextTarget === 0) {
      nextTarget = target;
      nextReward = reward;
    }
    rows.push({
      title: `Tier ${toRomanNumeral(tier)}`,
      detail: `${target.toLocaleString()} ${track.statLabel}`,
      rightText: done ? `✓ +${reward.toLocaleString()} Souls` : `+${reward.toLocaleString()} Souls`,
      accentColor: done ? '#34D399' : '#F6E2B3',
    });
  }

  return {
    id: `track_${track.id}`,
    title: track.title,
    subtitle: `Passive Milestone Track · ${completedTiers}/${track.maxTier} Tiers`,
    romanTier: toRomanNumeral(Math.max(1, completedTiers)),
    gemTheme: 'rosegold',
    statusText: nextTarget > 0 ? `Next: ${nextTarget.toLocaleString()}` : 'Mastered',
    hangTagValue: `${completedTiers}/${track.maxTier}`,
    visual: {
      kind: 'effect',
      icon: <PixelTrophyIcon className="w-16 h-16" />,
      accentHex: '#D4A24C',
      badgeText: track.statLabel,
    },
    frontStatCells: [
      { label: 'Recorded', value: currentVal.toLocaleString(), tone: 'amber' },
      { label: 'Next Reward', value: nextReward > 0 ? `+${nextReward.toLocaleString()}` : 'Maxed', tone: 'emerald' },
    ],
    frontBullets: [
      { label: 'Objective', text: track.description },
      {
        label: 'Current Standing',
        text:
          nextTarget > 0
            ? `${currentVal.toLocaleString()} / ${nextTarget.toLocaleString()} ${track.statLabel} toward Tier ${toRomanNumeral(completedTiers + 1)} (+${nextReward.toLocaleString()} Souls).`
            : `All ${track.maxTier} milestone tiers completed!`,
      },
    ],
    backSections: [
      {
        heading: 'Milestone Progression Ladder',
        items: rows,
      },
    ],
  };
}

export function buildMythicAvatarAchCardData(
  ach: AchievementDefinition,
  hero: HeroBuildState,
  isClaimed: boolean,
  isReady: boolean
): EncyclopaediaCardData {
  const conds = ach.getProgress(hero);
  return {
    id: `ach_${ach.id}`,
    title: ach.title,
    subtitle: `${ach.difficultyLabel} · Unlocks ${ach.spriteName}`,
    romanTier: ach.difficultyLabel === 'Mythic Grind' ? 'X' : ach.difficultyLabel === 'Master Grind' ? 'VII' : 'IV',
    gemTheme: 'astral',
    statusText: isClaimed || isReady ? 'Unlocked' : 'In Progress',
    hangTagValue: `+${ach.rewardSouls}`,
    visual: {
      kind: 'sprite',
      sprite: resolveSpriteOrFallback(ach.spriteId, 'warrior'),
      undiscovered: !isClaimed && !isReady,
      aura: isClaimed || isReady,
    },
    frontStatCells: [
      { label: 'Soul Reward', value: `+${ach.rewardSouls}`, tone: 'emerald' },
      { label: 'Origin', value: ach.spriteOrigin.split(' ')[0] ?? 'Mythic', tone: 'violet' },
    ],
    frontBullets: [
      { label: 'Avatar Reward', text: `${ach.spriteName} (${ach.spriteOrigin})` },
      { label: 'Trial Description', text: ach.description },
      ...conds.map((c) => ({
        label: c.label,
        text: `${Math.min(c.current, c.target).toLocaleString()} / ${c.target.toLocaleString()}`,
      })),
    ],
    backSections: [
      {
        heading: 'Unlock Checklist',
        items: conds.map((c) => ({
          title: c.label,
          rightText: `${Math.min(c.current, c.target).toLocaleString()} / ${c.target.toLocaleString()}`,
          accentColor: c.current >= c.target ? '#34D399' : '#F6E2B3',
        })),
      },
    ],
  };
}

export function buildBountyCardData(bounty: BountyQuest): EncyclopaediaCardData {
  const biome = BIOMES[bounty.biome];
  return {
    id: `bounty_${bounty.id}`,
    title: bounty.title,
    subtitle: `Reaper Contract · ${biome?.name ?? bounty.biome}`,
    romanTier: 'IV',
    gemTheme: 'curse',
    statusText: bounty.completed ? 'Ready to Claim' : `${bounty.currentCount}/${bounty.targetCount}`,
    hangTagValue: `+${bounty.rewardSouls}`,
    visual: {
      kind: 'effect',
      icon: <PixelRuneCrestIcon className="w-16 h-16" />,
      accentHex: '#C084FC',
      badgeText: biome?.name ?? 'Contract',
    },
    frontStatCells: [
      { label: 'Slain', value: `${bounty.currentCount}/${bounty.targetCount}`, tone: bounty.completed ? 'emerald' : 'amber' },
      { label: 'Souls', value: `+${bounty.rewardSouls}`, tone: 'violet' },
    ],
    frontBullets: [
      { label: 'Hunting Grounds', text: `Slay hostile creatures inside ${biome?.name ?? bounty.biome}.` },
      { label: 'Completion', text: bounty.completed ? 'Contract fulfilled! Claim your Souls payout.' : `${Math.max(0, bounty.targetCount - bounty.currentCount)} kills remaining.` },
    ],
    backSections: [
      {
        heading: 'Bounty Contract Details',
        items: [
          { title: 'Region', detail: biome?.name ?? bounty.biome },
          { title: 'Soul Bounty', detail: `+${bounty.rewardSouls} Souls upon claim` },
        ],
      },
    ],
  };
}

export function buildWorldEventCardData(
  ev: WorldEventDefinition,
  liveEntity?: RoamingEntity
): EncyclopaediaCardData {
  const weather = WEATHER_CATALOG[ev.requiredWeatherId];
  const biome = BIOMES[ev.biome];
  const spawnX = liveEntity?.x ?? ev.targetX;
  const spawnY = liveEntity?.y ?? ev.targetY;
  return {
    id: `world_ev_${ev.id}`,
    title: ev.title,
    subtitle: `${biome?.name ?? ev.biome} · ${weather?.name ?? ev.requiredWeatherId}`,
    romanTier: liveEntity ? toRomanNumeral(liveEntity.tier) : 'IX',
    gemTheme: 'fire',
    statusText: liveEntity ? `LIVE · T${liveEntity.tier}` : 'Awaiting Weather',
    hangTagValue: `+${ev.currencyReward}`,
    visual: { kind: 'sprite', sprite: ev.sprite, aura: Boolean(liveEntity) },
    frontStatCells: [
      { label: 'Reward', value: `+${ev.currencyReward} Marks`, tone: 'crimson' },
      { label: 'Status', value: liveEntity ? `LIVE (${spawnX},${spawnY})` : 'Dormant', tone: liveEntity ? 'emerald' : 'obsidian' },
    ],
    frontBullets: [
      { label: 'Landmark', text: `${ev.landmarkName} (${spawnX}, ${spawnY})` },
      { label: 'Required Weather', text: weather?.name ?? ev.requiredWeatherId },
      { label: 'Event Heralds', text: ev.announcement },
    ],
    backSections: [
      {
        heading: 'Hunting Guide',
        items: [
          { title: 'Biome', detail: biome?.name ?? ev.biome },
          { title: 'Aether Marks', detail: 'Spend earned Marks in the Event Shop for Ornate & Raid gear.' },
        ],
      },
    ],
  };
}

// =============================================================================
// 5. EVENT SHOP OFFERS
// =============================================================================

export function buildEventOfferCardData(params: {
  offer: WorldEventExchangeOffer;
  canAfford: boolean;
  alreadyOwned: boolean;
  hero: HeroBuildState;
  comparisonLine?: string;
}): EncyclopaediaCardData {
  const { offer, canAfford, alreadyOwned, hero, comparisonLine } = params;

  if (offer.kind === 'equipment' && offer.templateId) {
    const tpl = getLootTemplate(offer.templateId);
    if (tpl) {
      const base = buildWeaponCardData(tpl);
      const extraBullets: CardBulletLine[] = [
        {
          label: `${WORLD_EVENT_CURRENCY_NAME} Price`,
          text: `${offer.costMarks} ${WORLD_EVENT_CURRENCY_NAME} (You hold ${(hero.eventCurrency ?? 0).toLocaleString()}).`,
        },
        ...(comparisonLine ? [{ label: 'vs Currently Equipped', text: comparisonLine }] : []),
        ...base.frontBullets,
      ];
      return {
        ...base,
        statusText: alreadyOwned
          ? 'In Armory Vault'
          : `${offer.costMarks} Marks · ${canAfford ? 'Ready' : 'Need More'}`,
        hangTagValue: `${offer.costMarks}`,
        frontBullets: extraBullets,
      };
    }
  }

  return {
    id: `event_offer_${offer.id}`,
    title: offer.name,
    subtitle: `${offer.badgeLabel} · ${WORLD_EVENT_CURRENCY_NAME} Exchange`,
    romanTier: offer.raidTier ? 'X' : 'V',
    gemTheme: offer.kind === 'raid_rune' ? 'astral' : 'rosegold',
    statusText: `${offer.costMarks} Marks`,
    hangTagValue: `${offer.costMarks}`,
    visual: {
      kind: 'effect',
      icon:
        offer.kind === 'raid_rune' ? (
          <PixelRuneCrestIcon className="w-16 h-16" />
        ) : (
          <PixelLootChestIcon className="w-16 h-16" />
        ),
      accentHex: '#FB7185',
      badgeText: offer.badgeLabel,
    },
    frontStatCells: [
      { label: 'Cost', value: `${offer.costMarks} Marks`, tone: canAfford ? 'emerald' : 'crimson' },
      { label: 'Type', value: offer.badgeLabel, tone: 'amber' },
    ],
    frontBullets: [
      { label: 'Exchange Contents', text: offer.subtitle },
      {
        label: 'Balance',
        text: `You currently hold ${(hero.eventCurrency ?? 0).toLocaleString()} ${WORLD_EVENT_CURRENCY_NAME}.`,
      },
    ],
    backSections: [
      {
        heading: 'Aether Marks Vendor',
        items: [
          {
            title: 'Earn Marks',
            detail: 'Defeat Seasonal Event foes (such as Midwinter), Weather World Event bosses, and Pantheon Raids.',
          },
          {
            title: 'Delivery',
            detail: 'Immediately added to your Inventory or Armory Bag upon exchange.',
          },
        ],
      },
    ],
  };
}

// =============================================================================
// 6. CHRONICLE CARD DUELISTS & HERO STATUS CARDS
// =============================================================================

export function buildDuelistChampionCardData(
  duelist: NpcDuelistDef,
  wins: number,
  isNear: boolean
): EncyclopaediaCardData {
  const biome = BIOMES[duelist.biome];
  return {
    id: `duelist_${duelist.id}`,
    title: duelist.name,
    subtitle: `${duelist.title} · ${biome?.name ?? duelist.biome}`,
    romanTier: duelist.difficultyLabel.includes('Mythic')
      ? 'X'
      : duelist.difficultyLabel.includes('Grand')
      ? 'IX'
      : 'V',
    gemTheme: 'rosegold',
    statusText: wins > 0 ? `Beaten ×${wins}` : isNear ? 'In Range' : duelist.difficultyLabel,
    hangTagValue: `${duelist.maxHp}`,
    visual: {
      kind: 'sprite',
      sprite: resolveSpriteOrFallback(duelist.sprite, 'warrior'),
      aura: wins > 0,
    },
    frontStatCells: [
      { label: 'Duel HP', value: `${duelist.maxHp}`, tone: 'crimson' },
      { label: 'Wins', value: `${wins}`, tone: wins > 0 ? 'emerald' : 'amber' },
    ],
    frontBullets: [
      { label: 'Region', text: `${biome?.name ?? duelist.biome} (${duelist.difficultyLabel})` },
      { label: 'Cosmetic Reward', text: `${duelist.cosmeticReward.name} — ${duelist.cosmeticReward.subtitle}` },
      {
        label: 'Victory Buff & Loot',
        text: `+${duelist.buffReward.pct}% ${duelist.buffReward.stat.toUpperCase()} (${Math.round(duelist.buffReward.durationSec / 60)}m) · +${duelist.goldReward} G · +${duelist.soulsReward} Souls`,
      },
    ],
    backSections: [
      {
        heading: 'Duelist Quote & Deck',
        prose: `"${duelist.quote}"`,
        items: [
          { title: 'Deck Size', detail: `${duelist.deckCardIds.length} cards` },
          { title: 'Challenge Rule', detail: isNear ? 'Within range — ready to duel!' : `Travel near ${duelist.name} in ${biome?.name ?? duelist.biome} to challenge.` },
        ],
      },
    ],
  };
}

export function buildLineageProficiencyCardData(params: {
  archetype: ArchetypeId;
  unlockedCount: number;
  totalCount: number;
  heroTier: number;
  isCurrent: boolean;
}): EncyclopaediaCardData {
  const { archetype, unlockedCount, totalCount, heroTier, isCurrent } = params;
  const tree = ARCHETYPE_TREES[archetype];
  const prof = LINEAGE_PROFICIENCIES[archetype];
  const milestones = getAllArchetypeMilestones(archetype);
  return {
    id: `prof_${archetype}`,
    title: prof.title,
    subtitle: `${tree.title} · ${unlockedCount}/${totalCount} Classes`,
    romanTier: toRomanNumeral(Math.max(1, isCurrent ? heroTier : 1)),
    gemTheme: 'astral',
    statusText: isCurrent ? 'Active Lineage' : `${unlockedCount}/${totalCount} Unlocked`,
    hangTagValue: `${unlockedCount}/${totalCount}`,
    visual: {
      kind: 'sprite',
      sprite: resolveSpriteOrFallback(archetype, 'warrior'),
      aura: false,
    },
    frontStatCells: [
      { label: 'Resource', value: tree.resourceName, tone: 'sky' },
      { label: 'Classes', value: `${unlockedCount}/${totalCount}`, tone: 'amber' },
    ],
    frontBullets: [
      { label: 'Lineage Fantasy', text: tree.fantasy },
      { label: 'Stat Scaling Focus', text: prof.statBoostSummary },
      { label: 'Proficiency Rule', text: prof.summary },
    ],
    backSections: [
      {
        heading: 'Lineage Bonuses',
        items: prof.bonuses.map((b) => ({ title: b })),
      },
      {
        heading: 'Tier Milestones in Lineage',
        items: milestones.slice(0, 12).map((m) => ({
          title: `T${m.tier} ${m.name}`,
          detail: m.signaturePassive,
          rightText: m.soulCost > 0 ? `${m.soulCost.toLocaleString()} Souls` : 'Base',
        })),
      },
    ],
  };
}

export function buildEmptyAtlasCardIcon() {
  return <PixelAetherMarkIcon className="w-16 h-16" />;
}
