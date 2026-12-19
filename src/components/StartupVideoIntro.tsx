import { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward } from 'lucide-react';
import { dispatchInputFlush } from '../utils/inputFlush';

const STARTUP_INTRO_GIF_SRC = '/assets/aistudio/1797283803042_e775cc48.gif';
const INTRO_DURATION_MS = 3200;

interface StartupVideoIntroProps {
  initialMuted?: boolean;
  onComplete: () => void;
}

export function StartupVideoIntro({ onComplete }: StartupVideoIntroProps) {
  const completedRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  const [isLoaded, setIsLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
    setIsFadingOut(true);
    dispatchInputFlush();
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
    }
    fadeTimerRef.current = window.setTimeout(() => {
      onComplete();
    }, 320);
  }, [onComplete]);

  useEffect(() => {
    // Safety cap in case image load is delayed on slow connections
    const safetyTimer = window.setTimeout(() => {
      finishIntro();
    }, 8000);

    return () => {
      window.clearTimeout(safetyTimer);
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, [finishIntro]);

  useEffect(() => {
    if (!isLoaded) return;
    autoAdvanceTimerRef.current = window.setTimeout(() => {
      finishIntro();
    }, INTRO_DURATION_MS);
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
        autoAdvanceTimerRef.current = null;
      }
    };
  }, [isLoaded, finishIntro]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        finishIntro();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [finishIntro]);

  return (
    <div
      onClick={finishIntro}
      className={`fixed inset-0 z-[100] h-dvh w-full bg-[#04060A] flex items-center justify-center overflow-hidden select-none cursor-pointer transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {!imgFailed ? (
        <img
          src={STARTUP_INTRO_GIF_SRC}
          alt="Pangaea RPG Startup Intro"
          referrerPolicy="no-referrer"
          decoding="async"
          draggable={false}
          onLoad={() => setIsLoaded(true)}
          onError={() => {
            setImgFailed(true);
            finishIntro();
          }}
          className="w-full h-full object-contain block"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-center px-6">
          <span className="font-display font-extrabold text-3xl sm:text-5xl tracking-wider text-[#F6E2B3]">
            PANGAEA RPG
          </span>
        </div>
      )}

      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-20">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            finishIntro();
          }}
          aria-label="Skip startup intro"
          className="min-h-[40px] px-4 py-2 rounded-lg bg-[#090D16]/80 hover:bg-[#121A2B]/90 border border-[#D4A24C]/45 hover:border-[#F6E2B3]/80 text-[#F6E2B3] text-xs font-bold tracking-wider uppercase flex items-center gap-2 backdrop-blur-sm transition-colors cursor-pointer"
        >
          <span>Skip</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
