import type { CSSProperties } from 'react';
import type { StatusEffectId } from '../data/classData';

export type UnifiedStatusSymbolId =
  | StatusEffectId
  | 'guard_stance'
  | 'shadow_evade'
  | 'summon_companion';

export function UnifiedStatusSymbol({
  statusId,
  className = 'w-4 h-4 shrink-0',
  colorHex,
}: {
  statusId?: UnifiedStatusSymbolId;
  className?: string;
  colorHex?: string;
}) {
  switch (statusId) {
    case 'burning':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path
            d="M12.5 2C12.5 2 18 7.2 18 13.2C18 17.5 15.2 21 12 21C8.8 21 6 17.5 6 13.2C6 9.8 8.2 7.2 8.2 7.2C8.2 7.2 8.6 9.5 9.8 10.2C9.5 6.8 12.5 2 12.5 2Z"
            fill="#EA580C"
            stroke="#1A0B04"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M12 10.5C14 12.4 15 14.5 15 16.4C15 18.4 13.7 20 12 20C10.3 20 9 18.4 9 16.4C9 14.5 10.3 12.4 12 10.5Z"
            fill="#FDE047"
          />
        </svg>
      );
    case 'bleeding':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path
            d="M12 2.5C12 2.5 18.5 10.2 18.5 14.8C18.5 18.5 15.6 21.5 12 21.5C8.4 21.5 5.5 18.5 5.5 14.8C5.5 10.2 12 2.5 12 2.5Z"
            fill="#DC2626"
            stroke="#1F080A"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M9.2 13.5C9.2 11.4 10.6 9.5 10.6 9.5C10.6 9.5 10.2 12.6 10.8 14.5C11.2 15.8 10 16.4 9.2 15.2Z" fill="#FECACA" />
        </svg>
      );
    case 'maimed':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M4 5L19 20M19 5L4 20" stroke="#1A0909" strokeWidth="4.2" strokeLinecap="round" />
          <path d="M4.5 5.5L18.5 19.5M18.5 5.5L4.5 19.5" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="11.5" cy="12.5" r="2.2" fill="#FDE047" />
        </svg>
      );
    case 'venom':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path
            d="M9 3H15V6.5L18.8 13.5C19.8 15.4 19.3 20.5 16 20.5H8C4.7 20.5 4.2 15.4 5.2 13.5L9 6.5V3Z"
            fill="#065F46"
            stroke="#041912"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M6.4 14.5H17.6C18 16.8 17.3 19.2 15.4 19.2H8.6C6.7 19.2 6 16.8 6.4 14.5Z" fill="#34D399" />
          <circle cx="10" cy="17" r="1" fill="#A7F3D0" />
          <circle cx="14" cy="16" r="1.2" fill="#A7F3D0" />
        </svg>
      );
    case 'stunned':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <polygon
            points="13.5,2 6,13.5 11.5,13.5 9.5,22 18,10.5 12.5,10.5"
            fill="#FACC15"
            stroke="#241504"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'slowed':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M6 3H18V5.5L13.5 11.5V12.5L18 18.5V21H6V18.5L10.5 12.5V11.5L6 5.5V3Z" fill="#1E293B" stroke="#0B1120" strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="8,5 16,5 12,10" fill="#38BDF8" />
          <polygon points="8,19 16,19 12,14" fill="#0284C7" />
        </svg>
      );
    case 'drenched':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M7 10A4 4 0 0 1 14.7 8.4A3.5 3.5 0 1 1 17 14H7A3.5 3.5 0 0 1 7 10Z" fill="#38BDF8" stroke="#082F49" strokeWidth="1.3" />
          <path d="M8 17.5L7 20.5M12 17.5L11 20.5M16 17.5L15 20.5" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'oiled':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path
            d="M12 2.5C12 2.5 18 10 18 14.5C18 18 15.3 21 12 21C8.7 21 6 18 6 14.5C6 10 12 2.5 12 2.5Z"
            fill={colorHex ?? '#B45309'}
            stroke="#1C0F04"
            strokeWidth="1.5"
          />
          <circle cx="10.2" cy="14" r="1.8" fill="#FEF08A" opacity="0.85" />
        </svg>
      );
    case 'cursed':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path
            d="M12 3C7.6 3 4.5 6.4 4.5 10.6C4.5 13 5.7 15.1 7.5 16.4V19.8H16.5V16.4C18.3 15.1 19.5 13 19.5 10.6C19.5 6.4 16.4 3 12 3Z"
            fill={colorHex ?? '#7E22CE'}
            stroke="#140826"
            strokeWidth="1.5"
          />
          <circle cx="9.2" cy="11" r="1.7" fill="#0B0E14" />
          <circle cx="14.8" cy="11" r="1.7" fill="#0B0E14" />
          <circle cx="9.2" cy="11" r="0.7" fill="#FDE047" />
          <circle cx="14.8" cy="11" r="0.7" fill="#FDE047" />
        </svg>
      );
    case 'blind':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M2.5 12C5.2 7.5 8.5 5.8 12 5.8C15.5 5.8 18.8 7.5 21.5 12C18.8 16.5 15.5 18.2 12 18.2C8.5 18.2 5.2 16.5 2.5 12Z" fill="#334155" stroke="#0F172A" strokeWidth="1.4" />
          <circle cx="12" cy="12" r="3.2" fill="#94A3B8" />
          <line x1="4" y1="20" x2="20" y2="4" stroke="#E2E8F0" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'armor_break':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M5 4H19V11.5C19 16.2 12 20.5 12 20.5C12 20.5 5 16.2 5 11.5V4Z" fill="#FB7185" stroke="#280912" strokeWidth="1.5" strokeLinejoin="round" />
          <polyline points="12,4.5 10.5,10 13.5,12.5 11,18.5" fill="none" stroke="#140409" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'shielded':
    case 'guard_stance':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M5 4H19V11.5C19 16.2 12 20.5 12 20.5C12 20.5 5 16.2 5 11.5V4Z" fill="#0284C7" stroke="#D4A24C" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 6.5V16.5M8 10.5H16" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'shadow_evade':
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <path d="M3 8.5H15A2.5 2.5 0 1 0 12.5 6" fill="none" stroke="#6EE7B7" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M2 12.5H19A2.5 2.5 0 1 1 16.5 15" fill="none" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M5 16.5H13.5" fill="none" stroke="#6EE7B7" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'summon_companion':
    default:
      return (
        <svg viewBox="0 0 24 24" className={`${className} shrink-0`} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="none" stroke={colorHex ?? '#14B8A6'} strokeWidth="1.6" strokeDasharray="3 2" />
          <polygon points="12,5 14.2,9.8 19,12 14.2,14.2 12,19 9.8,14.2 5,12 9.8,9.8" fill={colorHex ?? '#2DD4BF'} />
          <circle cx="12" cy="12" r="2.2" fill="#FEF08A" />
        </svg>
      );
  }
}

export function UnifiedModifierSymbol({
  direction,
  className = 'w-4 h-4 shrink-0',
  style,
}: {
  direction: 'up' | 'down';
  className?: string;
  style?: CSSProperties;
}) {
  if (direction === 'up') {
    return (
      <svg viewBox="0 0 24 24" className={`${className} shrink-0`} style={style} aria-hidden="true">
        <polygon
          points="12,3 20,12 15,12 15,21 9,21 9,12 4,12"
          fill="#34D399"
          stroke="#062E20"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0`} style={style} aria-hidden="true">
      <polygon
        points="12,21 20,12 15,12 15,3 9,3 9,12 4,12"
        fill="#FB7185"
        stroke="#2E0912"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
