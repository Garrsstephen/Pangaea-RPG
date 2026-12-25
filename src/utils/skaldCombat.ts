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
  resonance: number; // 0..3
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
}

export function createInitialSkaldState(
  carryover?: Partial<SkaldCombatState> | null
): SkaldCombatState {
  return {
    buffer: Array.isArray(carryover?.buffer) ? carryover.buffer.slice(-4) : [],
    resonance:
      typeof carryover?.resonance === 'number'
        ? Math.max(0, Math.min(3, Math.round(carryover.resonance)))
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
}

/**
 * Appends a played monotone note (I, II, III, or IV) into the Skald's Rolling Note Buffer
 * and evaluates Song Auto-Triggers, Anti-Spam Echoed lockouts, and Harmonic Skald
 * 4-slot overlapping Chord-Triggers.
 */
export function appendSkaldNoteAndResolve(
  prev: SkaldCombatState,
  note: SkaldNoteValue,
  ascensionId?: string | null
): SkaldNoteEvaluationResult {
  const isHarmonic = ascensionId === 'skald_harmonic';
  const cap = getSkaldBufferCapacity(ascensionId);

  // Tick existing Echoed locks down by 1 when a different note is played
  const tickedEchoed: Partial<Record<SkaldSongId, number>> = {};
  for (const [k, v] of Object.entries(prev.echoedSongs)) {
    const rem = typeof v === 'number' ? v : 0;
    if (rem > 1) {
      tickedEchoed[k as SkaldSongId] = rem - 1;
    }
  }

  let workingBuffer = [...prev.buffer, note].slice(-cap);
  let nextResonance = prev.resonance;
  const nextUniqueSongs = [...prev.lastUniqueSongs];
  const triggeredSongs: SkaldSongDefinition[] = [];
  let isChordOverlap = false;
  let blockedByEchoed: SkaldSongDefinition | null = null;

  const recordSong = (song: SkaldSongDefinition) => {
    triggeredSongs.push(song);
    if (song.id === 'crescendo') {
      nextResonance = 0;
    } else {
      nextResonance = Math.min(3, nextResonance + 1);
      if (song.id === 'endless_chorus') {
        nextResonance = Math.min(3, nextResonance + 1);
      }
      const existingIdx = nextUniqueSongs.indexOf(song.id);
      if (existingIdx >= 0) nextUniqueSongs.splice(existingIdx, 1);
      nextUniqueSongs.push(song.id);
      while (nextUniqueSongs.length > 3) nextUniqueSongs.shift();
    }
    tickedEchoed[song.id] = 1;
  };

  if (isHarmonic) {
    // 1) Check 4-note songs first (I->II->III->II, IV->III->IV->I, or Crescendo I->II->III->IV when Resonance full)
    if (workingBuffer.length === 4) {
      const match4 = findMatchingSongForSlice(workingBuffer, ascensionId);
      if (match4 && (match4.id !== 'crescendo' || prev.resonance >= 3)) {
        if ((prev.echoedSongs[match4.id] ?? 0) > 0) {
          blockedByEchoed = match4;
        } else {
          recordSong(match4);
          workingBuffer = [];
        }
      }
    }

    // 2) Check 3-note overlapping Chord-Triggering inside the 4-slot buffer
    if (triggeredSongs.length === 0 && !blockedByEchoed && workingBuffer.length === 4) {
      const first3 = findMatchingSongForSlice(workingBuffer.slice(0, 3), ascensionId);
      const last3 = findMatchingSongForSlice(workingBuffer.slice(1, 4), ascensionId);
      if (first3 && last3 && first3.id !== last3.id && first3.sequence.length === 3 && last3.sequence.length === 3) {
        isChordOverlap = true;
        recordSong(first3);
        recordSong(last3);
        workingBuffer = [];
      }
    }

    // 3) Otherwise check trailing 3-note song (keeping buffer rolling so overlaps & 4-note melodies can form)
    if (triggeredSongs.length === 0 && !blockedByEchoed && workingBuffer.length >= 3) {
      const match3 = findMatchingSongForSlice(workingBuffer.slice(-3), ascensionId);
      if (match3 && match3.sequence.length === 3) {
        if ((prev.echoedSongs[match3.id] ?? 0) > 0) {
          blockedByEchoed = match3;
        } else {
          recordSong(match3);
          // Keep the trailing 3 notes rolling in the 4-slot buffer so an adjacent 4th note can overlap
        }
      }
    }
  } else {
    // Base Skald & Iron-Horn Skald (3-slot buffer; triggering clears buffer + sets 1T Echoed)
    const rawWithFourth = [...prev.buffer, note];
    if (
      rawWithFourth.length === 4 &&
      prev.resonance >= 3 &&
      sequenceEquals(rawWithFourth, SKALD_SONGS.crescendo.sequence)
    ) {
      if ((prev.echoedSongs.crescendo ?? 0) > 0) {
        blockedByEchoed = SKALD_SONGS.crescendo;
      } else {
        recordSong(SKALD_SONGS.crescendo);
        workingBuffer = [];
      }
    } else if (workingBuffer.length === 3) {
      const match3 = findMatchingSongForSlice(workingBuffer, ascensionId);
      if (match3 && match3.sequence.length === 3) {
        if ((prev.echoedSongs[match3.id] ?? 0) > 0) {
          blockedByEchoed = match3;
        } else {
          recordSong(match3);
          workingBuffer = [];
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
    },
    triggeredSongs,
    isChordOverlap,
    blockedByEchoed,
  };
}
