import type { WeatherDefinition } from '../../data/combatData';
import { usePerformanceSettings } from '../../utils/performanceSettings';
import { useUiLayoutSettings } from '../../utils/uiLayoutSettings';

interface ScreenEdgeWeatherVfxProps {
  weather: WeatherDefinition;
  timeOfDay?: 'day' | 'night';
}

/**
 * Subtle peripheral 64-bit weather VFX strictly confined to outer screen edges.
 * Triggers a dedicated deep crimson Blood Moon vignette during night-only weather events.
 */
export function ScreenEdgeWeatherVfx({
  weather,
  timeOfDay = 'night',
}: ScreenEdgeWeatherVfxProps) {
  const perfSettings = usePerformanceSettings();
  const uiLayoutSettings = useUiLayoutSettings();
  if (perfSettings.disableWeatherOverlays || perfSettings.vfxQuality === 'minimal') {
    return null;
  }
  const weatherId = weather.id ?? 'clear';
  const isBloodMoonActive = Boolean(weather.nightOnly) && timeOfDay === 'night';
  const calmOverlay = uiLayoutSettings.comfortCamera || perfSettings.reduceAnimations;

  return (
    <div
      aria-hidden="true"
      data-weather={weatherId}
      data-blood-moon={isBloodMoonActive ? 'true' : 'false'}
      className={`pointer-events-none fixed inset-0 z-[5] overflow-hidden select-none ${
        calmOverlay ? 'opacity-65' : ''
      }`}
    >
      {/* Peripheral color-grading vignette & animated 64-bit edge texture */}
      <div
        className={`absolute inset-0 screen-edge-mask screen-edge-weather-${weatherId}`}
      />

      {/* Deep red Blood Moon perimeter tint triggered during night-only weather events */}
      {isBloodMoonActive && (
        <>
          <div className="absolute inset-0 screen-edge-mask blood-moon-edge-overlay" />
          <div
            className="absolute inset-0 transition-opacity duration-500"
            style={{
              boxShadow:
                'inset 0 0 110px 26px rgba(153, 27, 27, 0.52), inset 0 0 38px 8px rgba(220, 38, 38, 0.34)',
            }}
          />
        </>
      )}

      {/* Fine inner corner accent frame matching active weather pigment */}
      <div
        className={`absolute inset-0 screen-edge-mask transition-opacity duration-500 ${
          isBloodMoonActive ? 'opacity-65' : 'opacity-35'
        }`}
        style={{
          boxShadow: isBloodMoonActive
            ? 'inset 0 0 76px 16px rgba(220, 38, 38, 0.44)'
            : `inset 0 0 64px 12px ${weather.accentHex}33`,
        }}
      />
    </div>
  );
}
