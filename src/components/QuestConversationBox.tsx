import { useEffect, useState } from 'react';
import { MessageSquare } from '@/src/components/LucideIcons';

export type QuestSpeakerTone =
  | 'narrator'
  | 'npc'
  | 'death'
  | 'orin'
  | 'aquarius'
  | 'taweret'
  | 'crimson'
  | 'amber'
  | 'sky';

export interface QuestDialogueBeat {
  speaker: string;
  text: string;
  tone?: QuestSpeakerTone;
}

export interface QuestDialogueChoice {
  id: string;
  label: string;
  responseSpeaker: string;
  responseText: string;
}

export interface QuestConversationData {
  beats: QuestDialogueBeat[];
  choices: QuestDialogueChoice[];
}

interface QuestConversationBoxProps {
  conversation: QuestConversationData;
  resetKey?: string | number;
  accentHex?: string;
  defaultTone?: QuestSpeakerTone;
  promptHeading?: string;
}

function getSpeakerToneClass(tone: QuestSpeakerTone | undefined, speaker: string): string {
  if (tone === 'death' || speaker === 'Death') return 'text-teal-300';
  if (tone === 'orin' || speaker === 'Orin') return 'text-sky-300';
  if (tone === 'aquarius' || speaker === 'Aquarius') return 'text-purple-300';
  if (tone === 'taweret' || speaker === 'Taweret') return 'text-emerald-300';
  if (tone === 'crimson') return 'text-red-300';
  if (tone === 'sky') return 'text-sky-300';
  if (tone === 'amber') return 'text-[#F6E2B3]';
  return 'text-[#FDE68A]';
}

export function QuestConversationBox({
  conversation,
  resetKey,
  accentHex = '#2DD4BF',
  defaultTone = 'npc',
  promptHeading = 'Dialogue Prompt',
}: QuestConversationBoxProps) {
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [visitedChoiceIds, setVisitedChoiceIds] = useState<string[]>([]);

  useEffect(() => {
    setSelectedChoiceId(null);
    setVisitedChoiceIds([]);
  }, [resetKey]);

  const activeChoice =
    conversation.choices.find((c) => c.id === selectedChoiceId) ?? null;

  const handleSelectChoice = (choice: QuestDialogueChoice) => {
    setSelectedChoiceId(choice.id);
    setVisitedChoiceIds((prev) => (prev.includes(choice.id) ? prev : [...prev, choice.id]));
  };

  return (
    <div className="space-y-2.5">
      {/* Spoken Narrative & NPC Dialogue Beats */}
      <div className="space-y-2">
        {conversation.beats.map((beat, idx) => {
          const isNarrator = beat.tone === 'narrator' || beat.speaker === 'Narrator';
          const speakerClass = getSpeakerToneClass(beat.tone ?? defaultTone, beat.speaker);
          return (
            <div
              key={`${idx}-${beat.speaker}`}
              className={`rounded-xl border px-3 py-2.5 ${
                isNarrator
                  ? 'border-white/10 bg-[#0D1018]'
                  : 'border-white/15 bg-[#121724]'
              }`}
              style={!isNarrator ? { borderLeftWidth: '3px', borderLeftColor: accentHex } : undefined}
            >
              {!isNarrator && (
                <p className={`text-[10.5px] font-mono uppercase tracking-wider font-bold mb-1 ${speakerClass}`}>
                  {beat.speaker}
                </p>
              )}
              <p
                className={`text-xs sm:text-[13px] leading-relaxed break-words ${
                  isNarrator ? 'italic text-slate-300' : 'text-[#F3EFE2]'
                }`}
              >
                {isNarrator ? beat.text : `"${beat.text}"`}
              </p>
            </div>
          );
        })}
      </div>

      {/* Interactive Dialogue Prompt Choices (matching Orin & Death Cutscene UX) */}
      {conversation.choices.length > 0 && (
        <div className="space-y-2 pt-0.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10.5px] font-mono uppercase tracking-wider text-slate-400 inline-flex items-center gap-1.5">
              <MessageSquare className="w-3 h-3 shrink-0" style={{ color: accentHex }} />
              <span>{promptHeading}</span>
            </p>
            {visitedChoiceIds.length > 0 && (
              <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                {visitedChoiceIds.length}/{conversation.choices.length} asked
              </span>
            )}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {conversation.choices.map((choice) => {
              const isActive = activeChoice?.id === choice.id;
              const isVisited = visitedChoiceIds.includes(choice.id);
              return (
                <button
                  key={choice.id}
                  type="button"
                  onClick={() => handleSelectChoice(choice)}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold text-left cursor-pointer transition-colors ${
                    isActive
                      ? 'bg-[#13212B] text-[#F8FAFC]'
                      : isVisited
                        ? 'border-white/20 bg-[#101622] hover:bg-[#171F2F] text-slate-300'
                        : 'border-white/15 bg-[#111621] hover:bg-[#182030] text-slate-200'
                  }`}
                  style={
                    isActive
                      ? {
                          borderColor: accentHex,
                          boxShadow: `0 0 12px ${accentHex}33`,
                        }
                      : undefined
                  }
                >
                  <span>{choice.label}</span>
                  {isVisited && !isActive && (
                    <span className="ml-1.5 text-[10px] font-mono text-emerald-300/80">✓</span>
                  )}
                </button>
              );
            })}
          </div>

          {activeChoice && (
            <div
              className="rounded-xl border bg-[#0D161E] p-3"
              style={{ borderColor: `${accentHex}66` }}
            >
              {activeChoice.responseSpeaker !== 'Narrator' && (
                <p
                  className={`text-[10.5px] font-mono uppercase tracking-wider font-bold mb-1 ${getSpeakerToneClass(
                    defaultTone,
                    activeChoice.responseSpeaker
                  )}`}
                >
                  {activeChoice.responseSpeaker}
                </p>
              )}
              <p
                className={`text-xs sm:text-[13px] leading-relaxed break-words ${
                  activeChoice.responseSpeaker === 'Narrator'
                    ? 'italic text-slate-200'
                    : 'text-[#F3EFE2]'
                }`}
              >
                {activeChoice.responseSpeaker === 'Narrator'
                  ? activeChoice.responseText
                  : `"${activeChoice.responseText}"`}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
