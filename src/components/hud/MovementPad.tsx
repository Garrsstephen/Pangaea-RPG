import React, { useCallback, useEffect, useRef, useState } from 'react';
import { PixelCloseXIcon, PixelDpadLauncherIcon } from '../PixelUiIcons';

interface MovementPadProps {
  onStep: (dx: number, dy: number) => void;
  onHoldDirection?: (dx: number, dy: number) => void;
  disabled?: boolean;
}

const DEADZONE = 0.14;

export function MovementPad({ onStep, onHoldDirection, disabled = false }: MovementPadProps) {
  const [isTouchOrCompact, setIsTouchOrCompact] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
    return coarse || window.innerWidth < 1024;
  });
  const [desktopOpen, setDesktopOpen] = useState(false);

  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const onHoldRef = useRef(onHoldDirection);
  onHoldRef.current = onHoldDirection;
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [activeVector, setActiveVector] = useState<{ dx: number; dy: number; mag: number }>({
    dx: 0,
    dy: 0,
    mag: 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateViewportMode = () => {
      const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
      setIsTouchOrCompact(coarse || window.innerWidth < 1024);
    };
    updateViewportMode();
    window.addEventListener('resize', updateViewportMode);
    return () => window.removeEventListener('resize', updateViewportMode);
  }, []);

  const resetStick = useCallback(() => {
    activePointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    setActiveVector({ dx: 0, dy: 0, mag: 0 });
    onHoldRef.current?.(0, 0);
  }, []);

  // Immediately zero out stick on disabled (combat/modal/random event), blur, or tab switch
  useEffect(() => {
    if (disabled) {
      resetStick();
    }
  }, [disabled, resetStick]);

  useEffect(() => {
    const onBlurOrHide = () => resetStick();
    const onVis = () => {
      if (document.hidden) resetStick();
    };
    window.addEventListener('blur', onBlurOrHide);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('blur', onBlurOrHide);
      document.removeEventListener('visibilitychange', onVis);
      onHoldRef.current?.(0, 0);
    };
  }, [resetStick]);

  const updateStickFromClient = useCallback((clientX: number, clientY: number) => {
    const baseEl = baseRef.current;
    if (!baseEl) return;
    const rect = baseEl.getBoundingClientRect();
    const radius = Math.max(24, rect.width * 0.5);
    const maxTravel = radius * 0.64;
    const cx = rect.left + radius;
    const cy = rect.top + rect.height * 0.5;
    const rawDx = clientX - cx;
    const rawDy = clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);

    if (dist < 0.001) {
      setKnobOffset({ x: 0, y: 0 });
      setActiveVector({ dx: 0, dy: 0, mag: 0 });
      onHoldRef.current?.(0, 0);
      return;
    }

    const clampedTravel = Math.min(maxTravel, dist);
    const nx = rawDx / dist;
    const ny = rawDy / dist;
    setKnobOffset({ x: nx * clampedTravel, y: ny * clampedTravel });

    const normMag = Math.min(1, dist / maxTravel);
    if (normMag <= DEADZONE) {
      setActiveVector({ dx: 0, dy: 0, mag: 0 });
      onHoldRef.current?.(0, 0);
      return;
    }

    const scaledMag = Math.min(1, (normMag - DEADZONE) / (1 - DEADZONE));
    const vx = nx * scaledMag;
    const vy = ny * scaledMag;
    setActiveVector({ dx: nx, dy: ny, mag: scaledMag });

    if (onHoldRef.current) {
      onHoldRef.current(vx, vy);
    } else if (scaledMag > 0.55) {
      onStepRef.current(Math.round(nx), Math.round(ny));
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerIdRef.current !== null && activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture failure on synthetic events
    }
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (activePointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateStickFromClient(e.clientX, e.clientY);
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }
    resetStick();
  };

  if (disabled) {
    return null;
  }

  const showStick = isTouchOrCompact || desktopOpen;
  const angleDeg =
    activeVector.mag > 0 ? (Math.atan2(activeVector.dy, activeVector.dx) * 180) / Math.PI : 0;
  const isEngaged = activeVector.mag > 0.01;

  if (!showStick) {
    return (
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setDesktopOpen(true)}
          aria-label="Open Virtual Analog Stick"
          title="Open 360° Virtual Analog Stick"
          className="pointer-events-auto shrink-0 w-10 h-10 sm:w-12 sm:h-12 rounded-[6px] rpg-frame-stone hover:outline-[#D4A24C]/80 flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
        >
          <PixelDpadLauncherIcon className="w-6 h-6 sm:w-7 sm:h-7" />
        </button>
      </div>
    );
  }

  return (
    <div className="relative shrink-0">
      {/* Keep footer layout aligned while floating stick sits cleanly in bottom-left thumb zone */}
      <div className="w-9 h-9 sm:w-11 sm:h-11 shrink-0 pointer-events-none" aria-hidden="true" />

      <div
        className="fixed z-[44] pointer-events-auto select-none touch-none"
        style={{
          left: 'max(12px, env(safe-area-inset-left, 0px))',
          bottom: 'max(72px, calc(62px + env(safe-area-inset-bottom, 0px)))',
          touchAction: 'none',
        }}
      >
        <div
          ref={baseRef}
          role="slider"
          aria-label="360 Degree Movement Thumbstick"
          aria-valuetext={isEngaged ? 'Moving' : 'Idle'}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onLostPointerCapture={resetStick}
          style={{
            width: 'clamp(96px, 24vw, 134px)',
            height: 'clamp(96px, 24vw, 134px)',
            touchAction: 'none',
          }}
          className={`relative rounded-full flex items-center justify-center border-[2.5px] ring-2 ring-[#090B10] transition-shadow duration-150 ${
            isEngaged
              ? 'bg-[#1D232E]/90 border-[#FBBF24] shadow-[inset_0_2px_0_rgba(255,255,255,0.18),0_3px_0_#090B10]'
              : 'bg-[#161B24]/86 border-[#64748B] shadow-[inset_0_2px_0_rgba(226,232,240,0.14),inset_0_-2px_0_rgba(6,8,13,0.9),0_3px_0_#090B10]'
          }`}
        >
          {/* Inner threshold ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[16%] rounded-full border border-[#D4A24C]/35"
          />

          {/* Subtle N / S / E / W etched compass pips */}
          <div aria-hidden="true" className="pointer-events-none absolute top-[6%] left-1/2 -translate-x-1/2 w-1 h-2 bg-[#CBD5E1]/55" />
          <div aria-hidden="true" className="pointer-events-none absolute bottom-[6%] left-1/2 -translate-x-1/2 w-1 h-2 bg-[#CBD5E1]/55" />
          <div aria-hidden="true" className="pointer-events-none absolute left-[6%] top-1/2 -translate-y-1/2 w-2 h-1 bg-[#CBD5E1]/55" />
          <div aria-hidden="true" className="pointer-events-none absolute right-[6%] top-1/2 -translate-y-1/2 w-2 h-1 bg-[#CBD5E1]/55" />

          {/* Directional ring glow wedge matching live thumb angle */}
          {isEngaged && (
            <div
              aria-hidden="true"
              style={{
                transform: `rotate(${angleDeg}deg)`,
                background:
                  'conic-gradient(from 65deg at 50% 50%, transparent 0deg, rgba(251, 191, 36, 0.34) 25deg, transparent 50deg)',
                opacity: Math.min(1, 0.35 + activeVector.mag * 0.65),
              }}
              className="pointer-events-none absolute inset-0 rounded-full"
            />
          )}

          {/* Thumb Knob */}
          <div
            aria-hidden="true"
            style={{
              width: 'clamp(40px, 10vw, 56px)',
              height: 'clamp(40px, 10vw, 56px)',
              transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
              transition: isEngaged ? 'none' : 'transform 130ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
            className={`pointer-events-none relative rounded-full border-2 ring-1 ring-[#090B10] flex items-center justify-center ${
              isEngaged
                ? 'bg-gradient-to-b from-[#544226] via-[#2D2315] to-[#17120B] border-[#FDE047] shadow-[0_2px_0_#090B10]'
                : 'bg-gradient-to-b from-[#3A4354] via-[#222833] to-[#13171E] border-[#94A3B8] shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_0_#090B10]'
            }`}
          >
            <div className="w-[42%] h-[42%] rounded-full border border-[#F6E2B3]/55 bg-[#D4A24C]/25" />
          </div>

          {/* Optional desktop collapse button */}
          {!isTouchOrCompact && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                resetStick();
                setDesktopOpen(false);
              }}
              aria-label="Hide Virtual Analog Stick"
              title="Hide Virtual Analog Stick"
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full rpg-panel-recessed border border-[#D4A24C]/65 flex items-center justify-center cursor-pointer hover:brightness-125"
            >
              <PixelCloseXIcon className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
