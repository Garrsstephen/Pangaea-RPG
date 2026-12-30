import { type ReactNode, useEffect, useState } from 'react';
import { ElementType } from '../data/classData';
import { CombatWeatherId } from '../data/combatData';
import type { SalvageMaterialId } from '../data/forgeEndgameData';
import {
  getHdUiIconUrl,
  type HdUiIconKey,
  subscribeHdUiIconLoad,
} from '../utils/sprites/hdUiIcons';
import {
  getHdEnvDataUrl,
  type HdEnvPropKey,
  subscribeHdEnvLoad,
} from '../utils/sprites/hdEnvironmentSprites';
import {
  getHdItemSpriteCanvas,
  subscribeHdItemSpriteLoad,
} from '../utils/sprites/hdItemSprites';

interface PixelIconProps {
  className?: string;
}

const INK = '#0B0E14';
const hdItemIconDataUrlCache = new Map<string, string>();

function getHdItemIconDataUrl(itemKey: string): string | null {
  const cached = hdItemIconDataUrlCache.get(itemKey);
  if (cached) return cached;
  const canvas = getHdItemSpriteCanvas(itemKey);
  if (!canvas) return null;
  try {
    const url = canvas.toDataURL('image/png');
    hdItemIconDataUrlCache.set(itemKey, url);
    return url;
  } catch {
    return null;
  }
}

function HdUiSymbolIcon({
  iconKey,
  className,
  fallback,
  extraClass = '',
}: {
  iconKey: HdUiIconKey;
  className: string;
  fallback: ReactNode;
  extraClass?: string;
}) {
  const [url, setUrl] = useState<string | null>(() => getHdUiIconUrl(iconKey));

  useEffect(() => {
    const sync = () => {
      const next = getHdUiIconUrl(iconKey);
      if (next) setUrl(next);
    };
    sync();
    return subscribeHdUiIconLoad(sync);
  }, [iconKey]);

  if (url) {
    return (
      <img
        src={url}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        className={`${className} pixelated shrink-0 object-contain select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${extraClass}`.trim()}
      />
    );
  }
  return <>{fallback}</>;
}

function HdEnvSymbolIcon({
  envKey,
  className,
  fallback,
  extraClass = '',
}: {
  envKey: HdEnvPropKey;
  className: string;
  fallback: ReactNode;
  extraClass?: string;
}) {
  const [url, setUrl] = useState<string | null>(() => getHdEnvDataUrl(envKey));

  useEffect(() => {
    const sync = () => {
      const next = getHdEnvDataUrl(envKey);
      if (next) setUrl(next);
    };
    sync();
    return subscribeHdEnvLoad(sync);
  }, [envKey]);

  if (url) {
    return (
      <img
        src={url}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        className={`${className} pixelated shrink-0 object-contain select-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] ${extraClass}`.trim()}
      />
    );
  }
  return <>{fallback}</>;
}

function HdItemSymbolIcon({
  itemKey,
  className,
  fallback,
  extraClass = '',
}: {
  itemKey: string;
  className: string;
  fallback: ReactNode;
  extraClass?: string;
}) {
  const [url, setUrl] = useState<string | null>(() => getHdItemIconDataUrl(itemKey));

  useEffect(() => {
    const sync = () => {
      const next = getHdItemIconDataUrl(itemKey);
      if (next) setUrl(next);
    };
    sync();
    return subscribeHdItemSpriteLoad(sync);
  }, [itemKey]);

  if (url) {
    return (
      <img
        src={url}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        className={`${className} pixelated shrink-0 object-contain select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] ${extraClass}`.trim()}
      />
    );
  }
  return <>{fallback}</>;
}

export function PixelFloppyIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_floppy_save"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4 3h13l4 4v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="#2A4D7A" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M7 3h9v7H7V3z" fill="#CBD5E1" stroke={INK} strokeWidth="1.2" />
          <rect x="12" y="4.5" width="2" height="4" rx="0.5" fill="#334155" />
          <rect x="6" y="13" width="12" height="8" rx="1" fill="#F3E5C8" stroke={INK} strokeWidth="1.1" />
          <rect x="6" y="13" width="12" height="2" fill="#D97736" />
          <line x1="8" y1="17" x2="16" y2="17" stroke="#64748B" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="8" y1="19.3" x2="13.5" y2="19.3" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
          <rect x="4.5" y="4.5" width="1.5" height="4" rx="0.5" fill="#FDE047" />
        </svg>
      }
    />
  );
}

export function PixelCogIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_settings"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <g transform="translate(16.8, 7.2)">
            <circle r="4.4" fill="#9A6620" stroke={INK} strokeWidth="1.3" strokeDasharray="2.1 1.4" />
            <circle r="3.4" fill="#D4A24C" stroke={INK} strokeWidth="1" />
            <circle r="1.4" fill="#1E293B" />
            <circle r="0.6" fill="#38BDF8" />
          </g>
          <g transform="translate(10, 14)">
            <path
              d="M-2 -7.6L2 -7.6L2.6 -5.6L4.5 -4.9L6.2 -6L8 -4.2L6.9 -2.5L7.6 -0.6L9.6 0L9.6 2L7.6 2.6L6.9 4.5L8 6.2L6.2 8L4.5 6.9L2.6 7.6L2 9.6L-2 9.6L-2.6 7.6L-4.5 6.9L-6.2 8L-8 6.2L-6.9 4.5L-7.6 2.6L-9.6 2L-9.6 0L-7.6 -0.6L-6.9 -2.5L-8 -4.2L-6.2 -6L-4.5 -4.9L-2.6 -5.6Z"
              transform="scale(0.86)"
              fill="#D4A24C"
              stroke={INK}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <circle r="4.2" fill="#1E2534" stroke={INK} strokeWidth="1.1" />
            <line x1="-4" y1="0" x2="4" y2="0" stroke="#D4A24C" strokeWidth="1.4" />
            <line x1="0" y1="-4" x2="0" y2="4" stroke="#D4A24C" strokeWidth="1.4" />
            <circle r="2" fill="#0B0E14" stroke="#FDE68A" strokeWidth="1" />
            <circle r="0.9" fill="#38BDF8" />
          </g>
        </svg>
      }
    />
  );
}

export function PixelEncyclopaediaIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_encyclopaedia"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M12 1.8l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1z" fill="#7DD3FC" />
          <circle cx="7" cy="4.2" r="0.9" fill="#FDE047" />
          <circle cx="17.2" cy="4" r="0.9" fill="#38BDF8" />
          <path d="M2.5 7.5C5.5 6 9 6.2 12 8.2c3-2 6.5-2.2 9.5-.7V19c-3-1.4-6.5-1.2-9.5.8-3-2-6.5-2.2-9.5-.8V7.5z" fill="#5C2D16" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M3.8 8.3c2.4-1.1 5.4-.9 7.8.8v8.4c-2.4-1.4-5.4-1.6-7.8-.6V8.3z" fill="#F6E9CE" stroke={INK} strokeWidth="0.9" />
          <path d="M20.2 8.3c-2.4-1.1-5.4-.9-7.8.8v8.4c2.4-1.4 5.4-1.6 7.8-.6V8.3z" fill="#E8D4AE" stroke={INK} strokeWidth="0.9" />
          <path d="M2.5 7.5h2v2h-2zM19.5 7.5h2v2h-2z" fill="#D4A24C" />
          <path d="M5.5 10.6h4M5.5 12.8h4.2M5.5 15h3.2" stroke="#0284C7" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M14.3 10.6h4.2M14.3 12.8h3.8M14.3 15h4" stroke="#D97706" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M11 18.8v3.6l1-.8 1 .8v-3.6z" fill="#DC2626" stroke={INK} strokeWidth="0.9" />
        </svg>
      }
    />
  );
}

export function PixelBackpackIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_inventory"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M9.5 4V2.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1V4" fill="none" stroke="#D98A48" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="4" y="11" width="16" height="6" rx="2" fill="#5C2D16" stroke={INK} strokeWidth="1.4" />
          <rect x="5.5" y="4" width="13" height="15.5" rx="3" fill="#8C4A20" stroke={INK} strokeWidth="1.5" />
          <path d="M5.5 7.5a3 3 0 0 1 3-3h7a3 3 0 0 1 3 3V10a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2V7.5z" fill="#B66A36" stroke={INK} strokeWidth="1.3" />
          <rect x="7.5" y="13.5" width="9" height="4.5" rx="1.2" fill="#A65C2B" stroke={INK} strokeWidth="1.1" />
          <rect x="8.2" y="5" width="1.8" height="14" rx="0.6" fill="#4A220D" />
          <rect x="14" y="5" width="1.8" height="14" rx="0.6" fill="#4A220D" />
          <rect x="7.8" y="9.8" width="2.6" height="2" rx="0.5" fill="#FDE047" stroke={INK} strokeWidth="0.8" />
          <rect x="13.6" y="9.8" width="2.6" height="2" rx="0.5" fill="#FDE047" stroke={INK} strokeWidth="0.8" />
          <rect x="11" y="12.5" width="2" height="2" rx="0.5" fill="#FEF08A" stroke={INK} strokeWidth="0.8" />
        </svg>
      }
    />
  );
}

export function PixelEquipmentIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_equipment"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M18.5 2.5L21 2.2L20.7 5L8.2 17.5L5.8 15.1Z" fill="#E2E8F0" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M4.2 14.5l4.6 4.6M4.8 18.5l-2 2" stroke="#D4A24C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M6 4.5h10v7c0 4.2-2.6 7.4-5 8.8-2.4-1.4-5-4.6-5-8.8v-7z" fill="#D4A24C" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7.6 6.2h6.8v5.2c0 3.1-1.8 5.4-3.4 6.6-1.6-1.2-3.4-3.5-3.4-6.6V6.2z" fill="#293548" stroke={INK} strokeWidth="1" />
          <path d="M11 7.2v8.8M8.5 10.5h5" stroke="#FEF08A" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      }
    />
  );
}

export function PixelSkillsStaffScrollIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_skills"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <line x1="3.5" y1="20.5" x2="15" y2="9" stroke="#7C411C" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="3.5" y1="20.5" x2="15" y2="9" stroke={INK} strokeWidth="0.9" strokeLinecap="round" opacity="0.35" />
          <circle cx="17.5" cy="6.5" r="4" fill="#A855F7" stroke={INK} strokeWidth="1.4" />
          <polygon points="17.5,3.5 19.8,6.5 17.5,9.5 15.2,6.5" fill="#E9D5FF" />
          <circle cx="17" cy="5.5" r="1.1" fill="#38BDF8" />
          <path d="M5 6.5c1.5-1.5 3.5-1.5 5 0l8 8c1.5 1.5 1.5 3.5 0 5-1.5 1.5-3.5 1.5-5 0l-8-8c-1.5-1.5-1.5-3.5 0-5z" fill="#F3E2C0" stroke={INK} strokeWidth="1.4" />
          <circle cx="6.8" cy="7.8" r="2.2" fill="#D4A24C" stroke={INK} strokeWidth="1.1" />
          <circle cx="16.8" cy="17.8" r="2.2" fill="#D4A24C" stroke={INK} strokeWidth="1.1" />
          <line x1="9.5" y1="10.5" x2="14" y2="15" stroke="#0EA5E9" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="20.5" cy="2.8" r="1" fill="#FEF08A" />
          <circle cx="4" cy="3.5" r="0.9" fill="#C084FC" />
        </svg>
      }
    />
  );
}

export function PixelWardrobeArmorIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_wardrobe"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M10.5 1.5c2 0 3.8 1 4.2 2.4h-5c.2-1.4.4-2.4.8-2.4z" fill="#DC2626" stroke={INK} strokeWidth="1" />
          <path d="M8.5 4h7v3.8c0 1.4-1.5 2.2-3.5 2.2s-3.5-.8-3.5-2.2V4z" fill="#CBD5E1" stroke={INK} strokeWidth="1.3" />
          <line x1="9.5" y1="6.4" x2="14.5" y2="6.4" stroke={INK} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M4 11c0-1.4 1.4-2.2 3.5-2.2h9c2.1 0 3.5.8 3.5 2.2l-1.5 2.4h-1.8v4.8H7.3v-4.8H5.5L4 11z" fill="#CBD5E1" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M8.5 10.8h7M12 10.8v6.2M7.5 15.8h9" stroke="#D4A24C" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="12" y1="18.2" x2="12" y2="21.5" stroke="#8C4A20" strokeWidth="2.4" />
          <rect x="7" y="20.8" width="10" height="2" rx="1" fill="#D4A24C" stroke={INK} strokeWidth="1.1" />
        </svg>
      }
    />
  );
}

export function PixelTrophyIcon({ className = 'w-6 h-6' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_achievements"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M6 5H3.5c-.6 0-1 .5-1 1.2v1.6c0 1.8 1.5 3.2 3.5 3.2M18 5h2.5c.6 0 1 .5 1 1.2v1.6c0 1.8-1.5 3.2-3.5 3.2" fill="none" stroke="#D4A24C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M6 3h12v6.2c0 3.4-2.5 5.8-6 5.8s-6-2.4-6-5.8V3z" fill="#FBBF24" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7.8 4.4h3v5.4c0 1.8.6 3.2 1.2 4-1.8-.3-4.2-2.2-4.2-4.6V4.4z" fill="#FEF08A" opacity="0.65" />
          <rect x="10.6" y="15" width="2.8" height="3.2" fill="#D4A24C" stroke={INK} strokeWidth="1.1" />
          <path d="M6.5 18.5h11l1 3H5.5l1-3z" fill="#334155" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="8.5" y="19.5" width="7" height="1.2" rx="0.5" fill="#FDE68A" />
          <polygon points="12,5.6 13,7.7 15.2,8 13.6,9.5 14,11.7 12,10.6 10,11.7 10.4,9.5 8.8,8 11,7.7" fill="#FFFFFF" stroke="#B45309" strokeWidth="0.7" />
        </svg>
      }
    />
  );
}

export function PixelAtlasMapIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_atlas"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <rect x="2.5" y="3.5" width="16.5" height="14" rx="2" fill="#EAD7B7" stroke={INK} strokeWidth="1.5" />
          <rect x="2.5" y="3.5" width="3.5" height="16.5" rx="1.5" fill="#C4A676" stroke={INK} strokeWidth="1.3" />
          <rect x="6.8" y="5.5" width="10.2" height="9.2" rx="1" fill="#1E4E75" />
          <path d="M7.8 7.5c1.5-.8 2.8.4 3 1.8-.8 1-2.4 1.2-3 .5V7.5zM12 6.8c2-.5 3.6.5 4 2.4-1 1.4-2.8 1.5-4 .4V6.8z" fill="#4E9E60" />
          <path d="M10 10.8l1.6-.6 1.5.5" stroke="#EF4444" strokeWidth="1.1" strokeDasharray="1.4 1.4" />
          <circle cx="17.2" cy="16.8" r="5" fill="#1E293B" stroke={INK} strokeWidth="1.4" />
          <polygon points="17.2,12.8 18.4,16.8 17.2,20.8 16,16.8" fill="#38BDF8" />
          <polygon points="13.2,16.8 17.2,15.6 21.2,16.8 17.2,18" fill="#D4A24C" />
          <circle cx="17.2" cy="16.8" r="1.2" fill="#FEF08A" />
        </svg>
      }
    />
  );
}

export function PixelLineageCrestIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_classes"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <line x1="3.5" y1="3.5" x2="20.5" y2="3.5" stroke="#D4A24C" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="3.5" cy="3.5" r="1.5" fill="#FEF08A" stroke={INK} strokeWidth="0.9" />
          <circle cx="20.5" cy="3.5" r="1.5" fill="#FEF08A" stroke={INK} strokeWidth="0.9" />
          <path d="M5.5 4.8h13v11.8L12 21.2l-6.5-4.6V4.8z" fill="#7F1D1D" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7.2 6v10l4.8 3.2 4.8-3.2V6" fill="none" stroke="#D4A24C" strokeWidth="1.1" />
          <polygon points="12,7.2 13.4,10.5 16.8,11.8 13.4,13.1 12,16.4 10.6,13.1 7.2,11.8 10.6,10.5" fill="#FDE047" />
          <circle cx="12" cy="11.8" r="1.8" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.7" />
        </svg>
      }
    />
  );
}

export function PixelExitDoorIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_exit_door"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <rect x="3" y="3" width="11" height="18" rx="1.5" fill="#9E5626" stroke={INK} strokeWidth="1.6" />
          <rect x="5" y="5" width="7" height="14" rx="0.8" fill="#B57A3D" />
          <circle cx="10.2" cy="12" r="1" fill="#FEF08A" />
          <path d="M12.5 12h8.5m-3.2-3.2L21 12l-3.2 3.2" fill="none" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      }
    />
  );
}

export function PixelScrollQuillIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_scroll_quill"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4.5 3.5h11v14.5a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V3.5z" fill="#E6D2AC" stroke={INK} strokeWidth="1.5" />
          <rect x="3.5" y="16" width="12.5" height="3.8" rx="1.6" fill="#C4A676" stroke={INK} strokeWidth="1.2" />
          <path d="M7.2 7h5.6M7.2 10h4.5M7.2 13h5.2" stroke="#785A3A" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M14.5 14.2c1-4 3.5-8 7-10.2-.5 3.8-2 7-5.6 10.6z" fill="#38BDF8" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <line x1="13" y1="15.5" x2="15.8" y2="12.8" stroke="#FDE68A" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      }
    />
  );
}

export function PixelWeatherIcon({
  weatherId,
  className = 'w-5 h-5',
}: {
  weatherId: CombatWeatherId;
  className?: string;
}) {
  if (weatherId === 'thunderstorm') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
        <path d="M6.5 13.5h11a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8.2 5.4 3.8 3.8 0 0 0 6.5 13.5z" fill="#64748B" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points="12.5,11.5 9.2,16.5 12,16.5 10.5,21.5 16,15 13,15" fill="#FDE047" stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
      </svg>
    );
  }
  if (weatherId === 'rain') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
        <path d="M6.5 13.5h11a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8.2 5.4 3.8 3.8 0 0 0 6.5 13.5z" fill="#94A3B8" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M8 16l-1 4M12.5 16.5l-1 4M17 16l-1 4" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (weatherId === 'blizzard') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
        <path d="M12 2.5v19M2.5 12h19M5.2 5.2l13.6 13.6M18.8 5.2L5.2 18.8" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="12" r="3.4" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.2" />
      </svg>
    );
  }
  if (weatherId === 'sandstorm') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
        <path d="M3 7.5h13a2.2 2.2 0 1 0-2-3.2M2 12.5h18.5a2 2 0 1 1-1.6 3.2M4.5 17.5h11" fill="none" stroke="#FBBF24" strokeWidth="2.3" strokeLinecap="round" />
      </svg>
    );
  }
  if (weatherId === 'mist') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
        <circle cx="17" cy="6.5" r="2.6" fill="#E0F2FE" stroke="#7DD3FC" strokeWidth="1" />
        <path d="M3.5 9.5h12.5M6 13.5h14.5M3 17.5h13.5" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M8 20.5h10" stroke="#5EEAD4" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (weatherId === 'blood_eclipse') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
        <circle cx="12" cy="12" r="8.4" fill="#E11D48" stroke="#FDA4AF" strokeWidth="1.2" />
        <circle cx="10.8" cy="12" r="6.1" fill="#09040A" />
        <path d="M16.5 7.2A6.6 6.6 0 0 1 16.5 16.8" fill="none" stroke="#FDA4AF" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (weatherId === 'astral_tempest') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
        <path d="M6.5 13.5h11a3.5 3.5 0 0 0 .5-6.96A5 5 0 0 0 8.2 5.4 3.8 3.8 0 0 0 6.5 13.5z" fill="#6D28D9" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
        <polygon points="12.5,11.5 9.2,16.5 12,16.5 10.5,21.5 16,15 13,15" fill="#22D3EE" stroke="#E879F9" strokeWidth="0.9" strokeLinejoin="round" />
        <circle cx="18.5" cy="18.5" r="1.2" fill="#FDE68A" />
      </svg>
    );
  }
  if (weatherId === 'solar_zenith') {
    return (
      <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
        <path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.9 1.9M17.3 17.3l1.9 1.9M19.2 4.8l-1.9 1.9M6.7 17.3l-1.9 1.9" stroke="#FEF08A" strokeWidth="2.1" strokeLinecap="round" />
        <circle cx="12" cy="12" r="5.6" fill="#FACC15" stroke="#F59E0B" strokeWidth="1.4" />
        <circle cx="12" cy="12" r="3.2" fill="#FFFFFF" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <path d="M12 2.2v2.4M12 19.4v2.4M2.2 12h2.4M19.4 12h2.4M5 5l1.7 1.7M17.3 17.3L19 19M19 5l-1.7 1.7M6.7 17.3L5 19" stroke="#FDE047" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="12" cy="12" r="5" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.2" />
      <circle cx="10.8" cy="10.8" r="2.2" fill="#FEF9C3" />
    </svg>
  );
}

export function PixelCrownIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_status_crown"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M3 7.5L7.5 12L12 5L16.5 12L21 7.5L19.2 18.5H4.8L3 7.5z" fill="#FBBF24" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <rect x="4.8" y="16" width="14.4" height="2.6" rx="0.8" fill="#B45309" stroke={INK} strokeWidth="1" />
          <circle cx="7.5" cy="13.8" r="1.3" fill="#38BDF8" stroke={INK} strokeWidth="0.7" />
          <circle cx="12" cy="13.2" r="1.5" fill="#EF4444" stroke={INK} strokeWidth="0.7" />
          <circle cx="16.5" cy="13.8" r="1.3" fill="#34D399" stroke={INK} strokeWidth="0.7" />
        </svg>
      }
    />
  );
}

export function PixelChronicleLogIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_chronicle_save"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <rect x="4" y="3" width="15" height="18" rx="2" fill="#EAD7B7" stroke={INK} strokeWidth="1.6" />
          <rect x="4" y="3" width="4" height="18" rx="1" fill="#A66D28" stroke={INK} strokeWidth="1.2" />
          <path d="M10.5 7.5h6M10.5 10.8h4.8M10.5 14h5.8M10.5 17.2h3.6" stroke="#334155" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M13 21v2.2l1.2-.8 1.2.8V21z" fill="#DC2626" />
          <rect x="17.5" y="10" width="3" height="4" rx="0.8" fill="#FDE047" stroke={INK} strokeWidth="1" />
        </svg>
      }
    />
  );
}

export function PixelExitSaveIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_floppy_save"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <rect x="2" y="3" width="10" height="18" rx="1" fill="#0F172A" stroke="#D4A24C" strokeWidth="1.5" />
          <path d="M3 4l4.5 1.4v13.2L3 20V4z" fill="#B57A3D" stroke={INK} strokeWidth="1" />
          <circle cx="6.2" cy="12" r="0.9" fill="#FEF08A" />
          <path d="M12.5 7.5h8.2l1.8 1.8V20.5a1 1 0 0 1-1 1h-9v-14z" fill="#2563EB" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <rect x="14.5" y="7.8" width="5" height="4.5" fill="#E2E8F0" stroke={INK} strokeWidth="0.9" />
          <rect x="14.2" y="14.2" width="6.5" height="6" rx="0.6" fill="#F8FAFC" />
          <rect x="14.2" y="14.2" width="6.5" height="1.4" fill="#D97706" />
        </svg>
      }
    />
  );
}

export function PixelDeckCardsIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_deck_builder"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <rect x="3" y="4.5" width="10.5" height="15" rx="1.8" transform="rotate(-8 8 12)" fill="#065F46" stroke={INK} strokeWidth="1.4" />
          <rect x="9.8" y="3.8" width="11" height="16" rx="1.8" fill="#F5EBD6" stroke="#D4A24C" strokeWidth="1.6" />
          <polygon points="15.3,8.2 18.2,11.8 15.3,15.4 12.4,11.8" fill="#10B981" stroke={INK} strokeWidth="0.9" />
          <circle cx="15.3" cy="11.8" r="1" fill="#FEF08A" />
        </svg>
      }
    />
  );
}

export function PixelPetIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_pets"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <ellipse cx="5.2" cy="10.5" rx="1.9" ry="2.6" fill="#34D399" stroke={INK} strokeWidth="1.3" />
          <ellipse cx="9.6" cy="7.2" rx="1.9" ry="2.7" fill="#34D399" stroke={INK} strokeWidth="1.3" />
          <ellipse cx="14.4" cy="7.2" rx="1.9" ry="2.7" fill="#34D399" stroke={INK} strokeWidth="1.3" />
          <ellipse cx="18.8" cy="10.5" rx="1.9" ry="2.6" fill="#34D399" stroke={INK} strokeWidth="1.3" />
          <path d="M12 11.8c3.6 0 6.2 2.8 6.2 5.6 0 2.1-1.6 3.6-3.6 3.6-1 0-1.8-.4-2.6-.4-.8 0-1.6.4-2.6.4-2 0-3.6-1.5-3.6-3.6 0-2.8 2.6-5.6 6.2-5.6z" fill="#10B981" stroke="#D4A24C" strokeWidth="1.5" />
          <circle cx="12" cy="16.2" r="1.4" fill="#FEF08A" />
        </svg>
      }
    />
  );
}

export function PixelGoldCoinIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_gold_coin"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="12" cy="12" r="9.2" fill="#FBBF24" stroke={INK} strokeWidth="1.6" />
          <circle cx="12" cy="12" r="6.6" fill="none" stroke="#B45309" strokeWidth="1.3" />
          <path d="M9 8.2a5.5 5.5 0 0 1 6 0" fill="none" stroke="#FEF9C3" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="10.9" y="8" width="2.2" height="8" rx="1" fill="#92400E" />
          <rect x="10.9" y="8" width="1.1" height="7" rx="0.5" fill="#FEF9C3" />
        </svg>
      }
    />
  );
}

/**
 * Unified Souls Currency Icon across all UI screens: Luminous Amethyst Soul Flame.
 */
export function PixelSoulFlameIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_soul_flame"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path
            d="M12 2.2c2.2 3.2 5.8 5.4 6.5 9.6.6 3.9-2 8-6.5 9.2-4.5-1.2-7.1-5.3-6.5-9.2.5-3.2 2.7-5 4.2-6.8.1 1.6.8 2.8 1.8 3.2-.5-2.2-.2-4.3.5-6z"
            fill="#9333EA"
            stroke={INK}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M12 7.5c1.7 2.2 3.8 3.8 4 6.6.2 2.4-1.4 4.8-4 5.5-2.6-.7-4.2-3.1-4-5.5.2-2.1 1.5-3.6 2.8-5 .2 1.2.8 1.9 1.4 2.2-.3-1.4-.3-2.6-.2-3.8z"
            fill="#D8B4FE"
          />
          <path
            d="M12 12c1.1 1.3 2 2.3 2 3.8 0 1.4-.8 2.5-2 2.9-1.2-.4-2-1.5-2-2.9 0-1.5.9-2.5 2-3.8z"
            fill="#FFFFFF"
          />
          <circle cx="5.2" cy="5.5" r="1" fill="#F0ABFC" />
          <circle cx="18.8" cy="6.2" r="0.9" fill="#E879F9" />
        </svg>
      }
    />
  );
}

export function PixelAetherMarkIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_aether_mark"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2.5 19.5,7.5 17,15.5 12,18 7,15.5 4.5,7.5" fill="#E11D48" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="12,5.5 15.8,9.5 12,13.5 8.2,9.5" fill="#FDE047" stroke="#9F1239" strokeWidth="1" />
          <path d="M9.5 16.5l2.5 4.5 2.5-4.5" fill="#D4A24C" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
        </svg>
      }
    />
  );
}

export function PixelRuneCrestIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_rune_crest"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2 20,6.5 20,17.5 12,22 4,17.5 4,6.5" fill="#334155" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="12,4.5 17.5,7.8 17.5,16.2 12,19.5 6.5,16.2 6.5,7.8" fill="#475569" />
          <path d="M12 6.2v11.6M8.2 9.5l7.6 5M15.8 9.5l-7.6 5" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="12" r="1.8" fill="#FEF08A" />
        </svg>
      }
    />
  );
}

export function PixelHeartVitalIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_heart_vital"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path
            d="M12 20.6C7 17.2 3.2 13.7 3.2 9.2A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.8 2.8c0 4.5-3.8 8-8.8 11.4z"
            fill="#EF4444"
            stroke={INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M6.5 8.5a2.3 2.3 0 0 1 2.2-1.8" fill="none" stroke="#FECACA" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      }
    />
  );
}

export function PixelResourceOrbIcon({
  className = 'w-4 h-4',
  colorHex = '#38BDF8',
}: PixelIconProps & { colorHex?: string }) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <circle cx="12" cy="11" r="7.8" fill={colorHex} stroke={INK} strokeWidth="1.6" />
      <path d="M7.8 8.2a4.5 4.5 0 0 1 4-2.5" fill="none" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
      <rect x="8.5" y="18.2" width="7" height="2.6" rx="1" fill="#D4A24C" stroke={INK} strokeWidth="1.1" />
    </svg>
  );
}

export function PixelBossSkullIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_boss_skull"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5 11.5C5 6.8 8.1 3.5 12 3.5s7 3.3 7 8c0 2.5-1.1 4.5-2.5 5.6V20a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-2.9C6.1 16 5 14 5 11.5z" fill="#E2E8F0" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="9.2" cy="11.8" r="2.1" fill={INK} />
          <circle cx="14.8" cy="11.8" r="2.1" fill={INK} />
          <circle cx="9.2" cy="11.8" r="0.8" fill="#F43F5E" />
          <circle cx="14.8" cy="11.8" r="0.8" fill="#F43F5E" />
          <polygon points="12,13.8 13.2,16.2 10.8,16.2" fill="#334155" />
          <line x1="10" y1="18.2" x2="10" y2="21" stroke={INK} strokeWidth="1.2" />
          <line x1="12" y1="18.2" x2="12" y2="21" stroke={INK} strokeWidth="1.2" />
          <line x1="14" y1="18.2" x2="14" y2="21" stroke={INK} strokeWidth="1.2" />
        </svg>
      }
    />
  );
}

export function PixelTierUpArrowIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <polygon points="12,2.5 20.5,11.5 15.5,11.5 15.5,21 8.5,21 8.5,11.5 3.5,11.5" fill="#F59E0B" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points="12,5 16.5,10.2 13.8,10.2 13.8,19.2 10.2,19.2 10.2,10.2 7.5,10.2" fill="#FEF08A" opacity="0.8" />
    </svg>
  );
}

export function PixelBuffAuraIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_astral_star"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2 14.5,9.5 22,12 14.5,14.5 12,22 9.5,14.5 2,12 9.5,9.5" fill="#38BDF8" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <polygon points="12,6.5 13.5,10.5 17.5,12 13.5,13.5 12,17.5 10.5,13.5 6.5,12 10.5,10.5" fill="#FEF08A" />
          <circle cx="5" cy="5" r="1.3" fill="#C084FC" />
          <circle cx="19" cy="19" r="1.3" fill="#FDE047" />
        </svg>
      }
    />
  );
}

export function PixelShrineWayfarerIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_compass_reset"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="12" cy="12" r="9.2" fill="#D4A24C" stroke={INK} strokeWidth="1.6" />
          <circle cx="12" cy="12" r="6.8" fill="#0F172A" />
          <polygon points="12,5.6 14.2,12 12,11 9.8,12" fill="#38BDF8" />
          <polygon points="12,18.4 14.2,12 12,13 9.8,12" fill="#F87171" />
          <circle cx="12" cy="12" r="1.5" fill="#FEF08A" />
        </svg>
      }
    />
  );
}

export function PixelShrineAncientsIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_rune_crest"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M12 2.2v3M6 4.5l1.6 2.2M18 4.5l-1.6 2.2" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" />
          <rect x="4.5" y="9" width="15" height="11.5" rx="1.5" fill="#D4A24C" stroke={INK} strokeWidth="1.5" />
          <rect x="6.5" y="11" width="11" height="2.4" rx="0.6" fill="#FEF08A" />
          <rect x="6.5" y="15" width="11" height="3.2" rx="0.6" fill="#B45309" />
        </svg>
      }
    />
  );
}

export function PixelShrineAegisIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_shield_guard"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4.5 4h15v7.5c0 4.8-3.4 8.2-7.5 9.8-4.1-1.6-7.5-5-7.5-9.8V4z" fill="#7E22CE" stroke="#D4A24C" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M12 6.8v10.4M7.5 11.2h9" stroke="#E9D5FF" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="11.2" r="2" fill="#38BDF8" />
        </svg>
      }
    />
  );
}

export function PixelTimerHourglassIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_hourglass_timer"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M6 4h12l-4.8 7.2v1.6L18 20H6l4.8-7.2v-1.6L6 4z" fill="#E0F2FE" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="5" y1="3.5" x2="19" y2="3.5" stroke="#D4A24C" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="5" y1="20.5" x2="19" y2="20.5" stroke="#D4A24C" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="8.5,6 15.5,6 12,10.5" fill="#FDE047" />
          <polygon points="8,19 16,19 12,15" fill="#F59E0B" />
        </svg>
      }
    />
  );
}

export function PixelMagnifierZoomIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <line x1="14.5" y1="14.5" x2="20.5" y2="20.5" stroke="#9E5626" strokeWidth="3.6" strokeLinecap="round" />
      <circle cx="10.2" cy="10.2" r="6.8" fill="#38BDF8" stroke="#D4A24C" strokeWidth="2.2" />
      <path d="M7.2 8.2a3.5 3.5 0 0 1 3-1.8" fill="none" stroke="#E0F2FE" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function PixelPortAnchorIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_port_anchor"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="12" cy="5.5" r="2.2" fill="none" stroke="#FDE047" strokeWidth="2" />
          <path d="M12 7.8V20M7.5 10.5h9M5 14c0 4 3.2 6.5 7 6.5s7-2.5 7-6.5" fill="none" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <polygon points="3.2,14.5 6.8,13 5.5,16.5" fill="#D4A24C" />
          <polygon points="20.8,14.5 17.2,13 18.5,16.5" fill="#D4A24C" />
        </svg>
      }
    />
  );
}

export function PixelGalleonShipIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="prop_ship_galleon"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <line x1="11.5" y1="3" x2="11.5" y2="16" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
          <polygon points="11.5,3 17,4.5 11.5,6" fill="#DC2626" />
          <path d="M6.5 6.5c4.5-.5 8.5.5 11.5 2.8-1 3-3.2 4.5-6.5 5H6.5c1.5-2.5 1.5-5.2 0-7.8z" fill="#F6E2B3" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M3.5 15.5h17l-2.5 4H6l-2.5-4z" fill="#9E5626" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M3 20.8c3 1 6 1 9 0s6-1 9 0" fill="none" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      }
    />
  );
}

export function PixelResetCompassIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_compass_reset"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4.5 11.5A7.5 7.5 0 1 1 7 17.5" fill="none" stroke="#D4A24C" strokeWidth="2.5" strokeLinecap="round" />
          <polygon points="4.5,6.5 2,12.5 8,11.5" fill="#FEF08A" stroke={INK} strokeWidth="1" strokeLinejoin="round" />
        </svg>
      }
    />
  );
}

export function PixelSoundWaveIcon({ className = 'w-4 h-4', muted = false }: PixelIconProps & { muted?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <polygon points="3.5,9.5 7.5,9.5 13,4.5 13,19.5 7.5,14.5 3.5,14.5" fill="#D4A24C" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      {muted ? (
        <path d="M16 9l5 6M21 9l-5 6" stroke="#EF4444" strokeWidth="2.4" strokeLinecap="round" />
      ) : (
        <>
          <path d="M16 9.2a4 4 0 0 1 0 5.6" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
          <path d="M18.8 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function PixelLockPadlockIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_lock_padlock"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M7.5 10.5V7.2a4.5 4.5 0 0 1 9 0v3.3" fill="none" stroke="#CBD5E1" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="5" y="10" width="14" height="11" rx="2.2" fill="#D4A24C" stroke={INK} strokeWidth="1.6" />
          <rect x="6.5" y="11" width="11" height="2.4" rx="1" fill="#FDE047" opacity="0.65" />
          <circle cx="12" cy="14.8" r="1.4" fill={INK} />
          <rect x="11.2" y="15.5" width="1.6" height="3" rx="0.6" fill={INK} />
        </svg>
      }
    />
  );
}

export function PixelExitGateIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_exit_door"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4 5h16v16H4V5z" fill="#64748B" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M4 3h3v2.5H4zM10.5 3h3v2.5h-3zM17 3h3v2.5h-3z" fill="#94A3B8" stroke={INK} strokeWidth="1.1" />
          <path d="M8.5 21V11.5a3.5 3.5 0 0 1 7 0V21H8.5z" fill="#0F172A" stroke={INK} strokeWidth="1.2" />
          <path d="M9.8 20.5V12a2.2 2.2 0 0 1 4.4 0v8.5" fill="#2DD4BF" opacity="0.85" />
          <circle cx="12" cy="15" r="1.2" fill="#FEF08A" />
        </svg>
      }
    />
  );
}

export function PixelDpadArrowIcon({
  dir,
  className = 'w-4 h-4',
}: PixelIconProps & { dir: 'up' | 'down' | 'left' | 'right' }) {
  const rot = dir === 'up' ? 0 : dir === 'right' ? 90 : dir === 'down' ? 180 : 270;
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <g transform={`rotate(${rot} 12 12)`}>
        <polygon points="12,3.5 20,13.5 15,13.5 15,20.5 9,20.5 9,13.5 4,13.5" fill="#E2E8F0" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <polygon points="12,6.2 15.8,11.8 13.4,11.8 13.4,18.5 10.6,18.5 10.6,11.8 8.2,11.8" fill="#FEF08A" opacity="0.8" />
      </g>
    </svg>
  );
}

export function PixelDpadLauncherIcon({ className = 'w-7 h-7' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <path d="M8.5 2.5h7v6h6v7h-6v6h-7v-6h-6v-7h6v-6z" fill="#3A3134" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <polygon points="12,4.5 14,7.2 10,7.2" fill="#FDE047" />
      <polygon points="12,19.5 14,16.8 10,16.8" fill="#FDE047" />
      <polygon points="4.5,12 7.2,10 7.2,14" fill="#FDE047" />
      <polygon points="19.5,12 16.8,10 16.8,14" fill="#FDE047" />
      <circle cx="12" cy="12" r="2.6" fill="#141112" stroke="#D4A24C" strokeWidth="1.2" />
    </svg>
  );
}

export function PixelCloseXIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <path d="M6 6l12 12M18 6L6 18" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
      <path d="M6 6l12 12M18 6L6 18" stroke="#D4A24C" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function PixelEventBossIcon({
  state,
  className = 'w-5 h-5',
}: PixelIconProps & { state: 'live' | 'spawning' | 'offline' }) {
  const rim = state === 'live' ? '#F43F5E' : state === 'spawning' ? '#FBBF24' : '#64748B';
  const face = state === 'live' ? '#881337' : state === 'spawning' ? '#78350F' : '#1E293B';
  const eye = state === 'live' ? '#FEF08A' : state === 'spawning' ? '#FBBF24' : '#64748B';
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="none" stroke={rim} strokeWidth="1.6" strokeDasharray="4 2.5" />
      <path d="M5.5 7.5C4.5 4.8 6 3 8.2 4.5M18.5 7.5C19.5 4.8 18 3 15.8 4.5" fill="none" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M7 9.5c0-2.8 2.2-4.5 5-4.5s5 1.7 5 4.5v4.2c0 2.4-2.2 4.3-5 4.3s-5-1.9-5-4.3V9.5z" fill={face} stroke={INK} strokeWidth="1.5" />
      <circle cx="9.8" cy="11.5" r="1.3" fill={eye} />
      <circle cx="14.2" cy="11.5" r="1.3" fill={eye} />
      {state === 'live' && <circle cx="18.5" cy="5.5" r="2.2" fill="#F43F5E" stroke={INK} strokeWidth="0.9" />}
      {state === 'offline' && <line x1="5" y1="19" x2="19" y2="5" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  );
}

export function PixelElementIcon({
  element,
  className = 'w-4 h-4',
}: PixelIconProps & { element: ElementType }) {
  switch (element) {
    case 'fire':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M12.2 2.2c2.5 3.4 6.2 5.8 6.4 10.2.2 4.4-2.8 8.2-6.6 8.8-4.2-.6-6.8-4.2-6.6-8.4.2-3.4 2.2-5.4 3.8-7.4.3 1.7 1 3 2.2 3.4-.4-2.2-.1-4.5.8-6.6z" fill="#F97316" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M12 10.5c1.5 1.8 3.2 3.2 3.2 5.4 0 2-1.4 3.4-3.2 3.8-1.8-.4-3.2-1.8-3.2-3.8 0-2.2 1.7-3.6 3.2-5.4z" fill="#FDBA74" />
        </svg>
      );
    case 'water':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M12 2.5C15.5 7.5 18.5 11.2 18.5 14.8a6.5 6.5 0 0 1-13 0C5.5 11.2 8.5 7.5 12 2.5z" fill="#1D4ED8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M9 14.2a3.2 3.2 0 0 0 2.6 3.2" fill="none" stroke="#60A5FA" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'storm':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="13.8,2.2 5.8,13.5 11.4,13.5 9.6,21.8 18.2,10.2 12.6,10.2" fill="#EAB308" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="13,5.2 8.4,12 12.4,12 11.2,17.8 15.6,11.6 12,11.6" fill="#FEF08A" />
        </svg>
      );
    case 'earth':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,3 19.5,9.5 17.5,19.5 6.5,19.5 4.5,9.5" fill="#92400E" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="12,6 16.5,10.5 15,17 9,17 7.5,10.5" fill="#D97706" />
          <rect x="6.5" y="17.5" width="11" height="2.4" rx="0.6" fill="#78350F" />
        </svg>
      );
    case 'wind':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M3 8.5h12.2a2.4 2.4 0 1 0-2.2-3.3M2.5 12.5h17.2a2.2 2.2 0 1 1-1.8 3.5M5 16.8h9.5a2 2 0 1 1-1.7 3" fill="none" stroke="#7DD3FC" strokeWidth="2.3" strokeLinecap="round" />
        </svg>
      );
    case 'blood':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M12 2.5C15.5 7.5 18.5 11.2 18.5 14.8a6.5 6.5 0 0 1-13 0C5.5 11.2 8.5 7.5 12 2.5z" fill="#DC2626" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M8.8 14a3.2 3.2 0 0 0 2.5 3.1" fill="none" stroke="#FCA5A5" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case 'curse':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5.5 11.5C5.5 7 8.4 4 12 4s6.5 3 6.5 7.5c0 2.4-1 4.2-2.2 5.2V19a1 1 0 0 1-1 1H8.7a1 1 0 0 1-1-1v-2.3C6.5 15.7 5.5 13.9 5.5 11.5z" fill="#9333EA" stroke={INK} strokeWidth="1.5" />
          <circle cx="9.6" cy="11.5" r="1.6" fill="#D8B4FE" />
          <circle cx="14.4" cy="11.5" r="1.6" fill="#D8B4FE" />
        </svg>
      );
    case 'astral':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2 14.4,9.6 22,12 14.4,14.4 12,22 9.6,14.4 2,12 9.6,9.6" fill="#EC4899" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.6" fill="#FBCFE8" />
          <circle cx="5" cy="5" r="1.2" fill="#F472B6" />
          <circle cx="19" cy="19" r="1.2" fill="#F472B6" />
        </svg>
      );
    case 'physical':
    default:
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5 17.5C7.5 9.2 13.5 4.8 20.2 4.8C17.4 10 12.6 14.2 7.8 19.2Z" fill="#FEF08A" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="4" y1="20" x2="8.2" y2="15.8" stroke="#D4A24C" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
}

export function PixelSkillRoleIcon({
  role,
  className = 'w-3 h-3',
}: PixelIconProps & { role: 'spell' | 'skill' | 'summon' | 'heal' | 'guard' | 'buff' | 'debuff' }) {
  switch (role) {
    case 'summon':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="8" cy="9" r="3" fill="#F472B6" stroke={INK} strokeWidth="1.2" />
          <circle cx="16" cy="9" r="3" fill="#FDE68A" stroke={INK} strokeWidth="1.2" />
          <path d="M3.5 19c0-3 2-5 4.5-5s4.5 2 4.5 5M11.5 19c0-3 2-5 4.5-5s4.5 2 4.5 5" fill="#EC4899" stroke={INK} strokeWidth="1.2" />
        </svg>
      );
    case 'heal':
      return <PixelHeartVitalIcon className={className} />;
    case 'guard':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5 4h14v7c0 4.5-3 7.8-7 9.5C8 18.8 5 15.5 5 11V4z" fill="#7DD3FC" stroke={INK} strokeWidth="1.5" />
          <path d="M12 7v9M8 11.5h8" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'debuff':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,21 4.5,12 9,12 9,3.5 15,3.5 15,12 19.5,12" fill="#A855F7" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'buff':
      return <PixelTierUpArrowIcon className={className} />;
    case 'spell':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <line x1="4.5" y1="19.5" x2="16" y2="8" stroke="#D4A24C" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="17.5,2.5 19,6.2 22.5,7.5 19,8.8 17.5,12.5 16,8.8 12.5,7.5 16,6.2" fill="#F472B6" stroke={INK} strokeWidth="1.1" />
        </svg>
      );
    case 'skill':
    default:
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={{ imageRendering: 'pixelated' }} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4.5 17.5C7 9.2 13.5 4.8 20 4.8C17.2 10 12.4 14.2 7.5 19.2Z" fill="#FEF08A" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="4" y1="20" x2="8.2" y2="15.8" stroke="#D4A24C" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
  }
}

export function PixelCanonicalSubtypeIcon({
  subtype,
  className = 'w-4 h-4',
}: PixelIconProps & {
  subtype:
    | 'Fire'
    | 'Earth'
    | 'Storm'
    | 'Hex'
    | 'Astral'
    | 'Water'
    | 'Wind'
    | 'Blood'
    | 'Evade'
    | 'Heal'
    | 'Ward'
    | 'Cleanse'
    | 'Stab'
    | 'Crush'
    | 'Slash'
    | 'Poison'
    | 'Shielded'
    | 'Guard';
}) {
  switch (subtype) {
    case 'Fire':
      return <PixelElementIcon element="fire" className={className} />;
    case 'Earth':
      return <PixelElementIcon element="earth" className={className} />;
    case 'Storm':
      return <PixelElementIcon element="storm" className={className} />;
    case 'Hex':
      return <PixelElementIcon element="curse" className={className} />;
    case 'Astral':
      return <PixelElementIcon element="astral" className={className} />;
    case 'Water':
      return <PixelElementIcon element="water" className={className} />;
    case 'Wind':
      return <PixelElementIcon element="wind" className={className} />;
    case 'Blood':
      return <PixelElementIcon element="blood" className={className} />;
    case 'Heal':
      return <PixelHeartVitalIcon className={className} />;
    case 'Ward':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={{ imageRendering: 'pixelated' }} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2.2 20,6.5 19,15 12,21.8 5,15 4,6.5" fill="#1D4ED8" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="12,5.6 16.6,8.4 16,14 12,18.2 8,14 7.4,8.4" fill="#7DD3FC" stroke={INK} strokeWidth="1.1" />
          <rect x="10.8" y="9.2" width="2.4" height="5.6" fill="#FFFFFF" />
        </svg>
      );
    case 'Evade':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={{ imageRendering: 'pixelated' }} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M3 8.5H15A2.5 2.5 0 1 0 12.5 6" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M3 8.5H15A2.5 2.5 0 1 0 12.5 6" fill="none" stroke="#7DD3FC" strokeWidth="2" strokeLinecap="round" />
          <path d="M2 13H19A2.4 2.4 0 1 1 16.5 15.5" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" />
          <path d="M2 13H19A2.4 2.4 0 1 1 16.5 15.5" fill="none" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'Cleanse':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={{ imageRendering: 'pixelated' }} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2 14.5,9.5 22,12 14.5,14.5 12,22 9.5,14.5 2,12 9.5,9.5" fill="#FDE047" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.8" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
        </svg>
      );
    case 'Stab':
      return <PixelPhysicalSubtypeIcon subtype="stab" className={className} />;
    case 'Crush':
      return <PixelPhysicalSubtypeIcon subtype="crush" className={className} />;
    case 'Slash':
      return <PixelPhysicalSubtypeIcon subtype="slash" className={className} />;
    case 'Poison':
      return <PixelPhysicalSubtypeIcon subtype="poison" className={className} />;
    case 'Guard':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={{ imageRendering: 'pixelated' }} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4.5 3.5H19.5V11.8C19.5 16.6 12 20.8 12 20.8C12 20.8 4.5 16.6 4.5 11.8V3.5Z" fill="#D4A24C" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M7.2 6H16.8V11.4C16.8 14.6 12 17.6 12 17.6C12 17.6 7.2 14.6 7.2 11.4V6Z" fill="#334155" stroke={INK} strokeWidth="1.1" />
          <rect x="11" y="7.5" width="2" height="7.5" fill="#FDE68A" />
        </svg>
      );
    case 'Shielded':
    default:
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" style={{ imageRendering: 'pixelated' }} className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5 4H19V11.5C19 16.2 12 20.5 12 20.5C12 20.5 5 16.2 5 11.5V4Z" fill="#FDE68A" stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M12 7V16M8.5 11.5H15.5" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
}

export function PixelMeditateLotusIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <path d="M12 4.5c2.2 3.2 2.8 7.5 0 11-2.8-3.5-2.2-7.8 0-11z" fill="#5EEAD4" stroke={INK} strokeWidth="1.3" />
      <path d="M6.5 7.8c3 2 4.5 5.2 4.2 8.2-3-.4-5.2-3.5-4.2-8.2z" fill="#2DD4BF" stroke={INK} strokeWidth="1.3" />
      <path d="M17.5 7.8c-3 2-4.5 5.2-4.2 8.2 3-.4 5.2-3.5 4.2-8.2z" fill="#2DD4BF" stroke={INK} strokeWidth="1.3" />
      <rect x="6" y="16.5" width="12" height="3" rx="1.2" fill="#D4A24C" stroke={INK} strokeWidth="1.2" />
      <circle cx="12" cy="2.6" r="1.1" fill="#FEF08A" />
    </svg>
  );
}

export function PixelRetreatWingIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <path d="M4 17c4-7 10-12 17-12-2 4.5-5 7-9 8.5l4 1.5c-3 2.5-6.8 3.5-10 3.5L4 17z" fill="#E2E8F0" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M2 8.5h5.5M2.5 12h4" stroke="#38BDF8" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function PixelSalvageMaterialIcon({
  materialId,
  className = 'w-4 h-4',
}: PixelIconProps & { materialId: SalvageMaterialId }) {
  switch (materialId) {
    case 'sun_scorched_orichalcum':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="4.5,11 10.5,6.5 19.5,10 15.5,17.5 6.5,17.5" fill="#F59E0B" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="7,11.2 11,8 17,10.5 14,13.5" fill="#FEF08A" />
        </svg>
      );
    case 'desert_glass_dust':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M9 3h6v3.2l3.8 4.2v7.6a2 2 0 0 1-2 2H7.2a2 2 0 0 1-2-2v-7.6L9 6.2V3z" fill="#FDE047" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="8.5" y="2.8" width="7" height="2.4" rx="0.6" fill="#9E5626" />
          <circle cx="10.5" cy="14" r="1.8" fill="#FEF9C3" />
        </svg>
      );
    case 'tide_worn_pearl_shards':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="12" cy="12" r="8" fill="#38BDF8" stroke={INK} strokeWidth="1.5" />
          <circle cx="10" cy="9.5" r="2.6" fill="#F0F9FF" />
        </svg>
      );
    case 'sea_salt_mist_dust':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M9 3h6v3.2l3.5 4.2v7.6a2 2 0 0 1-2 2H7.5a2 2 0 0 1-2-2v-7.6L9 6.2V3z" fill="#2DD4BF" stroke={INK} strokeWidth="1.5" />
          <rect x="8.5" y="2.8" width="7" height="2.4" rx="0.6" fill="#CBD5E1" />
          <path d="M8.5 13.5h7" stroke="#99F6E4" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'frost_iron_ore':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="5,10 10.5,4.5 19,8 17.5,18.5 7,19.5" fill="#475569" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="10.5,6 15,10.5 11.5,15.5 8,11.5" fill="#60A5FA" />
        </svg>
      );
    case 'peak_crystal_dust':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2.5 17.5,9.5 15.5,19.5 8.5,19.5 6.5,9.5" fill="#67E8F9" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="12,4.5 14.5,10 13,18 11,18 9.5,10" fill="#ECFEFF" />
        </svg>
      );
    case 'ancient_oak_resin':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M12 3.5c3.5 4.5 6 8.2 6 11.8a6 6 0 0 1-12 0C6 11.7 8.5 8 12 3.5z" fill="#10B981" stroke={INK} strokeWidth="1.5" />
          <circle cx="10.2" cy="13.5" r="2" fill="#D1FAE5" />
        </svg>
      );
    case 'astral_dust':
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M9 3h6v3.2l3.8 4.2v7.6a2 2 0 0 1-2 2H7.2a2 2 0 0 1-2-2v-7.6L9 6.2V3z" fill="#6366F1" stroke={INK} strokeWidth="1.5" />
          <rect x="8.5" y="2.8" width="7" height="2.4" rx="0.6" fill="#D4A24C" />
          <circle cx="12" cy="14" r="2" fill="#FEF08A" />
        </svg>
      );
    case 'void_star_fragments':
    default:
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2.5 14.4,9.6 21.5,12 14.4,14.4 12,21.5 9.6,14.4 2.5,12 9.6,9.6" fill="#A855F7" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.4" fill="#FDF4FF" />
        </svg>
      );
  }
}

export function PixelRuneAnvilIcon({ className = 'w-14 h-14' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="bastion_crafting_forge_bldg"
      className={className}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="16,3 20.5,8 16,13 11.5,8" fill="#38BDF8" stroke={INK} strokeWidth="1.4" />
          <polygon points="16,5 18.4,8 16,11 13.6,8" fill="#E0F2FE" />
          <circle cx="8" cy="8.5" r="1.3" fill="#FDE047" />
          <circle cx="24" cy="9.5" r="1.3" fill="#E879F9" />
          <path d="M5 15h21l-3.5 4.5H9L5 15z" fill="#94A3B8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="10.5" y="19.5" width="10" height="4.5" fill="#475569" stroke={INK} strokeWidth="1.4" />
          <rect x="6.5" y="24" width="18" height="4" rx="1" fill="#1E293B" stroke="#D4A24C" strokeWidth="1.4" />
        </svg>
      }
    />
  );
}

export function PixelShrineStatueIcon({
  className = 'w-12 h-12',
  onCooldown = false,
}: PixelIconProps & { onCooldown?: boolean }) {
  return (
    <HdEnvSymbolIcon
      envKey="struct_shrine_fountain"
      className={className}
      extraClass={onCooldown ? 'grayscale opacity-70' : ''}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="16,3 20,10 16,15 12,10" fill={onCooldown ? '#64748B' : '#38BDF8'} stroke={INK} strokeWidth="1.5" />
          <circle cx="16" cy="9.5" r="2.2" fill={onCooldown ? '#CBD5E1' : '#FEF08A'} />
          <rect x="11.5" y="15" width="9" height="5" rx="1" fill="#64748B" stroke={INK} strokeWidth="1.4" />
          <rect x="8" y="20" width="16" height="4.5" rx="1" fill="#475569" stroke={INK} strokeWidth="1.4" />
          <rect x="6" y="24.5" width="20" height="3.5" rx="1" fill="#334155" stroke={onCooldown ? '#64748B' : '#38BDF8'} strokeWidth="1.3" />
        </svg>
      }
    />
  );
}

export function PixelObeliskMonolithIcon({
  className = 'w-12 h-12',
  activated = false,
}: PixelIconProps & { activated?: boolean }) {
  return (
    <HdEnvSymbolIcon
      envKey="struct_obelisk"
      className={className}
      extraClass={activated ? 'brightness-110 drop-shadow-[0_0_8px_rgba(251,191,36,0.65)]' : ''}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="16,3 20.5,8.5 21.5,24 10.5,24 11.5,8.5" fill="#57534E" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="16" y1="9" x2="16" y2="21" stroke={activated ? '#F59E0B' : '#94A3B8'} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="16" cy="11.5" r="2.1" fill={activated ? '#FEF08A' : '#E2E8F0'} />
          <rect x="8.5" y="24" width="15" height="4" rx="1" fill="#292524" stroke={INK} strokeWidth="1.4" />
        </svg>
      }
    />
  );
}

export function PixelTownHallCrestIcon({ className = 'w-12 h-12' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="struct_town_citadel"
      className={className}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <rect x="7.5" y="5.5" width="3.5" height="7" fill="#64748B" stroke={INK} strokeWidth="1.3" />
          <polygon points="7.5,4 11.5,4.8 7.5,6" fill="#DC2626" />
          <polygon points="5,15.5 16,7.5 27,15.5" fill="#10B981" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="6.5" y="15.5" width="19" height="12.5" rx="1" fill="#78716C" stroke={INK} strokeWidth="1.5" />
          <path d="M13 28V20.5a3 3 0 0 1 6 0V28H13z" fill="#F59E0B" stroke={INK} strokeWidth="1.3" />
          <rect x="8.8" y="19" width="3" height="3.2" rx="0.5" fill="#FDE047" stroke={INK} strokeWidth="0.9" />
          <rect x="20.2" y="19" width="3" height="3.2" rx="0.5" fill="#FDE047" stroke={INK} strokeWidth="0.9" />
        </svg>
      }
    />
  );
}

export function PixelPeddlerWagonIcon({ className = 'w-12 h-12' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="prop_merchant_wagon"
      className={className}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M6.5 17V12c0-3.5 3.5-5.5 9.5-5.5S25.5 8.5 25.5 12v5H6.5z" fill="#7C3AED" stroke={INK} strokeWidth="1.5" />
          <rect x="5.5" y="17" width="21" height="5" rx="1" fill="#92400E" stroke={INK} strokeWidth="1.5" />
          <circle cx="9.5" cy="24.5" r="3" fill="#451A03" stroke="#FBBF24" strokeWidth="1.4" />
          <circle cx="22.5" cy="24.5" r="3" fill="#451A03" stroke="#FBBF24" strokeWidth="1.4" />
          <circle cx="26.5" cy="15.5" r="1.8" fill="#FDE047" stroke={INK} strokeWidth="1" />
        </svg>
      }
    />
  );
}

export function PixelAmbushWagonIcon({ className = 'w-12 h-12' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="prop_merchant_wagon"
      className={className}
      extraClass="drop-shadow-[0_0_8px_rgba(239,68,68,0.75)] saturate-150"
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5.5 5.5l11 11M26.5 5.5l-11 11" stroke="#E2E8F0" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="6" y="15.5" width="20" height="12" rx="1.5" fill="#92400E" stroke={INK} strokeWidth="1.6" />
          <rect x="6" y="15.5" width="20" height="3.5" fill="#D97706" stroke={INK} strokeWidth="1.2" />
          <rect x="14.2" y="17.5" width="3.6" height="4.2" rx="0.6" fill="#FDE047" stroke={INK} strokeWidth="1" />
          <circle cx="16" cy="11.5" r="2.4" fill="#EF4444" stroke={INK} strokeWidth="1.2" />
        </svg>
      }
    />
  );
}

export function PixelAstralSpireIcon({ className = 'w-12 h-12' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="struct_astral_spire"
      className={className}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="16,2.5 20.5,14 23,27.5 9,27.5 11.5,14" fill="#7E22CE" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="16,4.5 17.8,14 19,25 13,25 14.2,14" fill="#C084FC" />
          <circle cx="16" cy="12" r="2.3" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="0.9" />
          <circle cx="7" cy="8.5" r="1.4" fill="#FDE047" />
          <circle cx="25" cy="7" r="1.4" fill="#38BDF8" />
        </svg>
      }
    />
  );
}

export function PixelPaleBastionIcon({ className = 'w-12 h-12' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="struct_pale_bastion"
      className={className}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <rect x="6" y="13.5" width="5.5" height="14" fill="#475569" stroke={INK} strokeWidth="1.4" />
          <rect x="20.5" y="13.5" width="5.5" height="14" fill="#475569" stroke={INK} strokeWidth="1.4" />
          <polygon points="16,3.5 21,9.5 21,27.5 11,27.5 11,9.5" fill="#64748B" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M13.5 27.5V21a2.5 2.5 0 0 1 5 0v6.5h-5z" fill="#090D16" stroke={INK} strokeWidth="1.2" />
          <circle cx="16" cy="13.5" r="1.8" fill="#38BDF8" />
        </svg>
      }
    />
  );
}

export function PixelTartarusGateIcon({
  className = 'w-12 h-12',
  unlocked = false,
}: PixelIconProps & { unlocked?: boolean }) {
  return (
    <HdEnvSymbolIcon
      envKey="struct_gates_tartarus"
      className={className}
      extraClass={unlocked ? 'drop-shadow-[0_0_8px_rgba(192,38,211,0.7)]' : 'grayscale opacity-75'}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <rect x="6" y="5" width="20" height="23" rx="1.5" fill="#0F0720" stroke={INK} strokeWidth="1.6" />
          <rect x="6" y="5" width="4.5" height="23" fill={unlocked ? '#6B21A8' : '#292524'} stroke={INK} strokeWidth="1.3" />
          <rect x="21.5" y="5" width="4.5" height="23" fill={unlocked ? '#6B21A8' : '#292524'} stroke={INK} strokeWidth="1.3" />
          <rect x="5" y="4.5" width="22" height="4.5" rx="1" fill={unlocked ? '#9333EA' : '#44403C'} stroke={INK} strokeWidth="1.3" />
          <ellipse cx="16" cy="18.5" rx="3.4" ry="5.2" fill={unlocked ? '#C026D3' : '#57534E'} />
          <ellipse cx="16" cy="18.5" rx="1.6" ry="3" fill={unlocked ? '#FDF4FF' : '#A8A29E'} />
        </svg>
      }
    />
  );
}

export function PixelColosseumIcon({ className = 'w-12 h-12' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="struct_colosseum"
      className={className}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <line x1="16" y1="4.5" x2="16" y2="11" stroke="#CBD5E1" strokeWidth="1.5" />
          <polygon points="16,4.5 22,6.2 16,8" fill="#DC2626" />
          <path d="M4 11h24v12.5c0 2-3.5 3.5-12 3.5S4 25.5 4 23.5V11z" fill="#D97706" stroke={INK} strokeWidth="1.5" />
          <rect x="4" y="10.5" width="24" height="3.8" rx="1" fill="#FDE68A" stroke={INK} strokeWidth="1.3" />
          <path d="M7.5 22v-4.2a1.5 1.5 0 0 1 3 0V22M14.5 22v-4.2a1.5 1.5 0 0 1 3 0V22M21.5 22v-4.2a1.5 1.5 0 0 1 3 0V22" fill="#1C1917" />
        </svg>
      }
    />
  );
}

export function PixelStygianRiftIcon({ className = 'w-12 h-12' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="struct_portal_hell"
      className={className}
      fallback={
        <svg viewBox="0 0 32 32" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <ellipse cx="16" cy="16" rx="8.8" ry="12" fill="#581C87" stroke={INK} strokeWidth="1.6" />
          <ellipse cx="16" cy="16" rx="6" ry="9" fill="#C026D3" />
          <ellipse cx="16" cy="16" rx="3" ry="6" fill="#1E0936" />
          <ellipse cx="16" cy="16" rx="1.4" ry="3.8" fill="#FDF4FF" />
          <circle cx="5.5" cy="8.5" r="1.4" fill="#F0ABFC" />
          <circle cx="26.5" cy="22.5" r="1.4" fill="#E879F9" />
        </svg>
      }
    />
  );
}

export function PixelSunIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_sun_day"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M12 2.2v2.4M12 19.4v2.4M2.2 12h2.4M19.4 12h2.4M5 5l1.7 1.7M17.3 17.3L19 19M19 5l-1.7 1.7M6.7 17.3L5 19" stroke="#F59E0B" strokeWidth="2.1" strokeLinecap="round" />
          <circle cx="12" cy="12" r="5" fill="#F59E0B" stroke={INK} strokeWidth="1.3" />
          <circle cx="12" cy="12" r="3" fill="#FEF08A" />
        </svg>
      }
    />
  );
}

export function PixelMoonIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_moon_night"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M15.2 4.2A7.8 7.8 0 1 0 19.8 17a6.4 6.4 0 0 1-4.6-12.8z" fill="#818CF8" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="17.5" cy="7.5" r="1.2" fill="#FEF08A" />
          <circle cx="19.5" cy="12" r="0.9" fill="#BAE6FD" />
        </svg>
      }
    />
  );
}

export function PixelXpSparkleIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_astral_star"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2 14.5,9.5 22,12 14.5,14.5 12,22 9.5,14.5 2,12 9.5,9.5" fill="#FBBF24" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="2.6" fill="#FFFFFF" />
          <circle cx="18.5" cy="5.5" r="1.3" fill="#FEF08A" />
          <circle cx="5.5" cy="18.5" r="1.2" fill="#BAE6FD" />
        </svg>
      }
    />
  );
}

export function PixelSwordSlashIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_sword_slash"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="19.5,3.5 20.5,7 9.5,18 6,14.5 17,3.5" fill="#E2E8F0" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="5" y1="13" x2="11" y2="19" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="6.5" y1="17.5" x2="3.5" y2="20.5" stroke="#92400E" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      }
    />
  );
}

export function PixelLootChestIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdItemSymbolIcon
      itemKey="item_treasure_chest"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <rect x="3" y="5.5" width="18" height="13.5" rx="2.2" fill="#92400E" stroke={INK} strokeWidth="1.6" />
          <line x1="3" y1="11" x2="21" y2="11" stroke="#F59E0B" strokeWidth="2.2" />
          <rect x="6" y="5.5" width="2.2" height="13.5" fill="#D97706" />
          <rect x="15.8" y="5.5" width="2.2" height="13.5" fill="#D97706" />
          <rect x="10" y="9" width="4" height="4.5" rx="0.8" fill="#FDE047" stroke={INK} strokeWidth="1.2" />
        </svg>
      }
    />
  );
}

export function PixelLevelStarIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_astral_star"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,2.5 14.9,8.5 21.5,9.4 16.7,14 17.9,20.6 12,17.5 6.1,20.6 7.3,14 2.5,9.4 9.1,8.5" fill="#FBBF24" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="12,5.5 13.7,9.6 18,10.2 14.9,13.2 15.6,17.4 12,15.4 8.4,17.4 9.1,13.2 6,10.2 10.3,9.6" fill="#FEF08A" opacity="0.6" />
        </svg>
      }
    />
  );
}

export function PixelFlaskCauldronIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdItemSymbolIcon
      itemKey="item_cleansing_potion"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M9.5 3.5h5v4.2l4.8 7.5A3 3 0 0 1 16.8 20H7.2a3 3 0 0 1-2.5-4.8l4.8-7.5V3.5z" fill="#E2E8F0" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="8.5" y1="3.5" x2="15.5" y2="3.5" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M6.8 14.5h10.4l1 1.6a1.8 1.8 0 0 1-1.5 2.7H7.3a1.8 1.8 0 0 1-1.5-2.7l1-1.6z" fill="#10B981" />
          <circle cx="10.2" cy="16.2" r="1.1" fill="#D1FAE5" />
        </svg>
      }
    />
  );
}

export function PixelStoreStallIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_store"
      className={className}
      fallback={
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          style={{ imageRendering: 'pixelated' }}
          className={`${className} pixelated shrink-0`}
          aria-hidden="true"
        >
          <rect x="3" y="8" width="18" height="12" rx="1.5" fill="#451A03" stroke="#090d16" strokeWidth="1.5" />
          <path d="M4 8.5C4 5.5 7 4 12 4s8 1.5 8 4.5H4z" fill="#78350F" stroke="#090d16" strokeWidth="1.4" />
          <rect x="3.5" y="9" width="17" height="2" fill="#D4A24C" />
          <rect x="10" y="9" width="4" height="5" fill="#B91C1C" stroke="#090d16" strokeWidth="1" />
          <rect x="11" y="10.5" width="2" height="2" fill="#FDE047" />
        </svg>
      }
    />
  );
}

export function PixelAstralWebIcon({ className = 'w-5 h-5' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_astral_web"
      className={className}
      fallback={
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          style={{ imageRendering: 'pixelated' }}
          className={`${className} pixelated shrink-0`}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8.5" fill="none" stroke="#D4A24C" strokeWidth="1.6" />
          <circle cx="12" cy="12" r="5.5" fill="#312E81" stroke="#090d16" strokeWidth="1.2" />
          <line x1="7" y1="8" x2="17" y2="16" stroke="#38BDF8" strokeWidth="1.1" />
          <line x1="17" y1="8" x2="7" y2="16" stroke="#38BDF8" strokeWidth="1.1" />
          <rect x="11" y="3" width="2" height="2" fill="#7DD3FC" />
          <rect x="11" y="19" width="2" height="2" fill="#7DD3FC" />
          <rect x="10.5" y="10.5" width="3" height="3" fill="#E0F2FE" />
        </svg>
      }
    />
  );
}

export function PixelLightningBoltIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_lightning_bolt"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="13.8,2.2 5.5,13.5 11.4,13.5 9.6,21.8 18.5,10.2 12.6,10.2" fill="#FACC15" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="13,5.5 8.5,12 12.5,12 11.5,17.2 15.5,11.6 12,11.6" fill="#FFFFFF" opacity="0.7" />
        </svg>
      }
    />
  );
}

export function PixelCompassMapIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_compass_reset"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="12" cy="12" r="9.2" fill="#B45309" stroke={INK} strokeWidth="1.6" />
          <circle cx="12" cy="12" r="6.8" fill="#1E293B" />
          <polygon points="15.8,8.2 13.4,13.4 8.2,15.8 10.6,10.6" fill="#EF4444" />
          <polygon points="12,12 13.4,13.4 8.2,15.8 10.6,10.6" fill="#CBD5E1" />
          <circle cx="12" cy="12" r="1.5" fill="#FDE047" />
        </svg>
      }
    />
  );
}

export function PixelMapPinIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <path d="M12 2.5a6.8 6.8 0 0 1 6.8 6.8c0 4.8-6.8 12.2-6.8 12.2S5.2 14.1 5.2 9.3A6.8 6.8 0 0 1 12 2.5z" fill="#EF4444" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="12" cy="9.2" r="2.4" fill="#FEF08A" />
    </svg>
  );
}

export function PixelEyeSightIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_eye_sight"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M2.5 12C5 7.5 8.5 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-6 6.5-9.5 6.5S5 16.5 2.5 12z" fill="#F8FAFC" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3.8" fill="#0EA5E9" stroke={INK} strokeWidth="1" />
          <circle cx="12" cy="12" r="1.6" fill={INK} />
          <circle cx="10.8" cy="10.6" r="0.9" fill="#FFFFFF" />
        </svg>
      }
    />
  );
}

export function PixelShieldGuardIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_shield_guard"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4.5 4h15v7c0 4.8-3.4 8.2-7.5 9.8-4.1-1.6-7.5-5-7.5-9.8V4z" fill="#64748B" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M12 6.8v11.4M7.5 11.2h9" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      }
    />
  );
}

export function PixelShieldAlertIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_shield_guard"
      className={className}
      extraClass="drop-shadow-[0_0_5px_rgba(239,68,68,0.85)]"
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M4.5 4h15v7c0 4.8-3.4 8.2-7.5 9.8-4.1-1.6-7.5-5-7.5-9.8V4z" fill="#991B1B" stroke="#F59E0B" strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="12" y1="7.5" x2="12" y2="12.5" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="16" r="1.2" fill="#FEF08A" />
        </svg>
      }
    />
  );
}

export function PixelDropletTearIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <path d="M12 3C15.5 8 18 11.4 18 14.8a6 6 0 0 1-12 0C6 11.4 8.5 8 12 3z" fill="#0EA5E9" stroke={INK} strokeWidth="1.6" />
      <path d="M9.2 14.5a2.6 2.6 0 0 0 2 2.6" fill="none" stroke="#E0F2FE" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function PixelCrosshairTargetIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_crosshair_target"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="12" cy="12" r="7.5" fill="none" stroke="#F59E0B" strokeWidth="2" />
          <path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="12" r="2.2" fill="#EF4444" />
        </svg>
      }
    />
  );
}

export function PixelBookTomeIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_encyclopaedia"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M3 6c3-1.2 6-1 9 .8 3-1.8 6-2 9-.8v12.5c-3-1.2-6-1-9 .8-3-1.8-6-2-9-.8V6z" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.7" strokeLinejoin="round" />
          <line x1="12" y1="6.8" x2="12" y2="19.3" stroke="#92400E" strokeWidth="1.6" />
          <path d="M5.5 9.5h4M5.5 12.5h4M14.5 9.5h4M14.5 12.5h4" stroke="#78350F" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      }
    />
  );
}

export function PixelPaletteBrushIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_wardrobe"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.6 0 2.5-1 2.5-2.2 0-1-.5-1.6-.5-2.2 0-.8.7-1.4 1.8-1.4h2.2c2.2 0 3.5-1.5 3.5-3.7A8.5 8.5 0 0 0 12 3.5z" fill="#D97706" stroke={INK} strokeWidth="1.5" />
          <circle cx="8" cy="10" r="1.4" fill="#EF4444" />
          <circle cx="12" cy="7.5" r="1.4" fill="#38BDF8" />
          <circle cx="16" cy="9.8" r="1.4" fill="#22C55E" />
          <circle cx="9.2" cy="14.5" r="1.4" fill="#FDE047" />
        </svg>
      }
    />
  );
}

export function PixelLandmarkPillarIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdEnvSymbolIcon
      envKey="struct_forum"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="3,8.5 12,3.5 21,8.5" fill="#F8FAFC" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <rect x="4" y="8.5" width="16" height="2.4" fill="#CBD5E1" stroke={INK} strokeWidth="1.1" />
          <rect x="5.5" y="11" width="2.8" height="8" fill="#CBD5E1" stroke={INK} strokeWidth="1" />
          <rect x="10.6" y="11" width="2.8" height="8" fill="#CBD5E1" stroke={INK} strokeWidth="1" />
          <rect x="15.7" y="11" width="2.8" height="8" fill="#CBD5E1" stroke={INK} strokeWidth="1" />
          <rect x="3.5" y="19" width="17" height="2.6" rx="0.6" fill="#94A3B8" stroke={INK} strokeWidth="1.2" />
        </svg>
      }
    />
  );
}

export function PixelLayersDeckIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_deck_builder"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <polygon points="12,3.5 20.5,8 12,12.5 3.5,8" fill="#FDE047" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
          <polyline points="3.5,12 12,16.5 20.5,12" fill="none" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <polyline points="3.5,16 12,20.5 20.5,16" fill="none" stroke="#A855F7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      }
    />
  );
}

export function PixelWandStaffIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_skills"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <line x1="4" y1="20" x2="15" y2="9" stroke="#92400E" strokeWidth="2.8" strokeLinecap="round" />
          <polygon points="17.5,2.8 19.2,6 22.5,7.2 19.2,8.4 17.5,11.8 15.8,8.4 12.5,7.2 15.8,6" fill="#C084FC" stroke={INK} strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="17.5" cy="7.2" r="1.4" fill="#F5D0FE" />
        </svg>
      }
    />
  );
}

export function PixelUsersGuildIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_users_guild"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="9.2" cy="8" r="3.4" fill="#FDE68A" stroke={INK} strokeWidth="1.4" />
          <path d="M3.2 19.5c0-3.4 2.7-5.8 6-5.8s6 2.4 6 5.8H3.2z" fill="#3B82F6" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="16.5" cy="9" r="2.7" fill="#CBD5E1" stroke={INK} strokeWidth="1.3" />
          <path d="M15.2 19.5h5.8c0-2.6-1.8-4.5-4.3-4.7" fill="#64748B" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
        </svg>
      }
    />
  );
}

export function PixelActivityPulseIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <rect x="2.5" y="4" width="19" height="16" rx="2.5" fill="#1E293B" stroke={INK} strokeWidth="1.5" />
      <polyline points="4.5,12.5 8,12.5 10.2,7.2 13.5,16.8 16.2,9.5 18,12.5 19.8,12.5" fill="none" stroke="#34D399" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PixelCheckSealIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#10B981" stroke={INK} strokeWidth="1.6" />
      <polyline points="7.5,12.5 10.6,15.5 16.8,8.8" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function PixelTimerClockIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_hourglass_timer"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <line x1="12" y1="2.5" x2="12" y2="5" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="12" cy="13" r="8" fill="#0F172A" stroke="#D97706" strokeWidth="2.2" />
          <polyline points="12,8.5 12,13 15.5,15" fill="none" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      }
    />
  );
}

export function PixelInfoBadgeIcon({ className = 'w-3.5 h-3.5' }: PixelIconProps) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="#334155" stroke={INK} strokeWidth="1.6" />
      <circle cx="12" cy="7.5" r="1.4" fill="#FDE047" />
      <line x1="12" y1="11" x2="12" y2="17.2" stroke="#F8FAFC" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function PixelUserPortraitIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_classes"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <circle cx="12" cy="8.2" r="4.2" fill="#E8C29B" stroke={INK} strokeWidth="1.5" />
          <path d="M8 6.8c1-2.5 7-2.5 8 0" fill="none" stroke="#D4A24C" strokeWidth="2" strokeLinecap="round" />
          <path d="M4.5 20.5c0-3.8 3.2-6.5 7.5-6.5s7.5 2.7 7.5 6.5H4.5z" fill="#475569" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      }
    />
  );
}

export function PixelWindGustIcon({ className = 'w-4 h-4' }: PixelIconProps) {
  return (
    <HdUiSymbolIcon
      iconKey="icon_wind_gust"
      className={className}
      fallback={
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M3 8.5h12a2.5 2.5 0 1 0-2.3-3.5M3 13.5h16a2.3 2.3 0 1 1-1.9 3.6M5 18h8" fill="none" stroke="#7DD3FC" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      }
    />
  );
}

export type ShowcaseCategoryIconKind =
  | 'offensive'
  | 'ward'
  | 'buff'
  | 'debuff'
  | 'healing'
  | 'cleanse';

export function PixelShowcaseCategoryIcon({
  category,
  className = 'w-3.5 h-3.5',
}: {
  category: ShowcaseCategoryIconKind;
  className?: string;
}) {
  const svgProps = {
    viewBox: '0 0 16 16',
    shapeRendering: 'crispEdges' as const,
    style: { imageRendering: 'pixelated' as const },
    className: `${className} pixelated shrink-0`,
    'aria-hidden': true as const,
  };

  switch (category) {
    case 'offensive':
      // Pixel crimson/ivory crossed strike blade
      return (
        <svg {...svgProps}>
          <rect x="10" y="2" width="4" height="4" fill="#090D16" />
          <rect x="8" y="4" width="4" height="4" fill="#090D16" />
          <rect x="6" y="6" width="4" height="4" fill="#090D16" />
          <rect x="4" y="8" width="4" height="4" fill="#090D16" />
          <rect x="2" y="10" width="4" height="4" fill="#090D16" />
          <rect x="11" y="3" width="2" height="2" fill="#FCA5A5" />
          <rect x="9" y="5" width="2" height="2" fill="#F87171" />
          <rect x="7" y="7" width="2" height="2" fill="#EF4444" />
          <rect x="5" y="9" width="2" height="2" fill="#F59E0B" />
          <rect x="3" y="11" width="2" height="2" fill="#92400E" />
          <rect x="3" y="8" width="2" height="2" fill="#FBBF24" />
          <rect x="6" y="11" width="2" height="2" fill="#FBBF24" />
        </svg>
      );
    case 'ward':
      // Pixel hexagonal arcane Ward barrier
      return (
        <svg {...svgProps}>
          <rect x="5" y="1" width="6" height="2" fill="#090D16" />
          <rect x="2" y="3" width="12" height="7" fill="#090D16" />
          <rect x="4" y="10" width="8" height="3" fill="#090D16" />
          <rect x="6" y="13" width="4" height="2" fill="#090D16" />
          <rect x="5" y="2" width="6" height="1" fill="#BAE6FD" />
          <rect x="3" y="3" width="10" height="6" fill="#0284C7" />
          <rect x="5" y="4" width="6" height="4" fill="#38BDF8" />
          <rect x="7" y="5" width="2" height="2" fill="#E0F2FE" />
          <rect x="5" y="9" width="6" height="3" fill="#0369A1" />
          <rect x="7" y="12" width="2" height="2" fill="#38BDF8" />
        </svg>
      );
    case 'buff':
      // Pixel ascending gold/emerald empowerment chevrons
      return (
        <svg {...svgProps}>
          <rect x="6" y="2" width="4" height="2" fill="#090D16" />
          <rect x="4" y="4" width="8" height="3" fill="#090D16" />
          <rect x="2" y="7" width="12" height="3" fill="#090D16" />
          <rect x="4" y="10" width="8" height="4" fill="#090D16" />
          <rect x="7" y="3" width="2" height="2" fill="#FEF08A" />
          <rect x="5" y="5" width="2" height="2" fill="#FBBF24" />
          <rect x="9" y="5" width="2" height="2" fill="#FBBF24" />
          <rect x="3" y="7" width="2" height="2" fill="#D97706" />
          <rect x="11" y="7" width="2" height="2" fill="#D97706" />
          <rect x="7" y="8" width="2" height="2" fill="#FEF08A" />
          <rect x="5" y="10" width="2" height="3" fill="#F59E0B" />
          <rect x="9" y="10" width="2" height="3" fill="#F59E0B" />
        </svg>
      );
    case 'debuff':
      // Pixel descending violet/crimson hex chevron
      return (
        <svg {...svgProps}>
          <rect x="4" y="2" width="8" height="4" fill="#090D16" />
          <rect x="2" y="6" width="12" height="3" fill="#090D16" />
          <rect x="4" y="9" width="8" height="3" fill="#090D16" />
          <rect x="6" y="12" width="4" height="2" fill="#090D16" />
          <rect x="5" y="3" width="2" height="3" fill="#9333EA" />
          <rect x="9" y="3" width="2" height="3" fill="#9333EA" />
          <rect x="3" y="7" width="2" height="2" fill="#A855F7" />
          <rect x="11" y="7" width="2" height="2" fill="#A855F7" />
          <rect x="7" y="6" width="2" height="2" fill="#F0ABFC" />
          <rect x="5" y="9" width="2" height="2" fill="#C084FC" />
          <rect x="9" y="9" width="2" height="2" fill="#C084FC" />
          <rect x="7" y="11" width="2" height="2" fill="#F43F5E" />
        </svg>
      );
    case 'healing':
      // Pixel emerald/ivory restorative cross
      return (
        <svg {...svgProps}>
          <rect x="5" y="1" width="6" height="14" fill="#090D16" />
          <rect x="1" y="5" width="14" height="6" fill="#090D16" />
          <rect x="6" y="2" width="4" height="12" fill="#10B981" />
          <rect x="2" y="6" width="12" height="4" fill="#10B981" />
          <rect x="7" y="3" width="2" height="10" fill="#6EE7B7" />
          <rect x="3" y="7" width="10" height="2" fill="#6EE7B7" />
          <rect x="7" y="7" width="2" height="2" fill="#ECFDF5" />
        </svg>
      );
    case 'cleanse':
      // Pixel aqua/white purifying star-spark
      return (
        <svg {...svgProps}>
          <rect x="6" y="1" width="4" height="14" fill="#090D16" />
          <rect x="1" y="6" width="14" height="4" fill="#090D16" />
          <rect x="4" y="4" width="8" height="8" fill="#090D16" />
          <rect x="7" y="2" width="2" height="12" fill="#22D3EE" />
          <rect x="2" y="7" width="12" height="2" fill="#22D3EE" />
          <rect x="5" y="5" width="6" height="6" fill="#67E8F9" />
          <rect x="7" y="6" width="2" height="4" fill="#FFFFFF" />
          <rect x="6" y="7" width="4" height="2" fill="#FFFFFF" />
        </svg>
      );
  }
}

export type PhysicalSubtypeIconId = 'stab' | 'crush' | 'slash' | 'poison' | 'guard';

export function PixelPhysicalSubtypeIcon({
  subtype,
  className = 'w-4 h-4',
}: PixelIconProps & { subtype: PhysicalSubtypeIconId }) {
  switch (subtype) {
    case 'stab':
      // Piercing Spear in yellow sorbet + warm bronze shaft
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <line x1="3.5" y1="20.5" x2="15.5" y2="8.5" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <line x1="3.5" y1="20.5" x2="15.5" y2="8.5" stroke="#A16207" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="21.5,2.5 11.5,7.2 14.2,9.8 16.8,12.5" fill="#FDE68A" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <line x1="14.2" y1="9.8" x2="20" y2="4" stroke="#FFFBEB" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="13.5" cy="10.5" r="1.7" fill="#D4A24C" stroke={INK} strokeWidth="0.9" />
        </svg>
      );
    case 'crush':
      // Heavy Warhammer in yellow sorbet smashing downward
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <line x1="5" y1="20" x2="14.5" y2="10.5" stroke={INK} strokeWidth="4.4" strokeLinecap="round" />
          <line x1="5" y1="20" x2="14.5" y2="10.5" stroke="#8C5A2B" strokeWidth="2.2" strokeLinecap="round" />
          <polygon points="10.5,4 19,12.5 15.8,15.8 7.2,7.2" fill="#FACC15" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="11.5,5.5 17.5,11.5 16,13 10,7" fill="#FEF08A" />
          <polyline points="12,19 15.5,16.5 18.5,19.5 21.5,17" fill="none" stroke="#FDE68A" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'slash':
      // Curved Scimitar blade in yellow sorbet
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5.5 17C7.5 8.5 14 3.5 21.2 4C19 9.5 14.2 14.8 8.5 19Z" fill="#FEF08A" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M8.5 15.5C11.2 10 15.2 6.8 19.8 5.6" fill="none" stroke="#FFFBEB" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M6.2 14.2L10.2 18.2" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M6.2 14.2L10.2 18.2" stroke="#D4A24C" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="3.5" y1="20.8" x2="7.5" y2="16.8" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'poison':
      // Venomous Lime-Green serpent fang + toxic droplet
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M7.5 3.5L10.8 13.2L8.4 16L5.5 9.2Z" fill="#ECFCCB" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M16.5 3.5L13.2 13.2L15.6 16L18.5 9.2Z" fill="#ECFCCB" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M12 12.2C12 12.2 15.6 16 15.6 18.4C15.6 20.4 14 21.8 12 21.8C10 21.8 8.4 20.4 8.4 18.4C8.4 16 12 12.2 12 12.2Z" fill="#84CC16" stroke={INK} strokeWidth="1.4" />
          <circle cx="11.2" cy="18.2" r="1" fill="#BEF264" />
        </svg>
      );
    case 'guard':
    default:
      // Bastion tower shield in yellow sorbet & bronze
      return (
        <svg viewBox="0 0 24 24" shapeRendering="crispEdges" className={`${className} pixelated shrink-0`} aria-hidden="true">
          <path d="M5 3.5H19V11.2C19 16 12 20.5 12 20.5C12 20.5 5 16 5 11.2V3.5Z" fill="#1D4ED8" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M6.8 5.2H17.2V11C17.2 14.5 12 18.2 12 18.2C12 18.2 6.8 14.5 6.8 11V5.2Z" fill="none" stroke="#FDE68A" strokeWidth="1.3" />
          <path d="M12 6.8V15.6M8.5 10.6H15.5" stroke="#FEF08A" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}


