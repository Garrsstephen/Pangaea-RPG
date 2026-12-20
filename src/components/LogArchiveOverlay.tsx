import { useEffect, useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  X,
} from '@/src/components/LucideIcons';
import { ElementType } from '../data/classData';
import { RARITY_CONFIG } from '../data/lootData';
import { PET_TYPE_META } from '../data/petData';
import {
  CombatLogEntry,
  LastBattleArchive,
  LiveActionFeedEntry,
  LiveFeedCategory,
  LootRarity,
  PetTameLogEntry,
  PetType,
} from '../types/game';
import {
  PixelActivityPulseIcon,
  PixelChronicleLogIcon,
  PixelHeartVitalIcon,
  PixelPetIcon,
  PixelShieldAlertIcon,
  PixelShieldGuardIcon,
  PixelSoulFlameIcon,
  PixelSwordSlashIcon,
  PixelTrophyIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';
import { dispatchInputFlush } from '../utils/inputFlush';

export interface ActiveBattleSnapshot {
  enemyName: string;
  enemyTier: number;
  enemyLevel: number;
  biomeName: string;
  isBoss: boolean;
  isRaid: boolean;
  turnNumber: number;
  totalDamageDealt: number;
  totalDamageTaken: number;
  totalHealingDone: number;
  criticalHits: number;
  interceptsAndBlocks: number;
  synergiesTriggered: number;
  entries: CombatLogEntry[];
}

interface LogArchiveOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTab?: 'feed' | 'battle';
  liveFeed: LiveActionFeedEntry[];
  petTameLogs?: PetTameLogEntry[];
  lastBattle: LastBattleArchive | null;
  activeBattle?: ActiveBattleSnapshot | null;
  onClearFeed?: () => void;
}

type FeedFilter = 'all' | 'overworld' | 'combat' | 'status' | 'gathering_loot' | 'pet_taming';
type BattleLogFilter = 'all' | 'crits_heals' | 'intercepts' | 'synergies_statuses';

interface ResolvedPetTameRecord {
  id: string;
  timestamp: number;
  petName: string;
  petRarity?: LootRarity;
  petType?: PetType;
  petTier?: number;
  enemyName: string;
  enemyTier?: number;
  biomeName?: string;
}

interface DamageTypeStyle {
  label: string;
  short: string;
  textClass: string;
  badgeClass: string;
  accentHex: string;
}

const DAMAGE_TYPE_STYLES: Record<ElementType, DamageTypeStyle> = {
  physical: {
    label: 'Physical',
    short: 'PHYS',
    textClass: 'text-[#F87171]',
    badgeClass: 'bg-red-500/15 border-red-500/45 text-[#FCA5A5]',
    accentHex: '#EF4444',
  },
  curse: {
    label: 'Shadow',
    short: 'SHADOW',
    textClass: 'text-[#C084FC]',
    badgeClass: 'bg-purple-500/15 border-purple-500/45 text-[#D8B4FE]',
    accentHex: '#A855F7',
  },
  astral: {
    label: 'Spectral',
    short: 'SPECTRAL',
    textClass: 'text-[#A78BFA]',
    badgeClass: 'bg-indigo-500/15 border-indigo-400/45 text-[#C4B5FD]',
    accentHex: '#8B5CF6',
  },
  fire: {
    label: 'Fire',
    short: 'FIRE',
    textClass: 'text-[#FB923C]',
    badgeClass: 'bg-orange-500/15 border-orange-500/45 text-[#FDBA74]',
    accentHex: '#F97316',
  },
  water: {
    label: 'Water',
    short: 'WATER',
    textClass: 'text-[#38BDF8]',
    badgeClass: 'bg-sky-500/15 border-sky-500/45 text-[#7DD3FC]',
    accentHex: '#38BDF8',
  },
  storm: {
    label: 'Storm',
    short: 'STORM',
    textClass: 'text-[#60A5FA]',
    badgeClass: 'bg-blue-500/15 border-blue-500/45 text-[#93C5FD]',
    accentHex: '#60A5FA',
  },
  wind: {
    label: 'Wind',
    short: 'WIND',
    textClass: 'text-[#2DD4BF]',
    badgeClass: 'bg-teal-500/15 border-teal-500/45 text-[#5EEAD4]',
    accentHex: '#2DD4BF',
  },
  earth: {
    label: 'Earth',
    short: 'EARTH',
    textClass: 'text-[#34D399]',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/45 text-[#6EE7B7]',
    accentHex: '#10B981',
  },
  blood: {
    label: 'Blood',
    short: 'BLOOD',
    textClass: 'text-[#FB7185]',
    badgeClass: 'bg-rose-500/15 border-rose-500/45 text-[#FDA4AF]',
    accentHex: '#E11D48',
  },
};

function resolveEntryDamageType(entry: {
  damage?: number;
  damageType?: ElementType;
  detail: string;
  action?: string;
  title?: string;
}): ElementType | null {
  if (typeof entry.damage !== 'number' || entry.damage <= 0) return null;
  if (entry.damageType && DAMAGE_TYPE_STYLES[entry.damageType]) {
    return entry.damageType;
  }
  const haystack = `${entry.action ?? entry.title ?? ''} ${entry.detail}`.toLowerCase();
  if (/\b(curse|cursed|shadow|umbral|wraith|void|abyssal|banshee|hex)\b/.test(haystack)) return 'curse';
  if (/\b(spectral|astral|ectoplasm|soul-bolt|soul-lance)\b/.test(haystack)) return 'astral';
  if (/\b(fire|burning|burn|flame|caldera|pyre|molten|scorch|inferno)\b/.test(haystack)) return 'fire';
  if (/\b(water|tidal|drenched|poseidon|surf|riptide|frost|ice)\b/.test(haystack)) return 'water';
  if (/\b(storm|lightning|thunder|spark|shock|stunned)\b/.test(haystack)) return 'storm';
  if (/\b(wind|gale|tempest|cyclone|zephyr)\b/.test(haystack)) return 'wind';
  if (/\b(earth|venom|stone|quake|thorn|poison)\b/.test(haystack)) return 'earth';
  if (/\b(blood|bleeding|bleed|crimson|siphon|syphon|vampiric|hemomanc)\b/.test(haystack)) return 'blood';
  return 'physical';
}

function formatLogClock(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '--:--:--';
  }
}

function getCategoryIcon(category: LiveFeedCategory, entry: LiveActionFeedEntry, _dmgType: ElementType | null) {
  if (entry.isIntercept) return <PixelShieldGuardIcon className="w-3.5 h-3.5 shrink-0" />;
  if (typeof entry.heal === 'number' && entry.heal > 0) {
    return <PixelHeartVitalIcon className="w-3.5 h-3.5 shrink-0" />;
  }
  switch (category) {
    case 'combat':
      return <PixelSwordSlashIcon className="w-3.5 h-3.5 shrink-0" />;
    case 'status':
      return <PixelShieldAlertIcon className="w-3.5 h-3.5 shrink-0" />;
    case 'loot':
    case 'gathering':
      return <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" />;
    case 'overworld':
    case 'system':
    default:
      return <PixelActivityPulseIcon className="w-3.5 h-3.5 shrink-0" />;
  }
}

export function LogArchiveOverlay({
  isOpen,
  onClose,
  defaultTab = 'feed',
  liveFeed,
  petTameLogs = [],
  lastBattle,
  activeBattle,
  onClearFeed,
}: LogArchiveOverlayProps) {
  const [activeTab, setActiveTab] = useState<'feed' | 'battle'>(defaultTab);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [battleFilter, setBattleFilter] = useState<BattleLogFilter>('all');
  const [damageTypeFilter, setDamageTypeFilter] = useState<'all' | ElementType>('all');
  const [battleSource, setBattleSource] = useState<'active' | 'last'>('last');
  const [petTameSectionOpen, setPetTameSectionOpen] = useState(true);

  useEffect(() => {
    dispatchInputFlush();
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(defaultTab);
    setBattleSource(activeBattle ? 'active' : 'last');
  }, [isOpen, defaultTab, Boolean(activeBattle)]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const resolvedPetTameEvents = useMemo<ResolvedPetTameRecord[]>(() => {
    const records: ResolvedPetTameRecord[] = petTameLogs.map((log) => ({
      id: log.id,
      timestamp: log.timestamp,
      petName: log.petName,
      petRarity: log.petRarity,
      petType: log.petType,
      petTier: log.petTier,
      enemyName: log.enemyName,
      enemyTier: log.enemyTier,
      biomeName: log.biomeName,
    }));

    const hasMatchingStructured = (petName: string, ts: number) =>
      records.some(
        (r) =>
          r.petName.toLowerCase() === petName.toLowerCase() &&
          Math.abs(r.timestamp - ts) < 60_000
      );

    for (const entry of liveFeed) {
      const detail = entry.detail ?? '';
      const fromStreamMatch = detail.match(
        /Tamed \[(Basic|Standard|Advanced|Ornate|Legendary|Mythic)\] ([^(]+?)(?:\s+\(Tier (\d+) ([A-Za-z]+)\))? from ([^!]+?)!/i
      );
      if (fromStreamMatch) {
        const [, rarityRaw, petRaw, tierRaw, typeRaw, enemyRaw] = fromStreamMatch;
        const petName = petRaw.trim();
        const enemyName = enemyRaw.trim();
        if (!hasMatchingStructured(petName, entry.timestamp)) {
          const parsedType = typeRaw?.trim().toLowerCase() as PetType | undefined;
          records.push({
            id: `feed-tame-${entry.id}`,
            timestamp: entry.timestamp,
            petName,
            petRarity: rarityRaw as LootRarity,
            petType: parsedType && parsedType in PET_TYPE_META ? parsedType : undefined,
            petTier: tierRaw ? Number(tierRaw) : undefined,
            enemyName,
            biomeName: entry.biomeLabel,
          });
        }
      }
    }

    return records.sort((a, b) => b.timestamp - a.timestamp);
  }, [petTameLogs, liveFeed]);

  const filteredFeed = useMemo(() => {
    let base = liveFeed;
    if (feedFilter === 'overworld') {
      base = base.filter((e) => e.category === 'overworld' || e.category === 'system');
    } else if (feedFilter === 'combat') {
      base = base.filter((e) => e.category === 'combat');
    } else if (feedFilter === 'status') {
      base = base.filter((e) => e.category === 'status' || Boolean(e.isIntercept));
    } else if (feedFilter === 'gathering_loot') {
      base = base.filter((e) => e.category === 'gathering' || e.category === 'loot');
    } else if (feedFilter === 'pet_taming') {
      base = base.filter(
        (e) =>
          e.title.toLowerCase().includes('pet tamed') ||
          e.detail.toLowerCase().includes('tamed wild pet')
      );
    }
    if (damageTypeFilter !== 'all') {
      base = base.filter((e) => resolveEntryDamageType(e) === damageTypeFilter);
    }
    return base;
  }, [liveFeed, feedFilter, damageTypeFilter]);

  const displayedBattle = useMemo(() => {
    if (activeBattle && battleSource === 'active') {
      return {
        isLive: true,
        outcomeLabel: 'Encounter In Progress',
        outcomeColor: 'text-[#38BDF8]',
        enemyName: activeBattle.enemyName,
        enemyTier: activeBattle.enemyTier,
        enemyLevel: activeBattle.enemyLevel,
        biomeName: activeBattle.biomeName,
        turns: activeBattle.turnNumber,
        totalDamageDealt: activeBattle.totalDamageDealt,
        totalDamageTaken: activeBattle.totalDamageTaken,
        totalHealingDone: activeBattle.totalHealingDone,
        criticalHits: activeBattle.criticalHits,
        interceptsAndBlocks: activeBattle.interceptsAndBlocks,
        synergiesTriggered: activeBattle.synergiesTriggered,
        xpGained: 0,
        goldGained: 0,
        lootNames: [] as string[],
        entries: activeBattle.entries,
      };
    }
    if (lastBattle) {
      const outcomeLabel =
        lastBattle.outcome === 'victory'
          ? lastBattle.isRaid
            ? 'Raid Vanquished'
            : 'Victory'
          : lastBattle.outcome === 'defeat'
          ? 'Defeated'
          : 'Retreated';
      const outcomeColor =
        lastBattle.outcome === 'victory'
          ? 'text-[#34D399]'
          : lastBattle.outcome === 'defeat'
          ? 'text-[#FCA5A5]'
          : 'text-[#FCD34D]';
      return {
        isLive: false,
        outcomeLabel,
        outcomeColor,
        enemyName: lastBattle.enemyName,
        enemyTier: lastBattle.enemyTier,
        enemyLevel: lastBattle.enemyLevel,
        biomeName: lastBattle.biomeName,
        turns: lastBattle.turns,
        totalDamageDealt: lastBattle.totalDamageDealt,
        totalDamageTaken: lastBattle.totalDamageTaken,
        totalHealingDone: lastBattle.totalHealingDone,
        criticalHits: lastBattle.criticalHits,
        interceptsAndBlocks: lastBattle.interceptsAndBlocks,
        synergiesTriggered: lastBattle.synergiesTriggered,
        xpGained: lastBattle.xpGained,
        goldGained: lastBattle.goldGained,
        lootNames: lastBattle.lootNames,
        tamedPet: lastBattle.tamedPet,
        entries: lastBattle.entries,
      };
    }
    return null;
  }, [activeBattle, battleSource, lastBattle]);

  const filteredBattleEntries = useMemo(() => {
    if (!displayedBattle) return [];
    let list = displayedBattle.entries;
    if (battleFilter === 'crits_heals') {
      list = list.filter((e) => Boolean(e.isCrit) || (typeof e.heal === 'number' && e.heal > 0));
    } else if (battleFilter === 'intercepts') {
      list = list.filter(
        (e) =>
          Boolean(e.isIntercept) ||
          e.action.toLowerCase().includes('block') ||
          e.detail.toLowerCase().includes('intercept')
      );
    } else if (battleFilter === 'synergies_statuses') {
      list = list.filter((e) => e.kind === 'synergy' || e.kind === 'status');
    }
    if (damageTypeFilter !== 'all') {
      list = list.filter((e) => resolveEntryDamageType(e) === damageTypeFilter);
    }
    return list;
  }, [displayedBattle, battleFilter, damageTypeFilter]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#05070C]/84 backdrop-blur-sm flex items-center justify-center safe-area-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Chronicle Log and Battle History Archive"
    >
      <div className="w-full max-w-5xl h-[92dvh] sm:h-[88dvh] rpg-frame-bronze rounded-xl flex flex-col overflow-hidden animate-overlay-pop">
        {/* Top Modal Header & Primary Tab Switcher */}
        <header className="shrink-0 px-3 sm:px-4 py-2 bg-[#141822] border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg rpg-panel-recessed border-[#D4A24C]/45 flex items-center justify-center shrink-0">
              <PixelChronicleLogIcon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-lg font-display font-bold text-[#F6E2B3] leading-snug break-words">
                Chronicle Log &amp; Battle Archive
              </h2>
              <p className="text-[11px] font-mono text-[#9AA4B2] tabular-nums leading-snug break-words">
                {liveFeed.length} events recorded ·{' '}
                {lastBattle ? `Last battle vs ${lastBattle.enemyName}` : 'No archived battle yet'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-full">
            <div className="flex flex-wrap items-center bg-[#090C12] border border-white/10 rounded-lg p-0.5 min-w-0 max-w-full">
              <button
                type="button"
                onClick={() => setActiveTab('feed')}
                className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer leading-tight ${
                  activeTab === 'feed'
                    ? 'bg-[#D4A24C] text-[#0D1017]'
                    : 'text-[#C8D0DC] hover:text-white'
                }`}
              >
                Live Action Feed
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('battle')}
                className={`min-h-[36px] px-2.5 sm:px-3 py-1.5 rounded-md text-[11px] sm:text-xs font-semibold transition-colors cursor-pointer leading-tight ${
                  activeTab === 'battle'
                    ? 'bg-[#D4A24C] text-[#0D1017]'
                    : 'text-[#C8D0DC] hover:text-white'
                }`}
              >
                Last Battle Overview
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Minimize Log Overlay"
              title="Minimize Log"
              className="min-h-[40px] min-w-[40px] p-2 rounded-lg rpg-btn-stone text-[#F3F4F6] flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col bg-[#0D1017] overflow-hidden">
          {activeTab === 'feed' ? (
            <>
              {/* Live Action Feed Filter Bar */}
              <div className="shrink-0 px-3 sm:px-4 py-2 border-b border-white/10 bg-[#111520] space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1 bg-[#090C12] border border-white/10 rounded-lg p-0.5">
                    {(
                      [
                        ['all', 'All Events'],
                        ['overworld', 'Overworld'],
                        ['combat', 'Combat'],
                        ['status', 'Statuses & Blocks'],
                        ['gathering_loot', 'Loot & Shrines'],
                        ['pet_taming', `Pet Taming (${resolvedPetTameEvents.length})`],
                      ] as [FeedFilter, string][]
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setFeedFilter(id)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          feedFilter === id
                            ? 'bg-[#D4A24C] text-[#0D1017]'
                            : 'text-[#9AA4B2] hover:text-[#F3F4F6]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {onClearFeed && liveFeed.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearFeed}
                      className="px-2.5 py-1 rounded rpg-btn-stone text-[11px] font-medium text-[#C8D0DC] hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      Clear Feed
                    </button>
                  )}
                </div>

                {/* Damage-Type Filter & Color Key */}
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#8892A0] shrink-0">
                    Dmg Type:
                  </span>
                  <button
                    type="button"
                    onClick={() => setDamageTypeFilter('all')}
                    className={`px-2 py-0.5 rounded border text-[10px] font-mono transition-colors shrink-0 cursor-pointer ${
                      damageTypeFilter === 'all'
                        ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#F6E2B3] font-semibold'
                        : 'bg-[#090C12] border-white/10 text-[#9AA4B2] hover:text-white'
                    }`}
                  >
                    All
                  </button>
                  {(Object.keys(DAMAGE_TYPE_STYLES) as ElementType[]).map((el) => {
                    const style = DAMAGE_TYPE_STYLES[el];
                    const active = damageTypeFilter === el;
                    return (
                      <button
                        key={el}
                        type="button"
                        onClick={() => setDamageTypeFilter(active ? 'all' : el)}
                        className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold transition-colors shrink-0 cursor-pointer flex items-center gap-1 ${
                          active
                            ? style.badgeClass
                            : 'bg-[#090C12] border-white/10 text-[#9AA4B2] hover:text-white'
                        }`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: style.accentHex }}
                        />
                        <span>{style.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Chronological Live Feed + Dedicated Wild Pet Taming Sub-Section */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-4 space-y-2">
                {(feedFilter === 'all' || feedFilter === 'pet_taming') && (
                  <section
                    aria-label="Wild Pet Taming Events"
                    className="rpg-panel-recessed rounded-xl border border-emerald-500/35 bg-[#0E1718]/90 overflow-hidden"
                  >
                    <div className="px-3.5 py-2.5 border-b border-emerald-500/20 bg-[#111E20] flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-md bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center shrink-0">
                          <PixelPetIcon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs sm:text-sm font-display font-bold text-emerald-200 leading-snug break-words">
                            Wild Pet Taming Ledger
                          </h3>
                          <p className="text-[10px] font-mono text-[#9AA4B2] leading-snug break-words">
                            Successful 0.5% combat tame rolls · Pet Name &amp; Source Enemy
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded border border-emerald-400/40 bg-emerald-500/15 text-[10px] font-mono font-bold text-emerald-200 tabular-nums">
                          {resolvedPetTameEvents.length} Tamed
                        </span>
                        {feedFilter === 'all' && (
                          <button
                            type="button"
                            onClick={() => setPetTameSectionOpen((open) => !open)}
                            aria-expanded={petTameSectionOpen}
                            className="p-1 rounded border border-white/10 bg-[#090C12] text-[#CBD5E1] hover:text-white cursor-pointer"
                            title={petTameSectionOpen ? 'Collapse Pet Taming Ledger' : 'Expand Pet Taming Ledger'}
                          >
                            {petTameSectionOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {(feedFilter === 'pet_taming' || petTameSectionOpen) && (
                      <div className="p-3 space-y-2">
                        {resolvedPetTameEvents.length === 0 ? (
                          <div className="rounded-lg border border-white/10 bg-[#0A0F14]/85 px-3 py-3 text-center space-y-1">
                            <p className="text-xs font-semibold text-[#CBD5E1]">
                              No wild pets tamed yet.
                            </p>
                            <p className="text-[11px] text-[#8892A0]">
                              Defeating enemies in combat grants a 0.5% chance to tame a wild companion. Each successful tame logs the pet and source enemy here.
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {(feedFilter === 'pet_taming'
                              ? resolvedPetTameEvents
                              : resolvedPetTameEvents.slice(0, 6)
                            ).map((tame) => {
                              const rarityStyle = tame.petRarity
                                ? RARITY_CONFIG[tame.petRarity]
                                : RARITY_CONFIG.Standard;
                              const typeMeta = tame.petType
                                ? PET_TYPE_META[tame.petType]
                                : undefined;
                              return (
                                <div
                                  key={tame.id}
                                  className={`rounded-lg border ${rarityStyle.borderClass} bg-[#090D14]/90 px-3 py-2 flex flex-col gap-1`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                                      <span className={`text-xs font-bold leading-snug break-words ${rarityStyle.textClass}`}>
                                        {tame.petName}
                                      </span>
                                      {tame.petRarity && (
                                        <span className="px-1.5 py-0.5 rounded bg-black/40 border border-white/15 text-[9px] font-mono text-[#E5E7EB] shrink-0">
                                          {tame.petRarity}
                                        </span>
                                      )}
                                      {typeMeta && (
                                        <span
                                          className={`px-1.5 py-0.5 rounded border text-[9px] font-mono shrink-0 ${typeMeta.badgeClass}`}
                                        >
                                          {typeMeta.label}
                                        </span>
                                      )}
                                    </div>
                                    <span className="text-[10px] font-mono text-[#8892A0] shrink-0">
                                      {formatLogClock(tame.timestamp)}
                                    </span>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#CBD5E1]">
                                    <span className="text-[#8892A0]">Tamed from:</span>
                                    <span className="font-semibold text-[#F6E2B3]">
                                      {tame.enemyName}
                                    </span>
                                    {typeof tame.enemyTier === 'number' && (
                                      <span className="text-[10px] font-mono text-[#9AA4B2]">
                                        · T{tame.enemyTier}
                                      </span>
                                    )}
                                    {tame.biomeName && (
                                      <span className="text-[10px] font-mono text-[#9AA4B2]">
                                        · {tame.biomeName}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}

                {feedFilter === 'pet_taming' ? null : filteredFeed.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-2">
                    <PixelChronicleLogIcon className="w-8 h-8 opacity-75" />
                    <p className="text-sm font-semibold text-[#CBD5E1]">
                      No chronicle entries in this filter yet.
                    </p>
                    <p className="text-xs text-[#8892A0] max-w-sm">
                      Explore Pangaea, restore at shrines, loot gear, or engage foes in battle to record chronological events.
                    </p>
                  </div>
                ) : (
                  filteredFeed.map((entry, idx) => {
                    const dmgType = resolveEntryDamageType(entry);
                    const dmgStyle = dmgType ? DAMAGE_TYPE_STYLES[dmgType] : null;
                    return (
                      <div
                        key={entry.id}
                        style={{
                          animationDelay: `${Math.min(idx, 10) * 24}ms`,
                          ...(dmgStyle ? { borderLeftColor: dmgStyle.accentHex } : {}),
                        }}
                        className={`animate-log-entry-in rpg-panel-recessed rounded-lg px-3 py-1.5 border border-white/10 flex flex-col gap-0.5 ${
                          dmgStyle ? 'border-l-[3px]' : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
                            {getCategoryIcon(entry.category, entry, dmgType)}
                            <span className="font-semibold text-[#F6E2B3] leading-snug break-words">
                              {entry.title}
                            </span>
                            {entry.biomeLabel && (
                              <span className="text-[11px] font-mono text-[#9AA4B2] shrink-0">
                                · {entry.biomeLabel}
                              </span>
                            )}
                            {typeof entry.turn === 'number' && (
                              <span className="text-[11px] font-mono tabular-nums text-[#9AA4B2] shrink-0">
                                · Turn {entry.turn}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] tabular-nums">
                            {entry.isIntercept && (
                              <span className="text-[#14B8A6] font-bold">INTERCEPT</span>
                            )}
                            {typeof entry.heal === 'number' && entry.heal > 0 && (
                              <span className="text-[#34D399] font-bold">+{entry.heal} HP</span>
                            )}
                            {typeof entry.damage === 'number' && entry.damage > 0 && dmgStyle && (
                              <span className="inline-flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[9px] font-bold tracking-wider ${dmgStyle.badgeClass}`}
                                >
                                  {dmgStyle.short}
                                </span>
                                <span className={`${dmgStyle.textClass} font-bold`}>
                                  -{entry.damage}
                                </span>
                                {entry.isCrit && (
                                  <span className="px-1 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[#FBBF24] text-[9px] font-bold">
                                    CRIT
                                  </span>
                                )}
                              </span>
                            )}
                            <span className="text-[#8892A0]">{formatLogClock(entry.timestamp)}</span>
                          </div>
                        </div>
                        <p className="text-xs text-[#CBD5E1] leading-relaxed">{entry.detail}</p>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          ) : (
            <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
              {!displayedBattle ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 space-y-2">
                  <PixelTrophyIcon className="w-9 h-9 opacity-80" />
                  <p className="text-sm font-semibold text-[#E5E7EB]">
                    No Completed Battle Archived Yet
                  </p>
                  <p className="text-xs text-[#8892A0] max-w-md">
                    Engage an enemy, World Boss, or Pantheon Raid to capture complete damage telemetry, healing summaries, critical strikes, and intercept logs here.
                  </p>
                </div>
              ) : (
                <>
                  {/* Encounter Header + Telemetry Summary Grid */}
                  <div className="shrink-0 p-3 sm:p-3.5 border-b border-white/10 bg-[#111520] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                          <span className={`font-bold ${displayedBattle.outcomeColor}`}>
                            {displayedBattle.outcomeLabel}
                          </span>
                          <span className="text-white/25" aria-hidden="true">·</span>
                          <span className="text-[#9AA4B2]">{displayedBattle.biomeName}</span>
                          <span className="text-white/25" aria-hidden="true">·</span>
                          <span className="text-[#CBD5E1] tabular-nums">
                            Tier {displayedBattle.enemyTier} · Lv.{displayedBattle.enemyLevel} ·{' '}
                            {displayedBattle.turns} Turns
                          </span>
                        </div>
                        <h3 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] mt-0.5 leading-snug break-words">
                          vs {displayedBattle.enemyName}
                        </h3>
                      </div>

                      {activeBattle && lastBattle && (
                        <div className="flex items-center bg-[#090C12] border border-white/10 rounded-lg p-0.5">
                          <button
                            type="button"
                            onClick={() => setBattleSource('active')}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                              battleSource === 'active'
                                ? 'bg-[#D4A24C] text-[#0D1017]'
                                : 'text-[#9AA4B2] hover:text-white'
                            }`}
                          >
                            Current Fight
                          </button>
                          <button
                            type="button"
                            onClick={() => setBattleSource('last')}
                            className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                              battleSource === 'last'
                                ? 'bg-[#D4A24C] text-[#0D1017]'
                                : 'text-[#9AA4B2] hover:text-white'
                            }`}
                          >
                            Previous Battle
                          </button>
                        </div>
                      )}
                    </div>

                    {/* 6-Metric Battle Telemetry Grid */}
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      <div className="rpg-panel-recessed rounded-lg px-2.5 py-1.5">
                        <p className="text-[10px] text-[#9AA4B2] truncate">Damage Dealt</p>
                        <p className="text-sm font-mono font-bold tabular-nums text-[#8CE0B4]">
                          {displayedBattle.totalDamageDealt.toLocaleString()}
                        </p>
                      </div>
                      <div className="rpg-panel-recessed rounded-lg px-2.5 py-1.5">
                        <p className="text-[10px] text-[#9AA4B2] truncate">Damage Taken</p>
                        <p className="text-sm font-mono font-bold tabular-nums text-[#FCA5A5]">
                          {displayedBattle.totalDamageTaken.toLocaleString()}
                        </p>
                      </div>
                      <div className="rpg-panel-recessed rounded-lg px-2.5 py-1.5">
                        <p className="text-[10px] text-[#9AA4B2] truncate">Total Healing</p>
                        <p className="text-sm font-mono font-bold tabular-nums text-[#34D399]">
                          +{displayedBattle.totalHealingDone.toLocaleString()}
                        </p>
                      </div>
                      <div className="rpg-panel-recessed rounded-lg px-2.5 py-1.5">
                        <p className="text-[10px] text-[#9AA4B2] truncate">Critical Hits</p>
                        <p className="text-sm font-mono font-bold tabular-nums text-[#FBBF24]">
                          {displayedBattle.criticalHits.toLocaleString()}
                        </p>
                      </div>
                      <div className="rpg-panel-recessed rounded-lg px-2.5 py-1.5">
                        <p className="text-[10px] text-[#9AA4B2] truncate">Intercepts</p>
                        <p className="text-sm font-mono font-bold tabular-nums text-[#14B8A6]">
                          {displayedBattle.interceptsAndBlocks.toLocaleString()}
                        </p>
                      </div>
                      <div className="rpg-panel-recessed rounded-lg px-2.5 py-1.5">
                        <p className="text-[10px] text-[#9AA4B2] truncate">Synergies</p>
                        <p className="text-sm font-mono font-bold tabular-nums text-[#F6E2B3]">
                          {displayedBattle.synergiesTriggered.toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {!displayedBattle.isLive &&
                      (displayedBattle.xpGained > 0 ||
                        displayedBattle.goldGained > 0 ||
                        displayedBattle.lootNames.length > 0 ||
                        Boolean('tamedPet' in displayedBattle && displayedBattle.tamedPet)) && (
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono tabular-nums text-[#CBD5E1]">
                          <span className="text-[#9AA4B2]">Rewards:</span>
                          <span className="text-[#38BDF8]">
                            +{displayedBattle.xpGained.toLocaleString()} XP
                          </span>
                          <span className="text-white/25" aria-hidden="true">·</span>
                          <span className="text-[#F6E2B3]">
                            +{displayedBattle.goldGained.toLocaleString()} Gold
                          </span>
                          {displayedBattle.lootNames.length > 0 && (
                            <>
                              <span className="text-white/25" aria-hidden="true">·</span>
                              <span className="text-[#A7F3D0]">
                                {displayedBattle.lootNames.join(', ')}
                              </span>
                            </>
                          )}
                          {'tamedPet' in displayedBattle && displayedBattle.tamedPet && (
                            <>
                              <span className="text-white/25" aria-hidden="true">·</span>
                              <span className="text-emerald-300 font-semibold">
                                Wild Pet Tamed: [{displayedBattle.tamedPet.rarity}] {displayedBattle.tamedPet.name} from {displayedBattle.enemyName}
                              </span>
                            </>
                          )}
                        </div>
                      )}

                    {/* Archive Entry & Damage-Type Filters */}
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-1 bg-[#090C12] border border-white/10 rounded-lg p-0.5 w-fit">
                        {(
                          [
                            ['all', `All Logs (${displayedBattle.entries.length})`],
                            ['crits_heals', 'Crits & Heals'],
                            ['intercepts', 'Intercepts & Blocks'],
                            ['synergies_statuses', 'Synergies & Status'],
                          ] as [BattleLogFilter, string][]
                        ).map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setBattleFilter(id)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              battleFilter === id
                                ? 'bg-[#D4A24C] text-[#0D1017]'
                                : 'text-[#9AA4B2] hover:text-[#F3F4F6]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[#8892A0] shrink-0">
                          Dmg Type:
                        </span>
                        <button
                          type="button"
                          onClick={() => setDamageTypeFilter('all')}
                          className={`px-2 py-0.5 rounded border text-[10px] font-mono transition-colors shrink-0 cursor-pointer ${
                            damageTypeFilter === 'all'
                              ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#F6E2B3] font-semibold'
                              : 'bg-[#090C12] border-white/10 text-[#9AA4B2] hover:text-white'
                          }`}
                        >
                          All
                        </button>
                        {(Object.keys(DAMAGE_TYPE_STYLES) as ElementType[]).map((el) => {
                          const style = DAMAGE_TYPE_STYLES[el];
                          const active = damageTypeFilter === el;
                          return (
                            <button
                              key={el}
                              type="button"
                              onClick={() => setDamageTypeFilter(active ? 'all' : el)}
                              className={`px-2 py-0.5 rounded border text-[10px] font-mono font-semibold transition-colors shrink-0 cursor-pointer flex items-center gap-1 ${
                                active
                                  ? style.badgeClass
                                  : 'bg-[#090C12] border-white/10 text-[#9AA4B2] hover:text-white'
                              }`}
                            >
                              <span
                                className="w-1.5 h-1.5 rounded-full shrink-0"
                                style={{ backgroundColor: style.accentHex }}
                              />
                              <span>{style.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Archived Turn-by-Turn Battle Entries */}
                  <div className="flex-1 min-h-0 overflow-y-auto p-3.5 sm:p-5 space-y-2">
                    {filteredBattleEntries.length === 0 ? (
                      <p className="text-xs text-[#8892A0] text-center py-8">
                        No battle entries match this filter.
                      </p>
                    ) : (
                      filteredBattleEntries.map((entry, idx) => {
                        const isSynergy = entry.kind === 'synergy';
                        const isEnemy = entry.kind === 'enemy';
                        const isStatus = entry.kind === 'status';
                        const isIntercept =
                          Boolean(entry.isIntercept) ||
                          entry.action.toLowerCase().includes('block');
                        const hasHeal = typeof entry.heal === 'number' && entry.heal > 0;
                        const dmgType = resolveEntryDamageType(entry);
                        const dmgStyle = dmgType ? DAMAGE_TYPE_STYLES[dmgType] : null;

                        return (
                          <div
                            key={entry.id}
                            style={{
                              animationDelay: `${Math.min(idx, 10) * 24}ms`,
                              ...(isSynergy && entry.synergyAccent
                                ? { borderColor: `${entry.synergyAccent}66` }
                                : {}),
                              ...(dmgStyle ? { borderLeftColor: dmgStyle.accentHex } : {}),
                            }}
                            className={`animate-log-entry-in rounded-lg px-3 py-2 border text-xs ${
                              dmgStyle ? 'border-l-[3px]' : ''
                            } ${
                              isIntercept
                                ? 'bg-[#0F1E22]/90 border-teal-400/35'
                                : isSynergy
                                ? 'bg-[#211A12]/95 border-[#D4A24C]/40'
                                : 'bg-[#11151F]/90 border-white/10'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-[10px] font-mono tabular-nums text-[#8892A0] shrink-0">
                                  T{entry.turn}
                                </span>
                                {isIntercept ? (
                                  <PixelShieldGuardIcon className="w-3.5 h-3.5 shrink-0" />
                                ) : isSynergy ? (
                                  <PixelXpSparkleIcon className="w-3.5 h-3.5 shrink-0" />
                                ) : isEnemy ? (
                                  <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
                                ) : isStatus ? (
                                  <PixelShieldAlertIcon className="w-3.5 h-3.5 shrink-0" />
                                ) : hasHeal ? (
                                  <PixelHeartVitalIcon className="w-3.5 h-3.5 shrink-0" />
                                ) : (
                                  <PixelSwordSlashIcon className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span
                                  className={`font-semibold leading-snug break-words ${
                                    isIntercept
                                      ? 'text-[#5EEAD4]'
                                      : isSynergy
                                      ? 'text-[#F6E2B3]'
                                      : isEnemy
                                      ? 'text-[#FCA5A5]'
                                      : isStatus
                                      ? 'text-[#FCD34D]'
                                      : hasHeal
                                      ? 'text-[#6EE7B7]'
                                      : 'text-[#E6E8EE]'
                                  }`}
                                >
                                  {entry.synergyName ?? entry.action}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 font-mono text-[11px] font-bold tabular-nums">
                                {isIntercept && (
                                  <span className="text-[#14B8A6]">INTERCEPT</span>
                                )}
                                {hasHeal && (
                                  <span className="text-[#34D399]">+{entry.heal} HP</span>
                                )}
                                {typeof entry.damage === 'number' && entry.damage > 0 && dmgStyle && (
                                  <span className="inline-flex items-center gap-1.5">
                                    <span
                                      className={`px-1.5 py-0.5 rounded border text-[9px] font-bold tracking-wider ${dmgStyle.badgeClass}`}
                                    >
                                      {dmgStyle.short}
                                    </span>
                                    <span className={dmgStyle.textClass}>
                                      -{entry.damage}
                                    </span>
                                    {entry.isCrit && (
                                      <span className="px-1 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[#FBBF24] text-[9px] font-bold">
                                        CRIT
                                      </span>
                                    )}
                                  </span>
                                )}
                              </div>
                            </div>
                            <p className="text-[11px] text-[#B8C1CE] leading-snug">{entry.detail}</p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
