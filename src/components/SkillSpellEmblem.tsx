import type { ElementType, SkillDefinition } from '../data/classData';

export type SpellMotifId =
  | 'slash'
  | 'spear'
  | 'daggers'
  | 'hammer'
  | 'bow'
  | 'shield'
  | 'fire'
  | 'frost'
  | 'storm'
  | 'wind'
  | 'earth'
  | 'scythe'
  | 'blood'
  | 'shadow'
  | 'astral'
  | 'summon'
  | 'heal'
  | 'fist'
  | 'warcry'
  | 'venom';

const ELEMENT_PALETTES: Record<
  ElementType,
  { dark: string; mid: string; bright: string; core: string }
> = {
  physical: { dark: '#78350F', mid: '#D4A24C', bright: '#FDE68A', core: '#F8FAFC' },
  fire: { dark: '#991B1B', mid: '#EA580C', bright: '#FACC15', core: '#FFFBEB' },
  water: { dark: '#075985', mid: '#0EA5E9', bright: '#7DD3FC', core: '#F0F9FF' },
  storm: { dark: '#1E3A8A', mid: '#3B82F6', bright: '#93C5FD', core: '#FEF08A' },
  earth: { dark: '#064E3B', mid: '#10B981', bright: '#6EE7B7', core: '#ECFDF5' },
  wind: { dark: '#0F766E', mid: '#14B8A6', bright: '#99F6E4', core: '#F0FDFA' },
  blood: { dark: '#881337', mid: '#E11D48', bright: '#FB7185', core: '#FFE4E6' },
  curse: { dark: '#4C1D95', mid: '#9333EA', bright: '#C084FC', core: '#F3E8FF' },
  astral: { dark: '#581C87', mid: '#A855F7', bright: '#E879F9', core: '#FEF08A' },
};

export function inferSpellMotif(skill: SkillDefinition): SpellMotifId {
  if (skill.summon) return 'summon';
  const haystack = `${skill.id} ${skill.name}`.toLowerCase();
  const isHeal = Boolean(skill.healPct) && skill.powerMultiplier <= 0;
  const isGuard =
    skill.selfBuff === 'ironwall' ||
    skill.selfBuff === 'eclipse_ward' ||
    (Boolean(skill.wardGainPct || skill.wardDamageAbsorbPct) && skill.powerMultiplier <= 0);
  const isBuff = skill.powerMultiplier <= 0 && (Boolean(skill.statModifiers?.length) || Boolean(skill.selfBuff));

  if (isHeal || /heal|mend|rejuven|elixir|sanctuary|grace|vital|renew|lotus/.test(haystack)) {
    return 'heal';
  }
  if (isGuard || /shield|bastion|guard|parry|bulwark|aegis|ironwall|block|shell|turtle/.test(haystack)) {
    return 'shield';
  }
  if (/bow|arrow|volley|snipe|quiver|shot|crossbow|bolt_shoot|pierc/.test(haystack) && skill.element === 'physical') {
    return 'bow';
  }
  if (/spear|lance|pike|impale|thrust|halberd|javelin/.test(haystack)) {
    return 'spear';
  }
  if (/dagger|backstab|ambush|stealth|flurry|fan_of|twin|kunai|shuriken|shiv|assass/.test(haystack)) {
    return 'daggers';
  }
  if (/hammer|mace|slam|crush|smash|maul|bonk|cleave_heavy/.test(haystack)) {
    return 'hammer';
  }
  if (/palm|fist|kick|strike_monk|tiger|crane|chi|martial|combo|punch/.test(haystack)) {
    return 'fist';
  }
  if (/venom|poison|toxin|blight|plague|viper|fang|acid/.test(haystack)) {
    return 'venom';
  }
  if (/scythe|reave|reap|harvester|severance/.test(haystack)) {
    return 'scythe';
  }
  if (/blood|crimson|siphon|exsanguin|hemorrh|drain|vital/.test(haystack) || skill.element === 'blood') {
    return 'blood';
  }
  if (isBuff || /cry|focus|rage|roar|fervor|aura|blessing|stance|surge/.test(haystack)) {
    return 'warcry';
  }
  if (skill.element === 'fire' || /fire|flame|pyro|inferno|meteor|blaze|ember|burn|ignite/.test(haystack)) {
    return 'fire';
  }
  if (skill.element === 'water' || /frost|ice|glacial|tide|wave|aqua|flood|hydro/.test(haystack)) {
    return 'frost';
  }
  if (skill.element === 'storm' || /thunder|lightning|volt|spark|tempest|shock|arc/.test(haystack)) {
    return 'storm';
  }
  if (skill.element === 'wind' || /wind|gale|cyclone|whirl|gust|tornado|zephyr/.test(haystack)) {
    return 'wind';
  }
  if (skill.element === 'earth' || /earth|stone|quake|rock|crystal|terra|boulder|sand/.test(haystack)) {
    return 'earth';
  }
  if (
    skill.element === 'curse' ||
    (skill.powerMultiplier <= 0 && Boolean(skill.appliesStatus)) ||
    /shadow|curse|hex|void|necro|wraith|night|dark|doom/.test(haystack)
  ) {
    return 'shadow';
  }
  if (skill.element === 'astral' || /astral|star|cosmic|arcane|nova|celestial|comet|rune|shehai/.test(haystack)) {
    return 'astral';
  }
  if (/slash|sword|blade|cut|cleave|rend|slice|whirlwind|execute|shehai/.test(haystack) || skill.element === 'physical') {
    return 'slash';
  }
  return 'astral';
}

export function SkillSpellEmblem({
  skill,
  className = 'w-5 h-5',
  isSynergyPrimed = false,
}: {
  skill: SkillDefinition;
  className?: string;
  isSynergyPrimed?: boolean;
}) {
  const motif = inferSpellMotif(skill);
  const pal = isSynergyPrimed
    ? { dark: '#92400E', mid: '#F59E0B', bright: '#FDE047', core: '#FFFFFF' }
    : ELEMENT_PALETTES[skill.element] ?? ELEMENT_PALETTES.physical;

  return (
    <svg viewBox="0 0 32 32" className={`${className} shrink-0`} aria-hidden="true">
      {/* Recessed dark metallic shield well for contrast */}
      <circle cx="16" cy="16" r="14" fill="#0B0E17" fillOpacity="0.55" />

      {motif === 'slash' && (
        <g>
          <path
            d="M6 22 C10 10, 21 5, 27 6 C23 11, 15 17, 10 24 Z"
            fill={pal.bright}
            stroke="#090D16"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M9 21 C13 13, 20 8, 25 7.5" fill="none" stroke={pal.core} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M5 26 L10.5 20.5" stroke={pal.mid} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M7.5 18.5 L12.5 23.5" stroke="#D4A24C" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {motif === 'spear' && (
        <g>
          <line x1="6" y1="26" x2="21" y2="11" stroke="#A16207" strokeWidth="2.4" strokeLinecap="round" />
          <polygon
            points="27,5 17,10 19.5,12.5 22,15"
            fill={pal.core}
            stroke="#090D16"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path d="M15 9 L23 17" stroke={pal.bright} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
        </g>
      )}

      {motif === 'daggers' && (
        <g>
          <polygon points="7,7 19,17 16,20 6,10" fill={pal.bright} stroke="#090D16" strokeWidth="1.1" />
          <polygon points="25,7 13,17 16,20 26,10" fill={pal.core} stroke="#090D16" strokeWidth="1.1" />
          <path d="M19 19 L25 25 M13 19 L7 25" stroke={pal.mid} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M16 14 L18.5 16.5 L16 19 L13.5 16.5 Z" fill="#FDE047" />
        </g>
      )}

      {motif === 'hammer' && (
        <g>
          <line x1="8" y1="25" x2="20" y2="13" stroke="#92400E" strokeWidth="2.8" strokeLinecap="round" />
          <polygon
            points="14,7 22,5 27,10 25,18 17,16 12,11"
            fill={pal.bright}
            stroke="#090D16"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <line x1="16" y1="9" x2="23" y2="16" stroke={pal.core} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M7 17 C5 20, 6 24, 10 26" fill="none" stroke={pal.mid} strokeWidth="1.4" strokeLinecap="round" strokeDasharray="2 2" />
        </g>
      )}

      {motif === 'bow' && (
        <g>
          <path d="M10 6 C19 9, 21 23, 10 26" fill="none" stroke="#D4A24C" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="10" y1="6.5" x2="10" y2="25.5" stroke="#CBD5E1" strokeWidth="1" />
          <line x1="7" y1="16" x2="25" y2="16" stroke={pal.core} strokeWidth="2" strokeLinecap="round" />
          <polygon points="27,16 21.5,12.8 22.5,16 21.5,19.2" fill={pal.bright} />
        </g>
      )}

      {motif === 'shield' && (
        <g>
          <path
            d="M8 7 H24 V16 C24 22.2 16 26.5 16 26.5 C16 26.5 8 22.2 8 16 Z"
            fill={pal.dark}
            stroke={pal.bright}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M16 9.5 V23.5 M10.5 14.5 H21.5" stroke={pal.core} strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="14.5" r="2.2" fill="#FDE047" />
        </g>
      )}

      {motif === 'fire' && (
        <g>
          <path
            d="M16.5 4 C16.5 4 24 10.5 24 17.5 C24 23 20.4 27 16 27 C11.6 27 8 23 8 17.5 C8 13.5 10.6 9.8 10.6 9.8 C10.6 9.8 11.4 12.8 13 13.5 C12.2 9.2 16.5 4 16.5 4 Z"
            fill={pal.mid}
            stroke="#1F0804"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path
            d="M16 12.5 C18.8 15 20 17.6 20 20 C20 22.8 18.2 25 16 25 C13.8 25 12 22.8 12 20 C12 17.6 13.5 15 16 12.5 Z"
            fill={pal.bright}
          />
          <circle cx="16" cy="21" r="2.2" fill={pal.core} />
        </g>
      )}

      {motif === 'frost' && (
        <g>
          <g stroke={pal.bright} strokeWidth="2" strokeLinecap="round">
            <line x1="16" y1="5" x2="16" y2="27" />
            <line x1="6.5" y1="10.5" x2="25.5" y2="21.5" />
            <line x1="25.5" y1="10.5" x2="6.5" y2="21.5" />
          </g>
          <polygon points="16,10 21,13 21,19 16,22 11,19 11,13" fill={pal.mid} fillOpacity="0.65" stroke={pal.core} strokeWidth="1.2" />
          <circle cx="16" cy="16" r="2.2" fill={pal.core} />
        </g>
      )}

      {motif === 'storm' && (
        <g>
          <polygon
            points="18,4 9,17 15.5,17 13,28 24,14 17,14"
            fill={pal.core}
            stroke="#09132E"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path d="M7 10 Q10 8 12 10 M21 22 Q24 20 26 22" fill="none" stroke={pal.bright} strokeWidth="1.4" strokeLinecap="round" />
        </g>
      )}

      {motif === 'wind' && (
        <g>
          <path d="M5 11 H20 A3.2 3.2 0 1 0 17 7.8" fill="none" stroke={pal.bright} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M4 16 H24 A3.4 3.4 0 1 1 20.6 19.4" fill="none" stroke={pal.core} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M8 21.5 H18.5" fill="none" stroke={pal.mid} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {motif === 'earth' && (
        <g>
          <polygon
            points="16,5 24,12 22,25 10,25 8,12"
            fill={pal.mid}
            stroke="#052318"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <polygon points="16,5 24,12 16,16 8,12" fill={pal.bright} />
          <polygon points="16,16 22,25 10,25" fill={pal.dark} />
          <polyline points="12,18 15,20 14,23" fill="none" stroke={pal.core} strokeWidth="1.3" strokeLinecap="round" />
        </g>
      )}

      {motif === 'scythe' && (
        <g>
          {/* Rear counter-spike & diagonal long haft */}
          <polygon points="22.5,7.5 27.5,4.5 24.5,10" fill={pal.bright} stroke="#14070B" strokeWidth="1" />
          <line x1="23.5" y1="7.5" x2="7.5" y2="27" stroke="#14070B" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="23.5" y1="7.5" x2="7.5" y2="27" stroke="#881337" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="23" y1="7.8" x2="7.5" y2="26.5" stroke="#FB7185" strokeWidth="0.9" strokeLinecap="round" />
          {/* Sweeping crescent scythe blade */}
          <path
            d="M23.5 6.8 C15 3.5, 6 6.8, 3.8 16.5 C3.5 18.8, 4.6 20.6, 5.8 21.4 C6 16.8, 9.6 11.5, 17.5 10.6 C20.2 10.3, 22.4 10.6, 23.6 11 Z"
            fill={pal.bright}
            stroke="#14070B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M22.2 9.8 C15.2 9.4, 8.6 11.8, 5.5 20 C7 14.8, 11.4 10.6, 21.8 8.3 Z"
            fill={pal.core}
          />
          {/* Collar ring & pommel */}
          <circle cx="22.8" cy="8.5" r="2.1" fill="#FBBF24" stroke="#14070B" strokeWidth="1" />
          <circle cx="7.4" cy="27.2" r="1.4" fill="#FBBF24" stroke="#14070B" strokeWidth="0.8" />
        </g>
      )}

      {motif === 'blood' && (
        <g>
          <path
            d="M23 6 C14 5, 7 11, 8 20 C10 14, 15 11, 22 12 Z"
            fill={pal.bright}
            stroke="#22040D"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <line x1="21" y1="8" x2="9" y2="26" stroke="#9F1239" strokeWidth="2.4" strokeLinecap="round" />
          <path
            d="M21 17 C21 17 24.5 21.2 24.5 23.6 C24.5 25.5 23 27 21 27 C19 27 17.5 25.5 17.5 23.6 C17.5 21.2 21 17 21 17 Z"
            fill="#FB7185"
            stroke="#22040D"
            strokeWidth="1"
          />
        </g>
      )}

      {motif === 'shadow' && (
        <g>
          <path
            d="M19.5 6.5 A9.5 9.5 0 1 0 24.5 21.5 A7.5 7.5 0 1 1 19.5 6.5 Z"
            fill={pal.bright}
            stroke="#140724"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <polygon points="21,11 22.3,13.7 25,15 22.3,16.3 21,19 19.7,16.3 17,15 19.7,13.7" fill={pal.core} />
          <circle cx="11" cy="17" r="1.4" fill="#FDE047" />
        </g>
      )}

      {motif === 'astral' && (
        <g>
          <circle cx="16" cy="16" r="10.5" fill="none" stroke={pal.mid} strokeWidth="1.4" strokeDasharray="3 2.2" />
          <polygon
            points="16,4.5 18.7,13.3 27.5,16 18.7,18.7 16,27.5 13.3,18.7 4.5,16 13.3,13.3"
            fill={pal.bright}
            stroke="#16092B"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="16" r="2.6" fill={pal.core} />
        </g>
      )}

      {motif === 'summon' && (
        <g>
          <circle cx="16" cy="16" r="10.5" fill="none" stroke="#2DD4BF" strokeWidth="1.6" />
          <polygon
            points="16,7 24,22 8,22"
            fill="none"
            stroke="#5EEAD4"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="16,13.5 19.2,17.5 16,20 12.8,17.5" fill="#FDE047" />
          <circle cx="16" cy="7" r="1.8" fill="#CCFBF1" />
        </g>
      )}

      {motif === 'heal' && (
        <g>
          <circle cx="16" cy="16" r="10.5" fill="#064E3B" stroke="#34D399" strokeWidth="1.6" />
          <path d="M16 9.5 V22.5 M9.5 16 H22.5" stroke="#A7F3D0" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="16" cy="16" r="2" fill="#FEF08A" />
        </g>
      )}

      {motif === 'fist' && (
        <g>
          <path
            d="M9 14 C9 10, 12 8, 16 8 C20 8, 23 10, 23 14 V19 C23 22.5, 20 25, 16 25 C12 25, 9 22.5, 9 19 Z"
            fill={pal.mid}
            stroke="#090D16"
            strokeWidth="1.3"
          />
          <line x1="12.5" y1="8.5" x2="12.5" y2="14" stroke="#090D16" strokeWidth="1.3" />
          <line x1="16" y1="8" x2="16" y2="14" stroke="#090D16" strokeWidth="1.3" />
          <line x1="19.5" y1="8.5" x2="19.5" y2="14" stroke="#090D16" strokeWidth="1.3" />
          <path d="M6 12 Q4 16 6 20 M26 12 Q28 16 26 20" fill="none" stroke={pal.core} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {motif === 'warcry' && (
        <g>
          <polyline points="8,22 16,15 24,22" fill="none" stroke={pal.mid} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="8,15.5 16,8.5 24,15.5" fill="none" stroke={pal.bright} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="16" cy="23.5" r="2" fill={pal.core} />
        </g>
      )}

      {motif === 'venom' && (
        <g>
          <path
            d="M11 6 L14.5 18 L12 22 L9 14 Z M21 6 L17.5 18 L20 22 L23 14 Z"
            fill="#A7F3D0"
            stroke="#041912"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M16 17 C16 17 19 20.5 19 22.8 C19 24.5 17.7 26 16 26 C14.3 26 13 24.5 13 22.8 C13 20.5 16 17 16 17 Z"
            fill="#10B981"
          />
        </g>
      )}
    </svg>
  );
}
