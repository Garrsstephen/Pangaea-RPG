import React from 'react';
import { MONK_STANCES } from '../data/classData';
import type { MonkMasteryBranchId, MonkStanceId } from '../types/game';

export function VectorStanceCrest({
  stanceId,
  size = 16,
  dimmed = false,
}: {
  stanceId: MonkStanceId;
  size?: number;
  dimmed?: boolean;
}) {
  const cls = `shrink-0 ${dimmed ? 'opacity-65 saturate-75' : ''}`;
  if (stanceId === 'tiger') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={cls} aria-hidden="true">
        <path
          d="M4 9 L5 4 L9 6.5 L15 6.5 L19 4 L20 9 L21 14 L17 19 L12 21 L7 19 L3 14 Z"
          fill="#EA580C"
          stroke="#180A04"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M6 10 L9 12 M18 10 L15 12 M12 7 V11" stroke="#7C2D12" strokeWidth="1.6" strokeLinecap="round" />
        <polygon points="8,12 10.5,13 9,14.5" fill="#FDE047" />
        <polygon points="16,12 13.5,13 15,14.5" fill="#FDE047" />
        <path d="M9.5 16.5 L12 18 L14.5 16.5" fill="none" stroke="#FFF7ED" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (stanceId === 'crane') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" className={cls} aria-hidden="true">
        <path
          d="M3 14 C6 8, 12 7, 16 10 L21 7 L17 13 C18 17, 13 20, 8 19 C5 18, 4 16, 3 14 Z"
          fill="#E0F2FE"
          stroke="#082F49"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path d="M5 13 C8 11, 11 12, 13 14" fill="none" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="15.5" cy="9.5" r="1.4" fill="#F43F5E" />
        <polygon points="18.5,8.5 22,7 19,10.5" fill="#FDE047" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={cls} aria-hidden="true">
      <polygon
        points="12,3 19,7 20,15 15,20 9,20 4,15 5,7"
        fill="#10B981"
        stroke="#052E23"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <polygon points="12,6.5 16,9.5 15,15 9,15 8,9.5" fill="#065F46" stroke="#6EE7B7" strokeWidth="1.2" />
      <circle cx="12" cy="11.5" r="2" fill="#FEF08A" />
    </svg>
  );
}

function VectorFlowGem({
  state,
  size = 13,
}: {
  state: 'empty' | 'charged' | 'primed';
  size?: number;
}) {
  const fillOuter =
    state === 'empty' ? '#1E293B' : state === 'primed' ? '#FACC15' : '#D97706';
  const fillInner =
    state === 'empty' ? '#334155' : state === 'primed' ? '#FEF9C3' : '#FDE047';
  const strokeCol = state === 'empty' ? '#090D16' : '#78350F';
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" className="shrink-0" aria-hidden="true">
      <polygon
        points="10,2 17,10 10,18 3,10"
        fill={fillOuter}
        stroke={strokeCol}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <polygon points="10,4.8 14,10 10,15.2 6,10" fill={fillInner} />
    </svg>
  );
}

export interface MonkStanceIndicatorProps {
  activeStance: MonkStanceId;
  activeStances?: MonkStanceId[];
  multiStanceEnabled?: boolean;
  hyperBurstCooldown?: number;
  hyperBurstPrimed?: boolean;
  hyperBurstBonusPct?: number;
  flow: number;
  unbrokenFlowPrimed: boolean;
  masteryBranch?: MonkMasteryBranchId;
  isBusy: boolean;
  isStunned: boolean;
  reduceAnimations?: boolean;
  onShiftStance: (stance: MonkStanceId) => void;
}

const STANCE_ORDER: readonly MonkStanceId[] = ['tiger', 'crane', 'turtle'];

export const MonkStanceIndicator: React.FC<MonkStanceIndicatorProps> = ({
  activeStance,
  activeStances,
  multiStanceEnabled = false,
  hyperBurstCooldown = 0,
  hyperBurstPrimed = false,
  hyperBurstBonusPct = 45,
  flow,
  unbrokenFlowPrimed,
  isBusy,
  isStunned,
  reduceAnimations = false,
  onShiftStance,
}) => {
  const activeDef = MONK_STANCES[activeStance];
  const clampedFlow = Math.max(0, Math.min(3, Math.floor(flow)));
  const activeCount = multiStanceEnabled ? (activeStances?.length ?? 1) : 1;
  const activeNamesLabel =
    multiStanceEnabled && activeStances && activeStances.length > 0
      ? activeStances.map((s) => MONK_STANCES[s].shortName).join(' · ')
      : activeDef.shortName;

  return (
    <section
      aria-label="Monk Stance and Flow Indicator"
      className="rpg-frame-stone rounded-[6px] px-2 py-1 flex items-center justify-between gap-2 min-w-0 flex-wrap"
    >
      {/* Left: Compact Single-Row Stance Switcher */}
      <div className="flex items-center gap-1 min-w-0 flex-wrap">
        {STANCE_ORDER.map((sId) => {
          const st = MONK_STANCES[sId];
          const isPrimary = activeStance === sId;
          const isActive = multiStanceEnabled && activeStances ? activeStances.includes(sId) : isPrimary;
          return (
            <button
              key={sId}
              type="button"
              aria-pressed={isActive}
              disabled={isBusy || isStunned || isPrimary}
              onClick={() => onShiftStance(sId)}
              title={`${st.name}: ${st.summary}${isActive ? (multiStanceEnabled && !isPrimary ? ' (Active @ 60% Multi-Stance · Shift for +Flow)' : ' (Active)') : ' (+1 Flow · Ends Turn)'}`}
              style={{
                borderColor: '#090708',
                outline: `1px solid ${isActive ? st.accentHex : 'rgba(108,95,99,0.65)'}`,
                outlineOffset: '-2px',
                backgroundColor: isActive ? `${st.accentHex}2A` : '#1E191B',
              }}
              className={`h-7 px-2 rounded-[4px] border font-mono text-[10.5px] font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-default ${
                isActive ? 'text-white shadow-inner' : 'text-[#CBD5E1] hover:text-white disabled:opacity-45'
              }`}
            >
              <VectorStanceCrest stanceId={sId} size={15} dimmed={!isActive} />
              <span style={{ color: isActive ? '#FFFFFF' : st.accentHex }}>{st.shortName}</span>
            </button>
          );
        })}
        {multiStanceEnabled && (
          <span
            title={`Eight-Limb Multi-Stance (${activeNamesLabel}): all ${activeCount} active stances operate simultaneously at 60% effectiveness.`}
            className="hidden sm:inline text-[9.5px] font-mono font-bold text-amber-300 uppercase tracking-wider ml-1 whitespace-nowrap"
          >
            {activeCount}/3 @ 60%
          </span>
        )}
        {multiStanceEnabled && (
          <span
            title={
              hyperBurstPrimed
                ? `Hyper-Burst Primed: next strike deals +${hyperBurstBonusPct}% damage and leaves Hero Exposed (1T).`
                : hyperBurstCooldown > 0
                  ? `Hyper-Burst Meditate on cooldown (${hyperBurstCooldown} turns remaining).`
                  : 'Hyper-Burst Meditate Ready: 1T 40% HP/Ward + 60% Chi + 3 Flow + next-hit Hyper-Burst (2T CD).'
            }
            className={`text-[9.5px] font-mono font-extrabold uppercase tracking-wide ml-1 whitespace-nowrap ${
              hyperBurstPrimed
                ? 'text-[#FEF08A]'
                : hyperBurstCooldown > 0
                  ? 'text-slate-400'
                  : 'text-emerald-300'
            }`}
          >
            · {hyperBurstPrimed ? `Burst +${hyperBurstBonusPct}%` : hyperBurstCooldown > 0 ? `Meditate CD ${hyperBurstCooldown}T` : 'Hyper-Meditate Ready'}
          </span>
        )}
      </div>

      {/* Right: Compact Inline Flow Gems & State */}
      <div className="flex items-center gap-1.5 shrink-0">
        {unbrokenFlowPrimed && (
          <span
            title="Unbroken Flow Primed: Next attack deals +50% damage and refunds +20 Chi Mana."
            className={`text-[10px] font-mono font-extrabold text-[#FEF08A] whitespace-nowrap ${
              reduceAnimations ? '' : 'animate-pulse'
            }`}
          >
            +50%
          </span>
        )}
        <span
          className="text-[10px] font-mono font-bold uppercase tabular-nums whitespace-nowrap"
          style={{ color: unbrokenFlowPrimed ? '#FEF08A' : activeDef.accentHex }}
        >
          Flow {clampedFlow}/3
        </span>
        <div
          className="flex items-center gap-1 shrink-0"
          role="img"
          aria-label={`Flow stack ${clampedFlow} of 3${unbrokenFlowPrimed ? ', Unbroken Flow primed' : ''}`}
        >
          {[1, 2, 3].map((slot) => {
            const filled = slot <= clampedFlow;
            const gemState = !filled ? 'empty' : unbrokenFlowPrimed ? 'primed' : 'charged';
            return <VectorFlowGem key={slot} state={gemState} size={13} />;
          })}
        </div>
      </div>
    </section>
  );
};
