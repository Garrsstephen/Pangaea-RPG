import type { ElementType, SkillDefinition } from '../data/classData';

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
  | 'summon_sigil';

interface ElementPalette {
  ink: string;
  dark: string;
  mid: string;
  bright: string;
  core: string;
}

const ELEMENT_PALETTES: Record<ElementType, ElementPalette> = {
  physical: { ink: '#090C14', dark: '#5C4426', mid: '#C8A35E', bright: '#F2D694', core: '#FFFDF5' },
  fire: { ink: '#140705', dark: '#8C1D13', mid: '#EA580C', bright: '#FBBF24', core: '#FFFBEB' },
  water: { ink: '#06111F', dark: '#0C4A6E', mid: '#0EA5E9', bright: '#7DD3FC', core: '#F0F9FF' },
  storm: { ink: '#070E24', dark: '#1E3A8A', mid: '#3B82F6', bright: '#93C5FD', core: '#FEF08A' },
  earth: { ink: '#07140E', dark: '#14532D', mid: '#65A30D', bright: '#BEF264', core: '#F7FEE7' },
  wind: { ink: '#051514', dark: '#115E59', mid: '#14B8A6', bright: '#99F6E4', core: '#F0FDFA' },
  blood: { ink: '#16050B', dark: '#881337', mid: '#E11D48', bright: '#FB7185', core: '#FFE4E6' },
  curse: { ink: '#11061D', dark: '#4C1D95', mid: '#9333EA', bright: '#D8B4FE', core: '#FAF5FF' },
  astral: { ink: '#090F24', dark: '#1E3A8A', mid: '#38BDF8', bright: '#FDE047', core: '#FFFFFF' },
};

const SYNERGY_PALETTE: ElementPalette = {
  ink: '#140B03',
  dark: '#78350F',
  mid: '#D97706',
  bright: '#FDE047',
  core: '#FFFFFF',
};

const AOE_REGEX =
  /\b(nova|wave|quake|slam|crash|crater|eruption|vortex|tempest|storm|maelstrom|cyclone|flood|rain|barrage|volley|blizzard|whirlwind|inferno|meteor)\b/i;

export function inferSpellMotif(skill: SkillDefinition): SpellMotifId {
  if (skill.summon) return 'summon_sigil';

  const haystack = `${skill.id} ${skill.name}`.toLowerCase();
  const hasSecondary = Boolean(skill.secondaryElement && skill.secondaryElement !== skill.element);
  const isHeal = Boolean(skill.healPct) && skill.powerMultiplier <= 0;
  const isGuard =
    skill.selfBuff === 'ironwall' ||
    skill.selfBuff === 'eclipse_ward' ||
    Boolean(skill.wardGainPct || skill.wardDamageAbsorbPct || skill.channeledWardTurns) &&
      skill.powerMultiplier <= 0;
  const isBuff =
    skill.powerMultiplier <= 0 &&
    !skill.statModifiers?.some((m) => m.direction === 'down') &&
    skill.element !== 'curse' &&
    (Boolean(skill.statModifiers?.length) || Boolean(skill.selfBuff));

  if (isHeal || /\b(heal|mend|tonic|salve|grace|blessing|rest|bloom|renewal)\b/.test(haystack)) {
    return 'heal_mend';
  }
  if (isGuard || /\b(ward|shield|guard|parry|bulwark|aegis|fortress|brace|stance|sanctum|oath|cloak|veil)\b/.test(haystack)) {
    return 'shield_ward';
  }
  if (isBuff || /\b(cry|roar|rage|focus|surge|banner|order|mantra|awakening|reign|sight|vision|tempo|aura)\b/.test(haystack)) {
    return 'warcry_buff';
  }

  // Cohesive dual-element spell emblem whenever a spell fuses 2 distinct elements
  if (
    hasSecondary &&
    (skill.skillKind === 'spell' ||
      (skill.element !== 'physical' && skill.secondaryElement !== 'physical'))
  ) {
    return 'dual_hybrid';
  }

  // Signature weapon / class actions
  if (/\b(bow|arrow|volley|snipe|shot|rain|barrage|quiver|draw|dart)\b/.test(haystack)) {
    return 'bow_shot';
  }
  if (/\b(spear|lance|pike|thrust|impale|halberd|javelin)\b/.test(haystack)) {
    return 'spear_thrust';
  }
  if (/\b(scythe|reave|reap|sever|guillotine)\b/.test(haystack)) {
    return 'blood_scythe';
  }
  if (
    (skill.lifestealPct && skill.lifestealPct > 0) ||
    /\b(drain|siphon|feast|leech|pact)\b/.test(haystack) ||
    skill.element === 'blood'
  ) {
    return 'blood_drain';
  }
  if (/\b(venom|poison|toxin|fang|acid|viper|bite)\b/.test(haystack) || skill.appliesStatus === 'venom') {
    return 'venom_fang';
  }
  if (
    skill.skillTag === 'chi' ||
    skill.skillTag === 'unarmed' ||
    /\b(palm|fist|kick|chi|lotus|mandala|flow|punch)\b/.test(haystack)
  ) {
    return 'chi_fist';
  }
  if (
    skill.skillTag === 'sword_form' ||
    skill.skillTag === 'shehai' ||
    skill.spiritBladeGain ||
    /\b(orbit|waltz|mirror|corona|blade)\b/.test(haystack)
  ) {
    return 'spirit_blade';
  }
  if (/\b(dagger|twin|flurry|feint|ambush|riposte|quick)\b/.test(haystack)) {
    return 'twin_daggers';
  }
  if (/\b(lunge|dash|step|blink|charge|pounce|blitz|rush)\b/.test(haystack)) {
    return 'shadow_dash';
  }
  if (/\b(hammer|maul|crush|bash|smash|breaker|sunder|execute|cleave)\b/.test(haystack)) {
    return 'heavy_cleave';
  }

  // Elemental spells & strikes with clear single-target vs AoE distinction
  if (skill.element === 'fire' || /\b(fire|flame|ember|inferno|meteor|solar|magma|pyre|blaze)\b/.test(haystack)) {
    return AOE_REGEX.test(haystack) ? 'fire_nova' : 'fire_bolt';
  }
  if (skill.element === 'water' || /\b(frost|ice|glacial|tide|tidal|wave|flood|water|mist|snow|blizzard)\b/.test(haystack)) {
    return /\b(frost|ice|glacial|snow|blizzard|rime|lance|bolt|spike)\b/.test(haystack)
      ? 'frost_lance'
      : 'water_wave';
  }
  if (skill.element === 'storm' || /\b(storm|thunder|lightning|spark|volt|shock|tempest)\b/.test(haystack)) {
    return AOE_REGEX.test(haystack) ? 'storm_nova' : 'storm_bolt';
  }
  if (skill.element === 'wind' || /\b(wind|gale|cyclone|gust|zephyr|tornado)\b/.test(haystack)) {
    return 'wind_cyclone';
  }
  if (skill.element === 'earth' || /\b(earth|stone|rock|quake|root|thorn|vine|briar|boulder|oil|mire|dust|crater)\b/.test(haystack)) {
    if (/\b(thorn|vine|root|briar|grove|lash|snare)\b/.test(haystack)) return 'thorn_vine';
    if (/\b(slam|quake|crash|crater|shock|split|stomp)\b/.test(haystack)) return 'earth_slam';
    return 'earth_spire';
  }
  if (
    skill.element === 'curse' ||
    skill.appliesStatus === 'cursed' ||
    /\b(curse|hex|void|shadow|night|dark|doom|wraith|banshee|blight|decay|eclipse|dread)\b/.test(haystack)
  ) {
    return 'shadow_hex';
  }
  if (skill.element === 'astral' || /\b(astral|star|celestial|comet|prism|radiant|sun)\b/.test(haystack)) {
    return 'astral_star';
  }
  return 'slash_arc';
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
  const pal = isSynergyPrimed
    ? SYNERGY_PALETTE
    : ELEMENT_PALETTES[skill.element] ?? ELEMENT_PALETTES.physical;
  const secPal =
    skill.secondaryElement && skill.secondaryElement !== skill.element
      ? ELEMENT_PALETTES[skill.secondaryElement] ?? pal
      : null;

  const isAoe = AOE_REGEX.test(skill.name) || (skill.hitCount ?? 1) >= 3;
  const isSpell = skill.skillKind === 'spell' || motif === 'dual_hybrid' || motif === 'astral_star' || motif === 'shadow_hex';

  return (
    <svg viewBox="0 0 40 40" className={`${className} shrink-0 overflow-visible`} aria-hidden="true">
      {/* Dark high-fantasy recessed medallion plate with crisp ink border & subtle rim light */}
      <circle cx="20" cy="20" r="18.2" fill="#0A0E17" stroke="#090C14" strokeWidth="1.6" />
      <circle cx="20" cy="20" r="16.4" fill={pal.dark} fillOpacity="0.32" />
      {/* Subtle engraved rune arc for spells / dual-element split rim */}
      {secPal ? (
        <>
          <path
            d="M 20 3.2 A 16.8 16.8 0 0 0 20 36.8"
            fill="none"
            stroke={pal.bright}
            strokeWidth="1.6"
            strokeOpacity="0.85"
          />
          <path
            d="M 20 3.2 A 16.8 16.8 0 0 1 20 36.8"
            fill="none"
            stroke={secPal.bright}
            strokeWidth="1.6"
            strokeOpacity="0.85"
          />
        </>
      ) : (
        <circle
          cx="20"
          cy="20"
          r="16.8"
          fill="none"
          stroke={isSynergyPrimed ? '#FDE047' : '#C8A35E'}
          strokeWidth="1.15"
          strokeOpacity={isSpell ? '0.55' : '0.42'}
          strokeDasharray={isSpell ? '5 3' : undefined}
        />
      )}
      {/* Upper-left dramatic rim highlight */}
      <path
        d="M 9 11 A 14.5 14.5 0 0 1 24 6"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.1"
        strokeOpacity="0.28"
        strokeLinecap="round"
      />
      {/* Subtle AoE ground-ring cue when the ability hits an area / wave */}
      {isAoe && motif !== 'shield_ward' && motif !== 'heal_mend' && motif !== 'warcry_buff' && (
        <ellipse
          cx="20"
          cy="31.2"
          rx="11.5"
          ry="3.2"
          fill="none"
          stroke={secPal ? secPal.bright : pal.bright}
          strokeWidth="1.25"
          strokeOpacity="0.72"
        />
      )}

      {/* === 1. DUAL-ELEMENT COHESIVE HYBRID ORB === */}
      {motif === 'dual_hybrid' && (
        <g>
          {/* Engraved antique bronze rune ring */}
          <circle cx="20" cy="20" r="12.5" fill="none" stroke="#D4A857" strokeWidth="1.4" strokeDasharray="3.5 2.5" />
          {/* Primary half-crescent swirling wave */}
          <path
            d="M 20 9 C 12.5 9, 9.5 16, 12.5 23.5 C 14.2 27.5, 18.2 29.8, 20 31 C 17 26.8, 17 22.8, 20 20 C 23 17.2, 23 13.2, 20 9 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M 18.2 11.4 C 13.5 12.8, 12.2 17.8, 14.2 22.8"
            fill="none"
            stroke={pal.bright}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Secondary half-crescent swirling wave */}
          <path
            d="M 20 31 C 27.5 31, 30.5 24, 27.5 16.5 C 25.8 12.5, 21.8 10.2, 20 9 C 23 13.2, 23 17.2, 20 20 C 17 22.8, 17 26.8, 20 31 Z"
            fill={(secPal ?? pal).mid}
            stroke="#090C14"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M 21.8 28.6 C 26.5 27.2, 27.8 22.2, 25.8 17.2"
            fill="none"
            stroke={(secPal ?? pal).bright}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          {/* Luminous fused core diamond */}
          <polygon
            points="20,15.2 24.4,20 20,24.8 15.6,20"
            fill="#FFFFFF"
            stroke="#090C14"
            strokeWidth="1.3"
          />
          <circle cx="13.5" cy="14" r="1.7" fill={pal.core} stroke="#090C14" strokeWidth="0.8" />
          <circle cx="26.5" cy="26" r="1.7" fill={(secPal ?? pal).core} stroke="#090C14" strokeWidth="0.8" />
        </g>
      )}

      {/* === 2. SLASH ARC (Clean Sweeping Blade) === */}
      {motif === 'slash_arc' && (
        <g>
          <path
            d="M 8 27 C 11 13, 22 7, 33 8 C 28 15, 20 22, 13 30 Z"
            fill={pal.bright}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M 11.5 25.5 C 15.5 16.5, 23 11, 30.5 10" fill="none" stroke={pal.core} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M 7.5 32.5 L 14.5 25.5" stroke="#8C6239" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M 10.5 23 L 17 29.5" stroke="#D4A857" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {/* === 3. HEAVY CLEAVE (War Axe / Crushing Strike) === */}
      {motif === 'heavy_cleave' && (
        <g>
          {/* Impact crack lines */}
          <path d="M 8 29 L 13 27 M 29 31 L 33 27" stroke={pal.bright} strokeWidth="1.6" strokeLinecap="round" />
          {/* Heavy haft */}
          <line x1="9" y1="31" x2="26" y2="14" stroke="#090C14" strokeWidth="5.2" strokeLinecap="round" />
          <line x1="9" y1="31" x2="26" y2="14" stroke="#8C5A2B" strokeWidth="2.8" strokeLinecap="round" />
          {/* Double-bit heavy axe head */}
          <path
            d="M 17 8 C 23 6, 30 9, 32 15 C 28 19, 25 22, 23 26 C 18 22, 16 15, 17 8 Z"
            fill={pal.bright}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M 20 10.5 C 25 10, 28.5 12, 29.5 15.5" fill="none" stroke={pal.core} strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="23.5" cy="16.5" r="2.3" fill="#D4A857" stroke="#090C14" strokeWidth="1.2" />
        </g>
      )}

      {/* === 4. SPEAR THRUST === */}
      {motif === 'spear_thrust' && (
        <g>
          <path d="M 8 15 L 15 12 M 13 28 L 21 25" stroke={pal.bright} strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />
          <line x1="7" y1="33" x2="25" y2="15" stroke="#090C14" strokeWidth="4.8" strokeLinecap="round" />
          <line x1="7" y1="33" x2="25" y2="15" stroke="#A16207" strokeWidth="2.6" strokeLinecap="round" />
          <polygon
            points="34,6 20.5,12.5 23.5,16.5 27.5,19.5"
            fill={pal.core}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <line x1="23.5" y1="16.5" x2="31.5" y2="8.5" stroke={pal.bright} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="22.5" cy="17.5" r="2" fill="#D4A857" stroke="#090C14" strokeWidth="1" />
        </g>
      )}

      {/* === 5. TWIN DAGGERS === */}
      {motif === 'twin_daggers' && (
        <g>
          <polygon points="8,8 23,20.5 19.5,24 7,12" fill={pal.bright} stroke="#090C14" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="32,8 17,20.5 20.5,24 33,12" fill={pal.core} stroke="#090C14" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M 23.5 23.5 L 30.5 30.5 M 16.5 23.5 L 9.5 30.5" stroke="#8C6239" strokeWidth="3" strokeLinecap="round" />
          <path d="M 21 25.5 L 25.5 21 M 19 25.5 L 14.5 21" stroke="#D4A857" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="20,16.5 22.8,20 20,23.5 17.2,20" fill="#FDE047" stroke="#090C14" strokeWidth="1" />
        </g>
      )}

      {/* === 6. BOW SHOT === */}
      {motif === 'bow_shot' && (
        <g>
          <path d="M 11.5 7.5 C 23 11, 24.5 29, 11.5 32.5" fill="none" stroke="#090C14" strokeWidth="4.8" strokeLinecap="round" />
          <path d="M 11.5 7.5 C 23 11, 24.5 29, 11.5 32.5" fill="none" stroke="#C8A35E" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="11.5" y1="8.5" x2="11.5" y2="31.5" stroke="#CBD5E1" strokeWidth="1.2" />
          <line x1="8" y1="20" x2="29.5" y2="20" stroke="#090C14" strokeWidth="4" strokeLinecap="round" />
          <line x1="8" y1="20" x2="29.5" y2="20" stroke={pal.core} strokeWidth="2.1" strokeLinecap="round" />
          <polygon points="34.5,20 26.5,15.5 28.2,20 26.5,24.5" fill={pal.bright} stroke="#090C14" strokeWidth="1.3" strokeLinejoin="round" />
        </g>
      )}

      {/* === 7. CHI FIST (Monk Martial Strike) === */}
      {motif === 'chi_fist' && (
        <g>
          {/* Radiant ki shockwave rings */}
          <path d="M 6.5 14 Q 3.5 20 6.5 26 M 33.5 14 Q 36.5 20 33.5 26" fill="none" stroke={pal.bright} strokeWidth="2" strokeLinecap="round" />
          {/* Armored clenched fist */}
          <path
            d="M 11 17 C 11 12, 14.5 9.5, 20 9.5 C 25.5 9.5, 29 12, 29 17 V 23.5 C 29 28, 25.2 31, 20 31 C 14.8 31, 11 28, 11 23.5 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M 15.5 10 V 17.5 M 20 9.5 V 17.5 M 24.5 10 V 17.5" stroke="#090C14" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M 13.5 22.5 H 26.5" stroke={pal.core} strokeWidth="2" strokeLinecap="round" />
          <circle cx="20" cy="26.5" r="2.1" fill="#FDE047" stroke="#090C14" strokeWidth="1" />
        </g>
      )}

      {/* === 8. SPIRIT BLADE (Sword Dancer) === */}
      {motif === 'spirit_blade' && (
        <g>
          <circle cx="20" cy="20" r="12" fill="none" stroke={pal.bright} strokeWidth="1.3" strokeDasharray="4 3" opacity="0.75" />
          {/* Central radiant curved blade */}
          <path
            d="M 12 31 C 15 21, 22 12, 31 7 C 28 16, 22 24, 15 32 Z"
            fill={pal.core}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Orbiting spirit shard blades */}
          <polygon points="9,12 16,13.5 11.5,18.5" fill={pal.bright} stroke="#090C14" strokeWidth="1.1" />
          <polygon points="31,28 24,26.5 28.5,21.5" fill={pal.bright} stroke="#090C14" strokeWidth="1.1" />
          <circle cx="13.5" cy="30.5" r="2.2" fill="#D4A857" stroke="#090C14" strokeWidth="1.1" />
        </g>
      )}

      {/* === 9. SHIELD WARD (Defensive Guard / Barrier) === */}
      {motif === 'shield_ward' && (
        <g>
          {/* Protective outer barrier arc */}
          <path d="M 7.5 15 A 14 14 0 0 1 32.5 15" fill="none" stroke={pal.bright} strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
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
            fillOpacity="0.65"
            stroke="#D4A857"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M 20 12.5 V 29 M 13 18.5 H 27" stroke={pal.core} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="20" cy="18.5" r="2.6" fill="#FDE047" stroke="#090C14" strokeWidth="1.1" />
        </g>
      )}

      {/* === 10. HEAL MEND (Restorative Sanctuary) === */}
      {motif === 'heal_mend' && (
        <g>
          <circle cx="20" cy="20" r="12.5" fill="#064E3B" stroke="#34D399" strokeWidth="1.8" />
          <path
            d="M 17 11 H 23 V 17 H 29 V 23 H 23 V 29 H 17 V 23 H 11 V 17 H 17 Z"
            fill="#A7F3D0"
            stroke="#090C14"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20" r="2.4" fill="#FEF08A" />
          {/* Rising heal motes */}
          <circle cx="11" cy="10" r="1.4" fill="#6EE7B7" />
          <circle cx="29" cy="10" r="1.4" fill="#FEF08A" />
        </g>
      )}

      {/* === 11. WARCRY BUFF (Empower / Stance / Surge) === */}
      {motif === 'warcry_buff' && (
        <g>
          <polyline
            points="9.5,28 20,18.5 30.5,28"
            fill="none"
            stroke="#090C14"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="9.5,28 20,18.5 30.5,28"
            fill="none"
            stroke={pal.mid}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="9.5,19.5 20,10 30.5,19.5"
            fill="none"
            stroke="#090C14"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="9.5,19.5 20,10 30.5,19.5"
            fill="none"
            stroke={pal.bright}
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="29.5" r="2.6" fill={pal.core} stroke="#090C14" strokeWidth="1.2" />
        </g>
      )}

      {/* === 12. FIRE BOLT (Single-Target Streaking Flame) === */}
      {motif === 'fire_bolt' && (
        <g>
          {/* Diagonal streaking flame tail */}
          <path
            d="M 8 30 C 11 22, 16 14, 29 9 C 27 21, 21 29, 13 31 C 10.5 31.5, 8.8 31, 8 30 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M 14 26 C 17 20, 21 15, 28 11 C 26.5 18, 22 23.5, 17 26.5 Z"
            fill={pal.bright}
          />
          <circle cx="24" cy="15.5" r="3" fill={pal.core} />
          <circle cx="10.5" cy="23.5" r="1.4" fill="#FDE047" />
          <circle cx="17.5" cy="31" r="1.3" fill="#FB923C" />
        </g>
      )}

      {/* === 13. FIRE NOVA (Erupting AoE Inferno) === */}
      {motif === 'fire_nova' && (
        <g>
          <path
            d="M 20 5.5 C 24 11, 30 14.5, 30 22 C 30 27.5, 25.5 31.5, 20 31.5 C 14.5 31.5, 10 27.5, 10 22 C 10 17, 13 13, 13 13 C 13 13, 14.2 16.5, 16 17.5 C 15.2 12, 20 5.5, 20 5.5 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M 20 14.5 C 23.5 17.8, 25 20.8, 25 23.8 C 25 27, 22.8 29.5, 20 29.5 C 17.2 29.5, 15 27, 15 23.8 C 15 20.8, 17 17.8, 20 14.5 Z"
            fill={pal.bright}
          />
          <circle cx="20" cy="24.5" r="2.8" fill={pal.core} />
        </g>
      )}

      {/* === 14. FROST LANCE (Piercing Ice Crystal) === */}
      {motif === 'frost_lance' && (
        <g>
          <polygon
            points="32,8 21,13.5 14,20.5 8,32 19.5,26 26.5,19"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="32,8 21,13.5 20,20 26.5,19" fill={pal.bright} />
          <line x1="12" y1="28" x2="29" y2="11" stroke={pal.core} strokeWidth="1.9" strokeLinecap="round" />
          <polygon points="12,12 13.5,14.5 16,16 13.5,17.5 12,20 10.5,17.5 8,16 10.5,14.5" fill={pal.core} />
        </g>
      )}

      {/* === 15. WATER WAVE (Cresting Tidal Surge) === */}
      {motif === 'water_wave' && (
        <g>
          <path
            d="M 7 29 C 8 17, 15 9.5, 25.5 9.5 C 31.5 9.5, 33.5 15.5, 28.5 18.5 C 24 21, 21.5 17, 23 14.5 C 18.5 15, 16.5 20, 19.5 24 C 22.5 27.5, 28.5 27, 33 25 V 30.5 H 7 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M 11.5 24 C 13 17, 17.5 12.5, 24.5 12.2"
            fill="none"
            stroke={pal.core}
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="31.5" cy="11.5" r="1.6" fill={pal.bright} />
          <circle cx="29" cy="22.5" r="1.4" fill={pal.core} />
        </g>
      )}

      {/* === 16. STORM BOLT (Cracking Lightning) === */}
      {motif === 'storm_bolt' && (
        <g>
          <polygon
            points="23,5.5 11,21 19,21 15.5,34.5 29.5,17.5 21,17.5"
            fill={pal.core}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <polygon points="21.5,9 14,19.5 19.5,19.5 17.5,29.5 26.5,19 20,19" fill={pal.bright} />
          <path d="M 8 13 L 11 11.5 M 30 27 L 33 25.5" stroke={pal.bright} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {/* === 17. STORM NOVA (Sky Thunderbolt Impact) === */}
      {motif === 'storm_nova' && (
        <g>
          <polygon
            points="23,5.5 14,18 20.5,18 17.5,29.5 28,16 21.5,16"
            fill={pal.core}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M 9 27 L 14 25 M 26 25 L 31 27" stroke={pal.bright} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {/* === 18. WIND CYCLONE === */}
      {motif === 'wind_cyclone' && (
        <g>
          <path d="M 8 12.5 C 14 9.5, 26 9.5, 32 12.5 C 27 16, 13 16, 8 12.5 Z" fill={pal.bright} stroke="#090C14" strokeWidth="1.4" />
          <path d="M 11 19.5 C 16 17, 24 17, 29 19.5 C 25 22.5, 15 22.5, 11 19.5 Z" fill={pal.mid} stroke="#090C14" strokeWidth="1.4" />
          <path d="M 14.5 26 C 17.5 24.2, 22.5 24.2, 25.5 26 C 23 28.5, 17 28.5, 14.5 26 Z" fill={pal.core} stroke="#090C14" strokeWidth="1.3" />
          <path d="M 18 30.5 L 22 33" stroke={pal.bright} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {/* === 19. EARTH SPIRE (Jagged Stone Monolith) === */}
      {motif === 'earth_spire' && (
        <g>
          <polygon points="8,30 12,18 17,30" fill={pal.dark} stroke="#090C14" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="23,30 28,16 33,30" fill={pal.dark} stroke="#090C14" strokeWidth="1.5" strokeLinejoin="round" />
          <polygon
            points="20,6.5 28,16 25.5,31 14.5,31 12,16"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <polygon points="20,6.5 28,16 20,20 12,16" fill={pal.bright} />
          <polyline points="17.5,21 20.5,24 19,28.5" fill="none" stroke={pal.core} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {/* === 20. EARTH SLAM (Cracking Seismic Shock) === */}
      {motif === 'earth_slam' && (
        <g>
          {/* Falling heavy rock / boulder */}
          <polygon
            points="20,7 27.5,12 26,21.5 14,21.5 12.5,12"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <polygon points="20,7 27.5,12 20,15.5 12.5,12" fill={pal.bright} />
          {/* Shattered seismic shock fissures */}
          <polyline points="8,29 14,25.5 20,28.5 26,25.5 32,29" fill="none" stroke={pal.core} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="20" y1="22.5" x2="20" y2="27.5" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* === 21. THORN VINE (Warden Briar / Root Snare) === */}
      {motif === 'thorn_vine' && (
        <g>
          <path
            d="M 9 30 C 10 19, 17 19, 20 20 C 23 21, 30 21, 31 10"
            fill="none"
            stroke="#090C14"
            strokeWidth="5.4"
            strokeLinecap="round"
          />
          <path
            d="M 9 30 C 10 19, 17 19, 20 20 C 23 21, 30 21, 31 10"
            fill="none"
            stroke="#22C55E"
            strokeWidth="3"
            strokeLinecap="round"
          />
          {/* Sharp thorns */}
          <polygon points="14,19 11,13 17,16" fill={pal.bright} stroke="#090C14" strokeWidth="1.2" />
          <polygon points="26,20 29,26 23,23" fill={pal.bright} stroke="#090C14" strokeWidth="1.2" />
          <polygon points="23,15 26,9.5 27,16" fill={pal.core} stroke="#090C14" strokeWidth="1.1" />
        </g>
      )}

      {/* === 22. BLOOD SCYTHE (Reave / Sever) === */}
      {motif === 'blood_scythe' && (
        <g>
          <line x1="28" y1="9.5" x2="10" y2="33" stroke="#090C14" strokeWidth="5.2" strokeLinecap="round" />
          <line x1="28" y1="9.5" x2="10" y2="33" stroke="#881337" strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M 28.5 8.5 C 18 4.5, 7.5 9, 5.5 20.5 C 5.5 23, 6.8 25, 8.2 25.8 C 8.5 20.2, 12.8 14, 21.8 13.2 C 24.8 13, 27 13.4, 28.5 14 Z"
            fill={pal.bright}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M 26.8 11.8 C 18.8 11.4, 11.5 14.5, 8 23.5" fill="none" stroke={pal.core} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="27.5" cy="10.8" r="2.5" fill="#D4A857" stroke="#090C14" strokeWidth="1.2" />
        </g>
      )}

      {/* === 23. BLOOD DRAIN (Crimson Siphon) === */}
      {motif === 'blood_drain' && (
        <g>
          {/* Swirling siphon arc */}
          <path d="M 9 18 A 11.5 11.5 0 1 1 20 31.5" fill="none" stroke={pal.bright} strokeWidth="2" strokeLinecap="round" strokeDasharray="6 3" />
          {/* Crimson blood drop */}
          <path
            d="M 20 8.5 C 20 8.5 28.5 18, 28.5 23.5 C 28.5 28.2, 24.8 31.5, 20 31.5 C 15.2 31.5, 11.5 28.2, 11.5 23.5 C 11.5 18, 20 8.5, 20 8.5 Z"
            fill={pal.mid}
            stroke="#090C14"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M 16.5 22.5 C 16.5 25.5, 18.2 27.5, 20 28" fill="none" stroke={pal.core} strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {/* === 24. SHADOW HEX (Curse Eye / Dark Rune) === */}
      {motif === 'shadow_hex' && (
        <g>
          <path
            d="M 6.5 20 C 10.5 12, 29.5 12, 33.5 20 C 29.5 28, 10.5 28, 6.5 20 Z"
            fill={pal.dark}
            stroke="#090C14"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M 8.5 20 C 12 14, 28 14, 31.5 20 C 28 26, 12 26, 8.5 20 Z"
            fill={pal.mid}
          />
          <circle cx="20" cy="20" r="4.8" fill="#090C14" stroke={pal.bright} strokeWidth="1.4" />
          <polygon points="20,16.5 21.4,20 20,23.5 18.6,20" fill="#FDE047" />
          <path d="M 20 7 V 11 M 20 29 V 33" stroke={pal.bright} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      )}

      {/* === 25. SHADOW DASH (Blink / Lunge Strike) === */}
      {motif === 'shadow_dash' && (
        <g>
          {/* Curved motion blink trail */}
          <path d="M 7 28 C 12 18, 19 15, 28 13" fill="none" stroke={pal.mid} strokeWidth="4" strokeLinecap="round" opacity="0.6" />
          <path d="M 9 25 C 14 19, 20 16, 28 13" fill="none" stroke={pal.bright} strokeWidth="2" strokeLinecap="round" />
          {/* Sharp lunge spearhead/blade */}
          <polygon
            points="34,11 21,10.5 24.5,15 22.5,21"
            fill={pal.core}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="10" cy="27.5" r="2.2" fill={pal.bright} stroke="#090C14" strokeWidth="1" />
        </g>
      )}

      {/* === 26. ASTRAL STAR (Radiant Celestial Nova) === */}
      {motif === 'astral_star' && (
        <g>
          <circle cx="20" cy="20" r="12.5" fill="none" stroke="#D4A857" strokeWidth="1.3" strokeDasharray="3.5 2.5" />
          <polygon
            points="20,6 23.3,16.7 34,20 23.3,23.3 20,34 16.7,23.3 6,20 16.7,16.7"
            fill={pal.bright}
            stroke="#090C14"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="20" r="3.4" fill={pal.core} stroke="#090C14" strokeWidth="1" />
        </g>
      )}

      {/* === 27. VENOM FANG (Toxic Strike) === */}
      {motif === 'venom_fang' && (
        <g>
          <path
            d="M 13.5 7.5 L 18 22.5 L 14.5 27 L 10.5 17 Z M 26.5 7.5 L 22 22.5 L 25.5 27 L 29.5 17 Z"
            fill="#ECFDF5"
            stroke="#090C14"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M 20 20.5 C 20 20.5 24.2 25.2, 24.2 28.4 C 24.2 30.8, 22.4 32.5, 20 32.5 C 17.6 32.5, 15.8 30.8, 15.8 28.4 C 15.8 25.2, 20 20.5, 20 20.5 Z"
            fill="#22C55E"
            stroke="#090C14"
            strokeWidth="1.4"
          />
          <circle cx="19" cy="28" r="1.2" fill="#DCFCE7" />
        </g>
      )}

      {/* === 28. SUMMON SIGIL (Engraved Summoning Circle) === */}
      {motif === 'summon_sigil' && (
        <g>
          <circle cx="20" cy="20" r="12.8" fill="none" stroke="#2DD4BF" strokeWidth="1.7" />
          <polygon
            points="20,8 30.5,27 9.5,27"
            fill={pal.dark}
            fillOpacity="0.6"
            stroke="#D4A857"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="20,15.5 24.2,21 20,24.8 15.8,21" fill="#FDE047" stroke="#090C14" strokeWidth="1.1" />
          <circle cx="20" cy="8.2" r="2" fill="#CCFBF1" stroke="#090C14" strokeWidth="1" />
        </g>
      )}
    </svg>
  );
}
