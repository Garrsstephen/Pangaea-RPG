import type { ElementType, SkillDefinition } from '../data/classData';
import { isHolyThemedSkill } from '../utils/elementVisuals';
import { resolveSkillTargetingProfile } from '../utils/skillTargeting';

export type SpellMotifId =
  | 'dual_hybrid'
  | 'slash_arc'
  | 'heavy_cleave'
  | 'spear_thrust'
  | 'twin_daggers'
  | 'bow_shot'
  | 'chi_fist'
  | 'spirit_blade'
  | 'shield_ward'
  | 'heal_mend'
  | 'warcry_buff'
  | 'fire_bolt'
  | 'fire_nova'
  | 'frost_lance'
  | 'water_wave'
  | 'storm_bolt'
  | 'storm_nova'
  | 'wind_cyclone'
  | 'earth_spire'
  | 'earth_slam'
  | 'thorn_vine'
  | 'blood_scythe'
  | 'blood_drain'
  | 'shadow_hex'
  | 'shadow_dash'
  | 'astral_star'
  | 'venom_fang'
  | 'holy_sun'
  | 'summon_sigil';

export type EmblemTokenId =
  | 'crush_hammer'
  | 'stab_spear'
  | 'slash_scimitar'
  | 'poison_fang'
  | 'fire_flame'
  | 'water_wave'
  | 'storm_bolt'
  | 'wind_cyclone'
  | 'earth_spire'
  | 'blood_drop'
  | 'curse_hex'
  | 'astral_star'
  | 'holy_sun'
  | 'shield_ward'
  | 'heal_mend'
  | 'warcry_buff'
  | 'bow_shot'
  | 'chi_fist'
  | 'summon_sigil';

interface ElementPalette {
  ink: string;
  dark: string;
  mid: string;
  bright: string;
  core: string;
}

/**
 * Canonical Damage-Type Color System:
 * - Physical: Yellow Sorbet (#FEF08A / #FDE68A)
 * - Storm: Yellow (#EAB308 / #FACC15)
 * - Air / Wind: Light Blue (#7DD3FC / #38BDF8)
 * - Water: Deep Blue (#1D4ED8 / #2563EB)
 * - Astral: Pink (#EC4899 / #F472B6)
 * - Earth: Brown (#92400E / #B45309)
 * - Blood: Red (#DC2626 / #EF4444)
 * - Hex (Curse): Purple (#9333EA / #A855F7)
 * - Poison: Lime Green (#84CC16 / #BEF264)
 * - Holy: White & Gold (#FFFBEB / #F59E0B / #FDE047)
 * - Fire: Orange (#EA580C / #F97316)
 */
const ELEMENT_PALETTES: Record<ElementType, ElementPalette> = {
  physical: { ink: '#090C14', dark: '#854D0E', mid: '#FDE68A', bright: '#FEF08A', core: '#FFFBEB' },
  fire: { ink: '#140705', dark: '#9A3412', mid: '#EA580C', bright: '#F97316', core: '#FDBA74' },
  water: { ink: '#060F24', dark: '#1E3A8A', mid: '#1D4ED8', bright: '#3B82F6', core: '#93C5FD' },
  storm: { ink: '#120E04', dark: '#854D0E', mid: '#EAB308', bright: '#FACC15', core: '#FEF08A' },
  earth: { ink: '#140B04', dark: '#78350F', mid: '#92400E', bright: '#B45309', core: '#F59E0B' },
  wind: { ink: '#061520', dark: '#0369A1', mid: '#38BDF8', bright: '#7DD3FC', core: '#E0F2FE' },
  blood: { ink: '#180507', dark: '#7F1D1D', mid: '#DC2626', bright: '#EF4444', core: '#FCA5A5' },
  curse: { ink: '#11061D', dark: '#581C87', mid: '#9333EA', bright: '#A855F7', core: '#E9D5FF' },
  astral: { ink: '#1A0714', dark: '#9D174D', mid: '#EC4899', bright: '#F472B6', core: '#FCE7F3' },
};

const POISON_PALETTE: ElementPalette = {
  ink: '#0B1604',
  dark: '#3F6212',
  mid: '#65A30D',
  bright: '#84CC16',
  core: '#ECFCCB',
};

const HOLY_PALETTE: ElementPalette = {
  ink: '#171206',
  dark: '#B45309',
  mid: '#F59E0B',
  bright: '#FDE047',
  core: '#FFFFFF',
};

const SYNERGY_PALETTE: ElementPalette = {
  ink: '#140B03',
  dark: '#92400E',
  mid: '#F59E0B',
  bright: '#FDE047',
  core: '#FFFFFF',
};

const AOE_REGEX =
  /\b(nova|wave|quake|slam|crash|crater|eruption|vortex|tempest|storm|maelstrom|cyclone|flood|rain|barrage|volley|blizzard|whirlwind|inferno|meteor)\b/i;

function getPhysicalSubtypesForSkill(skill: SkillDefinition): Array<'crush' | 'stab' | 'slash'> {
  const targeting = resolveSkillTargetingProfile(skill);
  const isPhysicalSkill = skill.element === 'physical' || skill.secondaryElement === 'physical';
  // Cleave is strictly reserved for Slashing skills
  if (targeting.mode === 'cleave' && skill.powerMultiplier > 0) {
    return ['slash'];
  }

  const hay = `${skill.id} ${skill.name} ${skill.description ?? ''}`.toLowerCase();
  const found: Array<'crush' | 'stab' | 'slash'> = [];

  if (
    /\b(crush|hammer|maul|mace|bash|smash|pummel|club|pound|stomp|concuss|wreck|wallop|batter|bludgeon)\b/.test(
      hay
    ) ||
    skill.appliesStatus === 'stunned' ||
    skill.secondaryStatus?.id === 'stunned' ||
    skill.skillTag === 'chi'
  ) {
    found.push('crush');
  }
  if (
    /\b(stab|spear|lance|pike|thrust|impale|pierce|skewer|lunge|puncture|needle|arrow|bow|dart|shot|volley|snipe|dagger|spike|thorn|harpo?on|javelin)\b/.test(
      hay
    ) ||
    (isPhysicalSkill &&
      (skill.craftedComponents?.stoneId === 'stone_twin' ||
        skill.craftedComponents?.stoneId === 'stone_tri'))
  ) {
    found.push('stab');
  }
  if (
    /\b(slash|scimitar|cleave|blade|sword|cut|rend|sever|reave|hew|slice|arc|carve|gash|whirlwind|execute|shehai|sweep|lacerat|rupture|cross_cut|guillotine)\b/.test(
      hay
    ) ||
    skill.appliesStatus === 'bleeding' ||
    skill.secondaryStatus?.id === 'bleeding' ||
    skill.skillTag === 'sword_form' ||
    skill.skillTag === 'shehai' ||
    skill.craftedComponents?.stoneId === 'stone_cleave'
  ) {
    found.push('slash');
  }

  // Fallback mapping tied to Attack Type: AoE physical -> Crushing, 2×/3× Multi-Hit physical -> Piercing
  if (found.length === 0 && isPhysicalSkill && skill.powerMultiplier > 0) {
    if (targeting.mode === 'aoe') {
      found.push('crush');
    } else if (
      targeting.mode === 'multi_hit' &&
      (targeting.hitCount === 2 || targeting.hitCount === 3)
    ) {
      found.push('stab');
    }
  }

  return found;
}

function hasPoisonTrait(skill: SkillDefinition): boolean {
  const hay = `${skill.id} ${skill.name} ${skill.description ?? ''}`.toLowerCase();
  return (
    skill.appliesStatus === 'venom' ||
    skill.secondaryStatus?.id === 'venom' ||
    /\b(venom|poison|toxin|blight|plague|viper|toxic|acid)\b/.test(hay)
  );
}

function elementToToken(
  el: ElementType,
  skill: SkillDefinition,
  physicalFallback: EmblemTokenId = 'slash_scimitar'
): EmblemTokenId {
  if (el === 'astral' && isHolyThemedSkill(skill)) return 'holy_sun';
  switch (el) {
    case 'fire':
      return 'fire_flame';
    case 'water':
      return 'water_wave';
    case 'storm':
      return 'storm_bolt';
    case 'wind':
      return 'wind_cyclone';
    case 'earth':
      return 'earth_spire';
    case 'blood':
      return 'blood_drop';
    case 'curse':
      return 'curse_hex';
    case 'astral':
      return 'astral_star';
    case 'physical':
    default:
      return physicalFallback;
  }
}

function getTokenPalette(token: EmblemTokenId, fallbackPal: ElementPalette): ElementPalette {
  switch (token) {
    case 'crush_hammer':
    case 'stab_spear':
    case 'slash_scimitar':
    case 'bow_shot':
    case 'chi_fist':
      return ELEMENT_PALETTES.physical;
    case 'poison_fang':
      return POISON_PALETTE;
    case 'holy_sun':
      return HOLY_PALETTE;
    case 'fire_flame':
      return ELEMENT_PALETTES.fire;
    case 'water_wave':
      return ELEMENT_PALETTES.water;
    case 'storm_bolt':
      return ELEMENT_PALETTES.storm;
    case 'wind_cyclone':
      return ELEMENT_PALETTES.wind;
    case 'earth_spire':
      return ELEMENT_PALETTES.earth;
    case 'blood_drop':
      return ELEMENT_PALETTES.blood;
    case 'curse_hex':
      return ELEMENT_PALETTES.curse;
    case 'astral_star':
      return ELEMENT_PALETTES.astral;
    default:
      return fallbackPal;
  }
}

function resolveEmblemTokens(skill: SkillDefinition): EmblemTokenId[] {
  const hay = `${skill.id} ${skill.name}`.toLowerCase();
  const isHoly = isHolyThemedSkill(skill);
  const physTypes = getPhysicalSubtypesForSkill(skill);
  const hasPoison = hasPoisonTrait(skill);

  const primaryPhysToken: EmblemTokenId =
    physTypes[0] === 'crush'
      ? 'crush_hammer'
      : physTypes[0] === 'stab'
        ? 'stab_spear'
        : 'slash_scimitar';

  const isHeal = Boolean(skill.healPct) && skill.powerMultiplier <= 0;
  const isGuard =
    skill.selfBuff === 'ironwall' ||
    skill.selfBuff === 'eclipse_ward' ||
    (Boolean(skill.wardGainPct || skill.wardDamageAbsorbPct || skill.channeledWardTurns) &&
      skill.powerMultiplier <= 0);
  const isBuff =
    skill.powerMultiplier <= 0 &&
    !skill.statModifiers?.some((m) => m.direction === 'down') &&
    skill.element !== 'curse' &&
    (Boolean(skill.statModifiers?.length) || Boolean(skill.selfBuff));

  const tokens: EmblemTokenId[] = [];
  const pushUnique = (t: EmblemTokenId) => {
    if (!tokens.includes(t)) tokens.push(t);
  };

  // Multi-element or elemental primary
  if (skill.element !== 'physical') {
    pushUnique(elementToToken(skill.element, skill, primaryPhysToken));
  } else if (physTypes.length > 0) {
    for (const pt of physTypes) {
      pushUnique(
        pt === 'crush' ? 'crush_hammer' : pt === 'stab' ? 'stab_spear' : 'slash_scimitar'
      );
    }
  } else if (hasPoison) {
    pushUnique('poison_fang');
  } else if (isHeal || /\b(heal|mend|tonic|salve|grace|blessing|rest|bloom|renewal)\b/.test(hay)) {
    pushUnique(isHoly ? 'holy_sun' : 'heal_mend');
  } else if (isGuard || /\b(ward|shield|guard|parry|bulwark|aegis|fortress|brace|stance|sanctum|oath|cloak|veil)\b/.test(hay)) {
    pushUnique('shield_ward');
  } else if (isBuff || /\b(cry|roar|rage|focus|surge|banner|order|mantra|awakening|reign|sight|vision|tempo|aura)\b/.test(hay)) {
    pushUnique('warcry_buff');
  } else if (/\b(bow|arrow|volley|snipe|shot|quiver)\b/.test(hay)) {
    pushUnique('bow_shot');
  } else if (skill.skillTag === 'chi' || skill.skillTag === 'unarmed' || /\b(palm|fist|kick|chi|punch)\b/.test(hay)) {
    pushUnique('chi_fist');
  } else {
    pushUnique(primaryPhysToken);
  }

  // Secondary element representation (Multi-element or Physical+Element)
  if (skill.secondaryElement && skill.secondaryElement !== skill.element) {
    if (skill.secondaryElement === 'physical' && physTypes.length > 0) {
      for (const pt of physTypes) {
        pushUnique(
          pt === 'crush' ? 'crush_hammer' : pt === 'stab' ? 'stab_spear' : 'slash_scimitar'
        );
      }
    } else {
      pushUnique(elementToToken(skill.secondaryElement, skill, primaryPhysToken));
    }
  }

  // Crafted spell extra core safety check
  if (skill.craftedComponents) {
    const c1 = skill.craftedComponents.core1Id.replace('core_', '') as ElementType;
    const c2 = skill.craftedComponents.core2Id.replace('core_', '') as ElementType;
    if (c1 !== c2) {
      pushUnique(elementToToken(c1, skill, primaryPhysToken));
      pushUnique(elementToToken(c2, skill, primaryPhysToken));
    }
  }

  // Explicit Poison icon representation alongside physical/elemental
  if (hasPoison) {
    pushUnique('poison_fang');
  }

  // Explicit Holy icon representation if Holy-themed and dual-natured
  if (isHoly && tokens[0] !== 'holy_sun') {
    pushUnique('holy_sun');
  }

  return tokens;
}

export function inferSpellMotif(skill: SkillDefinition): SpellMotifId {
  if (skill.summon) return 'summon_sigil';
  const tokens = resolveEmblemTokens(skill);
  if (tokens.length >= 2) return 'dual_hybrid';

  const haystack = `${skill.id} ${skill.name}`.toLowerCase();
  const isHoly = isHolyThemedSkill(skill);

  if (
    Boolean(skill.healPct) && skill.powerMultiplier <= 0 ||
    /\b(heal|mend|tonic|salve|blessing|rest|bloom|renewal)\b/.test(haystack)
  ) {
    return isHoly ? 'holy_sun' : 'heal_mend';
  }
  if (
    skill.selfBuff === 'ironwall' ||
    skill.selfBuff === 'eclipse_ward' ||
    (Boolean(skill.wardGainPct || skill.wardDamageAbsorbPct || skill.channeledWardTurns) &&
      skill.powerMultiplier <= 0) ||
    /\b(ward|shield|guard|parry|bulwark|aegis|fortress|brace|stance|sanctum|oath|cloak|veil)\b/.test(
      haystack
    )
  ) {
    return 'shield_ward';
  }
  if (
    (skill.powerMultiplier <= 0 &&
      !skill.statModifiers?.some((m) => m.direction === 'down') &&
      skill.element !== 'curse' &&
      (Boolean(skill.statModifiers?.length) || Boolean(skill.selfBuff))) ||
    /\b(cry|roar|rage|focus|surge|banner|order|mantra|awakening|reign|sight|vision|tempo|aura)\b/.test(
      haystack
    )
  ) {
    return 'warcry_buff';
  }

  const single = tokens[0];
  switch (single) {
    case 'crush_hammer':
      return 'heavy_cleave';
    case 'stab_spear':
      return 'spear_thrust';
    case 'slash_scimitar':
      return 'slash_arc';
    case 'poison_fang':
      return 'venom_fang';
    case 'holy_sun':
      return 'holy_sun';
    case 'fire_flame':
      return AOE_REGEX.test(haystack) ? 'fire_nova' : 'fire_bolt';
    case 'water_wave':
      return /\b(frost|ice|glacial|snow|blizzard|rime|lance|bolt|spike)\b/.test(haystack)
        ? 'frost_lance'
        : 'water_wave';
    case 'storm_bolt':
      return AOE_REGEX.test(haystack) ? 'storm_nova' : 'storm_bolt';
    case 'wind_cyclone':
      return 'wind_cyclone';
    case 'earth_spire':
      if (/\b(slam|quake|crash|crater|shock|split|stomp)\b/.test(haystack)) return 'earth_slam';
      return 'earth_spire';
    case 'blood_drop':
      return /\b(scythe|reave|reap|sever|guillotine)\b/.test(haystack)
        ? 'blood_scythe'
        : 'blood_drain';
    case 'curse_hex':
      return 'shadow_hex';
    case 'astral_star':
      return 'astral_star';
    case 'bow_shot':
      return 'bow_shot';
    case 'chi_fist':
      return 'chi_fist';
    default:
      return 'slash_arc';
  }
}

function renderTokenIconGeometry(token: EmblemTokenId, pal: ElementPalette) {
  switch (token) {
    // === CRUSH = WARHAMMER ===
    case 'crush_hammer':
      return (
        <g>
          {/* Impact shock lines */}
          <path d="M 7 30 L 12 27.5 M 29 31.5 L 33.5 27.5" stroke={pal.bright} strokeWidth="1.6" strokeLinecap="round" />
          {/* Diagonal heavy haft */}
          <line x1="8.5" y1="32.5" x2="25.5" y2="15.5" stroke="#090C14" strokeWidth="5.4" strokeLinecap="round" />
          <line x1="8.5" y1="32.5" x2="25.5" y2="15.5" stroke="#8C5A2B" strokeWidth="2.8" strokeLinecap="round" />
          {/* Broad two-faced iron/sorbet warhammer head */}
          <g transform="rotate(-45 25 15)">
            <rect
              x="16.5"
              y="9.5"
              width="17"
              height="10.5"
              rx="2"
              fill={pal.bright}
              stroke="#090C14"
              strokeWidth="1.8"
            />
            <rect x="18" y="10.8" width="14" height="3.2" rx="1" fill={pal.core} />
            <rect x="23" y="8" width="4" height="13.5" rx="1" fill="#D4A857" stroke="#090C14" strokeWidth="1.2" />
          </g>
        </g>
      );

    // === STAB = SPEAR ===
    case 'stab_spear':
      return (
        <g>
          <path d="M 8 15 L 15 12 M 13 28 L 21 25" stroke={pal.bright} strokeWidth="1.4" strokeLinecap="round" opacity="0.8" />
          <line x1="7" y1="33" x2="25" y2="15" stroke="#090C14" strokeWidth="4.8" strokeLinecap="round" />
          <line x1="7" y1="33" x2="25" y2="15" stroke="#A16207" strokeWidth="2.6" strokeLinecap="round" />
          <polygon
            points="34.5,5.5 19.5,12 23.5,16.5 28,20.5"
            fill={pal.core}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="23.5" y1="16.5" x2="32" y2="8" stroke={pal.bright} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="22.5" cy="17.5" r="2.1" fill="#D4A857" stroke="#090C14" strokeWidth="1" />
        </g>
      );

    // === SLASH = CURVED SCIMITAR ===
    case 'slash_scimitar':
      return (
        <g>
          {/* Distinct sweeping curved scimitar blade */}
          <path
            d="M 11.5 24 C 12 13, 21 7, 33 7.5 C 31.5 15.5, 24.5 22.5, 14.5 27.5 Z"
            fill={pal.bright}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          {/* Scimitar glowing fuller / outer curve */}
          <path
            d="M 14 23 C 15.5 15.5, 22.5 10.5, 30.8 9.5"
            fill="none"
            stroke={pal.core}
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Curved crossguard + pommel grip */}
          <path d="M 9.5 21.5 Q 13.5 25.5 17.5 29.5" fill="none" stroke="#D4A857" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="7.5" y1="32.5" x2="13.5" y2="26.5" stroke="#090C14" strokeWidth="4.6" strokeLinecap="round" />
          <line x1="7.5" y1="32.5" x2="13.5" y2="26.5" stroke="#8C6239" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="7" cy="33" r="2.1" fill="#D4A857" stroke="#090C14" strokeWidth="1" />
        </g>
      );

    // === POISON = LIME GREEN SERPENT FANG & DROP ===
    case 'poison_fang':
      return (
        <g>
          <path
            d="M 13 7.5 L 18 22.5 L 14.5 27 L 10 17 Z M 27 7.5 L 22 22.5 L 25.5 27 L 30 17 Z"
            fill="#ECFCCB"
            stroke="#090C14"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M 20 19.5 C 20 19.5 25 24.8, 25 28.4 C 25 31.2, 22.8 33.2, 20 33.2 C 17.2 33.2, 15 31.2, 15 28.4 C 15 24.8, 20 19.5, 20 19.5 Z"
            fill="#84CC16"
            stroke="#090C14"
            strokeWidth="1.5"
          />
          <circle cx="18.8" cy="28.2" r="1.4" fill="#BEF264" />
        </g>
      );

    // === HOLY = WHITE & GOLD RADIANT HALO SUNBURST ===
    case 'holy_sun':
      return (
        <g>
          <circle cx="20" cy="20" r="12.5" fill="none" stroke="#FDE047" strokeWidth="1.7" />
          <polygon
            points="20,5.5 23,15.5 34.5,20 23,24.5 20,34.5 17,24.5 5.5,20 17,15.5"
            fill="#FFFFFF"
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon
            points="12,12 18,17.5 20,20 17.5,18"
            fill="#F59E0B"
          />
          <circle cx="20" cy="20" r="4.2" fill="#FDE047" stroke="#B45309" strokeWidth="1.2" />
          <circle cx="20" cy="20" r="1.8" fill="#FFFFFF" />
        </g>
      );

    // === FIRE = ORANGE FLAME ===
    case 'fire_flame':
      return (
        <g>
          <path
            d="M 20 5.5 C 24 11, 30.5 14.8, 30.5 22.5 C 30.5 28.2, 25.8 32.5, 20 32.5 C 14.2 32.5, 9.5 28.2, 9.5 22.5 C 9.5 17.2, 13 13, 13 13 C 13 13, 14.3 16.5, 16 17.5 C 15.2 12, 20 5.5, 20 5.5 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M 20 14.5 C 23.5 17.8, 25.2 21, 25.2 24 C 25.2 27.3, 22.9 29.8, 20 29.8 C 17.1 29.8, 14.8 27.3, 14.8 24 C 14.8 21, 17 17.8, 20 14.5 Z"
            fill={pal.bright}
          />
          <circle cx="20" cy="24.5" r="2.8" fill={pal.core} />
        </g>
      );

    // === WATER = DEEP BLUE TIDAL WAVE ===
    case 'water_wave':
      return (
        <g>
          <path
            d="M 6.5 29.5 C 7.5 17, 15 9.5, 25.5 9.5 C 31.5 9.5, 33.5 15.5, 28.5 18.5 C 24 21, 21.5 17, 23 14.5 C 18.5 15, 16.5 20, 19.5 24 C 22.5 27.5, 28.5 27, 33.5 25 V 31 H 6.5 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M 11.5 24.5 C 13 17, 17.5 12.5, 24.5 12.2" fill="none" stroke={pal.core} strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="31.5" cy="11.5" r="1.7" fill={pal.core} />
        </g>
      );

    // === STORM = YELLOW LIGHTNING BOLT ===
    case 'storm_bolt':
      return (
        <g>
          <polygon
            points="23,5.5 10.5,21 19,21 15.5,34.5 30,17.5 21,17.5"
            fill={pal.bright}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <polygon points="21.5,9 14,19.5 19.5,19.5 17.5,29.5 26.5,19 20,19" fill={pal.core} />
        </g>
      );

    // === AIR / WIND = LIGHT BLUE CYCLONE ===
    case 'wind_cyclone':
      return (
        <g>
          <path d="M 8 12.5 C 14 9.2, 26 9.2, 32 12.5 C 27 16, 13 16, 8 12.5 Z" fill={pal.bright} stroke="#090C14" strokeWidth="1.4" />
          <path d="M 11 19.5 C 16 17, 24 17, 29 19.5 C 25 22.5, 15 22.5, 11 19.5 Z" fill={pal.mid} stroke="#090C14" strokeWidth="1.4" />
          <path d="M 14.5 26 C 17.5 24.2, 22.5 24.2, 25.5 26 C 23 28.5, 17 28.5, 14.5 26 Z" fill={pal.core} stroke="#090C14" strokeWidth="1.3" />
          <path d="M 18 30.5 L 22 33" stroke={pal.bright} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    // === EARTH = BROWN STONE MONOLITH ===
    case 'earth_spire':
      return (
        <g>
          <polygon points="8,30.5 12,18 17,30.5" fill={pal.dark} stroke="#090C14" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="23,30.5 28,16 33,30.5" fill={pal.dark} stroke="#090C14" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon
            points="20,6.5 28,16 25.5,31.5 14.5,31.5 12,16"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <polygon points="20,6.5 28,16 20,20 12,16" fill={pal.bright} />
          <polyline points="17.5,21 20.5,24 19,28.5" fill="none" stroke={pal.core} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );

    // === BLOOD = RED CRIMSON DROP ===
    case 'blood_drop':
      return (
        <g>
          <path d="M 9 18 A 11.5 11.5 0 1 1 20 31.5" fill="none" stroke={pal.bright} strokeWidth="2" strokeLinecap="round" strokeDasharray="6 3" />
          <path
            d="M 20 8 C 20 8 28.5 18, 28.5 23.5 C 28.5 28.2, 24.8 31.8, 20 31.8 C 15.2 31.8, 11.5 28.2, 11.5 23.5 C 11.5 18, 20 8, 20 8 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M 16.5 22.5 C 16.5 25.5, 18.2 27.5, 20 28" fill="none" stroke={pal.core} strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    // === HEX (CURSE) = PURPLE HEX EYE ===
    case 'curse_hex':
      return (
        <g>
          <path
            d="M 6.5 20 C 10.5 12, 29.5 12, 33.5 20 C 29.5 28, 10.5 28, 6.5 20 Z"
            fill={pal.dark}
            stroke="#090C14"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M 8.5 20 C 12 14, 28 14, 31.5 20 C 28 26, 12 26, 8.5 20 Z" fill={pal.mid} />
          <circle cx="20" cy="20" r="4.8" fill="#090C14" stroke={pal.core} strokeWidth="1.4" />
          <polygon points="20,16.5 21.4,20 20,23.5 18.6,20" fill={pal.bright} />
        </g>
      );

    // === ASTRAL = PINK STAR ===
    case 'astral_star':
      return (
        <g>
          <circle cx="20" cy="20" r="12.5" fill="none" stroke={pal.bright} strokeWidth="1.3" strokeDasharray="3.5 2.5" />
          <polygon
            points="20,6 23.3,16.7 34,20 23.3,23.3 20,34 16.7,23.3 6,20 16.7,16.7"
            fill={pal.bright}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20" r="3.4" fill={pal.core} stroke="#090C14" strokeWidth="1" />
        </g>
      );

    case 'bow_shot':
      return (
        <g>
          <path d="M 11.5 7.5 C 23 11, 24.5 29, 11.5 32.5" fill="none" stroke="#090C14" strokeWidth="4.8" strokeLinecap="round" />
          <path d="M 11.5 7.5 C 23 11, 24.5 29, 11.5 32.5" fill="none" stroke="#C8A35E" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="11.5" y1="8.5" x2="11.5" y2="31.5" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="8" y1="20" x2="29.5" y2="20" stroke="#090C14" strokeWidth="4" strokeLinecap="round" />
          <line x1="8" y1="20" x2="29.5" y2="20" stroke={pal.core} strokeWidth="2.1" strokeLinecap="round" />
          <polygon points="34.5,20 26.5,15.5 28.2,20 26.5,24.5" fill={pal.bright} stroke="#090C14" strokeWidth="1.3" strokeLinejoin="round" />
        </g>
      );

    case 'chi_fist':
      return (
        <g>
          <path d="M 6.5 14 Q 3.5 20 6.5 26 M 33.5 14 Q 36.5 20 33.5 26" fill="none" stroke={pal.bright} strokeWidth="2" strokeLinecap="round" />
          <path
            d="M 11 17 C 11 12, 14.5 9.5, 20 9.5 C 25.5 9.5, 29 12, 29 17 V 23.5 C 29 28, 25.2 31, 20 31 C 14.8 31, 11 28, 11 23.5 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M 15.5 10 V 17.5 M 20 9.5 V 17.5 M 24.5 10 V 17.5" stroke="#090C14" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 13.5 22.5 H 26.5" stroke={pal.core} strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'shield_ward':
      return (
        <g>
          <path
            d="M 10 9.5 H 30 V 20.5 C 30 28 20 33.5 20 33.5 C 20 33.5 10 28 10 20.5 Z"
            fill={pal.dark}
            stroke="#090C14"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M 11.5 11 H 28.5 V 20 C 28.5 26.4 20 31.3 20 31.3 C 20 31.3 11.5 26.4 11.5 20 Z"
            fill={pal.mid}
            fillOpacity="0.72"
            stroke={pal.bright}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M 20 12.5 V 29 M 13 18.5 H 27" stroke={pal.core} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );

    case 'heal_mend':
      return (
        <g>
          <circle cx="20" cy="20" r="12.5" fill={pal.dark} stroke={pal.bright} strokeWidth="1.8" />
          <path
            d="M 17 11 H 23 V 17 H 29 V 23 H 23 V 29 H 17 V 23 H 11 V 17 H 17 Z"
            fill={pal.core}
            stroke="#090C14"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      );

    case 'warcry_buff':
      return (
        <g>
          <polyline points="9.5,28 20,18.5 30.5,28" fill="none" stroke="#090C14" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="9.5,28 20,18.5 30.5,28" fill="none" stroke={pal.mid} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="9.5,19.5 20,10 30.5,19.5" fill="none" stroke="#090C14" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="9.5,19.5 20,10 30.5,19.5" fill="none" stroke={pal.bright} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="20" cy="29.5" r="2.5" fill={pal.core} stroke="#090C14" strokeWidth="1.2" />
        </g>
      );

    case 'summon_sigil':
    default:
      return (
        <g>
          <circle cx="20" cy="20" r="12.8" fill="none" stroke={pal.bright} strokeWidth="1.7" />
          <polygon
            points="20,8 30.5,27 9.5,27"
            fill={pal.dark}
            fillOpacity="0.6"
            stroke="#D4A857"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="20,15.5 24.2,21 20,24.8 15.8,21" fill={pal.core} stroke="#090C14" strokeWidth="1.1" />
        </g>
      );
  }
}

export function SkillSpellEmblem({
  skill,
  className = 'w-6 h-6',
  isSynergyPrimed = false,
}: {
  skill: SkillDefinition;
  className?: string;
  isSynergyPrimed?: boolean;
}) {
  const motif = inferSpellMotif(skill);
  const tokens = resolveEmblemTokens(skill);
  const isHoly = isHolyThemedSkill(skill);

  const basePal = isSynergyPrimed
    ? SYNERGY_PALETTE
    : isHoly
      ? HOLY_PALETTE
      : ELEMENT_PALETTES[skill.element] ?? ELEMENT_PALETTES.physical;

  const isMulti = tokens.length >= 2;
  const palA = getTokenPalette(tokens[0] ?? 'slash_scimitar', basePal);
  const palB = isMulti ? getTokenPalette(tokens[1], basePal) : null;
  const palC = tokens.length >= 3 ? getTokenPalette(tokens[2], basePal) : null;

  const targeting = resolveSkillTargetingProfile(skill);
  const isCleave = targeting.mode === 'cleave' && skill.powerMultiplier > 0;
  const isChain = targeting.mode === 'chain' && skill.powerMultiplier > 0;
  const isAoe =
    skill.powerMultiplier > 0 &&
    (targeting.mode === 'aoe' ||
      (AOE_REGEX.test(skill.name) && targeting.mode !== 'multi_hit' && !isCleave && !isChain));
  const isCrushAoe =
    isAoe &&
    !isCleave &&
    !isChain &&
    (tokens.includes('crush_hammer') ||
      motif === 'earth_slam' ||
      tokens.includes('chi_fist') ||
      skill.element === 'physical' ||
      skill.element === 'earth');
  const isSpell = skill.skillKind === 'spell' || motif === 'astral_star' || motif === 'shadow_hex' || motif === 'holy_sun';

  return (
    <svg viewBox="0 0 40 40" className={`${className} shrink-0 overflow-visible`} aria-hidden="true">
      {/* Recessed medallion plate */}
      <circle cx="20" cy="20" r="18.2" fill="#0A0E17" stroke="#090C14" strokeWidth="1.6" />

      {/* Split background tint when multi-element or multi-physical */}
      {palB ? (
        <>
          <path
            d="M 20 20 L 31.6 8.4 A 16.4 16.4 0 0 0 8.4 31.6 Z"
            fill={palA.dark}
            fillOpacity="0.48"
          />
          <path
            d="M 20 20 L 8.4 31.6 A 16.4 16.4 0 0 0 31.6 8.4 Z"
            fill={palB.dark}
            fillOpacity="0.48"
          />
          <line
            x1="8.4"
            y1="31.6"
            x2="31.6"
            y2="8.4"
            stroke="#FFFFFF"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
        </>
      ) : (
        <circle cx="20" cy="20" r="16.4" fill={palA.dark} fillOpacity="0.34" />
      )}

      {/* Split glowing rim for multi-element/multi-physical or engraved rim */}
      {palB ? (
        <>
          <path
            d="M 31.8 8.2 A 16.8 16.8 0 0 0 8.2 31.8"
            fill="none"
            stroke={palA.bright}
            strokeWidth="1.75"
            strokeOpacity="0.92"
          />
          <path
            d="M 8.2 31.8 A 16.8 16.8 0 0 0 31.8 8.2"
            fill="none"
            stroke={palB.bright}
            strokeWidth="1.75"
            strokeOpacity="0.92"
          />
        </>
      ) : (
        <circle
          cx="20"
          cy="20"
          r="16.8"
          fill="none"
          stroke={isSynergyPrimed ? '#FDE047' : palA.bright}
          strokeWidth="1.25"
          strokeOpacity={isSpell ? '0.72' : '0.52'}
          strokeDasharray={isSpell ? '5 3' : undefined}
        />
      )}

      {/* Upper-left specular highlight */}
      <path
        d="M 9 11 A 14.5 14.5 0 0 1 24 6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.1"
        strokeOpacity="0.28"
        strokeLinecap="round"
      />

      {/* Cleave weapon swipe motion arc & speed streaks */}
      {isCleave && motif !== 'shield_ward' && motif !== 'heal_mend' && motif !== 'warcry_buff' && (
        <g>
          <path
            d="M 8 15.5 C 15.5 5.5, 29 5.5, 34.5 15 C 32.5 24, 24 31.5, 11.5 31.5 C 21 28, 28.5 22, 31 13.5 C 27.5 8.5, 17 8.5, 9.5 16.5 Z"
            fill={palA.bright}
            fillOpacity="0.34"
          />
          <path
            d="M 9 14 C 17 5.8, 29.5 6.8, 34.5 16.5"
            fill="none"
            stroke={palA.core}
            strokeWidth="1.9"
            strokeLinecap="round"
          />
          <path
            d="M 11.5 17.5 C 18.5 10.5, 27.5 11.2, 31.5 19"
            fill="none"
            stroke={palA.bright}
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
        </g>
      )}

      {/* Crushing AoE: downward pummel streaks + concentric ground shockwave rings & impact shards */}
      {isCrushAoe && motif !== 'shield_ward' && motif !== 'heal_mend' && motif !== 'warcry_buff' ? (
        <g>
          {/* Downward pummel velocity streaks */}
          <line x1="11" y1="5.5" x2="11" y2="12" stroke={palA.core} strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.85" />
          <line x1="20" y1="4.5" x2="20" y2="9.5" stroke={palA.bright} strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.9" />
          <line x1="29" y1="5.5" x2="29" y2="12" stroke={palA.core} strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.85" />
          {/* Double shockwave ripples + impact shards */}
          <ellipse
            cx="20"
            cy="31"
            rx="13.5"
            ry="3.8"
            fill={palA.mid}
            fillOpacity="0.2"
            stroke={palB ? palB.bright : palA.bright}
            strokeWidth="1.4"
            strokeOpacity="0.92"
          />
          <ellipse
            cx="20"
            cy="30.8"
            rx="8.5"
            ry="2.2"
            fill="none"
            stroke={palA.core}
            strokeWidth="1.25"
            strokeOpacity="0.92"
          />
          <path
            d="M 6.5 29.5 L 10 27.5 M 33.5 29.5 L 30 27.5 M 14 34.5 L 16 32.5 M 26 34.5 L 24 32.5"
            stroke={palA.core}
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      ) : (
        /* Standard Elemental AoE ground-ring indicator */
        isAoe &&
        !isCleave &&
        motif !== 'shield_ward' &&
        motif !== 'heal_mend' &&
        motif !== 'warcry_buff' && (
          <ellipse
            cx="20"
            cy="31.5"
            rx="11.5"
            ry="3"
            fill="none"
            stroke={palB ? palB.bright : palA.bright}
            strokeWidth="1.2"
            strokeOpacity="0.72"
          />
        )
      )}

      {/* Chain ricochet arc + linked target nodes around perimeter */}
      {isChain && motif !== 'shield_ward' && motif !== 'heal_mend' && motif !== 'warcry_buff' && (
        <g>
          <path
            d="M 7 29.5 Q 11 14, 20 7.5 Q 29 14, 33 29"
            fill="none"
            stroke="#090C14"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M 7 29.5 Q 11 14, 20 7.5"
            fill="none"
            stroke={palA.bright}
            strokeWidth="1.55"
            strokeLinecap="round"
            strokeDasharray="3.2 2"
          />
          <path
            d="M 20 7.5 Q 29 14, 33 29"
            fill="none"
            stroke={palB ? palB.bright : palA.core}
            strokeWidth="1.55"
            strokeLinecap="round"
            strokeDasharray="3.2 2"
          />
          <circle cx="7" cy="29.5" r="2.2" fill={palA.core} stroke="#090C14" strokeWidth="1.1" />
          <circle cx="20" cy="7.5" r="2.2" fill={palA.bright} stroke="#090C14" strokeWidth="1.1" />
          <circle cx="33" cy="29" r="2.2" fill={palB ? palB.bright : palA.core} stroke="#090C14" strokeWidth="1.1" />
        </g>
      )}
      {/* === MULTI-ELEMENT / MULTI-PHYSICAL: Render BOTH distinct icons inside the emblem === */}
      {isMulti && palB ? (
        <g>
          <g transform="translate(2.5, 2.5) scale(0.54)">
            {renderTokenIconGeometry(tokens[0], palA)}
          </g>
          <g transform="translate(16.2, 16.2) scale(0.54)">
            {renderTokenIconGeometry(tokens[1], palB)}
          </g>
          {/* Optional 3rd trait gem at upper-right */}
          {palC && (
            <circle
              cx="30.5"
              cy="9.5"
              r="3.2"
              fill={palC.bright}
              stroke="#090C14"
              strokeWidth="1.2"
            />
          )}
        </g>
      ) : (
        <>
          {/* === SINGLE TYPE / SIGNATURE MOTIF === */}
          {motif === 'fire_bolt' && (
            <g>
              <path
                d="M 8 30 C 11 22, 16 14, 29 9 C 27 21, 21 29, 13 31 C 10.5 31.5, 8.8 31, 8 30 Z"
                fill={palA.mid}
                stroke="#090C14"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M 14 26 C 17 20, 21 15, 28 11 C 26.5 18, 22 23.5, 17 26.5 Z" fill={palA.bright} />
              <circle cx="24" cy="15.5" r="3" fill={palA.core} />
            </g>
          )}
          {motif === 'frost_lance' && (
            <g>
              <polygon
                points="32,8 21,13.5 14,20.5 8,32 19.5,26 26.5,19"
                fill={palA.mid}
                stroke="#090C14"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <polygon points="32,8 21,13.5 20,20 26.5,19" fill={palA.bright} />
              <line x1="12" y1="28" x2="29" y2="11" stroke={palA.core} strokeWidth="1.9" strokeLinecap="round" />
            </g>
          )}
          {motif === 'earth_slam' && (
            <g>
              <polygon
                points="20,7 27.5,12 26,21.5 14,21.5 12.5,12"
                fill={palA.mid}
                stroke="#090C14"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <polygon points="20,7 27.5,12 20,15.5 12.5,12" fill={palA.bright} />
              <polyline points="8,29 14,25.5 20,28.5 26,25.5 32,29" fill="none" stroke={palA.core} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
          {motif === 'blood_scythe' && (
            <g>
              <line x1="28" y1="9.5" x2="10" y2="33" stroke="#090C14" strokeWidth="5.2" strokeLinecap="round" />
              <line x1="28" y1="9.5" x2="10" y2="33" stroke={palA.dark} strokeWidth="2.8" strokeLinecap="round" />
              <path
                d="M 28.5 8.5 C 18 4.5, 7.5 9, 5.5 20.5 C 5.5 23, 6.8 25, 8.2 25.8 C 8.5 20.2, 12.8 14, 21.8 13.2 C 24.8 13, 27 13.4, 28.5 14 Z"
                fill={palA.bright}
                stroke="#090C14"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M 26.8 11.8 C 18.8 11.4, 11.5 14.5, 8 23.5" fill="none" stroke={palA.core} strokeWidth="1.7" strokeLinecap="round" />
            </g>
          )}
          {motif !== 'fire_bolt' &&
            motif !== 'frost_lance' &&
            motif !== 'earth_slam' &&
            motif !== 'blood_scythe' &&
            renderTokenIconGeometry(
              motif === 'summon_sigil'
                ? 'summon_sigil'
                : motif === 'shield_ward'
                  ? 'shield_ward'
                  : motif === 'heal_mend'
                    ? 'heal_mend'
                    : motif === 'warcry_buff'
                      ? 'warcry_buff'
                      : tokens[0] ?? 'slash_scimitar',
              palA
            )}
        </>
      )}
    </svg>
  );
}
