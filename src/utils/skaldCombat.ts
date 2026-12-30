// Pure combat engine & Rolling Note Buffer state machine for the Skald class
// Supports Base Skald (3-slot monotone buffer), Harmonic Skald (4-slot polyphonic
// buffer + Dual-Voice Synthesis + overlapping Chord-Triggering + 4-note songs),
// and Iron-Horn Skald (3-slot buffer + 2-slot Enemy Echo bar + Counter-Chants + War-Banner songs).

import type { SkaldNoteValue } from './skaldAudioEngine';

export type SkaldSongId =
  | 'war_hymn'
  | 'shield_wall_saga'
  | 'sunder_dirge'
  | 'blood_oath_chant'
  | 'storm_refrain'
  | 'crescendo'
  | 'twin_tongue_saga'
  | 'endless_chorus'
  | 'horn_of_shattering'
  | 'dirge_of_the_fallen';

export interface SkaldSongDefinition {
  id: SkaldSongId;
  name: string;
  sequence: SkaldNoteValue[];
  category: 'Offense / Buff' | 'Defense' | 'Breaker' | 'Sustain' | 'AoE' | 'Ultimate' | 'Harmonic' | 'Iron-Horn';
  summary: string;
  ascensionOnly?: 'skald_harmonic' | 'skald_iron_horn';
}

export const SKALD_SONGS: Record<SkaldSongId, SkaldSongDefinition> = {
  war_hymn: {
    id: 'war_hymn',
    name: 'War-Hymn',
    sequence: [1, 2, 4],
    category: 'Offense / Buff',
    summary: 'Heavy physical burst + grants party ATK Up (2T).',
  },
  shield_wall_saga: {
    id: 'shield_wall_saga',
    name: 'Shield-Wall Saga',
    sequence: [1, 3, 3],
    category: 'Defense',
    summary: 'Restores a large Ward/Shield chunk to self & party + clears 1 debuff.',
  },
  sunder_dirge: {
    id: 'sunder_dirge',
    name: 'Sunder Dirge',
    sequence: [2, 2, 1],
    category: 'Breaker',
    summary: 'Heavy Stagger damage + strips enemy Ward & buffs.',
  },
  blood_oath_chant: {
    id: 'blood_oath_chant',
    name: 'Blood-Oath Chant',
    sequence: [4, 2, 3],
    category: 'Sustain',
    summary: 'Deals heavy sonic-iron damage and heals self based on damage dealt.',
  },
  storm_refrain: {
    id: 'storm_refrain',
    name: 'Storm-Refrain',
    sequence: [3, 4, 2],
    category: 'AoE',
    summary: 'Hits all enemies with thunder-sonic damage + applies Dissonance (+DMG taken).',
  },
  crescendo: {
    id: 'crescendo',
    name: 'Crescendo',
    sequence: [1, 2, 3, 4],
    category: 'Ultimate',
    summary: 'Massive multi-hit finale (requires Resonance 3/3 or I→II→III→IV override); resets Resonance.',
  },
  twin_tongue_saga: {
    id: 'twin_tongue_saga',
    name: 'Twin-Tongue Saga',
    sequence: [1, 2, 3, 2],
    category: 'Harmonic',
    summary: 'Massive sonic burst + copies your latest self-buff onto party & companions.',
    ascensionOnly: 'skald_harmonic',
  },
  endless_chorus: {
    id: 'endless_chorus',
    name: 'Endless Chorus',
    sequence: [4, 3, 4, 1],
    category: 'Harmonic',
    summary: 'Extends all active song buffs & enemy Dissonance by +2T and refunds 1 Resonance.',
    ascensionOnly: 'skald_harmonic',
  },
  horn_of_shattering: {
    id: 'horn_of_shattering',
    name: 'Horn of Shattering',
    sequence: [3, 2, 2],
    category: 'Iron-Horn',
    summary: 'Converts accumulated Enemy Echoes into a shockwave that breaks Ward to 0 & delays attacker turn.',
    ascensionOnly: 'skald_iron_horn',
  },
  dirge_of_the_fallen: {
    id: 'dirge_of_the_fallen',
    name: 'Dirge of the Fallen',
    sequence: [3, 1, 3],
    category: 'Iron-Horn',
    summary: 'Taunts enemies onto you (2T); each hit absorbed boosts War-Hymn damage multiplier.',
    ascensionOnly: 'skald_iron_horn',
  },
};

export interface SkaldCombatState {
  buffer: SkaldNoteValue[];
  resonance: number; // 0..3 (or 0..4 with Gjallar's Broken Reed)
  echoedSongs: Partial<Record<SkaldSongId, number>>; // turns remaining
  lastNotePlayed: SkaldNoteValue | null;
  lastUniqueSongs: SkaldSongId[]; // Up to 3 unique songs for Symphony of Blood & Iron
  lastCopiedBuffId: string | null;
  // Iron-Horn Skald Reverse Tempo state
  enemyEchoBar: number; // 0..2
  accumulatedEnemyEchoes: number;
  dirgeTauntTurns: number;
  warHymnBoostStacks: number;
  dissonanceTurns: number;
  // Mythic Unique HUD & mechanics flags
  slot1AnchorTurns: number; // Skofnung's Tuning Peg anchor turns remaining
  replayNoteNextTurn: SkaldNoteValue | null; // Banner of the Mute Jarl queued free note replay
}

export interface SkaldMythicOptions {
  hasBrokenReed?: boolean;
  hasMuteJarlBanner?: boolean;
  hasTuningPeg?: boolean;
  preserveResonance?: boolean;
}

export function getRequiredCrescendoResonance(hasBrokenReed?: boolean): number {
  return hasBrokenReed ? 4 : 3;
}

export function createInitialSkaldState(
  carryover?: Partial<SkaldCombatState> | null
): SkaldCombatState {
  return {
    buffer: Array.isArray(carryover?.buffer) ? carryover.buffer.slice(-4) : [],
    resonance:
      typeof carryover?.resonance === 'number'
        ? Math.max(0, Math.min(4, Math.round(carryover.resonance)))
        : 0,
    echoedSongs: carryover?.echoedSongs ? { ...carryover.echoedSongs } : {},
    lastNotePlayed: carryover?.lastNotePlayed ?? null,
    lastUniqueSongs: Array.isArray(carryover?.lastUniqueSongs)
      ? carryover.lastUniqueSongs.slice(-3)
      : [],
    lastCopiedBuffId: carryover?.lastCopiedBuffId ?? null,
    enemyEchoBar:
      typeof carryover?.enemyEchoBar === 'number'
        ? Math.max(0, Math.min(2, Math.round(carryover.enemyEchoBar)))
        : 0,
    accumulatedEnemyEchoes:
      typeof carryover?.accumulatedEnemyEchoes === 'number'
        ? Math.max(0, Math.round(carryover.accumulatedEnemyEchoes))
        : 0,
    dirgeTauntTurns:
      typeof carryover?.dirgeTauntTurns === 'number'
        ? Math.max(0, Math.round(carryover.dirgeTauntTurns))
        : 0,
    warHymnBoostStacks:
      typeof carryover?.warHymnBoostStacks === 'number'
        ? Math.max(0, Math.round(carryover.warHymnBoostStacks))
        : 0,
    dissonanceTurns: 0,
    slot1AnchorTurns:
      typeof carryover?.slot1AnchorTurns === 'number'
        ? Math.max(0, Math.round(carryover.slot1AnchorTurns))
        : 0,
    replayNoteNextTurn: carryover?.replayNoteNextTurn ?? null,
  };
}

export function getSkaldBufferCapacity(ascensionId?: string | null): number {
  return ascensionId === 'skald_harmonic' ? 4 : 3;
}

export function getNoteFromSkillId(skillId: string): SkaldNoteValue | null {
  switch (skillId) {
    case 'skald_iron_strike':
      return 1;
    case 'skald_horn_call':
      return 2;
    case 'skald_steel_ring':
      return 3;
    case 'skald_battle_cry':
      return 4;
    default:
      return null;
  }
}

export function formatRomanNote(note: SkaldNoteValue): string {
  switch (note) {
    case 1:
      return 'I';
    case 2:
      return 'II';
    case 3:
      return 'III';
    case 4:
      return 'IV';
  }
}

function sequenceEquals(a: SkaldNoteValue[], b: SkaldNoteValue[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function findMatchingSongForSlice(
  slice: SkaldNoteValue[],
  ascensionId?: string | null
): SkaldSongDefinition | null {
  for (const song of Object.values(SKALD_SONGS)) {
    if (song.ascensionOnly && song.ascensionOnly !== ascensionId) continue;
    if (sequenceEquals(slice, song.sequence)) {
      return song;
    }
  }
  return null;
}

export function getAvailableSongsForSkald(ascensionId?: string | null): SkaldSongDefinition[] {
  return Object.values(SKALD_SONGS).filter(
    (s) => !s.ascensionOnly || s.ascensionOnly === ascensionId
  );
}

export interface SkaldNoteEvaluationResult {
  nextState: SkaldCombatState;
  triggeredSongs: SkaldSongDefinition[];
  isChordOverlap: boolean;
  blockedByEchoed: SkaldSongDefinition | null;
  shatteredVerseTriggered: boolean;
  shatteredVerseNote: SkaldNoteValue | null;
}

/**
 * Appends a played monotone note (I, II, III, or IV) into the Skald's Rolling Note Buffer
 * and evaluates Song Auto-Triggers, Anti-Spam Echoed lockouts, Harmonic Skald
 * 4-slot overlapping Chord-Triggers, and Skald Mythic Unique overrides.
 */
export function appendSkaldNoteAndResolve(
  prev: SkaldCombatState,
  note: SkaldNoteValue,
  ascensionId?: string | null,
  options?: SkaldMythicOptions
): SkaldNoteEvaluationResult {
  const isHarmonic = ascensionId === 'skald_harmonic';
  const cap = getSkaldBufferCapacity(ascensionId);
  const hasBrokenReed = Boolean(options?.hasBrokenReed);
  const hasTuningPeg = Boolean(options?.hasTuningPeg);
  const preserveResonance = Boolean(options?.preserveResonance);
  const requiredResonance = getRequiredCrescendoResonance(hasBrokenReed);
  const wasAnchoredBefore = (prev.slot1AnchorTurns ?? 0) > 0 && prev.buffer.length > 0;

  // Tick existing Echoed locks down by 1 when a different note is played
  const tickedEchoed: Partial<Record<SkaldSongId, number>> = {};
  if (!hasBrokenReed) {
    for (const [k, v] of Object.entries(prev.echoedSongs)) {
      const rem = typeof v === 'number' ? v : 0;
      if (rem > 1) {
        tickedEchoed[k as SkaldSongId] = rem - 1;
      }
    }
  }

  // Skofnung's Tuning Peg: Keep Slot 1 note anchored while turns remain, pushing new notes behind it
  let workingBuffer: SkaldNoteValue[];
  if (wasAnchoredBefore && hasTuningPeg) {
    const anchoredNote = prev.buffer[0];
    const tail = [...prev.buffer.slice(1), note].slice(-(cap - 1));
    workingBuffer = [anchoredNote, ...tail];
  } else {
    workingBuffer = [...prev.buffer, note].slice(-cap);
  }

  let nextAnchorTurns =
    hasTuningPeg && wasAnchoredBefore ? Math.max(0, prev.slot1AnchorTurns - 1) : 0;
  let nextResonance = prev.resonance;
  const nextUniqueSongs = [...prev.lastUniqueSongs];
  const triggeredSongs: SkaldSongDefinition[] = [];
  let isChordOverlap = false;
  let blockedByEchoed: SkaldSongDefinition | null = null;
  let shatteredVerseTriggered = false;
  let shatteredVerseNote: SkaldNoteValue | null = null;

  const isEchoedLocked = (songId: SkaldSongId): boolean =>
    !hasBrokenReed && (prev.echoedSongs[songId] ?? 0) > 0;

  const recordSong = (song: SkaldSongDefinition) => {
    triggeredSongs.push(song);
    if (song.id === 'crescendo') {
      if (!preserveResonance) {
        nextResonance = 0;
      }
    } else {
      if (!preserveResonance) {
        nextResonance = Math.min(requiredResonance, nextResonance + 1);
        if (song.id === 'endless_chorus') {
          nextResonance = Math.min(requiredResonance, nextResonance + 1);
        }
      }
      const existingIdx = nextUniqueSongs.indexOf(song.id);
      if (existingIdx >= 0) nextUniqueSongs.splice(existingIdx, 1);
      nextUniqueSongs.push(song.id);
      while (nextUniqueSongs.length > 3) nextUniqueSongs.shift();
    }
    if (!hasBrokenReed) {
      // Skofnung's Tuning Peg: While anchored, Echoed duration on other notes/Songs increases by +1T (2T)
      tickedEchoed[song.id] = hasTuningPeg && (wasAnchoredBefore || nextAnchorTurns > 0) ? 2 : 1;
    }
  };

  const applyPostSongBufferResolution = () => {
    if (hasTuningPeg && workingBuffer.length > 0) {
      // Lock Slot 1 note for 2 turns instead of clearing/popping Slot 1
      workingBuffer = [workingBuffer[0]];
      nextAnchorTurns = 2;
    } else {
      workingBuffer = [];
    }
  };

  // Gjallar's Broken Reed: 3 identical consecutive notes trigger Shattered Verse
  if (hasBrokenReed && workingBuffer.length >= 3) {
    const tail3 = workingBuffer.slice(-3);
    if (tail3[0] === tail3[1] && tail3[1] === tail3[2]) {
      shatteredVerseTriggered = true;
      shatteredVerseNote = tail3[0];
      if (!preserveResonance) {
        nextResonance = Math.min(requiredResonance, nextResonance + 1);
      }
      applyPostSongBufferResolution();
    }
  }

  if (!shatteredVerseTriggered) {
    if (isHarmonic) {
      // 1) Check 4-note songs first (I->II->III->II, IV->III->IV->I, or Crescendo I->II->III->IV when Resonance full)
      if (workingBuffer.length === 4) {
        const match4 = findMatchingSongForSlice(workingBuffer, ascensionId);
        if (match4 && (match4.id !== 'crescendo' || prev.resonance >= requiredResonance)) {
          if (isEchoedLocked(match4.id)) {
            blockedByEchoed = match4;
          } else {
            recordSong(match4);
            applyPostSongBufferResolution();
          }
        }
      }

      // 2) Check 3-note overlapping Chord-Triggering inside the 4-slot buffer
      if (triggeredSongs.length === 0 && !blockedByEchoed && workingBuffer.length === 4) {
        const first3 = findMatchingSongForSlice(workingBuffer.slice(0, 3), ascensionId);
        const last3 = findMatchingSongForSlice(workingBuffer.slice(1, 4), ascensionId);
        if (
          first3 &&
          last3 &&
          first3.id !== last3.id &&
          first3.sequence.length === 3 &&
          last3.sequence.length === 3 &&
          !isEchoedLocked(first3.id) &&
          !isEchoedLocked(last3.id)
        ) {
          isChordOverlap = true;
          recordSong(first3);
          recordSong(last3);
          applyPostSongBufferResolution();
        }
      }

      // 3) Otherwise check trailing 3-note song (or leading 3-note when Tuning Peg clears to Slot 1 on match)
      if (triggeredSongs.length === 0 && !blockedByEchoed && workingBuffer.length >= 3) {
        const match3 = findMatchingSongForSlice(workingBuffer.slice(-3), ascensionId);
        if (match3 && match3.sequence.length === 3) {
          if (isEchoedLocked(match3.id)) {
            blockedByEchoed = match3;
          } else {
            recordSong(match3);
            if (hasTuningPeg) {
              applyPostSongBufferResolution();
            }
          }
        }
      }
    } else {
      // Base Skald & Iron-Horn Skald (3-slot buffer; triggering clears buffer + sets 1T Echoed unless Tuning Peg anchors Slot 1)
      const rawWithFourth = [...prev.buffer, note];
      if (
        rawWithFourth.length === 4 &&
        prev.resonance >= requiredResonance &&
        sequenceEquals(rawWithFourth, SKALD_SONGS.crescendo.sequence)
      ) {
        if (isEchoedLocked('crescendo')) {
          blockedByEchoed = SKALD_SONGS.crescendo;
        } else {
          recordSong(SKALD_SONGS.crescendo);
          applyPostSongBufferResolution();
        }
      } else if (workingBuffer.length === 3) {
        const match3 = findMatchingSongForSlice(workingBuffer, ascensionId);
        if (match3 && match3.sequence.length === 3) {
          if (isEchoedLocked(match3.id)) {
            blockedByEchoed = match3;
          } else {
            recordSong(match3);
            applyPostSongBufferResolution();
          }
        }
      }
    }
  }

  return {
    nextState: {
      ...prev,
      buffer: workingBuffer,
      resonance: nextResonance,
      echoedSongs: tickedEchoed,
      lastNotePlayed: note,
      lastUniqueSongs: nextUniqueSongs,
      slot1AnchorTurns: nextAnchorTurns,
    },
    triggeredSongs,
    isChordOverlap,
    blockedByEchoed,
    shatteredVerseTriggered,
    shatteredVerseNote,
  };
}
