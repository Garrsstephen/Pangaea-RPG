import { WeatherDefinition } from '../../data/combatData';
import { BiomeDefinition } from '../../data/worldData';
import { WORLD_EVENTS, WorldEventDefinition } from '../../data/worldEventData';
import { RoamingEntity } from '../../types/game';
import { PixelEventBossIcon } from '../PixelUiIcons';

interface ActiveEventsWidgetProps {
  currentBiome: BiomeDefinition;
  activeWeather: WeatherDefinition;
  weatherCycleSecLeft?: number;
  entities: RoamingEntity[];
  heroPos: { x: number; y: number };
  eventMarks?: number;
  onOpenWorldEvents?: () => void;
  onOpenEventShop?: () => void;
}

type EventBossBannerState = 'live' | 'spawning' | 'offline';

interface RegionalEventCandidate {
  ev: WorldEventDefinition;
  liveEntity: RoamingEntity | undefined;
  isSpawningNow: boolean;
  isSlainThisCycle: boolean;
  distTiles: number;
}

function EventBossStatusIcon({ state }: { state: EventBossBannerState }) {
  if (state === 'live') {
    return (
      <span className="relative inline-flex items-center justify-center w-5 h-5 shrink-0" aria-hidden="true">
        <span className="absolute inset-0 rounded-[4px] bg-rose-500/30 animate-ping motion-reduce:animate-none" />
        <PixelEventBossIcon state="live" className="relative w-5 h-5" />
      </span>
    );
  }

  if (state === 'spawning') {
    return (
      <span className="relative inline-flex items-center justify-center w-5 h-5 shrink-0" aria-hidden="true">
        <PixelEventBossIcon state="spawning" className="relative w-5 h-5" />
      </span>
    );
  }

  return (
    <span className="relative inline-flex items-center justify-center w-5 h-5 shrink-0 opacity-75" aria-hidden="true">
      <PixelEventBossIcon state="offline" className="w-5 h-5" />
    </span>
  );
}

export function ActiveEventsWidget({
  currentBiome,
  activeWeather,
  weatherCycleSecLeft,
  entities,
  heroPos,
  onOpenWorldEvents,
}: ActiveEventsWidgetProps) {
  const liveRegionEvents = entities.filter(
    (ent) => ent.isWorldEvent && !ent.defeated && ent.biome === currentBiome.id
  );
  const liveEventById = new Map<string, RoamingEntity>(
    liveRegionEvents.map((ent) => [ent.worldEventId ?? ent.id, ent])
  );

  const candidates: RegionalEventCandidate[] = WORLD_EVENTS.filter(
    (ev) => ev.biome === currentBiome.id
  ).map((ev) => {
    const liveEntity = liveEventById.get(ev.id);
    const weatherMatches = activeWeather.id === ev.requiredWeatherId;
    const isSpawningNow = weatherMatches && Boolean(liveEntity);
    const isSlainThisCycle = weatherMatches && !liveEntity;
    const targetX = liveEntity?.x ?? ev.targetX;
    const targetY = liveEntity?.y ?? ev.targetY;
    const distTiles = Math.round(Math.hypot(targetX - heroPos.x, targetY - heroPos.y));
    return {
      ev,
      liveEntity,
      isSpawningNow,
      isSlainThisCycle,
      distTiles,
    };
  });

  const sortedCandidates = [...candidates].sort((a, b) => {
    if (a.isSpawningNow !== b.isSpawningNow) {
      return a.isSpawningNow ? -1 : 1;
    }
    return a.distTiles - b.distTiles;
  });
  const nearestEvent = sortedCandidates[0] ?? null;

  const status: EventBossBannerState =
    nearestEvent?.isSpawningNow && nearestEvent.liveEntity
      ? 'live'
      : nearestEvent &&
        (nearestEvent.isSlainThisCycle ||
          (typeof weatherCycleSecLeft === 'number' && weatherCycleSecLeft <= 20))
      ? 'spawning'
      : 'offline';

  const statusMeta: Record<
    EventBossBannerState,
    { label: string; frameClass: string; textClass: string; tooltip: string }
  > = {
    live: {
      label: 'Event Live',
      frameClass: 'outline-rose-400/75 bg-[#261118]',
      textClass: 'text-rose-200',
      tooltip: 'Event Live in this region — click to view World Events',
    },
    spawning: {
      label: 'Spawning',
      frameClass: 'outline-amber-400/65 bg-[#23190D]',
      textClass: 'text-amber-200',
      tooltip: 'Event Boss spawning soon — click to view World Events',
    },
    offline: {
      label: 'Offline',
      frameClass: '',
      textClass: 'text-[#CBD5E1]',
      tooltip: 'Event Boss Offline in this region — click to view World Events',
    },
  };

  const currentMeta = statusMeta[status];

  return (
    <button
      type="button"
      onClick={() => onOpenWorldEvents?.()}
      aria-label={`Event Boss: ${currentMeta.label}`}
      title={currentMeta.tooltip}
      className={`pointer-events-auto inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] rpg-btn-stone transition-colors cursor-pointer ${currentMeta.frameClass}`}
    >
      <EventBossStatusIcon state={status} />
      <span
        className={`text-[10px] font-mono font-bold uppercase tracking-wider whitespace-nowrap ${currentMeta.textClass}`}
      >
        {currentMeta.label}
      </span>
    </button>
  );
}
