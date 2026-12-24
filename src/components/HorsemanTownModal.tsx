import { useEffect } from 'react';
import { MapPin, Pin, PinOff, ScrollText, Sparkles, X } from '@/src/components/LucideIcons';
import {
  getActiveHorsemanQuest,
  getCampaignQuestProgress,
  getHorsemanTrackingInfo,
} from '../data/questData';
import { getHorsemanTownConversation } from '../data/questConversations';
import { getHdEnvDataUrl } from '../utils/sprites/hdEnvironmentSprites';
import type { HeroBuildState } from '../types/game';
import { PixelSprite } from './PixelSprite';
import { QuestConversationBox } from './QuestConversationBox';
import { PixelCheckSealIcon, PixelCompassMapIcon, PixelSoulFlameIcon } from './PixelUiIcons';

interface HorsemanTownModalProps {
  isOpen: boolean;
  hero: HeroBuildState;
  townName?: string | null;
  onClose: () => void;
  onToggleTrackQuest?: (questId: string) => void;
  onOpenFullQuestLog: () => void;
  onEnterPaleBastion?: () => void;
}

export function HorsemanTownModal({
  isOpen,
  hero,
  townName,
  onClose,
  onToggleTrackQuest,
  onOpenFullQuestLog,
  onEnterPaleBastion,
}: HorsemanTownModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeQuest = getActiveHorsemanQuest(hero);
  const trackInfo = getHorsemanTrackingInfo(hero);
  const prog = getCampaignQuestProgress(activeQuest, hero);
  const progPct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));
  const isDone = activeQuest.isComplete(hero);
  const isPinned = hero.trackedQuestId === activeQuest.id;
  const harvestedCount = hero.soulReliquary?.harvestedSouls.length ?? 0;
  const deathPortrait = getHdEnvDataUrl('bastion_death_throne');
  const conversation = getHorsemanTownConversation(activeQuest, hero, trackInfo);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/82 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="4th Horseman Death — Expedition Envoy"
        className="w-full max-w-2xl max-h-[90dvh] flex flex-col rpg-frame-bronze border-teal-400/45 rounded-2xl shadow-2xl overflow-hidden bg-[#090D14]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#0B151B] via-[#101624] to-[#15121B] border-b border-teal-400/25 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {deathPortrait ? (
              <img
                src={deathPortrait}
                alt="Death, 4th Horseman"
                className="w-13 h-13 rounded-xl border border-teal-400/50 bg-[#080B10] object-contain p-0.5 shrink-0"
              />
            ) : (
              <div className="w-13 h-13 rounded-xl border border-teal-400/50 bg-[#080B10] flex items-center justify-center shrink-0">
                <PixelSprite sprite="death_fourth_horseman" size={42} showAura />
              </div>
            )}
            <div className="min-w-0">
              <p className="text-[10.5px] font-mono uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {townName ?? trackInfo.townName} · 4th Horseman of the Apocalypse
                </span>
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F5F3DF] truncate">
                Death · Envoy of the Pale Lantern
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Death Conversation"
            className="min-h-[40px] min-w-[40px] rounded-lg rpg-btn-stone text-slate-300 hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Pale Lantern Progress Strip */}
          <div className="rounded-lg border border-white/10 bg-[#0E131D] px-3 py-2.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-teal-200 font-semibold inline-flex items-center gap-1.5">
                <PixelSoulFlameIcon className="w-3.5 h-3.5 shrink-0" />
                <span>The Pale Lantern</span>
              </span>
              <span className="text-slate-300 tabular-nums">
                {harvestedCount} / 15 Soul Notches Sealed
              </span>
            </div>
            <div className="grid grid-cols-15 gap-1" aria-hidden="true">
              {Array.from({ length: 15 }, (_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-sm ${
                    idx < harvestedCount ? 'bg-teal-300' : 'bg-white/10'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Interactive Narrative & Dialogue Prompts */}
          <QuestConversationBox
            conversation={conversation}
            resetKey={activeQuest.id}
            accentHex="#2DD4BF"
            defaultTone="death"
          />

          {/* Active Horseman Campaign Card */}
          <div className="rounded-xl border border-amber-400/35 bg-[#121722] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                  {isDone ? 'Horseman Charge Complete' : `Active Horseman Charge · Tier ${activeQuest.tierRequirement}+`}
                </p>
                <h3 className="text-sm sm:text-base font-display font-bold text-[#F6E2B3] leading-snug">
                  {activeQuest.title}
                </h3>
                <p className="text-[11px] text-slate-300 mt-0.5">{activeQuest.subtitle}</p>
              </div>
              {isDone && (
                <span className="px-2 py-0.5 rounded bg-emerald-950/75 border border-emerald-400/50 text-[10px] font-mono font-bold text-emerald-300 inline-flex items-center gap-1">
                  <PixelCheckSealIcon className="w-3 h-3" /> Complete
                </span>
              )}
            </div>

            <div className="rounded-lg bg-[#0A0E15] border border-white/10 p-2.5 space-y-1.5">
              <div className="flex items-start justify-between gap-2 text-xs">
                <span className="inline-flex items-start gap-1.5 text-slate-100 font-semibold">
                  <PixelCompassMapIcon className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{activeQuest.objective}</span>
                </span>
                <span className="font-mono font-bold text-amber-300 tabular-nums shrink-0">
                  {prog.current} / {prog.target}
                </span>
              </div>
              {prog.target > 1 && (
                <div className="w-full h-2 rounded-full bg-black/60 border border-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      isDone
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                        : 'bg-gradient-to-r from-[#D4A24C] to-[#2DD4BF]'
                    }`}
                    style={{ width: `${progPct}%` }}
                  />
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10.5px] font-mono">
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-teal-300 shrink-0" />
                  <span>
                    {trackInfo.regionName} ({trackInfo.townName})
                  </span>
                </span>
                <span className="text-teal-300 font-bold">Reward: {activeQuest.rewardText}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-4 py-3 border-t border-white/10 bg-[#0B0F17] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {onToggleTrackQuest && !isDone && (
              <button
                type="button"
                onClick={() => onToggleTrackQuest(activeQuest.id)}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                  isPinned
                    ? 'bg-amber-500/20 border-amber-300/75 text-amber-200'
                    : 'rpg-btn-stone border-white/15 text-slate-200'
                }`}
              >
                {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                <span>{isPinned ? 'Pinned on HUD' : 'Track on HUD'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenFullQuestLog();
              }}
              className="min-h-[40px] px-3 py-1.5 rounded-lg rpg-btn-stone border border-white/15 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ScrollText className="w-3.5 h-3.5 text-amber-300" />
              <span>All Quests</span>
            </button>
          </div>

          <div className="flex items-center gap-2 ml-auto">
            {hero.tier >= 10 && onEnterPaleBastion && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEnterPaleBastion();
                }}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-teal-900/60 hover:bg-teal-800/70 border border-teal-400/50 text-teal-100 text-xs font-bold cursor-pointer"
              >
                Enter Pale Bastion
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-1.5 rounded-lg bg-gradient-to-r from-teal-400 to-amber-400 hover:brightness-110 text-[#070B12] font-bold text-xs cursor-pointer"
            >
              Farewell
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
