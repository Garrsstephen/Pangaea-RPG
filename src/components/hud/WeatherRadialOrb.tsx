import { useEffect, useRef } from 'react';
import { CombatWeatherId, WeatherDefinition } from '../../data/combatData';
import { usePerformanceSettings } from '../../utils/performanceSettings';
import { PixelWeatherIcon } from '../PixelUiIcons';

interface WeatherRadialOrbProps {
  weather: WeatherDefinition;
  isRadialOpen: boolean;
  onClick: () => void;
}

interface OrbParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
}

const WEATHER_THEMES: Record<
  CombatWeatherId,
  {
    bgGradient: string;
    ringBorder: string;
    bezelHighlight: string;
    outerGlow: string;
    textColor: string;
    badgeBorder: string;
  }
> = {
  rain: {
    bgGradient: 'radial-gradient(circle at 32% 28%, #134269 0%, #0B2036 66%, #050C18 100%)',
    ringBorder: '#38BDF8',
    bezelHighlight: '#BAE6FD',
    outerGlow: '0 0 22px rgba(56, 189, 248, 0.65), inset 0 2px 6px rgba(186, 230, 253, 0.4)',
    textColor: '#BAE6FD',
    badgeBorder: '#38BDF8',
  },
  thunderstorm: {
    bgGradient: 'radial-gradient(circle at 32% 28%, #22356B 0%, #101A3D 66%, #060918 100%)',
    ringBorder: '#60A5FA',
    bezelHighlight: '#FDE047',
    outerGlow: '0 0 24px rgba(96, 165, 250, 0.72), inset 0 2px 6px rgba(191, 219, 254, 0.42)',
    textColor: '#DBEAFE',
    badgeBorder: '#60A5FA',
  },
  sandstorm: {
    bgGradient: 'radial-gradient(circle at 32% 28%, #6B3C12 0%, #341B08 66%, #180B03 100%)',
    ringBorder: '#F59E0B',
    bezelHighlight: '#FDE68A',
    outerGlow: '0 0 22px rgba(245, 158, 11, 0.65), inset 0 2px 6px rgba(253, 230, 138, 0.4)',
    textColor: '#FDE68A',
    badgeBorder: '#F59E0B',
  },
  blizzard: {
    bgGradient: 'radial-gradient(circle at 32% 28%, #225475 0%, #0F2B40 66%, #061320 100%)',
    ringBorder: '#7DD3FC',
    bezelHighlight: '#F0F9FF',
    outerGlow: '0 0 22px rgba(125, 211, 252, 0.68), inset 0 2px 6px rgba(240, 249, 255, 0.42)',
    textColor: '#F0F9FF',
    badgeBorder: '#7DD3FC',
  },
  heatwave: {
    bgGradient: 'radial-gradient(circle at 35% 30%, #8C3314 0%, #451708 66%, #1C0803 100%)',
    ringBorder: '#FB923C',
    bezelHighlight: '#FEF08A',
    outerGlow: '0 0 24px rgba(251, 146, 60, 0.7), inset 0 2px 6px rgba(254, 240, 138, 0.45)',
    textColor: '#FEF08A',
    badgeBorder: '#FB923C',
  },
  mist: {
    bgGradient: 'radial-gradient(circle at 32% 28%, #334155 0%, #1E293B 66%, #0B1120 100%)',
    ringBorder: '#94A3B8',
    bezelHighlight: '#E2E8F0',
    outerGlow: '0 0 22px rgba(148, 163, 184, 0.65), inset 0 2px 6px rgba(226, 232, 240, 0.4)',
    textColor: '#E2E8F0',
    badgeBorder: '#94A3B8',
  },
  blood_moon: {
    bgGradient: 'radial-gradient(circle at 34% 30%, #7F1D1D 0%, #38070B 66%, #120205 100%)',
    ringBorder: '#EF4444',
    bezelHighlight: '#FCA5A5',
    outerGlow: '0 0 26px rgba(220, 38, 38, 0.82), inset 0 2px 7px rgba(252, 165, 165, 0.48)',
    textColor: '#FECACA',
    badgeBorder: '#DC2626',
  },
  blood_eclipse: {
    bgGradient: 'radial-gradient(circle at 34% 30%, #6E0D25 0%, #2D0612 66%, #0E0207 100%)',
    ringBorder: '#F43F5E',
    bezelHighlight: '#FDA4AF',
    outerGlow: '0 0 26px rgba(244, 63, 94, 0.78), inset 0 2px 7px rgba(253, 164, 175, 0.45)',
    textColor: '#FECDD3',
    badgeBorder: '#F43F5E',
  },
  astral_tempest: {
    bgGradient: 'radial-gradient(circle at 32% 28%, #4C1D95 0%, #1E1B4B 66%, #09061A 100%)',
    ringBorder: '#C084FC',
    bezelHighlight: '#67E8F9',
    outerGlow: '0 0 26px rgba(192, 132, 252, 0.76), inset 0 2px 7px rgba(103, 232, 249, 0.45)',
    textColor: '#E9D5FF',
    badgeBorder: '#C084FC',
  },
  solar_zenith: {
    bgGradient: 'radial-gradient(circle at 35% 30%, #B45309 0%, #612706 66%, #240D02 100%)',
    ringBorder: '#FACC15',
    bezelHighlight: '#FEF9C3',
    outerGlow: '0 0 26px rgba(250, 204, 21, 0.8), inset 0 2px 7px rgba(254, 249, 195, 0.5)',
    textColor: '#FEF08A',
    badgeBorder: '#FACC15',
  },
};

export function WeatherRadialOrb({ weather, isRadialOpen, onClick }: WeatherRadialOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const perfSettings = usePerformanceSettings();
  const theme = WEATHER_THEMES[weather.id] ?? WEATHER_THEMES.rain;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 84; // covers 58px orb + 13px outer shader aura margin
    const dpr =
      typeof window !== 'undefined'
        ? Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)))
        : 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    const prefersReducedMotion =
      perfSettings.reduceAnimations ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const cx = size / 2;
    const cy = size / 2;
    const orbR = 27;

    const particleCount =
      weather.id === 'thunderstorm' || weather.id === 'astral_tempest'
        ? 26
        : weather.id === 'rain' || weather.id === 'blood_eclipse' || weather.id === 'blood_moon'
        ? 22
        : weather.id === 'blizzard'
        ? 24
        : weather.id === 'sandstorm'
        ? 24
        : weather.id === 'mist'
        ? 18
        : 18;

    const particles: OrbParticle[] = Array.from({ length: particleCount }, (_, i) => ({
      x: cx - orbR + ((i * 19) % (orbR * 2)),
      y: cy - orbR + ((i * 23) % (orbR * 2)),
      vx:
        weather.id === 'sandstorm'
          ? 1.05 + (i % 4) * 0.35
          : weather.id === 'mist'
          ? 0.35 + (i % 3) * 0.16
          : weather.id === 'thunderstorm' || weather.id === 'astral_tempest'
          ? -0.6 - (i % 3) * 0.15
          : weather.id === 'rain'
          ? -0.25
          : weather.id === 'blizzard'
          ? -0.35 + ((i % 3) - 1) * 0.18
          : ((i % 3) - 1) * 0.1,
      vy:
        weather.id === 'thunderstorm' || weather.id === 'astral_tempest'
          ? 1.75 + (i % 3) * 0.35
          : weather.id === 'rain'
          ? 1.45 + (i % 3) * 0.25
          : weather.id === 'blizzard'
          ? 0.52 + (i % 3) * 0.18
          : weather.id === 'sandstorm'
          ? ((i % 3) - 1) * 0.14
          : weather.id === 'mist'
          ? Math.sin(i) * 0.06
          : -0.45 - (i % 3) * 0.12,
      size: weather.id === 'blizzard' ? (i % 2 === 0 ? 2 : 1.5) : 1.5,
      alpha: weather.id === 'mist' ? 0.3 + (i % 4) * 0.1 : 0.48 + (i % 4) * 0.14,
      phase: i * 0.7,
    }));

    let rafId = 0;
    let tick = 0;

    const drawFrame = (animate: boolean) => {
      tick += animate ? 1 : 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      // Pulsing 64-bit pixel aura ring around the high-contrast border
      const pulse = animate ? 0.5 + 0.5 * Math.sin(tick * 0.065) : 0.5;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, orbR + 4 + pulse * 3, 0, Math.PI * 2);
      ctx.strokeStyle = weather.accentHex;
      ctx.globalAlpha = 0.26 + pulse * 0.22;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Clip interior weather particles cleanly inside orb circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, orbR, 0, Math.PI * 2);
      ctx.clip();

      if (weather.id === 'heatwave' || weather.id === 'solar_zenith') {
        // Pulsing concentric solar heat shimmer rings
        const ringA = ((tick * 0.38) % 24) + 5;
        const ringB = (((tick * 0.38) + 12) % 24) + 5;
        for (const rad of [ringA, ringB]) {
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.strokeStyle = weather.id === 'solar_zenith' ? '#FEF08A' : '#FDE047';
          ctx.globalAlpha = Math.max(0, 0.44 * (1 - rad / 30));
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      if (weather.id === 'blood_eclipse' || weather.id === 'blood_moon') {
        // Crimson lunar corona pulsing inside the orb
        ctx.beginPath();
        ctx.arc(cx, cy, 11 + pulse * 2.5, 0, Math.PI * 2);
        ctx.strokeStyle = weather.id === 'blood_moon' ? '#F87171' : '#FB7185';
        ctx.globalAlpha = 0.52;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (weather.id === 'sandstorm') {
        // Swirling orbital wind streaks inside the orb
        for (let s = 0; s < 3; s++) {
          const startA = tick * 0.05 + s * 2.1;
          ctx.beginPath();
          ctx.arc(cx, cy, 12 + s * 6, startA, startA + 1.15);
          ctx.strokeStyle = '#FCD34D';
          ctx.globalAlpha = 0.28;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }

      if (
        (weather.id === 'thunderstorm' || weather.id === 'astral_tempest') &&
        animate &&
        tick % 68 >= 64
      ) {
        // Sharp 64-bit lightning fork inside thunderstorm / astral tempest orb
        ctx.fillStyle =
          weather.id === 'astral_tempest'
            ? 'rgba(192, 132, 252, 0.34)'
            : 'rgba(224, 242, 254, 0.32)';
        ctx.fillRect(cx - orbR, cy - orbR, orbR * 2, orbR * 2);
        ctx.fillStyle = weather.id === 'astral_tempest' ? '#67E8F9' : '#FEF08A';
        ctx.fillRect(cx + 4, cy - 22, 2, 7);
        ctx.fillRect(cx + 2, cy - 15, 4, 2);
        ctx.fillRect(cx + 5, cy - 13, 2, 7);
      }

      for (const p of particles) {
        if (animate) {
          p.x += p.vx;
          p.y += p.vy;
          if (weather.id === 'blizzard') {
            p.x += Math.sin(tick * 0.08 + p.phase) * 0.24;
          }
          if (p.y > cy + orbR + 4) {
            p.y = cy - orbR - 2;
            p.x = cx - orbR + ((p.x * 13 + tick) % (orbR * 2));
          } else if (p.y < cy - orbR - 4) {
            p.y = cy + orbR + 2;
          }
          if (p.x > cx + orbR + 4) p.x = cx - orbR - 2;
          else if (p.x < cx - orbR - 4) p.x = cx + orbR + 2;
        }

        const rx = Math.round(p.x);
        const ry = Math.round(p.y);
        ctx.globalAlpha = p.alpha;

        if (weather.id === 'rain' || weather.id === 'thunderstorm') {
          ctx.fillStyle = weather.id === 'thunderstorm' ? '#BFDBFE' : '#7DD3FC';
          ctx.fillRect(rx, ry, 1, 5);
        } else if (weather.id === 'astral_tempest') {
          ctx.fillStyle = p.phase % 2 > 1 ? '#67E8F9' : '#C084FC';
          ctx.fillRect(rx, ry, 2, 4);
        } else if (weather.id === 'blood_eclipse' || weather.id === 'blood_moon') {
          ctx.fillStyle =
            weather.id === 'blood_moon'
              ? p.phase % 2 > 1
                ? '#FCA5A5'
                : '#DC2626'
              : p.phase % 2 > 1
                ? '#FB7185'
                : '#E11D48';
          ctx.fillRect(rx, ry, 2, 2);
        } else if (weather.id === 'sandstorm') {
          ctx.fillStyle = p.phase % 2 > 1 ? '#FCD34D' : '#F59E0B';
          ctx.fillRect(rx, ry, 5, 2);
        } else if (weather.id === 'mist') {
          ctx.fillStyle = p.phase % 2 > 1 ? '#E2E8F0' : '#94A3B8';
          ctx.fillRect(rx - 3, ry, 9, 2);
        } else if (weather.id === 'blizzard') {
          ctx.fillStyle = '#F0F9FF';
          ctx.fillRect(rx, ry, Math.ceil(p.size), Math.ceil(p.size));
        } else {
          ctx.fillStyle = weather.id === 'solar_zenith' ? '#FEF9C3' : '#FEF08A';
          ctx.fillRect(rx, ry, 2, 2);
        }
      }

      ctx.restore();

      // Radiating outer 64-bit weather motes & cardinal rim glints
      ctx.save();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2 + (animate ? tick * 0.025 : 0);
        const dist = orbR + 5 + (i % 2) * 3;
        const ox = Math.round(cx + Math.cos(ang) * dist);
        const oy = Math.round(cy + Math.sin(ang) * dist);
        ctx.fillStyle = weather.accentHex;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(ox, oy, 2, 2);
      }
      ctx.restore();
    };

    if (prefersReducedMotion) {
      drawFrame(false);
      return;
    }

    let lastDraw = 0;
    const loop = (now: number) => {
      if (now - lastDraw >= 32) {
        lastDraw = now;
        drawFrame(true);
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [weather.id, weather.accentHex, perfSettings.reduceAnimations]);

  return (
    <div className="pointer-events-none absolute top-[1px] right-[1px] z-20 w-[56px] h-[56px]">
      {/* Animated Particle & Aura Canvas extending gently around orb */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ imageRendering: 'pixelated' }}
        className="pointer-events-none absolute -inset-[14px] w-[84px] h-[84px]"
      />
      <button
        type="button"
        onClick={onClick}
        aria-expanded={isRadialOpen}
        aria-label={`Active Weather: ${weather.name} — Tap for Weather Combat Impact & World Atlas`}
        title={`Active Weather: ${weather.name} — ${weather.effectSummary} (Tap for Combat Modifiers & World Atlas)`}
        style={{
          background: theme.bgGradient,
          borderColor: theme.ringBorder,
          boxShadow: 'inset 1px 1px 0 rgba(255,255,255,0.28), inset -1px -2px 0 rgba(6,8,13,0.9), 0 2px 0 #090B10',
        }}
        className="pointer-events-auto relative w-full h-full rounded-full border-[2.5px] ring-2 ring-[#090B10] hover:brightness-115 flex flex-col items-center justify-center transition-transform active:scale-95 cursor-pointer overflow-visible"
      >
        {/* Inner Chiseled Bezel Rim + Cardinal Rivets */}
        <span
          aria-hidden="true"
          style={{ borderColor: theme.bezelHighlight }}
          className="pointer-events-none absolute inset-[2px] rounded-full border opacity-45"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-[3px] left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#E2E8F0] border border-[#090B10]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -left-[3px] -translate-y-1/2 w-1.5 h-1.5 bg-[#94A3B8] border border-[#090B10]"
        />

        <PixelWeatherIcon
          weatherId={weather.id}
          className="w-[18px] h-[18px] z-10 drop-shadow-[0_1px_0_#090B10]"
        />
        <span
          style={{ color: theme.textColor }}
          className="text-[7px] font-mono font-extrabold tracking-tight leading-none mt-0.5 z-10 drop-shadow-[0_1px_0_#090B10]"
        >
          {weather.shortTag}
        </span>
        <span
          style={{ borderColor: theme.badgeBorder }}
          className="absolute -bottom-2 px-1.5 py-0.5 bg-[#090B10] border-2 text-[7px] font-mono font-bold text-[#F3F4F6] uppercase tracking-wider leading-none shadow-[0_1px_0_#090B10] z-20"
        >
          {weather.name.split(' ')[0]}
        </span>
      </button>
    </div>
  );
}
