import { useState } from 'react';
import { PixelCloseXIcon, PixelDpadArrowIcon, PixelDpadLauncherIcon } from '../PixelUiIcons';

interface MovementPadProps {
  onStep: (dx: number, dy: number) => void;
  onHoldDirection?: (dx: number, dy: number) => void;
}

export function MovementPad({ onStep, onHoldDirection }: MovementPadProps) {
  const [isOpen, setIsOpen] = useState(false); // Collapsed by default
  const [activeDir, setActiveDir] = useState<string | null>(null);

  const startHold = (dx: number, dy: number, key: string) => {
    setActiveDir(key);
    if (onHoldDirection) {
      onHoldDirection(dx, dy);
    } else {
      onStep(dx, dy);
    }
  };

  const stopHold = () => {
    setActiveDir(null);
    onHoldDirection?.(0, 0);
  };

  const keyCapClass = (dir: string) =>
    `w-11 h-11 sm:w-12 sm:h-12 rounded-[4px] flex items-center justify-center touch-none select-none cursor-pointer transition-transform ${
      activeDir === dir
        ? 'rpg-btn-bronze scale-95 brightness-110'
        : 'rpg-btn-stone hover:brightness-110 active:scale-95'
    }`;

  return (
    <div className="relative shrink-0">
      {!isOpen ? (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Open Directional Pad"
          title="Open Directional Pad"
          className="pointer-events-auto shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-[6px] rpg-frame-stone hover:outline-[#D4A24C]/80 flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          <PixelDpadLauncherIcon className="w-6 h-6 sm:w-7 sm:h-7" />
        </button>
      ) : (
        <>
          {/* Keep bottom-left footer anchor stable on mobile while expanded pad floats cleanly above PlayerDock */}
          <div className="w-10 h-10 sm:hidden shrink-0 pointer-events-none" aria-hidden="true" />

          <div
            role="group"
            aria-label="Directional Movement Controls"
            className="pointer-events-auto max-sm:absolute max-sm:bottom-[52px] max-sm:left-0 z-30 shrink-0 rpg-frame-bronze rounded-[6px] p-2 select-none touch-none"
          >
            <div className="grid grid-cols-3 gap-1">
              <div aria-hidden="true" />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold(0, -1, 'up');
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                aria-label="Move North"
                title="Move North"
                className={keyCapClass('up')}
              >
                <PixelDpadArrowIcon dir="up" className="w-5 h-5" />
              </button>
              <div aria-hidden="true" />

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold(-1, 0, 'left');
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                aria-label="Move West"
                title="Move West"
                className={keyCapClass('left')}
              >
                <PixelDpadArrowIcon dir="left" className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  stopHold();
                  setIsOpen(false);
                }}
                aria-label="Collapse Directional Pad"
                title="Collapse Directional Pad"
                className="w-11 h-11 sm:w-12 sm:h-12 rounded-[4px] rpg-panel-recessed border border-[#D4A24C]/55 hover:border-[#FEF08A] flex items-center justify-center transition-transform hover:brightness-125 active:scale-95 cursor-pointer"
              >
                <PixelCloseXIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold(1, 0, 'right');
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                aria-label="Move East"
                title="Move East"
                className={keyCapClass('right')}
              >
                <PixelDpadArrowIcon dir="right" className="w-5 h-5" />
              </button>

              <div aria-hidden="true" />
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  startHold(0, 1, 'down');
                }}
                onPointerUp={stopHold}
                onPointerLeave={stopHold}
                onPointerCancel={stopHold}
                aria-label="Move South"
                title="Move South"
                className={keyCapClass('down')}
              >
                <PixelDpadArrowIcon dir="down" className="w-5 h-5" />
              </button>
              <div aria-hidden="true" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
