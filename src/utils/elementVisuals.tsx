import { ElementType, SkillDefinition } from '../data/classData';
import {
  ResolvedSkillTaxonomy,
  resolveSkillTaxonomy,
} from '../data/combatTaxonomy';
import {
  PixelElementIcon,
  PixelSkillRoleIcon,
} from '../components/PixelUiIcons';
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
    accentHex: '#D4A24C',
    textClass: 'text-[#F6D58E]',
    socketClass: 'bg-[#D4A24C]/18 border-[#D4A24C]/45 text-[#F6D58E]',
    badgeClass: 'bg-[#D4A24C]/15 border-[#D4A24C]/40 text-[#F6D58E]',
    buttonAccentClass: 'border-white/12 hover:border-[#D4A24C]/55',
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
    accentHex: '#38BDF8',
    textClass: 'text-[#7DD3FC]',
    socketClass: 'bg-[#38BDF8]/20 border-[#38BDF8]/50 text-[#38BDF8]',
    badgeClass: 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#7DD3FC]',
    buttonAccentClass: 'border-[#38BDF8]/25 hover:border-[#38BDF8]/60',
  },
  storm: {
    id: 'storm',
    label: 'Storm',
    shortLabel: 'STORM',
    accentHex: '#60A5FA',
    textClass: 'text-[#93C5FD]',
    socketClass: 'bg-[#60A5FA]/20 border-[#60A5FA]/50 text-[#60A5FA]',
    badgeClass: 'bg-[#60A5FA]/15 border-[#60A5FA]/40 text-[#93C5FD]',
    buttonAccentClass: 'border-[#60A5FA]/25 hover:border-[#60A5FA]/60',
  },
  earth: {
    id: 'earth',
    label: 'Earth',
    shortLabel: 'EARTH',
    accentHex: '#84CC16',
    textClass: 'text-[#BEF264]',
    socketClass: 'bg-[#84CC16]/20 border-[#84CC16]/50 text-[#A3E635]',
    badgeClass: 'bg-[#84CC16]/15 border-[#84CC16]/40 text-[#BEF264]',
    buttonAccentClass: 'border-[#84CC16]/25 hover:border-[#84CC16]/60',
  },
  wind: {
    id: 'wind',
    label: 'Wind',
    shortLabel: 'WIND',
    accentHex: '#2DD4BF',
    textClass: 'text-[#5EEAD4]',
    socketClass: 'bg-[#2DD4BF]/20 border-[#2DD4BF]/50 text-[#2DD4BF]',
    badgeClass: 'bg-[#2DD4BF]/15 border-[#2DD4BF]/40 text-[#5EEAD4]',
    buttonAccentClass: 'border-[#2DD4BF]/25 hover:border-[#2DD4BF]/60',
  },
  blood: {
    id: 'blood',
    label: 'Blood Magic',
    shortLabel: 'BLOOD',
    accentHex: '#E11D48',
    textClass: 'text-[#FDA4AF]',
    socketClass: 'bg-[#E11D48]/20 border-[#E11D48]/50 text-[#FB7185]',
    badgeClass: 'bg-[#E11D48]/15 border-[#E11D48]/40 text-[#FDA4AF]',
    buttonAccentClass: 'border-[#E11D48]/25 hover:border-[#E11D48]/60',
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
    accentHex: '#7DD3FC',
    textClass: 'text-[#BAE6FD]',
    socketClass: 'bg-[#0C4A6E]/55 border-[#FACC15]/55 text-[#7DD3FC]',
    badgeClass: 'bg-[#0C4A6E]/50 border-[#7DD3FC]/45 text-[#FDE047]',
    buttonAccentClass: 'border-[#7DD3FC]/30 hover:border-[#FDE047]/65',
  },
};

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
      roleAccentHex: '#2DD4BF',
      roleTextClass: 'text-teal-300',
      roleBgClass: 'bg-teal-950/90 border-teal-400/75 text-teal-300',
    };
  }
  if (taxonomy.isSupport) {
    if (taxonomy.subtype === 'Heal') {
      return {
        ...baseFields,
        actionRole: 'heal',
        roleLabel: 'Support · Heal',
        roleAccentHex: '#34D399',
        roleTextClass: 'text-emerald-300',
        roleBgClass: 'bg-emerald-950/90 border-emerald-400/75 text-emerald-300',
      };
    }
    if (taxonomy.subtype === 'Ward' || taxonomy.subtype === 'Guard' || taxonomy.subtype === 'Shielded') {
      return {
        ...baseFields,
        actionRole: 'guard',
        roleLabel: `Support · ${taxonomy.subtype}`,
        roleAccentHex: taxonomy.subtype === 'Guard' ? '#D4A24C' : '#38BDF8',
        roleTextClass: taxonomy.subtype === 'Guard' ? 'text-amber-300' : 'text-sky-300',
        roleBgClass:
          taxonomy.subtype === 'Guard'
            ? 'bg-[#291F12]/95 border-[#D4A24C]/75 text-[#F6D58E]'
            : 'bg-sky-950/90 border-sky-400/75 text-sky-300',
      };
    }
    return {
      ...baseFields,
      actionRole: 'buff',
      roleLabel: `Support · ${taxonomy.subtype}`,
      roleAccentHex: '#34D399',
      roleTextClass: 'text-emerald-300',
      roleBgClass: 'bg-emerald-950/90 border-emerald-400/75 text-emerald-300',
    };
  }
  if (taxonomy.subtype === 'Hex' && skill.powerMultiplier <= 0) {
    return {
      ...baseFields,
      actionRole: 'debuff',
      roleLabel: 'Magic Spell · Hex',
      roleAccentHex: '#C084FC',
      roleTextClass: 'text-purple-300',
      roleBgClass: 'bg-purple-950/90 border-purple-400/75 text-purple-300',
    };
  }
  if (taxonomy.category === 'magic_spell') {
    return {
      ...baseFields,
      actionRole: 'spell',
      roleLabel: `Magic Spell · ${taxonomy.subtype}`,
      roleAccentHex: taxonomy.subtypeAccentHex,
      roleTextClass: taxonomy.subtype === 'Earth' ? 'text-lime-300' : 'text-sky-300',
      roleBgClass: 'bg-sky-950/90 border-sky-400/70 text-sky-200',
    };
  }
  return {
    ...baseFields,
    actionRole: 'skill',
    roleLabel: `Physical Skill · ${taxonomy.subtype}`,
    roleAccentHex: taxonomy.subtypeAccentHex,
    roleTextClass: taxonomy.subtype === 'Poison' ? 'text-emerald-300' : 'text-amber-200',
    roleBgClass: 'bg-[#291F12]/95 border-[#D4A24C]/75 text-[#F6D58E]',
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
  const elVis = ELEMENT_VISUALS[skill.element];
  const secVis =
    skill.secondaryElement && skill.secondaryElement !== skill.element
      ? ELEMENT_VISUALS[skill.secondaryElement]
      : null;
  const info = getSkillClassification(skill, ascensionId);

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
      ? 'rounded-xl ring-1 ring-teal-400/55'
      : info.kind === 'spell'
        ? 'rounded-full'
        : 'rounded-lg';

  const statusSuffix = info.linkedStatusDisplay ? ` · Status: ${info.linkedStatusDisplay}` : '';

  return (
    <div
      title={`${info.supportGroupLabel} · ${info.subtype}${secVis ? ` + ${secVis.label}` : ''} · Scales: ${info.scalingShortTag}${statusSuffix}`}
      style={
        secVis
          ? {
              boxShadow: `inset 0 0 0 1px rgba(9,12,20,0.85), 0 0 8px ${elVis.accentHex}44, 0 0 8px ${secVis.accentHex}38`,
            }
          : {
              boxShadow: 'inset 0 1px 0 rgba(255,244,214,0.16), 0 2px 6px rgba(0,0,0,0.55)',
            }
      }
      className={`relative ${dims.box} ${socketShape} border flex items-center justify-center shrink-0 overflow-hidden bg-[#0D111C] ${
        isSynergyPrimed
          ? 'border-[#FBBF24] ring-1 ring-[#FDE047]/60'
          : elVis.socketClass
      } ${className}`}
    >
      {skill.summon?.sprite ? (
        <PixelSprite
          sprite={skill.summon.sprite as SpriteKey}
          size={dims.spritePx}
          className="shrink-0 max-w-full max-h-full"
        />
      ) : (
        <SkillSpellEmblem
          skill={skill}
          className={dims.icon}
          isSynergyPrimed={isSynergyPrimed}
        />
      )}
    </div>
  );
}
