import { useState } from 'react';

export const PANGAEA_LOGO_SRC = '/assets/aistudio/1797283626584_74d962db.webp';

export type PangaeaLogoSize = 'hero' | 'menu' | 'load' | 'header' | 'badge';

interface PangaeaLogoProps {
  size?: PangaeaLogoSize;
  className?: string;
}

const SIZE_CLASSES: Record<PangaeaLogoSize, string> = {
  hero: 'w-[260px] sm:w-[350px] md:w-[410px] max-w-[82vw]',
  menu: 'w-[196px] sm:w-[242px] max-w-[72vw]',
  load: 'w-[148px] sm:w-[186px] max-w-[60vw]',
  header: 'w-[100px] sm:w-[124px] shrink-0',
  badge: 'w-[80px] sm:w-[96px] shrink-0',
};

const MAX_HEIGHT_CLASSES: Record<PangaeaLogoSize, string> = {
  hero: 'max-h-[26dvh]',
  menu: 'max-h-[20dvh]',
  load: 'max-h-[16dvh]',
  header: 'max-h-[56px]',
  badge: 'max-h-[44px]',
};

export function PangaeaLogo({ size = 'menu', className = '' }: PangaeaLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className={`flex flex-col items-center justify-center text-center select-none ${SIZE_CLASSES[size]} ${className}`}
      >
        <span className="font-display font-extrabold tracking-wider text-[#F6E2B3] drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] text-base sm:text-xl leading-none">
          PANGAEA RPG
        </span>
        {(size === 'hero' || size === 'menu' || size === 'load') && (
          <span className="mt-1 font-display text-[10px] sm:text-xs text-[#D4A24C] tracking-wide">
            by Garrs Studios
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center select-none drop-shadow-[0_8px_20px_rgba(0,0,0,0.85)] ${SIZE_CLASSES[size]} ${className}`}
    >
      <img
        src={PANGAEA_LOGO_SRC}
        alt="Pangaea RPG by Garrs Studios"
        referrerPolicy="no-referrer"
        decoding="async"
        draggable={false}
        onError={() => setImgFailed(true)}
        className={`pointer-events-none w-full h-auto max-w-full ${MAX_HEIGHT_CLASSES[size]} object-contain block`}
      />
    </div>
  );
}
