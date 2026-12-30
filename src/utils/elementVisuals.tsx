import { ElementType, SkillDefinition } from '../data/classData';
import {
  ResolvedSkillTaxonomy,
  resolveSkillTaxonomy,
} from '../data/combatTaxonomy';
import {
  getSkillAttackTypeDisplay,
  resolveSkillTargetingProfile,
} from './skillTargeting';
import {
  PixelElementIcon,
  PixelSkillRoleIcon,
  type PhysicalSubtypeIconId,
} from '../components/PixelUiIcons';
import { PhysicalSubtypeSymbol } from '../components/EffectSymbolIcon';
import { PixelSprite } from '../components/PixelSprite';
import { SkillSpellEmblem } from '../components/SkillSpellEmblem';
import type { SpriteKey } from './pixelSprites';
import type { ClassAscensionId } from '../types/game';

export interface ElementVisualConfig {
  id: ElementType;
  label: string;
  shortLabel: string;
  accentHex: string;
  textClass: string;
  socketClass: string;
  badgeClass: string;
  buttonAccentClass: string;
}

export const ELEMENT_VISUALS: Record<ElementType, ElementVisualConfig> = {
  physical: {
    id: 'physical',
    label: 'Physical',
    shortLabel: 'PHYS',
    accentHex: '#FDE68A',
    textClass: 'text-[#FEF08A]',
    socketClass: 'bg-[#FDE68A]/18 border-[#FDE68A]/50 text-[#FEF08A]',
    badgeClass: 'bg-[#FDE68A]/16 border-[#FDE68A]/45 text-[#FEF08A]',
    buttonAccentClass: 'border-[#FDE68A]/25 hover:border-[#FDE68A]/65',
  },
  fire: {
    id: 'fire',
    label: 'Fire',
    shortLabel: 'FIRE',
    accentHex: '#F97316',
    textClass: 'text-[#FDBA74]',
    socketClass: 'bg-[#F97316]/20 border-[#F97316]/50 text-[#FB923C]',
    badgeClass: 'bg-[#F97316]/15 border-[#F97316]/40 text-[#FDBA74]',
    buttonAccentClass: 'border-[#F97316]/25 hover:border-[#F97316]/60',
  },
  water: {
    id: 'water',
    label: 'Water',
    shortLabel: 'WATER',
    accentHex: '#2563EB',
    textClass: 'text-[#93C5FD]',
    socketClass: 'bg-[#1D4ED8]/28 border-[#2563EB]/60 text-[#93C5FD]',
    badgeClass: 'bg-[#1D4ED8]/22 border-[#2563EB]/50 text-[#93C5FD]',
    buttonAccentClass: 'border-[#2563EB]/30 hover:border-[#3B82F6]/65',
  },
  storm: {
    id: 'storm',
    label: 'Storm',
    shortLabel: 'STORM',
    accentHex: '#FACC15',
    textClass: 'text-[#FEF08A]',
    socketClass: 'bg-[#EAB308]/20 border-[#FACC15]/55 text-[#FEF08A]',
    badgeClass: 'bg-[#EAB308]/18 border-[#FACC15]/45 text-[#FEF08A]',
    buttonAccentClass: 'border-[#FACC15]/25 hover:border-[#FACC15]/65',
  },
  earth: {
    id: 'earth',
    label: 'Earth',
    shortLabel: 'EARTH',
    accentHex: '#B45309',
    textClass: 'text-[#F59E0B]',
    socketClass: 'bg-[#92400E]/28 border-[#B45309]/60 text-[#F59E0B]',
    badgeClass: 'bg-[#92400E]/22 border-[#B45309]/50 text-[#FBBF24]',
    buttonAccentClass: 'border-[#B45309]/30 hover:border-[#D97706]/65',
  },
  wind: {
    id: 'wind',
    label: 'Air / Wind',
    shortLabel: 'AIR',
    accentHex: '#7DD3FC',
    textClass: 'text-[#BAE6FD]',
    socketClass: 'bg-[#38BDF8]/20 border-[#7DD3FC]/55 text-[#BAE6FD]',
    badgeClass: 'bg-[#38BDF8]/15 border-[#7DD3FC]/45 text-[#BAE6FD]',
    buttonAccentClass: 'border-[#7DD3FC]/25 hover:border-[#7DD3FC]/65',
  },
  blood: {
    id: 'blood',
    label: 'Blood Magic',
    shortLabel: 'BLOOD',
    accentHex: '#EF4444',
    textClass: 'text-[#FCA5A5]',
    socketClass: 'bg-[#DC2626]/22 border-[#EF4444]/55 text-[#FCA5A5]',
    badgeClass: 'bg-[#DC2626]/18 border-[#EF4444]/45 text-[#FCA5A5]',
    buttonAccentClass: 'border-[#EF4444]/25 hover:border-[#EF4444]/65',
  },
  curse: {
    id: 'curse',
    label: 'Hex',
    shortLabel: 'HEX',
    accentHex: '#A855F7',
    textClass: 'text-[#D8B4FE]',
    socketClass: 'bg-[#A855F7]/20 border-[#A855F7]/50 text-[#C084FC]',
    badgeClass: 'bg-[#A855F7]/15 border-[#A855F7]/40 text-[#D8B4FE]',
    buttonAccentClass: 'border-[#A855F7]/25 hover:border-[#A855F7]/60',
  },
  astral: {
    id: 'astral',
    label: 'Astral',
    shortLabel: 'ASTRAL',
    accentHex: '#F472B6',
    textClass: 'text-[#FBCFE8]',
    socketClass: 'bg-[#EC4899]/20 border-[#F472B6]/55 text-[#FBCFE8]',
    badgeClass: 'bg-[#EC4899]/18 border-[#F472B6]/45 text-[#FBCFE8]',
    buttonAccentClass: 'border-[#F472B6]/30 hover:border-[#F472B6]/65',
  },
};

export function isHolyThemedSkill(skill: SkillDefinition): boolean {
  const hay = `${skill.id} ${skill.name}`.toLowerCase();
  return /\b(holy|sanctified|sanctum|consecrated|absolve|absolution|judicator|salt_circle|reliquary|silver_dusted|purify|blessed|sacred|grace)\b/.test(
    hay
  ) || (skill.id.startsWith('exorcist_') && skill.element === 'astral');
}

export function ElementIcon({
  element,
  className = 'w-4 h-4',
}: {
  element: ElementType;
  className?: string;
}) {
  return <PixelElementIcon element={element} className={className} />;
}

export function getSkillDamageBasisLabel(
  skill: SkillDefinition,
  ascensionId?: ClassAscensionId | null
): 'SUMMON' | 'BUFF' | 'DEBUFF' | 'GUARD' | 'HEAL' | 'WARD' | 'DEF' | 'RES' | 'MAG + RES' | 'MAG' | 'ATK' {
  if (skill.summon) return 'SUMMON';
  const tax = resolveSkillTaxonomy(skill, ascensionId);
  if (tax.isSupport) {
    if (tax.subtype === 'Heal') return 'MAG + RES';
    if (tax.subtype === 'Ward') return 'RES';
    if (tax.subtype === 'Guard' || tax.subtype === 'Shielded') return 'DEF';
    if (skill.statModifiers?.some((m) => m.direction === 'down')) return 'DEBUFF';
    return 'BUFF';
  }
  if (tax.scalingStat === 'atk') return 'ATK';
  if (tax.scalingStat === 'mag') return 'MAG';
  if (tax.scalingStat === 'def') return 'DEF';
  if (tax.scalingStat === 'res') return 'RES';
  if (tax.scalingStat === 'mag_res') return 'MAG + RES';
  return 'MAG';
}

export type SkillActionRole = 'spell' | 'skill' | 'summon' | 'heal' | 'guard' | 'buff' | 'debuff';

export interface SkillClassification {
  kind: 'spell' | 'skill';
  kindLabel: 'Magic Spell' | 'Physical Skill';
  isSupport: boolean;
  supportGroupLabel: ResolvedSkillTaxonomy['supportGroupLabel'];
  subtype: ResolvedSkillTaxonomy['subtype'];
  scalingShortTag: ResolvedSkillTaxonomy['scalingShortTag'];
  scalingLabel: string;
  scalingFormulaNote: string;
  linkedStatusDisplay?: string;
  taxonomy: ResolvedSkillTaxonomy;
  actionRole: SkillActionRole;
  roleLabel: string;
  basis: ReturnType<typeof getSkillDamageBasisLabel>;
  roleAccentHex: string;
  roleTextClass: string;
  roleBgClass: string;
}

export function getSkillClassification(
  skill: SkillDefinition,
  ascensionId?: ClassAscensionId | null
): SkillClassification {
  const taxonomy = resolveSkillTaxonomy(skill, ascensionId);
  const basis = getSkillDamageBasisLabel(skill, ascensionId);
  const kind: 'spell' | 'skill' = taxonomy.category === 'magic_spell' ? 'spell' : 'skill';
  const kindLabel = taxonomy.categoryLabel;
  const isHoly = isHolyThemedSkill(skill);

  const baseFields = {
    kind,
    kindLabel,
    isSupport: taxonomy.isSupport,
    supportGroupLabel: taxonomy.supportGroupLabel,
    subtype: taxonomy.subtype,
    scalingShortTag: taxonomy.scalingShortTag,
    scalingLabel: taxonomy.scalingLabel,
    scalingFormulaNote: taxonomy.scalingFormulaNote,
    linkedStatusDisplay: taxonomy.linkedStatusDisplay,
    taxonomy,
    basis,
  };

  if (skill.summon) {
    return {
      ...baseFields,
      actionRole: 'summon',
      roleLabel: 'Summon',
      roleAccentHex: ELEMENT_VISUALS[skill.element]?.accentHex ?? '#F472B6',
      roleTextClass: ELEMENT_VISUALS[skill.element]?.textClass ?? 'text-pink-300',
      roleBgClass: 'bg-[#101A2B]/95 border-amber-300/60 text-amber-100',
    };
  }
  if (taxonomy.isSupport) {
    if (isHoly) {
      return {
        ...baseFields,
        actionRole: taxonomy.subtype === 'Heal' ? 'heal' : 'guard',
        roleLabel: `Holy · ${taxonomy.subtype}`,
        roleAccentHex: '#FFFBEB',
        roleTextClass: 'text-[#FEF9C3]',
        roleBgClass: 'bg-[#2A2210]/95 border-[#FDE047]/80 text-[#FFFBEB]',
      };
    }
    if (taxonomy.subtype === 'Heal') {
      return {
        ...baseFields,
        actionRole: 'heal',
        roleLabel: 'Support · Heal',
        roleAccentHex: '#84CC16',
        roleTextClass: 'text-lime-300',
        roleBgClass: 'bg-lime-950/90 border-lime-400/75 text-lime-200',
      };
    }
    if (taxonomy.subtype === 'Ward' || taxonomy.subtype === 'Guard' || taxonomy.subtype === 'Shielded') {
      return {
        ...baseFields,
        actionRole: 'guard',
        roleLabel: `Support · ${taxonomy.subtype}`,
        roleAccentHex: taxonomy.subtype === 'Guard' ? '#FDE68A' : '#7DD3FC',
        roleTextClass: taxonomy.subtype === 'Guard' ? 'text-[#FEF08A]' : 'text-sky-200',
        roleBgClass:
          taxonomy.subtype === 'Guard'
            ? 'bg-[#292212]/95 border-[#FDE68A]/75 text-[#FEF08A]'
            : 'bg-sky-950/90 border-sky-300/75 text-sky-200',
      };
    }
    return {
      ...baseFields,
      actionRole: 'buff',
      roleLabel: `Support · ${taxonomy.subtype}`,
      roleAccentHex: '#7DD3FC',
      roleTextClass: 'text-sky-200',
      roleBgClass: 'bg-sky-950/90 border-sky-300/75 text-sky-200',
    };
  }
  if (taxonomy.subtype === 'Hex' && skill.powerMultiplier <= 0) {
    return {
      ...baseFields,
      actionRole: 'debuff',
      roleLabel: 'Magic Spell · Hex',
      roleAccentHex: '#A855F7',
      roleTextClass: 'text-purple-300',
      roleBgClass: 'bg-purple-950/90 border-purple-400/75 text-purple-200',
    };
  }
  if (taxonomy.category === 'magic_spell') {
    return {
      ...baseFields,
      actionRole: 'spell',
      roleLabel: isHoly ? `Holy Spell · ${taxonomy.subtype}` : `Magic Spell · ${taxonomy.subtype}`,
      roleAccentHex: isHoly ? '#FDE047' : taxonomy.subtypeAccentHex,
      roleTextClass: isHoly
        ? 'text-[#FFFBEB]'
        : taxonomy.subtype === 'Earth'
          ? 'text-amber-400'
          : taxonomy.subtype === 'Storm'
            ? 'text-yellow-200'
            : taxonomy.subtype === 'Astral'
              ? 'text-pink-200'
              : 'text-sky-200',
      roleBgClass: isHoly
        ? 'bg-[#2A2210]/95 border-[#FDE047]/75 text-[#FFFBEB]'
        : 'bg-slate-900/95 border-white/25 text-slate-100',
    };
  }
  return {
    ...baseFields,
    actionRole: 'skill',
    roleLabel: `Physical Skill · ${taxonomy.subtype}`,
    roleAccentHex: taxonomy.subtypeAccentHex,
    roleTextClass: taxonomy.subtype === 'Poison' ? 'text-lime-300' : 'text-[#FEF08A]',
    roleBgClass: 'bg-[#292312]/95 border-[#FDE68A]/75 text-[#FEF08A]',
  };
}

export function SkillActionCornerIcon({
  role,
  className = 'w-2.5 h-2.5',
}: {
  role: SkillActionRole;
  className?: string;
}) {
  return <PixelSkillRoleIcon role={role} className={className} />;
}

export interface TriHitPartSpec {
  label: string;
  colorHex: string;
  borderHex: string;
}

export type MultiHitPartSpec = TriHitPartSpec;
type TriHitDamageTrait = ElementType | 'poison' | 'holy';

function triHitTraitToColorSpec(trait: TriHitDamageTrait): TriHitPartSpec {
  switch (trait) {
    case 'holy':
      return { label: 'Holy', colorHex: '#FFFBEB', borderHex: '#F59E0B' };
    case 'poison':
      return { label: 'Poison', colorHex: '#84CC16', borderHex: '#3F6212' };
    case 'fire':
      return { label: 'Fire', colorHex: '#F97316', borderHex: '#9A3412' };
    case 'water':
      return { label: 'Water', colorHex: '#2563EB', borderHex: '#1E3A8A' };
    case 'storm':
      return { label: 'Storm', colorHex: '#FACC15', borderHex: '#854D0E' };
    case 'wind':
      return { label: 'Air', colorHex: '#7DD3FC', borderHex: '#0369A1' };
    case 'earth':
      return { label: 'Earth', colorHex: '#B45309', borderHex: '#78350F' };
    case 'blood':
      return { label: 'Blood', colorHex: '#EF4444', borderHex: '#7F1D1D' };
    case 'curse':
      return { label: 'Hex', colorHex: '#A855F7', borderHex: '#581C87' };
    case 'astral':
      return { label: 'Astral', colorHex: '#F472B6', borderHex: '#9D174D' };
    case 'physical':
    default:
      return { label: 'Physical', colorHex: '#FDE68A', borderHex: '#854D0E' };
  }
}

function statusToTriHitTrait(statusId?: string): TriHitDamageTrait | null {
  switch (statusId) {
    case 'venom':
      return 'poison';
    case 'bleeding':
      return 'blood';
    case 'burning':
      return 'fire';
    case 'cursed':
      return 'curse';
    case 'drenched':
      return 'water';
    default:
      return null;
  }
}

export function isMultiHitArrowsSkill(skill: SkillDefinition): boolean {
  if (skill.summon || skill.powerMultiplier <= 0) return false;
  const profile = resolveSkillTargetingProfile(skill);
  return profile.mode === 'multi_hit' && profile.hitCount >= 2;
}

export function isTriHitSkill(skill: SkillDefinition): boolean {
  return isMultiHitArrowsSkill(skill);
}

export function isChainSkill(skill: SkillDefinition): boolean {
  if (skill.summon || skill.powerMultiplier <= 0) return false;
  return resolveSkillTargetingProfile(skill).mode === 'chain';
}

function collectOrderedDamageTraits(skill: SkillDefinition): TriHitDamageTrait[] {
  const traits: TriHitDamageTrait[] = [];
  const pushTrait = (t: TriHitDamageTrait | null | undefined) => {
    if (!t) return;
    if (!traits.includes(t)) traits.push(t);
  };

  const isHoly = isHolyThemedSkill(skill);

  if (skill.craftedComponents) {
    const core1 = skill.craftedComponents.core1Id.replace('core_', '') as ElementType;
    const core2 = skill.craftedComponents.core2Id.replace('core_', '') as ElementType;
    pushTrait(core1 === 'astral' && isHoly ? 'holy' : core1);
    pushTrait(core2 === 'astral' && isHoly ? 'holy' : core2);
  } else {
    pushTrait(isHoly ? 'holy' : skill.element);
    if (skill.secondaryElement && skill.secondaryElement !== skill.element) {
      pushTrait(skill.secondaryElement);
    }
  }

  pushTrait(statusToTriHitTrait(skill.appliesStatus));
  pushTrait(statusToTriHitTrait(skill.secondaryStatus?.id));

  if (traits.length === 0) {
    traits.push(isHoly ? 'holy' : skill.element);
  }
  return traits;
}

/**
 * Resolves each hit's damage-type color for 2×, 3×, or 4× Multi-Hit skills & spells
 * so every arrowhead clearly communicates what damage that strike deals.
 */
export function resolveMultiHitPartSpecs(skill: SkillDefinition): MultiHitPartSpec[] {
  const traits = collectOrderedDamageTraits(skill);
  const count = Math.max(2, Math.min(4, resolveSkillTargetingProfile(skill).hitCount));
  const result: MultiHitPartSpec[] = [];
  for (let i = 0; i < count; i++) {
    const trait = traits[i % traits.length];
    result.push(triHitTraitToColorSpec(trait));
  }
  return result;
}

export function resolveTriHitPartSpecs(
  skill: SkillDefinition
): [TriHitPartSpec, TriHitPartSpec, TriHitPartSpec] {
  const parts = resolveMultiHitPartSpecs(skill);
  return [parts[0], parts[1] ?? parts[0], parts[2] ?? parts[0]];
}

export function MultiHitArrowsSymbol({
  skill,
  className = 'w-4 h-3',
}: {
  skill: SkillDefinition;
  className?: string;
}) {
  const parts = resolveMultiHitPartSpecs(skill);
  const titleText = `${parts.length}× Hit Points: ${parts
    .map((p, idx) => `Hit ${idx + 1} (${p.label})`)
    .join(' · ')}`;
  const strokeFor = (part: TriHitPartSpec) => (part.label === 'Holy' ? part.borderHex : '#090C14');

  // Crisp staggered barbed arrowheads (front arrow points only, no shafts)
  const positions =
    parts.length === 2
      ? [
          { tipX: 10, tipY: 6.5 },
          { tipX: 18, tipY: 11.5 },
        ]
      : parts.length === 4
        ? [
            { tipX: 7.5, tipY: 4.5 },
            { tipX: 12.5, tipY: 7.5 },
            { tipX: 17.5, tipY: 10.5 },
            { tipX: 22.5, tipY: 13.5 },
          ]
        : [
            { tipX: 9.5, tipY: 5.5 },
            { tipX: 16, tipY: 9 },
            { tipX: 22.5, tipY: 12.5 },
          ];

  const viewBox = parts.length === 2 ? '0 0 21 18' : '0 0 24 18';

  return (
    <svg
      viewBox={viewBox}
      className={`${className} shrink-0 overflow-visible`}
      role="img"
      aria-label={titleText}
    >
      <title>{titleText}</title>
      {parts.map((part, idx) => {
        const { tipX, tipY } = positions[idx] ?? positions[positions.length - 1];
        const backX = tipX - 7.5;
        const notchX = tipX - 5.3;
        const topY = tipY - 3.8;
        const botY = tipY + 3.8;
        return (
          <g key={`hit-arrow-${idx}`}>
            <polygon
              points={`${tipX},${tipY} ${backX},${topY} ${notchX},${tipY} ${backX},${botY}`}
              fill={part.colorHex}
              stroke={strokeFor(part)}
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <polygon
              points={`${tipX - 1.1},${tipY} ${backX + 1.1},${topY + 1.1} ${notchX + 0.4},${tipY}`}
              fill="#FFFFFF"
              fillOpacity="0.28"
            />
          </g>
        );
      })}
    </svg>
  );
}

export function TriHitArrowsSymbol({
  skill,
  className = 'w-4 h-3',
}: {
  skill: SkillDefinition;
  className?: string;
}) {
  return <MultiHitArrowsSymbol skill={skill} className={className} />;
}

export function ChainBounceSymbol({
  skill,
  className = 'w-4 h-3',
}: {
  skill: SkillDefinition;
  className?: string;
}) {
  const traits = collectOrderedDamageTraits(skill);
  const p1 = triHitTraitToColorSpec(traits[0]);
  const p2 = triHitTraitToColorSpec(traits[1] ?? traits[0]);
  const p3 = triHitTraitToColorSpec(traits[2] ?? traits[0]);
  const profile = resolveSkillTargetingProfile(skill);
  const titleText = `Chain (${profile.chainTargets} Targets): ${p1.label}${
    p2.label !== p1.label ? ` + ${p2.label}` : ''
  } ricochet`;

  return (
    <svg
      viewBox="0 0 24 18"
      className={`${className} shrink-0 overflow-visible`}
      role="img"
      aria-label={titleText}
    >
      <title>{titleText}</title>
      {/* Outer dark ink halo for bounce arc */}
      <polyline
        points="4,13.5 11.5,4 13,11 20.5,4.5"
        fill="none"
        stroke="#090C14"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Bounce 1 -> 2 */}
      <polyline
        points="4,13.5 11.5,4 13,11"
        fill="none"
        stroke={p1.colorHex}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Bounce 2 -> 3 */}
      <line
        x1="13"
        y1="11"
        x2="20.5"
        y2="4.5"
        stroke={p2.colorHex}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Linked chain nodes */}
      <circle cx="4" cy="13.5" r="2.6" fill={p1.colorHex} stroke="#090C14" strokeWidth="1.2" />
      <circle cx="12" cy="5.2" r="2.2" fill={p2.colorHex} stroke="#090C14" strokeWidth="1.1" />
      <circle cx="20.5" cy="4.5" r="2.6" fill={p3.colorHex} stroke="#090C14" strokeWidth="1.2" />
    </svg>
  );
}

export function SkillAttackTypeBadge({
  skill,
  displayMode = 'tag',
  className = '',
  symbolClassName = 'w-3.5 h-2.5',
}: {
  skill: SkillDefinition;
  displayMode?: 'tag' | 'label';
  className?: string;
  symbolClassName?: string;
}) {
  const atk = getSkillAttackTypeDisplay(skill);
  const isMulti = isMultiHitArrowsSkill(skill);
  const isChain = isChainSkill(skill);
  const hitParts = isMulti ? resolveMultiHitPartSpecs(skill) : null;
  const fullTitle = hitParts
    ? `${atk.tooltipLine}\nMulti-Hit Damage: ${hitParts
        .map((p, idx) => `Hit ${idx + 1} (${p.label})`)
        .join(' · ')}`
    : atk.tooltipLine;

  return (
    <span
      title={fullTitle}
      className={`inline-flex items-center gap-1 rounded border uppercase tracking-tight shrink-0 ${atk.badgeClass} ${className}`}
    >
      {isMulti && <MultiHitArrowsSymbol skill={skill} className={symbolClassName} />}
      {isChain && <ChainBounceSymbol skill={skill} className={symbolClassName} />}
      <span>{displayMode === 'label' ? atk.label : atk.tag}</span>
    </span>
  );
}

export function SkillTypeGlyph({
  skill,
  size = 'md',
  isSynergyPrimed = false,
  ascensionId,
  className = '',
}: {
  skill: SkillDefinition;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isSynergyPrimed?: boolean;
  ascensionId?: ClassAscensionId | null;
  className?: string;
}) {
  const isHoly = isHolyThemedSkill(skill);
  const elVis = ELEMENT_VISUALS[skill.element] ?? ELEMENT_VISUALS.physical;
  const secVis =
    skill.secondaryElement && skill.secondaryElement !== skill.element
      ? ELEMENT_VISUALS[skill.secondaryElement]
      : null;
  const info = getSkillClassification(skill, ascensionId);
  const isMulti = isMultiHitArrowsSkill(skill);
  const isChain = isChainSkill(skill);

  const dims =
    size === 'xs'
      ? { box: 'w-6 h-6', icon: 'w-5 h-5', spritePx: 20 }
      : size === 'sm'
        ? { box: 'w-8 h-8', icon: 'w-7 h-7', spritePx: 26 }
        : size === 'lg'
          ? { box: 'w-11 h-11', icon: 'w-10 h-10', spritePx: 38 }
          : { box: 'w-9 h-9', icon: 'w-8 h-8', spritePx: 30 };

  const socketShape =
    info.actionRole === 'summon'
      ? 'rounded-xl ring-1 ring-[#FDE68A]/50'
      : info.kind === 'spell'
        ? 'rounded-full'
        : 'rounded-lg';

  const statusSuffix = info.linkedStatusDisplay ? ` · Status: ${info.linkedStatusDisplay}` : '';
  const primaryHex = isHoly ? '#FFFBEB' : elVis.accentHex;
  const secondaryHex = secVis ? secVis.accentHex : isHoly ? '#F59E0B' : undefined;

  return (
    <div
      title={`${info.supportGroupLabel} · ${isHoly ? 'Holy' : info.subtype}${secVis ? ` + ${secVis.label}` : ''} · Scales: ${info.scalingShortTag}${statusSuffix}`}
      style={
        secondaryHex
          ? {
              boxShadow: `inset 0 0 0 1px rgba(9,12,20,0.85), 0 0 8px ${primaryHex}55, 0 0 8px ${secondaryHex}44`,
            }
          : {
              boxShadow: `inset 0 1px 0 rgba(255,244,214,0.16), 0 2px 6px rgba(0,0,0,0.55)`,
            }
      }
      className={`relative ${dims.box} ${socketShape} border flex items-center justify-center shrink-0 overflow-hidden bg-[#0D111C] ${
        isSynergyPrimed
          ? 'border-[#FBBF24] ring-1 ring-[#FDE047]/60'
          : isHoly
            ? 'bg-[#2C2411]/80 border-[#FDE047]/70 text-[#FFFBEB]'
            : elVis.socketClass
      } ${className}`}
    >
      {skill.summon?.sprite ? (
        <>
          <PixelSprite
            sprite={skill.summon.sprite as SpriteKey}
            size={dims.spritePx}
            className="shrink-0 max-w-full max-h-full"
          />
          <span
            aria-hidden="true"
            className="absolute bottom-0.5 right-0.5 flex items-center gap-0.5 px-0.5 py-0.5 rounded bg-[#090D16]/90 border border-white/20"
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: primaryHex }} />
            {secondaryHex && (
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: secondaryHex }} />
            )}
          </span>
        </>
      ) : (
        <SkillSpellEmblem
          skill={skill}
          className={dims.icon}
          isSynergyPrimed={isSynergyPrimed}
        />
      )}
      {isMulti ? (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 px-0.5 h-3.5 rounded bg-[#090D16]/95 border border-white/25 flex items-center justify-center shadow"
        >
          <MultiHitArrowsSymbol skill={skill} className="w-3 h-2.5" />
        </span>
      ) : isChain ? (
        <span
          aria-hidden="true"
          className="absolute -bottom-0.5 -right-0.5 px-0.5 h-3.5 rounded bg-[#090D16]/95 border border-violet-300/40 flex items-center justify-center shadow"
        >
          <ChainBounceSymbol skill={skill} className="w-3 h-2.5" />
        </span>
      ) : (
        info.kind === 'skill' &&
        !skill.summon &&
        (info.subtype === 'Stab' ||
          info.subtype === 'Crush' ||
          info.subtype === 'Slash' ||
          info.subtype === 'Poison' ||
          info.subtype === 'Guard' ||
          info.subtype === 'Shielded') && (
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded bg-[#090D16]/95 border border-white/20 flex items-center justify-center shadow"
          >
            <PhysicalSubtypeSymbol
              subtype={
                (info.subtype === 'Shielded'
                  ? 'guard'
                  : info.subtype.toLowerCase()) as PhysicalSubtypeIconId
              }
              className="w-2.5 h-2.5"
            />
          </span>
        )
      )}
    </div>
  );
}
