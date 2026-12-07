import { useMemo, useState } from 'react';
import { ElementType, StatusEffectId } from '../data/classData';
import {
  ELEMENTAL_MYTHOS_SYNERGIES,
  ENEMY_BESTIARY,
  STATUS_EFFECT_CATALOG,
  checkSynergyReaction,
  computeStatusElementDamageModifier,
  predictTurnTimeline,
} from '../data/combatData';
import { SpriteKey } from '../utils/pixelSprites';
import { PixelSprite } from './PixelSprite';
import {
  PixelLightningBoltIcon,
  PixelShieldGuardIcon,
  PixelSoulFlameIcon,
  PixelSwordSlashIcon,
  PixelTimerClockIcon,
} from './PixelUiIcons';

import { BIOMES } from '../data/worldData';

interface CombatSpecViewProps {
  onChallengeBoss?: (bossId: string) => void;
}

export function CombatSpecView({ onChallengeBoss }: CombatSpecViewProps) {
  const [simHeroSpd, setSimHeroSpd] = useState(28);
  const [simEnemySpd, setSimEnemySpd] = useState(24);
  const [testStatus, setTestStatus] = useState<StatusEffectId>('drenched');
  const [testElement, setTestElement] = useState<ElementType>('storm');

  const timeline = useMemo(
    () => predictTurnTimeline(simHeroSpd, simEnemySpd, 'Hero', 'Apep', 8),
    [simHeroSpd, simEnemySpd]
  );

  const matchedSynergy = useMemo(
    () => checkSynergyReaction([testStatus], testElement),
    [testStatus, testElement]
  );

  const passiveModifier = useMemo(
    () => computeStatusElementDamageModifier([testStatus], testElement),
    [testStatus, testElement]
  );

  const bosses = useMemo(
    () =>
      Object.values(ENEMY_BESTIARY)
        .filter((e) => e.isBoss)
        .sort((a, b) => a.tier - b.tier || a.level - b.level),
    []
  );

  return (
    <div className="space-y-8">
      <div className="border-b border-white/10 pb-5">
        <p className="text-xs text-[#D4A24C] font-medium mb-1">
          Tactical Combat Engine Specification & Interactive Simulators
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold text-[#F3F4F6] text-balance">
          Encounter Initiation, Turn Initiative, Mythos Synergies & Multi-Phase Bosses
        </h2>
      </div>

      {/* 1. Encounter Initiation & Action Economy */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-3">
          <h3 className="text-base font-bold text-[#F3F4F6] flex items-center gap-2">
            <PixelSwordSlashIcon className="w-4 h-4" /> 1. Overworld Encounter Initiation
          </h3>
          <p className="text-sm text-[#A3ACB9] leading-relaxed">
            Every roaming creature renders directly on the 32x32 pixel overworld grid. Collision between the Hero tile
            and a hostile sprite—or clicking an adjacent sprite within interaction range—freezes overworld movement,
            snapshots the Hero’s active stance/artifacts, and opens the Turn-Based Arena.
          </p>
          <ul className="space-y-1.5 text-xs font-mono text-[#C8D0DC] pt-2 border-t border-white/10">
            <li>• Collision Check: Hero(x,y) === Entity(x,y) OR ManhattanDist &lt;= 1 Click</li>
            <li>• Tier Suppression: Monsters &gt;= 2 Tiers below Hero avoid aggro</li>
            <li>• World Boss Beacons: Persist across Fog-of-War once biome is entered</li>
          </ul>
        </div>

        <div className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-3">
          <h3 className="text-base font-bold text-[#F3F4F6] flex items-center gap-2">
            <PixelShieldGuardIcon className="w-4 h-4" /> 2. Turn Economy & Resource Loop
          </h3>
          <p className="text-sm text-[#A3ACB9] leading-relaxed">
            Each turn grants 1 Primary Action: <strong className="text-[#F3F4F6]">Basic Strike</strong> (builds Stance
            Poise, Mana, Shadow Charges, or Spirit Bond), <strong className="text-[#F3F4F6]">Class / Shop Skill</strong>{' '}
            (spends resource to summon up to <strong className="text-teal-300">3 active Companions</strong>, apply
            statuses, or detonate synergies), <strong className="text-[#F3F4F6]">Defend</strong> (-45% damage +
            Poise/Spirit gain), <strong className="text-[#F3F4F6]">Item</strong>, or{' '}
            <strong className="text-[#F3F4F6]">Flee</strong>. Active companions unleash autonomous volleys after your
            turn and intercept incoming enemy blows.
          </p>
          <p className="text-xs font-mono text-[#9AA4B2] pt-2 border-t border-white/10">
            Action Interval Formula: TurnOffset = 1000 / max(8, EffectiveSpeed) · Companion Cap: 3 Active Summons
          </p>
        </div>
      </div>

      {/* Interactive Initiative / Turn Queue Simulator */}
      <div className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h3 className="text-base font-bold text-[#F3F4F6] flex items-center gap-2">
            <PixelTimerClockIcon className="w-4 h-4" /> Live Initiative & Turn-Order Queue Simulator
          </h3>
          <span className="text-xs font-mono tabular-nums text-[#9AA4B2]">
            Hero SPD {simHeroSpd} vs. Boss SPD {simEnemySpd}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <label className="space-y-1.5 text-xs">
            <div className="flex justify-between font-mono tabular-nums">
              <span className="text-[#C8D0DC]">Hero Speed Stat</span>
              <span className="text-[#D4A24C]">{simHeroSpd}</span>
            </div>
            <input
              type="range"
              min={10}
              max={60}
              value={simHeroSpd}
              onChange={(e) => setSimHeroSpd(Number(e.target.value))}
              className="w-full accent-[#D4A24C]"
            />
          </label>
          <label className="space-y-1.5 text-xs">
            <div className="flex justify-between font-mono tabular-nums">
              <span className="text-[#C8D0DC]">Boss Speed Stat</span>
              <span className="text-[#EF4444]">{simEnemySpd}</span>
            </div>
            <input
              type="range"
              min={10}
              max={60}
              value={simEnemySpd}
              onChange={(e) => setSimEnemySpd(Number(e.target.value))}
              className="w-full accent-[#EF4444]"
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {timeline.map((t, i) => (
            <div
              key={i}
              className={`px-3 py-2 rounded-lg border text-xs font-mono tabular-nums ${
                t.actor === 'hero'
                  ? 'bg-[#D4A24C]/15 border-[#D4A24C]/40 text-[#F6E2B3]'
                  : 'bg-[#DC2626]/15 border-[#DC2626]/40 text-[#FCA5A5]'
              }`}
            >
              #{i + 1} {t.name} (t={t.turnOffset})
            </div>
          ))}
        </div>
      </div>

      {/* 3. Elemental & Mythos Synergy Matrix */}
      <div className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-base font-bold text-[#F3F4F6] flex items-center gap-2">
              <PixelSoulFlameIcon className="w-4 h-4" /> 3. Elemental & Mythos Synergy Matrix
            </h3>
            <p className="text-xs text-[#9AA4B2] mt-1">
              Combine active afflictions with elemental skills to trigger passive conductivity/dampening rules and explosive Mythos detonations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={testStatus}
              onChange={(e) => setTestStatus(e.target.value as StatusEffectId)}
              aria-label="Test Status Effect"
              className="bg-[#0D1017] border border-white/15 rounded-lg px-3 py-1.5 text-[#F3F4F6]"
            >
              <option value="drenched">Status: Drenched (Water)</option>
              <option value="oiled">Status: Oiled</option>
              <option value="cursed">Status: Cursed (Hex)</option>
              <option value="suspended">Status: Suspend (Astral)</option>
              <option value="bleeding">Status: Bleed (Stab)</option>
              <option value="maimed">Status: Maimed (Slash)</option>
              <option value="venom">Status: Venom (Poison)</option>
              <option value="burning">Status: Burn (Fire)</option>
              <option value="slowed">Status: Slowed</option>
              <option value="stunned">Status: Stun (Crush)</option>
            </select>
            <span className="text-[#9AA4B2]">+</span>
            <select
              value={testElement}
              onChange={(e) => setTestElement(e.target.value as ElementType)}
              aria-label="Test Trigger Element"
              className="bg-[#0D1017] border border-white/15 rounded-lg px-3 py-1.5 text-[#F3F4F6]"
            >
              <option value="storm">Element: Storm (Lightning)</option>
              <option value="wind">Element: Wind</option>
              <option value="fire">Element: Fire</option>
              <option value="water">Element: Water</option>
              <option value="earth">Element: Earth (Physical Scaling)</option>
              <option value="physical">Element: Physical</option>
              <option value="blood">Element: Blood Magic</option>
              <option value="curse">Element: Hex (Curse)</option>
              <option value="astral">Element: Astral</option>
            </select>
          </div>
        </div>

        <div className="bg-[#0D1017] border border-white/10 rounded-lg p-4 space-y-2">
          {matchedSynergy ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-[#F6E2B3]">
                  Reaction Result: {matchedSynergy.name} ({matchedSynergy.bonusMultiplier}x Multiplier)
                </p>
                <p className="text-xs text-[#C8D0DC] mt-0.5">{matchedSynergy.secondaryEffect}</p>
              </div>
              <span className="text-xs text-[#9AA4B2]">{matchedSynergy.loreNote}</span>
            </div>
          ) : (
            <p className="text-xs text-[#9AA4B2]">
              No Mythos detonation for {testStatus.toUpperCase()} + {testElement.toUpperCase()}.{' '}
              {passiveModifier.multiplier === 1
                ? 'Try Drenched + Storm, Oiled + Fire, Burning + Water, Stunned + Physical, or Venom + Fire.'
                : 'Passive elemental modifier still applies below.'}
            </p>
          )}
          <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[#9AA4B2]">
              Passive Status Modifier: {Math.round(passiveModifier.multiplier * 100)}% Hit Damage
              {passiveModifier.notes.length > 0 ? ` (${passiveModifier.notes.join(' · ')})` : ' (Neutral)'}
            </span>
            <span className="text-[#7DD3FC]">{STATUS_EFFECT_CATALOG[testStatus].shortRule}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {ELEMENTAL_MYTHOS_SYNERGIES.map((syn) => (
            <div key={syn.id} className="bg-[#0D1017] border border-white/10 rounded-lg p-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-semibold text-[#F3F4F6]">{syn.name}</span>
                <span style={{ color: syn.accentHex }}>{syn.bonusMultiplier}x</span>
              </div>
              <p className="text-xs font-mono text-[#D4A24C]">
                {syn.requiredStatus.toUpperCase()} + {syn.triggerElement.toUpperCase()}
              </p>
              <p className="text-xs text-[#A3ACB9]">{syn.secondaryEffect}</p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Multi-Phase World Boss Encounters */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-[#F3F4F6] flex items-center gap-2">
          <PixelLightningBoltIcon className="w-4 h-4" /> 4. Multi-Phase World Boss Encounters
        </h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {bosses.map((boss) => (
            <div key={boss.id} className="bg-[#141822] border border-white/10 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="bg-[#0D1017] border border-white/10 rounded-lg p-2.5">
                    <PixelSprite sprite={boss.id as SpriteKey} size={56} />
                  </div>
                  <div>
                    <p className="text-xs font-mono text-[#9AA4B2]">
                      Tier {boss.tier} World Boss · {BIOMES[boss.biome].countryLabel} · {boss.hp} HP · Weak: {boss.weakness.toUpperCase()}
                    </p>
                    <h4 className="text-lg font-bold text-[#F3F4F6]">{boss.name}</h4>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onChallengeBoss?.(boss.id)}
                  className="px-3.5 py-2 rounded-lg bg-[#D4A24C] hover:bg-[#E0B15E] text-[#0D1017] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Fight Boss
                </button>
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10">
                {boss.bossPhases?.map((phase) => (
                  <div key={phase.phase} className="bg-[#0D1017] border border-white/5 rounded-lg p-3 space-y-1">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="font-semibold text-[#DDD6FE]">{phase.title}</span>
                      <span className="text-[#9AA4B2]">&le; {phase.hpThresholdPct}% HP</span>
                    </div>
                    <p className="text-xs text-[#A3ACB9]">{phase.mechanic}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
