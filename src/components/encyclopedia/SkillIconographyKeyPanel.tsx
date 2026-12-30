import type { SkillDefinition } from '../../data/classData';
import {
  ChainBounceSymbol,
  MultiHitArrowsSymbol,
  SkillAttackTypeBadge,
  SkillTypeGlyph,
} from '../../utils/elementVisuals';

function refSkill(
  overrides: Partial<SkillDefinition> & { id: string; name: string }
): SkillDefinition {
  return {
    archetype: 'warrior',
    tierUnlock: 1,
    milestoneId: 'ref',
    description: '',
    resourceCost: 10,
    resourceLabel: 'Energy',
    powerMultiplier: 1.5,
    element: 'physical',
    skillKind: 'skill',
    inheritable: false,
    ...overrides,
  };
}

const COLOR_LEGEND: Array<{
  label: string;
  colorName: string;
  swatchHex: string;
  secondaryHex?: string;
  sample: SkillDefinition;
}> = [
  {
    label: 'Physical',
    colorName: 'Yellow Sorbet',
    swatchHex: '#FDE68A',
    sample: refSkill({ id: 'ref_phys', name: 'Scimitar Slash', element: 'physical' }),
  },
  {
    label: 'Storm',
    colorName: 'Yellow',
    swatchHex: '#FACC15',
    sample: refSkill({
      id: 'ref_storm',
      name: 'Storm Bolt',
      element: 'storm',
      skillKind: 'spell',
      archetype: 'mage',
    }),
  },
  {
    label: 'Air / Wind',
    colorName: 'Light Blue',
    swatchHex: '#7DD3FC',
    sample: refSkill({
      id: 'ref_wind',
      name: 'Gale Cyclone',
      element: 'wind',
      skillKind: 'spell',
      archetype: 'mage',
    }),
  },
  {
    label: 'Water',
    colorName: 'Deep Blue',
    swatchHex: '#2563EB',
    sample: refSkill({
      id: 'ref_water',
      name: 'Tidal Wave',
      element: 'water',
      skillKind: 'spell',
      archetype: 'mage',
    }),
  },
  {
    label: 'Astral',
    colorName: 'Pink',
    swatchHex: '#F472B6',
    sample: refSkill({
      id: 'ref_astral',
      name: 'Astral Star',
      element: 'astral',
      skillKind: 'spell',
      archetype: 'mage',
    }),
  },
  {
    label: 'Earth',
    colorName: 'Brown',
    swatchHex: '#B45309',
    sample: refSkill({
      id: 'ref_earth',
      name: 'Stone Spire',
      element: 'earth',
      skillKind: 'spell',
      archetype: 'warden',
    }),
  },
  {
    label: 'Blood',
    colorName: 'Red',
    swatchHex: '#EF4444',
    sample: refSkill({
      id: 'ref_blood',
      name: 'Crimson Orb',
      element: 'blood',
      skillKind: 'spell',
      archetype: 'blood_mage',
    }),
  },
  {
    label: 'Hex / Curse',
    colorName: 'Purple',
    swatchHex: '#A855F7',
    sample: refSkill({
      id: 'ref_curse',
      name: 'Curse Eye',
      element: 'curse',
      skillKind: 'spell',
      archetype: 'shadowmancer',
    }),
  },
  {
    label: 'Poison',
    colorName: 'Lime Green',
    swatchHex: '#84CC16',
    sample: refSkill({
      id: 'ref_poison',
      name: 'Venom Fang',
      element: 'physical',
      appliesStatus: 'venom',
      archetype: 'rogue',
    }),
  },
  {
    label: 'Holy',
    colorName: 'White & Gold',
    swatchHex: '#FFFBEB',
    secondaryHex: '#F59E0B',
    sample: refSkill({
      id: 'ref_holy',
      name: 'Holy Sanctum',
      element: 'astral',
      skillKind: 'spell',
      archetype: 'exorcist',
    }),
  },
  {
    label: 'Fire',
    colorName: 'Orange',
    swatchHex: '#F97316',
    sample: refSkill({
      id: 'ref_fire',
      name: 'Ember Flame',
      element: 'fire',
      skillKind: 'spell',
      archetype: 'mage',
    }),
  },
  {
    label: 'Multi-Element / Dual',
    colorName: 'Split Icon',
    swatchHex: '#FACC15',
    secondaryHex: '#7DD3FC',
    sample: refSkill({
      id: 'ref_multi_el',
      name: 'Tempest Gale',
      element: 'storm',
      secondaryElement: 'wind',
      skillKind: 'spell',
      archetype: 'mage',
    }),
  },
];

const WEAPON_ATTACK_LEGEND: Array<{
  title: string;
  rule: string;
  detail: string;
  sample: SkillDefinition;
}> = [
  {
    title: 'Crush = Hammer + AoE Shockwave',
    rule: 'ATK · Crushing AoE',
    detail: 'Hammer icon with downward pummel motion & shockwave rings; AoE physical strikes tie to Crush.',
    sample: refSkill({
      id: 'ref_crush_aoe',
      name: 'Bone Crusher Hammer Slam',
      element: 'physical',
      appliesStatus: 'stunned',
      targetMode: 'aoe',
    }),
  },
  {
    title: 'Slash = Scimitar + Cleave Swipe',
    rule: 'ATK · Slashing Only',
    detail: 'Curved Scimitar icon with swiping arc motion. Cleave is reserved exclusively for Slashing skills.',
    sample: refSkill({
      id: 'ref_slash_cleave',
      name: 'Hamstring Scimitar Cleave',
      element: 'physical',
      appliesStatus: 'bleeding',
      targetMode: 'cleave',
    }),
  },
  {
    title: 'Stab / Pierce = Spear + 2× / 3× Hit',
    rule: 'ATK · Colored Arrowheads',
    detail: 'Spear icon tied to Piercing 2×/3× Multi-Hit. Staggered front arrow points show each hit’s damage color.',
    sample: refSkill({
      id: 'ref_stab_tri',
      name: 'Cross-Cut Spear Volley',
      element: 'physical',
      secondaryElement: 'blood',
      appliesStatus: 'venom',
      targetMode: 'multi_hit',
      hitCount: 3,
      archetype: 'rogue',
    }),
  },
  {
    title: 'Chain = Ricochet Arc & Nodes',
    rule: 'Bounce Across Foes',
    detail: 'Dedicated bouncing link icon in badges & emblems showing primary strike + chains across up to 3 targets.',
    sample: refSkill({
      id: 'ref_chain_arc',
      name: 'Fulmination Chain Arc',
      element: 'storm',
      secondaryElement: 'wind',
      skillKind: 'spell',
      targetMode: 'chain',
      chainTargets: 3,
      archetype: 'mage',
    }),
  },
];

export function SkillIconographyKeyPanel() {
  return (
    <div className="space-y-4 pt-2.5 border-t border-white/10 min-w-0">
      {/* Core Rules Summary Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-[11px] leading-snug">
        <div className="rounded-lg bg-[#0B0F17] border border-white/10 px-3 py-2 space-y-0.5">
          <p className="font-mono font-bold uppercase tracking-wider text-[#FDE68A] text-[10px]">
            Strict Spell vs. Skill Scaling Rule
          </p>
          <p className="text-[#CBD5E1]">
            <strong className="text-[#7DD3FC]">Spells</strong> never scale with ATK (MAG only) and{' '}
            <strong className="text-[#FDE68A]">Skills</strong> never scale with MAG (ATK only)—unless an
            Ascension or equipped item explicitly overrides the rule.
          </p>
        </div>
        <div className="rounded-lg bg-[#0B0F17] border border-rose-400/25 px-3 py-2 space-y-0.5">
          <p className="font-mono font-bold uppercase tracking-wider text-rose-300 text-[10px]">
            Post-Tier 2 Recovery Rule (Tier 3+)
          </p>
          <p className="text-[#CBD5E1]">
            After <strong className="text-[#F6E2B3]">Tier 2</strong>, HP, Resources, and Ward{' '}
            <strong className="text-rose-200">no longer auto-regenerate</strong> after fights or between
            Gauntlet / Dungeon waves—carry potions, heals, and sustain skills.
          </p>
        </div>
      </div>

      {/* Physical Weapons & Attack-Type Icons */}
      <div className="space-y-2">
        <p className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#F6E2B3]">
          Weapons, Cleave, Crush AoE, 2×/3× Multi-Hit Arrowheads &amp; Chain Icons
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {WEAPON_ATTACK_LEGEND.map((item) => (
            <div
              key={item.title}
              className="rounded-lg bg-[#0B0F17] border border-white/10 p-2.5 flex items-start gap-3 min-w-0"
            >
              <SkillTypeGlyph skill={item.sample} size="lg" />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-xs font-bold text-[#F3F4F6]">{item.title}</span>
                  <SkillAttackTypeBadge
                    skill={item.sample}
                    displayMode="label"
                    className="px-1.5 py-0.5 text-[9px] font-bold"
                    symbolClassName="w-3.5 h-2.5"
                  />
                </div>
                <p className="text-[11px] text-[#9AA4B2] leading-snug">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Dedicated 2x vs 3x Arrowhead Color Callout + Chain Symbol */}
        <div className="rounded-lg bg-[#0B0F17] border border-white/10 px-3 py-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-[#CBD5E1]">
          <span className="inline-flex items-center gap-1.5">
            <MultiHitArrowsSymbol
              skill={refSkill({
                id: 'ref_2x_demo',
                name: 'Twin Piercer',
                element: 'physical',
                secondaryElement: 'fire',
                targetMode: 'multi_hit',
                hitCount: 2,
              })}
              className="w-4 h-3"
            />
            <span>
              <strong className="text-sky-200">2× Hit Points:</strong> Each arrowhead shows Hit 1 &amp; Hit 2 colors (Physical + Fire).
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MultiHitArrowsSymbol
              skill={refSkill({
                id: 'ref_3x_demo',
                name: 'Tri-Element Spear',
                element: 'physical',
                secondaryElement: 'blood',
                appliesStatus: 'venom',
                targetMode: 'multi_hit',
                hitCount: 3,
              })}
              className="w-4 h-3"
            />
            <span>
              <strong className="text-sky-200">3× Hit Points:</strong> 3 arrowheads tinted per strike (Physical + Blood + Poison).
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ChainBounceSymbol
              skill={refSkill({
                id: 'ref_chain_demo',
                name: 'Arcane Chain',
                element: 'storm',
                skillKind: 'spell',
                targetMode: 'chain',
                chainTargets: 3,
              })}
              className="w-4 h-3"
            />
            <span>
              <strong className="text-violet-200">Chain:</strong> Dedicated ricochet arc across multiple targets.
            </span>
          </span>
        </div>
      </div>

      {/* 11 Damage-Type Emblem Colors + Dual Split */}
      <div className="space-y-2">
        <p className="text-[10.5px] font-mono font-bold uppercase tracking-wider text-[#7DD3FC]">
          Damage-Type Icon Color Key (All 11 Disciplines + Multi-Type Split)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
          {COLOR_LEGEND.map((entry) => (
            <div
              key={entry.label}
              className="rounded-lg bg-[#0B0F17] border border-white/10 px-2.5 py-2 flex items-center gap-2.5 min-w-0"
            >
              <SkillTypeGlyph skill={entry.sample} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-black/60 shrink-0"
                    style={
                      entry.secondaryHex
                        ? {
                            background: `linear-gradient(135deg, ${entry.swatchHex} 50%, ${entry.secondaryHex} 50%)`,
                          }
                        : { backgroundColor: entry.swatchHex }
                    }
                  />
                  <span className="text-xs font-semibold text-[#F3F4F6] truncate">{entry.label}</span>
                </div>
                <p className="text-[10px] font-mono text-[#94A3B8] truncate">{entry.colorName}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
