import { ElementType, SkillDefinition } from '../data/classData';
import {
  PixelElementIcon,
  PixelSkillRoleIcon,
} from '../components/PixelUiIcons';
import { PixelSprite } from '../components/PixelSprite';
import { SkillSpellEmblem } from '../components/SkillSpellEmblem';
import type { SpriteKey } from './pixelSprites';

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
    label: 'Earth / Venom',
    shortLabel: 'EARTH',
    accentHex: '#10B981',
    textClass: 'text-[#6EE7B7]',
    socketClass: 'bg-[#10B981]/20 border-[#10B981]/50 text-[#34D399]',
    badgeClass: 'bg-[#10B981]/15 border-[#10B981]/40 text-[#6EE7B7]',
    buttonAccentClass: 'border-[#10B981]/25 hover:border-[#10B981]/60',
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
    label: 'Curse',
    shortLabel: 'CURSE',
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
  skill: SkillDefinition
): 'SUMMON' | 'BUFF' | 'DEBUFF' | 'GUARD' | 'HEAL' | 'MAG' | 'ATK' {
  if (skill.summon) return 'SUMMON';
  if (skill.powerMultiplier <= 0) {
    if (skill.statModifiers && skill.statModifiers.length > 0) {
      return skill.statModifiers.some((m) => m.direction === 'down') ? 'DEBUFF' : 'BUFF';
    }
    return skill.healPct && !skill.selfBuff ? 'HEAL' : 'GUARD';
  }
  if (skill.skillKind === 'spell') return 'MAG';
  if (skill.skillKind === 'skill') {
    return skill.element === 'astral' || skill.element === 'curse' || skill.element === 'blood'
      ? 'MAG'
      : 'ATK';
  }
  if (
    skill.element === 'fire' ||
    skill.element === 'water' ||
    skill.element === 'storm' ||
    skill.element === 'wind' ||
    skill.element === 'blood' ||
    skill.element === 'curse' ||
    skill.element === 'astral'
  ) {
    return 'MAG';
  }
  return 'ATK';
}

export type SkillActionRole = 'spell' | 'skill' | 'summon' | 'heal' | 'guard' | 'buff' | 'debuff';

export interface SkillClassification {
  kind: 'spell' | 'skill';
  kindLabel: 'Spell' | 'Skill';
  actionRole: SkillActionRole;
  roleLabel: string;
  basis: 'SUMMON' | 'BUFF' | 'DEBUFF' | 'GUARD' | 'HEAL' | 'MAG' | 'ATK';
  roleAccentHex: string;
  roleTextClass: string;
  roleBgClass: string;
}

export function getSkillClassification(skill: SkillDefinition): SkillClassification {
  const basis = getSkillDamageBasisLabel(skill);
  const inferredKind: 'spell' | 'skill' =
    skill.skillKind ??
    (skill.element === 'fire' ||
    skill.element === 'water' ||
    skill.element === 'storm' ||
    skill.element === 'wind' ||
    skill.element === 'blood' ||
    skill.element === 'curse' ||
    skill.element === 'astral'
      ? 'spell'
      : 'skill');
  const kindLabel: 'Spell' | 'Skill' = inferredKind === 'spell' ? 'Spell' : 'Skill';

  if (skill.summon) {
    return {
      kind: inferredKind,
      kindLabel,
      actionRole: 'summon',
      roleLabel: 'Summon',
      basis,
      roleAccentHex: '#2DD4BF',
      roleTextClass: 'text-teal-300',
      roleBgClass: 'bg-teal-950/90 border-teal-400/75 text-teal-300',
    };
  }
  if (basis === 'HEAL') {
    return {
      kind: inferredKind,
      kindLabel,
      actionRole: 'heal',
      roleLabel: 'Heal',
      basis,
      roleAccentHex: '#34D399',
      roleTextClass: 'text-emerald-300',
      roleBgClass: 'bg-emerald-950/90 border-emerald-400/75 text-emerald-300',
    };
  }
  if (basis === 'GUARD') {
    return {
      kind: inferredKind,
      kindLabel,
      actionRole: 'guard',
      roleLabel: 'Guard',
      basis,
      roleAccentHex: '#38BDF8',
      roleTextClass: 'text-sky-300',
      roleBgClass: 'bg-sky-950/90 border-sky-400/75 text-sky-300',
    };
  }
  if (basis === 'DEBUFF') {
    return {
      kind: inferredKind,
      kindLabel,
      actionRole: 'debuff',
      roleLabel: 'Debuff',
      basis,
      roleAccentHex: '#C084FC',
      roleTextClass: 'text-purple-300',
      roleBgClass: 'bg-purple-950/90 border-purple-400/75 text-purple-300',
    };
  }
  if (basis === 'BUFF') {
    return {
      kind: inferredKind,
      kindLabel,
      actionRole: 'buff',
      roleLabel: 'Buff',
      basis,
      roleAccentHex: '#FBBF24',
      roleTextClass: 'text-amber-300',
      roleBgClass: 'bg-amber-950/90 border-amber-400/75 text-amber-300',
    };
  }
  if (inferredKind === 'spell' || basis === 'MAG') {
    return {
      kind: inferredKind,
      kindLabel,
      actionRole: 'spell',
      roleLabel: 'Magic Spell',
      basis,
      roleAccentHex: '#7DD3FC',
      roleTextClass: 'text-sky-300',
      roleBgClass: 'bg-sky-950/90 border-sky-400/70 text-sky-200',
    };
  }
  return {
    kind: inferredKind,
    kindLabel,
    actionRole: 'skill',
    roleLabel: 'Martial Skill',
    basis,
    roleAccentHex: '#F6D58E',
    roleTextClass: 'text-amber-200',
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
  className = '',
}: {
  skill: SkillDefinition;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  isSynergyPrimed?: boolean;
  className?: string;
}) {
  const elVis = ELEMENT_VISUALS[skill.element];
  const secVis = skill.secondaryElement ? ELEMENT_VISUALS[skill.secondaryElement] : null;
  const info = getSkillClassification(skill);

  const dims =
    size === 'xs'
      ? { box: 'w-6 h-6', icon: 'w-4 h-4', spritePx: 18, corner: 'w-3 h-3 -bottom-1 -right-1', cornerIcon: 'w-2 h-2', secPip: 'w-1.5 h-1.5 -top-0.5 -right-0.5' }
      : size === 'sm'
        ? { box: 'w-8 h-8', icon: 'w-5 h-5', spritePx: 24, corner: 'w-3.5 h-3.5 -bottom-1 -right-1', cornerIcon: 'w-2.5 h-2.5', secPip: 'w-2 h-2 -top-0.5 -right-0.5' }
        : size === 'lg'
          ? { box: 'w-11 h-11', icon: 'w-8 h-8', spritePx: 36, corner: 'w-4 h-4 -bottom-1 -right-1', cornerIcon: 'w-2.5 h-2.5', secPip: 'w-2.5 h-2.5 -top-1 -right-1' }
          : { box: 'w-9 h-9', icon: 'w-6 h-6', spritePx: 28, corner: 'w-3.5 h-3.5 -bottom-1 -right-1', cornerIcon: 'w-2.5 h-2.5', secPip: 'w-2 h-2 -top-0.5 -right-0.5' };

  const socketShape =
    info.actionRole === 'summon'
      ? 'rounded-xl ring-1 ring-teal-400/50'
      : info.kind === 'spell'
        ? 'rounded-full'
        : 'rounded-lg';

  return (
    <div
      title={`${info.kindLabel} (${info.roleLabel}) · ${elVis.label}${secVis ? ` + ${secVis.label}` : ''} · ${info.basis}`}
      className={`relative ${dims.box} ${socketShape} border flex items-center justify-center shrink-0 shadow-inner ${
        isSynergyPrimed
          ? 'bg-[#3D2B10] border-[#FBBF24] text-[#FDE68A]'
          : elVis.socketClass
      } ${className}`}
    >
      {skill.summon?.sprite ? (
        <PixelSprite
          sprite={skill.summon.sprite as SpriteKey}
          size={dims.spritePx}
          className="shrink-0"
        />
      ) : (
        <SkillSpellEmblem
          skill={skill}
          className={dims.icon}
          isSynergyPrimed={isSynergyPrimed}
        />
      )}

      {secVis && (
        <span
          aria-hidden="true"
          style={{ backgroundColor: secVis.accentHex, boxShadow: `0 0 6px ${secVis.accentHex}` }}
          className={`absolute ${dims.secPip} rounded-full border border-[#0B0D13]`}
        />
      )}

      <span
        aria-hidden="true"
        className={`absolute ${dims.corner} rounded-full border flex items-center justify-center shadow-sm ${info.roleBgClass}`}
      >
        <SkillActionCornerIcon role={info.actionRole} className={dims.cornerIcon} />
      </span>
    </div>
  );
}

