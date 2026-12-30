import { useEffect, useState, type CSSProperties } from 'react';
import type { StatusEffectId } from '../data/classData';
import {
  getStatusIconDataUrl,
  isSheetBackedStatusId,
  subscribeElementalVfxAtlas,
} from '../utils/sprites/elementalVfxAtlas';
import {
  PixelPhysicalSubtypeIcon,
  type PhysicalSubtypeIconId,
} from './PixelUiIcons';

export type PhysicalSubtypeId = PhysicalSubtypeIconId;

export interface PhysicalSubtypeMeta {
  id: PhysicalSubtypeId;
  label: string;
  accentHex: string;
  scalingTag: 'ATK' | 'DEF';
  linkedStatus: string;
  description: string;
}

export const PHYSICAL_SUBTYPE_META: PhysicalSubtypeMeta[] = [
  {
    id: 'stab',
    label: 'Stab / Pierce (Spear)',
    accentHex: '#FDE68A',
    scalingTag: 'ATK',
    linkedStatus: 'Bleeding · 2×/3× Multi-Hit',
    description: 'Piercing spears, daggers, and arrows (Yellow Sorbet) tied to 2×/3× Multi-Hit colored arrowheads.',
  },
  {
    id: 'crush',
    label: 'Crush (Hammer)',
    accentHex: '#FDE68A',
    scalingTag: 'ATK',
    linkedStatus: 'Stun · AoE Pummel & Shockwave',
    description: 'Heavy warhammers and maces (Yellow Sorbet) with downward pummel and shockwave AoE rings.',
  },
  {
    id: 'slash',
    label: 'Slash (Scimitar)',
    accentHex: '#FDE68A',
    scalingTag: 'ATK',
    linkedStatus: 'Maimed · Exclusive Cleave',
    description: 'Curved scimitar blades (Yellow Sorbet) with sweeping swipe arcs—exclusively owns Cleave skills.',
  },
  {
    id: 'poison',
    label: 'Poison (Lime Green)',
    accentHex: '#84CC16',
    scalingTag: 'ATK',
    linkedStatus: 'Venom DoT',
    description: 'Venomous fangs and toxic weapon arts (Lime Green #84CC16) scaling with ATK and stacking Venom DoTs.',
  },
  {
    id: 'guard',
    label: 'Guard',
    accentHex: '#D4A24C',
    scalingTag: 'DEF',
    linkedStatus: 'Shielded',
    description: 'Shielded martial postures and ironwall braces reinforced by Defense (DEF).',
  },
];

export function PhysicalSubtypeSymbol({
  subtype,
  className = 'w-4 h-4 shrink-0',
}: {
  subtype: PhysicalSubtypeId;
  className?: string;
}) {
  return <PixelPhysicalSubtypeIcon subtype={subtype} className={className} />;
}

export type UnifiedStatusSymbolId =
  | StatusEffectId
  | 'guard_stance'
  | 'shadow_evade'
  | 'summon_companion'
  | 'shock'
  | 'regen'
  | 'ward_barrier'
  | 'buff_rune'
  | 'debuff_sigil';

const INK = '#090D16';
const PIXEL_STYLE: CSSProperties = { imageRendering: 'pixelated' };

export function UnifiedStatusSymbol({
  statusId,
  className = 'w-4 h-4 shrink-0',
  colorHex,
}: {
  statusId?: UnifiedStatusSymbolId;
  className?: string;
  colorHex?: string;
}) {
  const isSheetBacked = Boolean(statusId && isSheetBackedStatusId(statusId));
  const [, setAtlasRev] = useState(0);

  useEffect(() => {
    if (!isSheetBacked || !statusId) return;
    if (getStatusIconDataUrl(statusId)) return;
    return subscribeElementalVfxAtlas(() => {
      setAtlasRev((r) => r + 1);
    });
  }, [isSheetBacked, statusId]);

  if (isSheetBacked && statusId) {
    const iconUrl = getStatusIconDataUrl(statusId);
    if (iconUrl) {
      return (
        <img
          src={iconUrl}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={PIXEL_STYLE}
          className={`${className} pixelated shrink-0 object-contain select-none motion-safe:animate-pulse`}
        />
      );
    }
  }

  switch (statusId) {
    case 'burning':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path
            d="M12.5 2C12.5 2 18.2 7.2 18.2 13.4C18.2 17.8 15.4 21.2 12 21.2C8.6 21.2 5.8 17.8 5.8 13.4C5.8 9.8 8.2 7.2 8.2 7.2C8.2 7.2 8.7 9.6 9.9 10.3C9.6 6.8 12.5 2 12.5 2Z"
            fill="#F97316"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M12 10.2C14.1 12.3 15.1 14.4 15.1 16.4C15.1 18.4 13.7 20 12 20C10.3 20 8.9 18.4 8.9 16.4C8.9 14.4 10.2 12.3 12 10.2Z"
            fill="#FDBA74"
          />
          <rect x="11" y="14.5" width="2" height="3" fill="#FFFBEB" />
          <rect x="17" y="4" width="2" height="2" fill="#F97316" />
          <rect x="5" y="6" width="1.8" height="1.8" fill="#FDBA74" />
        </svg>
      );
    case 'bleeding':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path
            d="M12 2.4C12 2.4 18.6 10.1 18.6 14.9C18.6 18.6 15.7 21.6 12 21.6C8.3 21.6 5.4 18.6 5.4 14.9C5.4 10.1 12 2.4 12 2.4Z"
            fill="#EF4444"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M9.1 13.5C9.1 11.4 10.6 9.5 10.6 9.5C10.6 9.5 10.2 12.6 10.8 14.5C11.2 15.8 10 16.4 9.1 15.2Z" fill="#FECACA" />
          <rect x="14" y="16" width="2" height="2" fill="#991B1B" />
        </svg>
      );
    case 'maimed':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4 5L19 20M19 5L4 20" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M4.5 5.5L18.5 19.5M18.5 5.5L4.5 19.5" stroke="#FDE68A" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="11.5" cy="12.5" r="2.2" fill="#EF4444" stroke={INK} strokeWidth="0.9" />
        </svg>
      );
    case 'venom':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path
            d="M9 3H15V6.5L18.8 13.5C19.8 15.4 19.3 20.5 16 20.5H8C4.7 20.5 4.2 15.4 5.2 13.5L9 6.5V3Z"
            fill="#3F6212"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M6.4 13.8H17.6C18.1 16.6 17.3 19.2 15.4 19.2H8.6C6.7 19.2 5.9 16.6 6.4 13.8Z" fill="#84CC16" />
          <circle cx="9.8" cy="16.8" r="1.2" fill="#BEF264" />
          <circle cx="14.2" cy="15.8" r="1.3" fill="#ECFCCB" />
          <circle cx="12" cy="9.5" r="1.1" fill="#A3E635" />
        </svg>
      );
    case 'stunned':
    case 'shock':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon
            points="14,1.8 5.8,13.2 11.4,13.2 9.2,22.2 18.4,10.2 12.6,10.2"
            fill={statusId === 'shock' ? '#38BDF8' : '#FACC15'}
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon
            points="13.2,5.5 8.8,12 12.2,12 11,17.8 15.4,11.4 12.2,11.4"
            fill="#FEF9C3"
          />
        </svg>
      );
    case 'suspended':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          {/* Astral gravity ring + levitating diamond sigil */}
          <ellipse cx="12" cy="15.5" rx="8.5" ry="3.2" fill="none" stroke={INK} strokeWidth="3.2" />
          <ellipse cx="12" cy="15.5" rx="8.5" ry="3.2" fill="none" stroke="#38BDF8" strokeWidth="1.5" />
          <polygon
            points="12,2.5 16.8,9.5 12,16.5 7.2,9.5"
            fill={colorHex ?? '#C084FC'}
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="12,5.8 14.2,9.5 12,13.2 9.8,9.5" fill="#FEF08A" />
          <rect x="11" y="18.8" width="2" height="2.4" fill="#7DD3FC" stroke={INK} strokeWidth="0.8" />
        </svg>
      );
    case 'slowed':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          {/* Crystalline 64-bit Frost / Chill shard crystal */}
          <line x1="12" y1="2.5" x2="12" y2="21.5" stroke={INK} strokeWidth="3.6" strokeLinecap="square" />
          <line x1="2.5" y1="12" x2="21.5" y2="12" stroke={INK} strokeWidth="3.6" strokeLinecap="square" />
          <line x1="5.2" y1="5.2" x2="18.8" y2="18.8" stroke={INK} strokeWidth="3.2" strokeLinecap="square" />
          <line x1="18.8" y1="5.2" x2="5.2" y2="18.8" stroke={INK} strokeWidth="3.2" strokeLinecap="square" />
          <line x1="12" y1="3" x2="12" y2="21" stroke="#38BDF8" strokeWidth="1.9" strokeLinecap="square" />
          <line x1="3" y1="12" x2="21" y2="12" stroke="#38BDF8" strokeWidth="1.9" strokeLinecap="square" />
          <line x1="5.6" y1="5.6" x2="18.4" y2="18.4" stroke="#7DD3FC" strokeWidth="1.6" strokeLinecap="square" />
          <line x1="18.4" y1="5.6" x2="5.6" y2="18.4" stroke="#7DD3FC" strokeWidth="1.6" strokeLinecap="square" />
          <polygon points="12,8.2 15.8,12 12,15.8 8.2,12" fill="#E0F2FE" stroke={INK} strokeWidth="1" />
        </svg>
      );
    case 'drenched':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M7 10A4 4 0 0 1 14.7 8.4A3.5 3.5 0 1 1 17 14H7A3.5 3.5 0 0 1 7 10Z" fill="#38BDF8" stroke={INK} strokeWidth="1.6" />
          <path d="M8 17.5L7 20.5M12 17.5L11 20.5M16 17.5L15 20.5" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'oiled':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path
            d="M12 2.5C12 2.5 18 10 18 14.5C18 18 15.3 21 12 21C8.7 21 6 18 6 14.5C6 10 12 2.5 12 2.5Z"
            fill={colorHex ?? '#B45309'}
            stroke={INK}
            strokeWidth="1.6"
          />
          <circle cx="10.2" cy="14" r="1.8" fill="#FEF08A" opacity="0.85" />
        </svg>
      );
    case 'cursed':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path
            d="M12 3C7.6 3 4.5 6.4 4.5 10.6C4.5 13 5.7 15.1 7.5 16.4V19.8H16.5V16.4C18.3 15.1 19.5 13 19.5 10.6C19.5 6.4 16.4 3 12 3Z"
            fill={colorHex ?? '#9333EA'}
            stroke={INK}
            strokeWidth="1.6"
          />
          <circle cx="9.2" cy="11" r="1.7" fill={INK} />
          <circle cx="14.8" cy="11" r="1.7" fill={INK} />
          <circle cx="9.2" cy="11" r="0.8" fill="#FDE047" />
          <circle cx="14.8" cy="11" r="0.8" fill="#FDE047" />
        </svg>
      );
    case 'blind':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M2.5 12C5.2 7.5 8.5 5.8 12 5.8C15.5 5.8 18.8 7.5 21.5 12C18.8 16.5 15.5 18.2 12 18.2C8.5 18.2 5.2 16.5 2.5 12Z" fill="#334155" stroke={INK} strokeWidth="1.6" />
          <circle cx="12" cy="12" r="3.2" fill="#94A3B8" stroke={INK} strokeWidth="1" />
          <line x1="4" y1="20" x2="20" y2="4" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          <line x1="4" y1="20" x2="20" y2="4" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'armor_break':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5 4H19V11.5C19 16.2 12 20.5 12 20.5C12 20.5 5 16.2 5 11.5V4Z" fill="#FB7185" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <polyline points="12,4.5 10.5,10 13.5,12.5 11,18.5" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'shielded':
    case 'guard_stance':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5 4H19V11.5C19 16.2 12 20.5 12 20.5C12 20.5 5 16.2 5 11.5V4Z" fill="#0284C7" stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6.8 5.6H17.2V11.2C17.2 14.9 12 18.4 12 18.4C12 18.4 6.8 14.9 6.8 11.2V5.6Z" fill="none" stroke="#D4A24C" strokeWidth="1.2" />
          <path d="M12 7V16M8.5 11H15.5" stroke="#E0F2FE" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'ward_barrier':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2.2 20,7 20,17 12,21.8 4,17 4,7" fill="#0369A1" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <polygon points="12,4.8 17.5,8.2 17.5,15.8 12,19.2 6.5,15.8 6.5,8.2" fill="#38BDF8" fillOpacity="0.4" stroke="#BAE6FD" strokeWidth="1.1" />
          <polygon points="12,8 15,12 12,16 9,12" fill="#F0F9FF" />
        </svg>
      );
    case 'regen':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path
            d="M9 4H15V9H20V15H15V20H9V15H4V9H9V4Z"
            fill="#22C55E"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="10.8" y="6.2" width="2.4" height="11.6" fill="#BBF7D0" />
          <rect x="6.2" y="10.8" width="11.6" height="2.4" fill="#BBF7D0" />
          <rect x="17" y="3" width="2" height="2" fill="#FDE047" />
        </svg>
      );
    case 'buff_rune':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon
            points="12,2.5 20,12 12,21.5 4,12"
            fill={colorHex ?? '#FBBF24'}
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="12,7 16,12.5 13.5,12.5 13.5,16.8 10.5,16.8 10.5,12.5 8,12.5" fill="#FEF9C3" stroke={INK} strokeWidth="0.9" />
        </svg>
      );
    case 'debuff_sigil':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon
            points="12,21.5 20,12 12,2.5 4,12"
            fill={colorHex ?? '#E11D48'}
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <polygon points="12,17 16,11.5 13.5,11.5 13.5,7.2 10.5,7.2 10.5,11.5 8,11.5" fill="#FFE4E6" stroke={INK} strokeWidth="0.9" />
        </svg>
      );
    case 'shadow_evade':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M3 8.5H15A2.5 2.5 0 1 0 12.5 6" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M3 8.5H15A2.5 2.5 0 1 0 12.5 6" fill="none" stroke="#6EE7B7" strokeWidth="2" strokeLinecap="round" />
          <path d="M2 12.5H19A2.5 2.5 0 1 1 16.5 15" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M2 12.5H19A2.5 2.5 0 1 1 16.5 15" fill="none" stroke="#34D399" strokeWidth="2" strokeLinecap="round" />
          <path d="M5 16.5H13.5" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" />
          <path d="M5 16.5H13.5" fill="none" stroke="#6EE7B7" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'summon_companion':
    default:
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={PIXEL_STYLE} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="none" stroke={INK} strokeWidth="2.8" />
          <circle cx="12" cy="12" r="8.5" fill="none" stroke={colorHex ?? '#14B8A6'} strokeWidth="1.4" strokeDasharray="3 2" />
          <polygon points="12,5 14.2,9.8 19,12 14.2,14.2 12,19 9.8,14.2 5,12 9.8,9.8" fill={colorHex ?? '#2DD4BF'} stroke={INK} strokeWidth="1.2" />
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
      <svg
        viewBox="0 0 24 24"
        shapeRendering="crispEdges"
        className={`${className} pixelated shrink-0`}
        style={{ ...PIXEL_STYLE, ...style }}
        aria-hidden="true"
      >
        <polygon
          points="12,3 20,12 15,12 15,21 9,21 9,12 4,12"
          fill="#34D399"
          stroke={INK}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      className={`${className} pixelated shrink-0`}
      style={{ ...PIXEL_STYLE, ...style }}
      aria-hidden="true"
    >
      <polygon
        points="12,21 20,12 15,12 15,3 9,3 9,12 4,12"
        fill="#FB7185"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
