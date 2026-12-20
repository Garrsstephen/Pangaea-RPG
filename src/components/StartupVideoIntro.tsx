import { useCallback, useEffect, useRef, useState } from 'react';
import { FastForward } from '@/src/components/LucideIcons';
import { dispatchInputFlush } from '../utils/inputFlush';

const STARTUP_INTRO_VIDEO_SRC = '/assets/aistudio/1797283803042_e775cc48.mp4';
const FINAL_FRAME_HOLD_MS = 250;
const SAFETY_TIMEOUT_MS = 10000;

interface StartupVideoIntroProps {
  initialMuted?: boolean;
  onComplete: () => void;
}

export function StartupVideoIntro({ onComplete }: StartupVideoIntroProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const hasStartedRef = useRef(false);
  const completedRef = useRef(false);
  const fadeTimerRef = useRef<number | null>(null);
  const endHoldTimerRef = useRef<number | null>(null);

  const [videoFailed, setVideoFailed] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (endHoldTimerRef.current !== null) {
      window.clearTimeout(endHoldTimerRef.current);
      endHoldTimerRef.current = null;
    }
    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
    }
    setIsFadingOut(true);
    dispatchInputFlush();
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
    }
    fadeTimerRef.current = window.setTimeout(() => {
      onCompleteRef.current();
    }, 320);
  }, []);

  const handleVideoEnded = useCallback(() => {
    if (completedRef.current) return;
    if (videoRef.current) {
      videoRef.current.pause();
    }
    if (endHoldTimerRef.current !== null) {
      window.clearTimeout(endHoldTimerRef.current);
    }
    endHoldTimerRef.current = window.setTimeout(() => {
      finishIntro();
    }, FINAL_FRAME_HOLD_MS);
  }, [finishIntro]);

  useEffect(() => {
    const video = videoRef.current;
    if (video && !hasStartedRef.current) {
      hasStartedRef.current = true;
      video.loop = false;
      const playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          setVideoFailed(true);
          finishIntro();
        });
      }
    }

    // Safety cap only in case playback stalls on a broken network/decoder
    const safetyTimer = window.setTimeout(() => {
      finishIntro();
    }, SAFETY_TIMEOUT_MS);

    return () => {
      window.clearTimeout(safetyTimer);
      if (endHoldTimerRef.current !== null) {
        window.clearTimeout(endHoldTimerRef.current);
      }
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, [finishIntro]);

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
      className={`fixed inset-0 z-[100] h-dvh w-full bg-[#070B0E] flex items-center justify-center overflow-hidden select-none cursor-pointer transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {!videoFailed ? (
        <div className="relative flex items-center justify-center aspect-video w-[min(92vw,720px,calc(82dvh*16/9))] overflow-hidden">
          <video
            ref={videoRef}
            src={STARTUP_INTRO_VIDEO_SRC}
            width={640}
            height={360}
            autoPlay
            muted
            playsInline
            loop={false}
            preload="auto"
            disablePictureInPicture
            controls={false}
            onEnded={handleVideoEnded}
            onError={() => {
              setVideoFailed(true);
              finishIntro();
            }}
            className="w-full h-full object-contain block pointer-events-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 shadow-[inset_0_0_40px_22px_#070B0E]"
          />
        </div>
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
