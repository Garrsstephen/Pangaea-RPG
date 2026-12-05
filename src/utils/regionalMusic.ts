// Tuneful Web Audio API procedural regional soundtrack + coordinate-driven biome soundscape engine
import { BiomeId } from '../data/worldData';

export interface CoordinateSoundscapeContext {
  biome: BiomeId;
  x: number;
  y: number;
  tile: string;
  isCoastal: boolean;
  isMaritime: boolean;
  isHighland: boolean;
  isForest: boolean;
  waterProximity: number; // 0..1
  settlementProximity: number; // 0..1
  weatherId?: string;
  inCombat?: boolean;
}

interface BiomeComposition {
  bpm: number;
  rootMidi: number; // MIDI note for scale degree 0 (e.g. 50 = D3)
  scale: number[]; // Semitone offsets spanning ~2 octaves
  chords: [number, number, number, number][];
  arpOrder: number[]; // 8-step index into current chord [0..3] (-1 = rest)
  melodyA: number[];
  melodyB: number[];
  leadBrightness: number;
  echoMix: number;
}

interface BiomeSoundscapeProfile {
  windBase: number;
  windFreq: number;
  windQ: number;
  windRate: number;
  surfBase: number;
  surfFreq: number;
  surfRate: number;
  marketBase: number;
  natureBase: number;
  natureFreq: number;
  natureQ: number;
  droneBase: number;
  droneFreq: number;
}

const BIOME_SOUNDSCAPES: Record<BiomeId, BiomeSoundscapeProfile> = {
  // Arctic howling polar wind & subtle ice resonance
  greenland: {
    windBase: 0.145,
    windFreq: 520,
    windQ: 3.1,
    windRate: 0.13,
    surfBase: 0.035,
    surfFreq: 360,
    surfRate: 0.11,
    marketBase: 0.0,
    natureBase: 0.015,
    natureFreq: 2100,
    natureQ: 1.8,
    droneBase: 0.022,
    droneFreq: 110,
  },
  // Bustling Silk Road / Canton market murmur & chimes
  asia: {
    windBase: 0.045,
    windFreq: 420,
    windQ: 1.5,
    windRate: 0.1,
    surfBase: 0.015,
    surfFreq: 340,
    surfRate: 0.12,
    marketBase: 0.125,
    natureBase: 0.028,
    natureFreq: 1450,
    natureQ: 1.1,
    droneBase: 0.012,
    droneFreq: 130.8,
  },
  // Rolling Aegean & Nile coastal waves + warm sea breeze
  mediterranean: {
    windBase: 0.055,
    windFreq: 480,
    windQ: 1.4,
    windRate: 0.12,
    surfBase: 0.145,
    surfFreq: 520,
    surfRate: 0.14,
    marketBase: 0.045,
    natureBase: 0.02,
    natureFreq: 1700,
    natureQ: 0.9,
    droneBase: 0.0,
    droneFreq: 146.8,
  },
  // Misty Albion drizzle & emerald downs breeze
  uk: {
    windBase: 0.075,
    windFreq: 440,
    windQ: 1.8,
    windRate: 0.14,
    surfBase: 0.025,
    surfFreq: 400,
    surfRate: 0.12,
    marketBase: 0.022,
    natureBase: 0.09,
    natureFreq: 1950,
    natureQ: 0.85,
    droneBase: 0.0,
    droneFreq: 146.8,
  },
  // Boreal Nordic fjord gale & cold pine rush
  scandinavia: {
    windBase: 0.125,
    windFreq: 470,
    windQ: 2.5,
    windRate: 0.15,
    surfBase: 0.045,
    surfFreq: 430,
    surfRate: 0.13,
    marketBase: 0.015,
    natureBase: 0.045,
    natureFreq: 1650,
    natureQ: 1.1,
    droneBase: 0.016,
    droneFreq: 98,
  },
  // Continental European town forums, carts & oak-grove wind
  europe: {
    windBase: 0.06,
    windFreq: 450,
    windQ: 1.6,
    windRate: 0.11,
    surfBase: 0.015,
    surfFreq: 380,
    surfRate: 0.12,
    marketBase: 0.085,
    natureBase: 0.04,
    natureFreq: 1550,
    natureQ: 1.0,
    droneBase: 0.0,
    droneFreq: 110,
  },
  // Warm Mediterranean cypress breeze, Roman forum bustle & Tyrrhenian surf
  southern_europe: {
    windBase: 0.058,
    windFreq: 490,
    windQ: 1.4,
    windRate: 0.11,
    surfBase: 0.075,
    surfFreq: 480,
    surfRate: 0.13,
    marketBase: 0.095,
    natureBase: 0.04,
    natureFreq: 1650,
    natureQ: 1.0,
    droneBase: 0.012,
    droneFreq: 130.8,
  },
  // Aegean island waves, laurel breeze & shimmering lyre acoustics
  ancient_greece: {
    windBase: 0.062,
    windFreq: 510,
    windQ: 1.45,
    windRate: 0.12,
    surfBase: 0.135,
    surfFreq: 520,
    surfRate: 0.14,
    marketBase: 0.055,
    natureBase: 0.036,
    natureFreq: 1800,
    natureQ: 1.05,
    droneBase: 0.018,
    droneFreq: 146.8,
  },
  // Carpathian & Siberian nocturnal mountain wind & hollow chill
  eastern_europe: {
    windBase: 0.115,
    windFreq: 340,
    windQ: 2.7,
    windRate: 0.12,
    surfBase: 0.01,
    surfFreq: 300,
    surfRate: 0.1,
    marketBase: 0.012,
    natureBase: 0.032,
    natureFreq: 1200,
    natureQ: 1.4,
    droneBase: 0.024,
    droneFreq: 98,
  },
  // Great Plains / canyon gusts & twilight wilderness
  north_america: {
    windBase: 0.105,
    windFreq: 410,
    windQ: 2.1,
    windRate: 0.13,
    surfBase: 0.015,
    surfFreq: 350,
    surfRate: 0.11,
    marketBase: 0.015,
    natureBase: 0.055,
    natureFreq: 1850,
    natureQ: 1.2,
    droneBase: 0.01,
    droneFreq: 82.4,
  },
  // Lush Amazon rainforest canopy rain & Andean mountain air
  south_america: {
    windBase: 0.052,
    windFreq: 460,
    windQ: 1.5,
    windRate: 0.11,
    surfBase: 0.02,
    surfFreq: 360,
    surfRate: 0.12,
    marketBase: 0.018,
    natureBase: 0.115,
    natureFreq: 2200,
    natureQ: 0.9,
    droneBase: 0.01,
    droneFreq: 123.5,
  },
  // Warm Saharan breeze & bustling Timbuktu/Kilwa caravan bazaar
  africa: {
    windBase: 0.075,
    windFreq: 560,
    windQ: 1.7,
    windRate: 0.12,
    surfBase: 0.018,
    surfFreq: 380,
    surfRate: 0.12,
    marketBase: 0.088,
    natureBase: 0.045,
    natureFreq: 2450,
    natureQ: 1.4,
    droneBase: 0.012,
    droneFreq: 87.3,
  },
  // Serene bamboo-grove wind, mountain stream & coastal surf
  japan: {
    windBase: 0.06,
    windFreq: 540,
    windQ: 1.8,
    windRate: 0.1,
    surfBase: 0.065,
    surfFreq: 440,
    surfRate: 0.13,
    marketBase: 0.032,
    natureBase: 0.072,
    natureFreq: 1780,
    natureQ: 1.15,
    droneBase: 0.01,
    droneFreq: 146.8,
  },
  // Red Outback desert wind & warm earthy didgeridoo drone
  australia: {
    windBase: 0.11,
    windFreq: 620,
    windQ: 1.9,
    windRate: 0.14,
    surfBase: 0.035,
    surfFreq: 450,
    surfRate: 0.12,
    marketBase: 0.01,
    natureBase: 0.03,
    natureFreq: 2100,
    natureQ: 1.3,
    droneBase: 0.042,
    droneFreq: 82.4,
  },
  // Iceland — stark North Atlantic gale & crystalline Pale Gate shimmer (quiet peaceful sanctuary)
  iceland: {
    windBase: 0.135,
    windFreq: 490,
    windQ: 2.8,
    windRate: 0.12,
    surfBase: 0.065,
    surfFreq: 390,
    surfRate: 0.11,
    marketBase: 0.0,
    natureBase: 0.012,
    natureFreq: 2050,
    natureQ: 1.6,
    droneBase: 0.026,
    droneFreq: 110,
  },
};

const COMPOSITIONS: Record<BiomeId, BiomeComposition> = {
  // Celtic Dorian pastoral ballad (D Dorian: D E F G A B C)
  uk: {
    bpm: 88,
    rootMidi: 50, // D3
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19, 21, 22, 24],
    chords: [
      [0, 2, 4, 7],
      [5, 7, 9, 12],
      [6, 8, 10, 13],
      [0, 2, 4, 9],
    ],
    arpOrder: [0, 2, 1, 3, 2, 1, 2, 3],
    melodyA: [7, -2, 9, 10, 11, -2, 9, 7, 8, -2, 7, 5, 4, -2, -1, 4],
    melodyB: [7, 9, 11, -2, 12, 11, 9, 7, 10, -2, 9, 7, 7, -2, -1, -1],
    leadBrightness: 2100,
    echoMix: 0.26,
  },

  // Crystalline Arctic Lydian / Major Pentatonic shimmer (F Major9 / Lydian)
  greenland: {
    bpm: 76,
    rootMidi: 53, // F3
    scale: [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23, 24],
    chords: [
      [0, 2, 4, 6],
      [1, 3, 5, 8],
      [5, 7, 9, 11],
      [0, 2, 4, 8],
    ],
    arpOrder: [0, 1, 2, 3, 2, 1, 3, -1],
    melodyA: [7, -2, -2, 9, 11, -2, 9, 7, 8, -2, 6, 4, 7, -2, -1, -1],
    melodyB: [11, -2, 12, 11, 9, -2, 7, 4, 6, -2, 7, 8, 7, -2, -1, -1],
    leadBrightness: 2400,
    echoMix: 0.34,
  },

  // Iceland Sanctuary — Ethereal Basalt & Lucent Chime Motif (D Dorian / Lydian mist)
  iceland: {
    bpm: 72,
    rootMidi: 50, // D3
    scale: [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23, 24],
    chords: [
      [0, 2, 4, 7],
      [1, 3, 5, 8],
      [4, 6, 8, 11],
      [0, 2, 4, 9],
    ],
    arpOrder: [0, 2, 3, 1, 2, 3, -1, 1],
    melodyA: [7, -2, -2, 11, 9, -2, 7, 4, 6, -2, 7, -1, 4, -2, -1, -1],
    melodyB: [11, -2, 12, 9, 7, -2, 6, 4, 7, -2, 9, 7, 7, -2, -1, -1],
    leadBrightness: 2500,
    echoMix: 0.42,
  },

  // Noble Nordic Saga hymn (G Aeolian: G A Bb C D Eb F)
  scandinavia: {
    bpm: 84,
    rootMidi: 43, // G2
    scale: [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19, 20, 22, 24],
    chords: [
      [0, 2, 4, 7],
      [5, 7, 9, 12],
      [6, 8, 10, 13],
      [3, 5, 7, 10],
    ],
    arpOrder: [0, 2, 3, 2, 1, 2, 3, 1],
    melodyA: [7, -2, 10, 11, 11, -2, 10, 9, 8, -2, 7, 5, 4, -2, -1, 5],
    melodyB: [7, 8, 10, -2, 12, 11, 10, 8, 10, -2, 8, 7, 7, -2, -1, -1],
    leadBrightness: 1950,
    echoMix: 0.28,
  },

  // Classical Continental Chivalric Ballad (A Minor / Harmonic folk cadence)
  europe: {
    bpm: 94,
    rootMidi: 45, // A2
    scale: [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19, 20, 22, 24],
    chords: [
      [0, 2, 4, 7],
      [3, 5, 7, 10],
      [6, 8, 10, 13],
      [2, 4, 6, 9],
    ],
    arpOrder: [0, 1, 2, 3, 2, 1, 2, 0],
    melodyA: [7, 8, 9, -2, 11, 9, 8, 7, 10, -2, 9, 7, 8, -2, -1, 7],
    melodyB: [9, 10, 11, -2, 12, 11, 9, 8, 7, 8, 9, 5, 7, -2, -1, -1],
    leadBrightness: 2200,
    echoMix: 0.24,
  },

  // Classical Roman Triumphal Brass & Travertine Forum Fanfare (F Lydian / Dorian)
  southern_europe: {
    bpm: 96,
    rootMidi: 48, // C3
    scale: [0, 2, 4, 5, 7, 9, 10, 12, 14, 16, 17, 19, 21, 22, 24],
    chords: [
      [0, 2, 4, 7],
      [4, 6, 8, 11],
      [3, 5, 7, 10],
      [0, 2, 4, 8],
    ],
    arpOrder: [0, 2, 1, 3, 2, 1, 3, 0],
    melodyA: [7, -2, 9, 11, 12, -2, 11, 9, 7, 8, 9, -2, 7, 5, 4, -1],
    melodyB: [12, 11, 9, 7, 8, 9, 11, -2, 9, 8, 7, 5, 7, -2, -1, -1],
    leadBrightness: 2350,
    echoMix: 0.25,
  },

  // Ancient Greek Kithara & Aegean Lyre Phrygian-Dorian Hymn (E Dorian)
  ancient_greece: {
    bpm: 92,
    rootMidi: 52, // E3
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19, 21, 22, 24],
    chords: [
      [0, 2, 4, 7],
      [6, 8, 10, 13],
      [5, 7, 9, 12],
      [0, 2, 4, 9],
    ],
    arpOrder: [0, 1, 2, 3, 2, 1, 3, 2],
    melodyA: [7, 9, 11, -2, 10, 9, 7, 5, 6, 7, 9, -2, 7, 5, 4, -1],
    melodyB: [11, 12, 14, -2, 12, 11, 9, 7, 9, 10, 9, 7, 7, -2, -1, -1],
    leadBrightness: 2450,
    echoMix: 0.31,
  },

  // Carpathian & Slavic Crimson-Taiga Lament (C Harmonic Minor)
  eastern_europe: {
    bpm: 86,
    rootMidi: 48, // C3
    scale: [0, 2, 3, 5, 7, 8, 11, 12, 14, 15, 17, 19, 20, 23, 24],
    chords: [
      [0, 2, 4, 7],
      [5, 7, 9, 12],
      [3, 5, 7, 10],
      [4, 6, 8, 11],
    ],
    arpOrder: [0, 2, 3, 1, 2, 3, 2, 0],
    melodyA: [7, -2, 9, 10, 11, -2, 12, 11, 9, 8, 7, 6, 7, -2, -1, 6],
    melodyB: [11, -2, 12, 13, 14, -2, 13, 11, 12, 10, 9, 7, 6, 7, -1, -1],
    leadBrightness: 2050,
    echoMix: 0.34,
  },

  // Canyon Cedar-Flute Minor Pentatonic Song (E Minor Pentatonic + 9th)
  north_america: {
    bpm: 86,
    rootMidi: 52, // E3
    scale: [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31, 34],
    chords: [
      [0, 1, 3, 5],
      [3, 4, 6, 8],
      [1, 3, 5, 6],
      [0, 2, 3, 5],
    ],
    arpOrder: [0, 2, 1, 3, 2, -1, 1, 2],
    melodyA: [5, -2, 6, 7, 8, -2, 7, 5, 6, -2, 5, 3, 5, -2, -1, -1],
    melodyB: [8, -2, 9, 8, 7, -2, 6, 5, 3, 5, 6, 3, 5, -2, -1, -1],
    leadBrightness: 1900,
    echoMix: 0.32,
  },

  // High Andean Charango & Quena Sun-Dance (B Minor / G Major folkloric)
  south_america: {
    bpm: 98,
    rootMidi: 47, // B2
    scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19, 21, 22, 24],
    chords: [
      [2, 4, 6, 9],
      [5, 7, 9, 12],
      [6, 8, 10, 13],
      [0, 2, 4, 7],
    ],
    arpOrder: [0, 2, 1, 3, 0, 2, 3, 1],
    melodyA: [9, 9, 11, -2, 9, 7, 6, 7, 8, 8, 10, -2, 8, 6, 4, -1],
    melodyB: [7, 9, 11, -2, 10, 9, 7, 6, 7, -2, 4, 6, 7, -2, -1, -1],
    leadBrightness: 2300,
    echoMix: 0.26,
  },

  // Aegean Lyre & Nile Oasis Mixolydian Breeze
  mediterranean: {
    bpm: 90,
    rootMidi: 50, // D3
    scale: [0, 2, 4, 5, 7, 9, 10, 12, 14, 16, 17, 19, 21, 22, 24],
    chords: [
      [0, 2, 4, 7],
      [6, 8, 10, 13],
      [3, 5, 7, 10],
      [0, 2, 4, 8],
    ],
    arpOrder: [0, 1, 2, 3, 1, 2, 3, 2],
    melodyA: [7, 8, 9, -2, 10, 9, 8, 7, 6, 7, 8, 6, 4, -2, -1, 6],
    melodyB: [9, -2, 11, 10, 9, 8, 7, 6, 7, 8, 6, 8, 7, -2, -1, -1],
    leadBrightness: 2250,
    echoMix: 0.28,
  },

  // Kushite & Mali Kora Cascading Major Pentatonic Song
  africa: {
    bpm: 100,
    rootMidi: 53, // F3
    scale: [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23, 24],
    chords: [
      [0, 2, 4, 7],
      [3, 5, 7, 10],
      [4, 6, 8, 11],
      [0, 2, 5, 7],
    ],
    arpOrder: [0, 3, 1, 2, 0, 3, 2, 1],
    melodyA: [9, 7, 9, 11, 9, -2, 7, 4, 5, 7, 9, 7, 4, -2, -1, -1],
    melodyB: [11, 9, 7, 9, 11, -2, 12, 9, 7, 5, 4, 5, 7, -2, -1, -1],
    leadBrightness: 2300,
    echoMix: 0.25,
  },

  // Kunlun & Saraswati Jade Zither Raga
  asia: {
    bpm: 84,
    rootMidi: 48, // C3
    scale: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28, 31, 33],
    chords: [
      [0, 1, 2, 3],
      [4, 5, 7, 8],
      [2, 3, 5, 6],
      [3, 4, 6, 8],
    ],
    arpOrder: [0, 1, 2, 3, 2, 3, 1, 2],
    melodyA: [5, 6, 7, -2, 8, 7, 6, 5, 7, -2, 6, 5, 3, -2, -1, 4],
    melodyB: [7, 8, 9, -2, 8, 7, 5, 6, 5, -2, 4, 3, 5, -2, -1, -1],
    leadBrightness: 2150,
    echoMix: 0.3,
  },

  // Yamato Koto & Shakuhachi Miyako-Yo Blossom Theme
  japan: {
    bpm: 82,
    rootMidi: 50, // D3
    scale: [0, 2, 3, 7, 9, 10, 12, 14, 15, 19, 21, 22, 24, 26, 27],
    chords: [
      [0, 2, 3, 6],
      [5, 7, 8, 10],
      [3, 4, 6, 8],
      [0, 1, 3, 6],
    ],
    arpOrder: [0, 1, 2, 3, -1, 3, 2, 1],
    melodyA: [6, 7, 8, -2, 9, 8, 6, 4, 6, -2, 4, 3, 6, -2, -1, -1],
    melodyB: [9, -2, 10, 9, 8, 6, 4, 3, 4, 6, 7, 4, 6, -2, -1, -1],
    leadBrightness: 2050,
    echoMix: 0.33,
  },

  // Dreamtime Songline Warm Mixolydian Horizon
  australia: {
    bpm: 88,
    rootMidi: 40, // E2
    scale: [0, 2, 4, 5, 7, 9, 10, 12, 14, 16, 17, 19, 21, 22, 24],
    chords: [
      [0, 2, 4, 7],
      [6, 8, 10, 13],
      [3, 5, 7, 10],
      [0, 2, 4, 6],
    ],
    arpOrder: [0, 2, 1, 3, 0, 2, 3, 2],
    melodyA: [7, -2, 9, 11, 11, -2, 9, 7, 10, -2, 9, 7, 9, -2, -1, -1],
    melodyB: [11, 13, 14, -2, 13, 11, 9, 7, 8, 9, 7, 5, 7, -2, -1, -1],
    leadBrightness: 2000,
    echoMix: 0.3,
  },
};

const BATTLE_COMPOSITION: BiomeComposition = {
  bpm: 132,
  rootMidi: 50,
  scale: [0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19, 21, 22, 24],
  chords: [
    [0, 2, 4, 7],
    [5, 7, 9, 12],
    [6, 8, 10, 13],
    [4, 6, 8, 11],
  ],
  arpOrder: [0, 2, 3, 2, 1, 3, 2, 3],
  melodyA: [7, 7, 10, 9, 7, -2, 8, 9, 10, 11, 12, -2, 11, 10, 9, 7],
  melodyB: [12, 11, 10, 9, 10, -2, 7, 9, 10, 12, 14, -2, 12, 10, 11, 9],
  leadBrightness: 2650,
  echoMix: 0.18,
};

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface SoundscapeGraph {
  bus: GainNode;
  sources: AudioScheduledSourceNode[];
  windFilter: BiquadFilterNode;
  windGain: GainNode;
  windLfo: OscillatorNode;
  windLfoFilterGain: GainNode;
  windLfoAmpGain: GainNode;
  surfFilter: BiquadFilterNode;
  surfGain: GainNode;
  waveLfo: OscillatorNode;
  waveLfoFilterGain: GainNode;
  waveLfoAmpGain: GainNode;
  marketFilterLow: BiquadFilterNode;
  marketFilterHigh: BiquadFilterNode;
  marketGain: GainNode;
  marketLfo: OscillatorNode;
  natureFilter: BiquadFilterNode;
  natureGain: GainNode;
  droneOsc: OscillatorNode;
  droneSub: OscillatorNode;
  droneFilter: BiquadFilterNode;
  droneGain: GainNode;
}

const MASTER_VOLUME_KEY = 'pangaea_master_vol';
const BGM_VOLUME_KEY = 'pangaea_bgm_vol';
const ENV_VOLUME_KEY = 'pangaea_env_vol';
const BGM_ENABLED_KEY = 'pangaea_bgm_enabled';
const ENV_ENABLED_KEY = 'pangaea_sfx_ambient';

function readStoredPct(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return fallback;
    return Math.max(0, Math.min(100, parsed));
  } catch {
    return fallback;
  }
}

function readStoredFlag(key: string, fallback = true): boolean {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw !== '0' && raw !== 'false';
  } catch {
    return fallback;
  }
}

class RegionalMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicBusGain: GainNode | null = null;
  private soundscapeBusGain: GainNode | null = null;
  private sessionBus: GainNode | null = null;
  private schedulerId: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private activeBiome: BiomeId | null = null;
  private desiredBiome: BiomeId | null = null;
  private activeMode: 'ambient' | 'battle' | null = null;
  private desiredMode: 'ambient' | 'battle' | null = null;
  private unlockBound = false;

  // Dynamic coordinate-driven environmental soundscape state
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private brownNoiseBuffer: AudioBuffer | null = null;
  private soundscapeGraph: SoundscapeGraph | null = null;
  private envEventTimerId: number | null = null;
  private desiredEnvCtx: CoordinateSoundscapeContext | null = null;
  private isPlayingAudio = false;

  private masterVolumePct = readStoredPct(MASTER_VOLUME_KEY, 100);
  private musicVolumePct = readStoredPct(BGM_VOLUME_KEY, 70);
  private ambientVolumePct = readStoredPct(ENV_VOLUME_KEY, 75);
  private musicEnabled = readStoredFlag(BGM_ENABLED_KEY, true);
  private ambientEnabled = readStoredFlag(ENV_ENABLED_KEY, true);

  public muted = false;
  public volume = 0.28;

  private bindUnlockListeners() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const handleGesture = () => {
      if (this.muted) return;
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      if (!this.schedulerId && this.isPlayingAudio) {
        if (this.desiredMode === 'battle') {
          this.playBattleTheme();
        } else if (this.desiredBiome) {
          this.playRegionalAmbient(this.desiredBiome);
        }
      }
      if (this.desiredEnvCtx && this.isPlayingAudio && !this.soundscapeGraph) {
        this.startOrUpdateSoundscape(this.desiredEnvCtx);
      }
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
  }

  private getEffectiveMasterGain(): number {
    if (this.muted) return 0;
    return Math.max(0, Math.min(1.0, this.masterVolumePct / 100));
  }

  private getEffectiveMusicGain(): number {
    if (this.muted || !this.musicEnabled) return 0;
    return Math.max(0, Math.min(0.55, (this.musicVolumePct / 100) * 0.42));
  }

  private getEffectiveSoundscapeGain(): number {
    if (this.muted || !this.ambientEnabled) return 0;
    return Math.max(0, Math.min(1.3, (this.ambientVolumePct / 100) * 1.15));
  }

  private syncBusGains(smoothSec = 0.05) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.getEffectiveMasterGain(), now, smoothSec);
      }
      if (this.musicBusGain) {
        this.musicBusGain.gain.setTargetAtTime(this.getEffectiveMusicGain(), now, smoothSec);
      }
      if (this.soundscapeBusGain) {
        this.soundscapeBusGain.gain.setTargetAtTime(this.getEffectiveSoundscapeGain(), now, smoothSec);
      }
    } catch {
      // Ignore Web Audio ramp errors
    }
  }

  public refreshAudioSettings() {
    this.masterVolumePct = readStoredPct(MASTER_VOLUME_KEY, 100);
    this.musicVolumePct = readStoredPct(BGM_VOLUME_KEY, 70);
    this.ambientVolumePct = readStoredPct(ENV_VOLUME_KEY, 75);
    this.musicEnabled = readStoredFlag(BGM_ENABLED_KEY, true);
    this.ambientEnabled = readStoredFlag(ENV_ENABLED_KEY, true);
    this.volume = this.getEffectiveMusicGain();
    this.syncBusGains(0.04);

    if (this.isPlayingAudio && !this.muted) {
      if (!this.musicEnabled) {
        this.stopMusicLoop();
      } else if (this.schedulerId === null) {
        if (this.desiredMode === 'battle') {
          this.playBattleTheme();
        } else if (this.desiredBiome) {
          this.playRegionalAmbient(this.desiredBiome);
        }
      }

      if (!this.ambientEnabled) {
        this.stopSoundscapeGraph();
      } else if (this.desiredEnvCtx && !this.soundscapeGraph) {
        this.startOrUpdateSoundscape(this.desiredEnvCtx);
      }
    }
  }

  public setMasterVolumePct(pct: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.masterVolumePct = clamped;
    try {
      localStorage.setItem(MASTER_VOLUME_KEY, String(clamped));
    } catch {}
    this.syncBusGains(0.03);
  }

  public getMasterVolumePct(): number {
    return this.masterVolumePct;
  }

  public setMusicVolumePct(pct: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.musicVolumePct = clamped;
    this.volume = this.getEffectiveMusicGain();
    try {
      localStorage.setItem(BGM_VOLUME_KEY, String(clamped));
    } catch {}
    this.syncBusGains(0.03);
  }

  public getMusicVolumePct(): number {
    return this.musicVolumePct;
  }

  public setAmbientVolumePct(pct: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.ambientVolumePct = clamped;
    try {
      localStorage.setItem(ENV_VOLUME_KEY, String(clamped));
    } catch {}
    this.syncBusGains(0.03);
  }

  public getAmbientVolumePct(): number {
    return this.ambientVolumePct;
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    try {
      localStorage.setItem(BGM_ENABLED_KEY, enabled ? '1' : '0');
    } catch {}
    this.refreshAudioSettings();
  }

  public isMusicEnabled(): boolean {
    return this.musicEnabled;
  }

  public setAmbientEnabled(enabled: boolean) {
    this.ambientEnabled = enabled;
    try {
      localStorage.setItem(ENV_ENABLED_KEY, enabled ? '1' : '0');
    } catch {}
    this.refreshAudioSettings();
  }

  public isAmbientEnabled(): boolean {
    return this.ambientEnabled;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    this.bindUnlockListeners();
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.setValueAtTime(this.getEffectiveMasterGain(), this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);

          this.musicBusGain = this.ctx.createGain();
          this.musicBusGain.gain.setValueAtTime(this.getEffectiveMusicGain(), this.ctx.currentTime);
          this.musicBusGain.connect(this.masterGain);

          this.soundscapeBusGain = this.ctx.createGain();
          this.soundscapeBusGain.gain.setValueAtTime(this.getEffectiveSoundscapeGain(), this.ctx.currentTime);
          this.soundscapeBusGain.connect(this.masterGain);
        }
      } catch {
        this.ctx = null;
        this.masterGain = null;
        this.musicBusGain = null;
        this.soundscapeBusGain = null;
        return null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private getNoiseBuffers(ctx: AudioContext): { pink: AudioBuffer; brown: AudioBuffer } {
    const length = ctx.sampleRate * 4;
    if (!this.pinkNoiseBuffer) {
      const buf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
      // Crossfade edges for seamless 4s looping
      const fadeSamples = Math.floor(ctx.sampleRate * 0.08);
      for (let i = 0; i < fadeSamples; i++) {
        const mix = i / fadeSamples;
        data[i] = data[i] * mix + data[length - fadeSamples + i] * (1 - mix);
      }
      this.pinkNoiseBuffer = buf;
    }

    if (!this.brownNoiseBuffer) {
      const buf = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.024 * white) / 1.024;
        data[i] = lastOut * 2.4;
      }
      const fadeSamples = Math.floor(ctx.sampleRate * 0.08);
      for (let i = 0; i < fadeSamples; i++) {
        const mix = i / fadeSamples;
        data[i] = data[i] * mix + data[length - fadeSamples + i] * (1 - mix);
      }
      this.brownNoiseBuffer = buf;
    }

    return { pink: this.pinkNoiseBuffer, brown: this.brownNoiseBuffer };
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.syncBusGains(0.04);
    if (muted) {
      const rememberBiome = this.desiredBiome ?? this.activeBiome;
      const rememberMode = this.desiredMode ?? this.activeMode;
      const rememberEnv = this.desiredEnvCtx;
      this.stopAmbient();
      this.desiredBiome = rememberBiome;
      this.desiredMode = rememberMode;
      this.desiredEnvCtx = rememberEnv;
    } else {
      if (this.musicEnabled) {
        if (this.desiredMode === 'battle') {
          this.playBattleTheme();
        } else if (this.desiredBiome) {
          this.playRegionalAmbient(this.desiredBiome);
        }
      }
      if (this.ambientEnabled && this.desiredEnvCtx) {
        this.startOrUpdateSoundscape(this.desiredEnvCtx);
      }
    }
  }

  public setVolume(vol: number) {
    const pct = Math.max(0, Math.min(100, Math.round((vol / 0.42) * 100)));
    this.setMusicVolumePct(pct);
  }

  private stopMusicLoop() {
    if (this.schedulerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.sessionBus && this.ctx) {
      const oldBus = this.sessionBus;
      const now = this.ctx.currentTime;
      try {
        oldBus.gain.cancelScheduledValues(now);
        oldBus.gain.setValueAtTime(oldBus.gain.value, now);
        oldBus.gain.linearRampToValueAtTime(0.0001, now + 0.16);
        window.setTimeout(() => {
          try {
            oldBus.disconnect();
          } catch {}
        }, 220);
      } catch {}
      this.sessionBus = null;
    }
    this.activeBiome = null;
    this.activeMode = null;
  }

  private stopSoundscapeGraph() {
    if (this.envEventTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.envEventTimerId);
      this.envEventTimerId = null;
    }
    if (this.soundscapeGraph && this.ctx) {
      const graph = this.soundscapeGraph;
      this.soundscapeGraph = null;
      const now = this.ctx.currentTime;
      try {
        graph.bus.gain.cancelScheduledValues(now);
        graph.bus.gain.setValueAtTime(graph.bus.gain.value, now);
        graph.bus.gain.linearRampToValueAtTime(0.0001, now + 0.2);
      } catch {}
      window.setTimeout(() => {
        for (const src of graph.sources) {
          try {
            src.stop();
            src.disconnect();
          } catch {}
        }
        try {
          graph.bus.disconnect();
        } catch {}
      }, 260);
    }
  }

  public stopAmbient() {
    this.isPlayingAudio = false;
    this.stopMusicLoop();
    this.stopSoundscapeGraph();
  }

  private ensureSoundscapeGraph(ctx: AudioContext): SoundscapeGraph | null {
    if (!this.soundscapeBusGain) return null;
    if (this.soundscapeGraph) return this.soundscapeGraph;

    const { pink, brown } = this.getNoiseBuffers(ctx);
    const now = ctx.currentTime;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(1.0, now + 0.45);
    bus.connect(this.soundscapeBusGain);

    const sources: AudioScheduledSourceNode[] = [];

    // 1. Wind & Air Layer
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = pink;
    windSrc.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(480, now);
    windFilter.Q.setValueAtTime(2.0, now);
    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.05, now);

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.12, now);
    const windLfoFilterGain = ctx.createGain();
    windLfoFilterGain.gain.setValueAtTime(170, now);
    const windLfoAmpGain = ctx.createGain();
    windLfoAmpGain.gain.setValueAtTime(0.035, now);
    windLfo.connect(windLfoFilterGain);
    windLfoFilterGain.connect(windFilter.frequency);
    windLfo.connect(windLfoAmpGain);
    windLfoAmpGain.connect(windGain.gain);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(bus);

    // 2. Coastal Surf & Ocean Waves Layer
    const surfSrc = ctx.createBufferSource();
    surfSrc.buffer = brown;
    surfSrc.loop = true;
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'lowpass';
    surfFilter.frequency.setValueAtTime(420, now);
    surfFilter.Q.setValueAtTime(0.7, now);
    const surfGain = ctx.createGain();
    surfGain.gain.setValueAtTime(0.01, now);

    const waveLfo = ctx.createOscillator();
    waveLfo.type = 'sine';
    waveLfo.frequency.setValueAtTime(0.14, now);
    const waveLfoFilterGain = ctx.createGain();
    waveLfoFilterGain.gain.setValueAtTime(290, now);
    const waveLfoAmpGain = ctx.createGain();
    waveLfoAmpGain.gain.setValueAtTime(0.04, now);
    waveLfo.connect(waveLfoFilterGain);
    waveLfoFilterGain.connect(surfFilter.frequency);
    waveLfo.connect(waveLfoAmpGain);
    waveLfoAmpGain.connect(surfGain.gain);

    surfSrc.connect(surfFilter);
    surfFilter.connect(surfGain);
    surfGain.connect(bus);

    // 3. Market & Bazaar Crowd Murmur Layer (warm dual-formant crowd bed)
    const marketSrc = ctx.createBufferSource();
    marketSrc.buffer = pink;
    marketSrc.loop = true;
    const marketFilterLow = ctx.createBiquadFilter();
    marketFilterLow.type = 'bandpass';
    marketFilterLow.frequency.setValueAtTime(470, now);
    marketFilterLow.Q.setValueAtTime(1.5, now);
    const marketFilterHigh = ctx.createBiquadFilter();
    marketFilterHigh.type = 'bandpass';
    marketFilterHigh.frequency.setValueAtTime(1260, now);
    marketFilterHigh.Q.setValueAtTime(1.9, now);
    const marketGain = ctx.createGain();
    marketGain.gain.setValueAtTime(0.001, now);

    const marketLfo = ctx.createOscillator();
    marketLfo.type = 'sine';
    marketLfo.frequency.setValueAtTime(0.31, now);
    const marketLfoGain = ctx.createGain();
    marketLfoGain.gain.setValueAtTime(0.016, now);
    marketLfo.connect(marketLfoGain);
    marketLfoGain.connect(marketGain.gain);

    marketSrc.connect(marketFilterLow);
    marketSrc.connect(marketFilterHigh);
    marketFilterLow.connect(marketGain);
    marketFilterHigh.connect(marketGain);
    marketGain.connect(bus);

    // 4. Nature / Drizzle / Jungle / Stream Layer
    const natureSrc = ctx.createBufferSource();
    natureSrc.buffer = pink;
    natureSrc.loop = true;
    const natureFilter = ctx.createBiquadFilter();
    natureFilter.type = 'bandpass';
    natureFilter.frequency.setValueAtTime(1850, now);
    natureFilter.Q.setValueAtTime(0.95, now);
    const natureGain = ctx.createGain();
    natureGain.gain.setValueAtTime(0.01, now);

    natureSrc.connect(natureFilter);
    natureFilter.connect(natureGain);
    natureGain.connect(bus);

    // 5. Subtle Earth / Outback / Cavern Drone Layer
    const droneOsc = ctx.createOscillator();
    droneOsc.type = 'triangle';
    droneOsc.frequency.setValueAtTime(82.4, now);
    const droneSub = ctx.createOscillator();
    droneSub.type = 'sine';
    droneSub.frequency.setValueAtTime(164.8, now);
    const droneSubGain = ctx.createGain();
    droneSubGain.gain.setValueAtTime(0.32, now);
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(240, now);
    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.0001, now);

    droneOsc.connect(droneFilter);
    droneSub.connect(droneSubGain);
    droneSubGain.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(bus);

    windSrc.start(now);
    windLfo.start(now);
    surfSrc.start(now);
    waveLfo.start(now);
    marketSrc.start(now);
    marketLfo.start(now);
    natureSrc.start(now);
    droneOsc.start(now);
    droneSub.start(now);

    sources.push(windSrc, windLfo, surfSrc, waveLfo, marketSrc, marketLfo, natureSrc, droneOsc, droneSub);

    const graph: SoundscapeGraph = {
      bus,
      sources,
      windFilter,
      windGain,
      windLfo,
      windLfoFilterGain,
      windLfoAmpGain,
      surfFilter,
      surfGain,
      waveLfo,
      waveLfoFilterGain,
      waveLfoAmpGain,
      marketFilterLow,
      marketFilterHigh,
      marketGain,
      marketLfo,
      natureFilter,
      natureGain,
      droneOsc,
      droneSub,
      droneFilter,
      droneGain,
    };

    this.soundscapeGraph = graph;

    if (typeof window !== 'undefined' && this.envEventTimerId === null) {
      this.envEventTimerId = window.setInterval(() => {
        this.triggerAmbientAccent();
      }, 1650);
    }

    return graph;
  }

  private applySoundscapeParameters(ctx: AudioContext, graph: SoundscapeGraph, env: CoordinateSoundscapeContext) {
    const profile = BIOME_SOUNDSCAPES[env.biome] ?? BIOME_SOUNDSCAPES.uk;
    const now = ctx.currentTime;
    const tc = 0.35; // smooth coordinate crossfade time constant

    const coastalFactor = Math.max(
      env.waterProximity,
      env.isMaritime ? 0.92 : env.isCoastal ? 0.68 : 0
    );
    const weatherWindBoost =
      env.weatherId === 'blizzard' || env.weatherId === 'sandstorm' || env.weatherId === 'thunderstorm'
        ? 1.45
        : env.weatherId === 'rain'
        ? 1.12
        : 1.0;
    const weatherNatureBoost =
      env.weatherId === 'rain' || env.weatherId === 'thunderstorm' ? 1.55 : 1.0;

    // Wind: scales up on highlands / mountains / exposed coasts / storms
    const targetWind =
      (profile.windBase + (env.isHighland ? 0.065 : 0) + coastalFactor * 0.02) * weatherWindBoost;
    const targetWindFreq = profile.windFreq + (env.isHighland ? 160 : 0) + (env.x % 7) * 8;
    graph.windFilter.frequency.setTargetAtTime(targetWindFreq, now, tc);
    graph.windFilter.Q.setTargetAtTime(profile.windQ + (env.isHighland ? 0.4 : 0), now, tc);
    graph.windLfo.frequency.setTargetAtTime(profile.windRate + (env.isHighland ? 0.04 : 0), now, tc);
    graph.windLfoAmpGain.gain.setTargetAtTime(targetWind * 0.34, now, tc);
    graph.windGain.gain.setTargetAtTime(targetWind, now, tc);

    // Surf & Coastal Waves: strong in coastal biomes AND swells dynamically whenever near water/ports
    const targetSurf = Math.min(0.24, profile.surfBase * 0.65 + coastalFactor * 0.16);
    const targetSurfFreq = profile.surfFreq + coastalFactor * 240;
    graph.surfFilter.frequency.setTargetAtTime(targetSurfFreq, now, tc);
    graph.waveLfo.frequency.setTargetAtTime(profile.surfRate, now, tc);
    graph.waveLfoAmpGain.gain.setTargetAtTime(targetSurf * 0.42, now, tc);
    graph.surfGain.gain.setTargetAtTime(targetSurf, now, tc);

    // Market / Settlement Bustle: regional baseline + proximity to ports, shops, forums, pagodas, shrines
    const marketTileBonus =
      env.tile === 'forum' || env.tile === 'pagoda' || env.tile === 'port' ? 0.055 : 0;
    const targetMarket = Math.min(
      0.19,
      profile.marketBase * (0.55 + env.settlementProximity * 0.75) +
        env.settlementProximity * 0.085 +
        marketTileBonus
    );
    graph.marketGain.gain.setTargetAtTime(targetMarket, now, tc);

    // Nature / Foliage / Drizzle / Jungle / Stream
    const forestBonus = env.isForest ? 0.048 : 0;
    const targetNature = Math.min(0.18, (profile.natureBase + forestBonus) * weatherNatureBoost);
    graph.natureFilter.frequency.setTargetAtTime(profile.natureFreq, now, tc);
    graph.natureFilter.Q.setTargetAtTime(profile.natureQ, now, tc);
    graph.natureGain.gain.setTargetAtTime(targetNature, now, tc);

    // Subtle Earth / Atmospheric Drone (ducked near markets so towns feel lively)
    const targetDrone = profile.droneBase * (1 - env.settlementProximity * 0.45);
    graph.droneOsc.frequency.setTargetAtTime(profile.droneFreq, now, tc);
    graph.droneSub.frequency.setTargetAtTime(profile.droneFreq * 2, now, tc);
    graph.droneGain.gain.setTargetAtTime(targetDrone, now, tc);

    // Combat gently ducks environmental layers so turn-based SFX & battle score stay punchy
    graph.bus.gain.setTargetAtTime(env.inCombat ? 0.28 : 1.0, now, 0.25);
  }

  private startOrUpdateSoundscape(env: CoordinateSoundscapeContext) {
    this.desiredEnvCtx = env;
    if (this.muted || !this.ambientEnabled || !this.isPlayingAudio) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.soundscapeBusGain) return;
    const graph = this.ensureSoundscapeGraph(ctx);
    if (!graph) return;
    this.applySoundscapeParameters(ctx, graph, env);
  }

  public updateEnvironmentContext(env: CoordinateSoundscapeContext) {
    this.desiredEnvCtx = env;
    if (!this.isPlayingAudio || this.muted || !this.ambientEnabled) return;
    this.startOrUpdateSoundscape(env);
  }

  private triggerAmbientAccent() {
    if (this.muted || !this.ambientEnabled || !this.isPlayingAudio || !this.ctx || !this.soundscapeGraph) return;
    if (this.ctx.state !== 'running') return;
    const env = this.desiredEnvCtx;
    if (!env) return;

    const ctx = this.ctx;
    const dest = this.soundscapeGraph.bus;
    const now = ctx.currentTime;
    const roll = Math.random();

    // High settlement proximity or market biomes: bustling bazaar chimes, wooden taps & distant plucks
    const marketChance = Math.min(
      0.78,
      (env.biome === 'asia' || env.biome === 'europe' || env.biome === 'africa' ? 0.34 : 0.1) +
        env.settlementProximity * 0.45
    );
    if (roll < marketChance) {
      if (Math.random() < 0.48) {
        this.spawnMarketChime(ctx, dest, now, env.biome);
      } else {
        this.spawnWoodenClack(ctx, dest, now, env.biome === 'africa' ? 'drum' : 'clapper');
      }
      return;
    }

    // Coastal surf / seabird accents when near ocean or in coastal biomes
    if ((env.biome === 'mediterranean' || env.waterProximity > 0.45 || env.isCoastal) && roll < marketChance + 0.36) {
      this.spawnCoastalGull(ctx, dest, now);
      return;
    }

    // Biome-distinct natural coordinate accents
    switch (env.biome) {
      case 'greenland':
        if (Math.random() < 0.72) this.spawnIceCrackle(ctx, dest, now);
        break;
      case 'japan':
        this.spawnTempleChime(ctx, dest, now);
        break;
      case 'asia':
        this.spawnMarketChime(ctx, dest, now, 'asia');
        break;
      case 'uk':
      case 'south_america':
        if (Math.random() < 0.55) this.spawnWoodlandChirp(ctx, dest, now, env.biome === 'south_america');
        else this.spawnWaterDroplet(ctx, dest, now);
        break;
      case 'eastern_europe':
        if (Math.random() < 0.52) this.spawnNocturnalOwl(ctx, dest, now);
        else this.spawnIceCrackle(ctx, dest, now, true);
        break;
      case 'north_america':
        if (env.weatherId === 'thunderstorm' || Math.random() < 0.45) {
          this.spawnDistantThunder(ctx, dest, now);
        } else {
          this.spawnWoodlandChirp(ctx, dest, now, false);
        }
        break;
      case 'scandinavia':
        if (Math.random() < 0.5) this.spawnTempleChime(ctx, dest, now, true);
        else this.spawnIceCrackle(ctx, dest, now);
        break;
      case 'africa':
        this.spawnWoodenClack(ctx, dest, now, 'drum');
        break;
      case 'australia':
        this.spawnOutbackCall(ctx, dest, now);
        break;
      case 'europe':
      case 'mediterranean':
      default:
        this.spawnWoodlandChirp(ctx, dest, now, false);
        break;
    }
  }

  private spawnIceCrackle(ctx: AudioContext, dest: AudioNode, now: number, ember = false) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = ember ? 'triangle' : 'sine';
    const baseFreq = ember ? 920 + Math.random() * 550 : 1850 + Math.random() * 1400;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * (ember ? 0.55 : 1.35), now + 0.065);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq, now);
    filter.Q.setValueAtTime(4.0, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.042, now + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.095);
    osc.onended = () => {
      try { env.disconnect(); filter.disconnect(); } catch {}
    };
  }

  private spawnMarketChime(ctx: AudioContext, dest: AudioNode, now: number, biome: BiomeId) {
    const scaleHz =
      biome === 'asia'
        ? [523.25, 587.33, 659.25, 783.99, 880, 1046.5]
        : biome === 'africa'
        ? [349.23, 392.0, 440.0, 523.25, 587.33]
        : [440, 493.88, 523.25, 659.25, 783.99];
    const freq = scaleHz[Math.floor(Math.random() * scaleHz.length)];
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.02, now);
    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.22, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.036, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(dest);
    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.0);
    overtone.stop(now + 1.0);
    osc.onended = () => {
      try { env.disconnect(); overGain.disconnect(); } catch {}
    };
  }

  private spawnWoodenClack(ctx: AudioContext, dest: AudioNode, now: number, style: 'clapper' | 'drum') {
    const count = Math.random() < 0.55 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const t = now + i * (0.14 + Math.random() * 0.06);
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = style === 'drum' ? 'sine' : 'triangle';
      const f = style === 'drum' ? 115 + Math.random() * 35 : 520 + Math.random() * 190;
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.58, t + 0.07);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(style === 'drum' ? 160 : 720, t);
      filter.Q.setValueAtTime(2.2, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(style === 'drum' ? 0.06 : 0.036, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.095);
      osc.connect(filter);
      filter.connect(env);
      env.connect(dest);
      osc.start(t);
      osc.stop(t + 0.11);
      osc.onended = () => {
        try { env.disconnect(); filter.disconnect(); } catch {}
      };
    }
  }

  private spawnCoastalGull(ctx: AudioContext, dest: AudioNode, now: number) {
    const startHz = 980 + Math.random() * 240;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.linearRampToValueAtTime(startHz * 1.18, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(startHz * 0.72, now + 0.34);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1650, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.024, now + 0.06);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.38);
    osc.onended = () => {
      try { env.disconnect(); filter.disconnect(); } catch {}
    };
  }

  private spawnTempleChime(ctx: AudioContext, dest: AudioNode, now: number, nordicHorn = false) {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const env = ctx.createGain();
    if (nordicHorn) {
      osc.type = 'triangle';
      const f = 196;
      osc.frequency.setValueAtTime(f, now);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(f * 1.5, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.028, now + 0.18);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);
    } else {
      const notes = [587.33, 659.25, 783.99, 880, 1174.66];
      const f = notes[Math.floor(Math.random() * notes.length)];
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      harmonic.type = 'sine';
      harmonic.frequency.setValueAtTime(f * 2.41, now);
      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.032, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
    }
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, now);
    osc.connect(env);
    harmonic.connect(harmGain);
    harmGain.connect(env);
    env.connect(dest);
    osc.start(now);
    harmonic.start(now);
    osc.stop(now + 1.4);
    harmonic.stop(now + 1.4);
    osc.onended = () => {
      try { env.disconnect(); harmGain.disconnect(); } catch {}
    };
  }

  private spawnWoodlandChirp(ctx: AudioContext, dest: AudioNode, now: number, tropical: boolean) {
    const notes = tropical ? 3 : 2;
    for (let i = 0; i < notes; i++) {
      const t = now + i * 0.14;
      const f = (tropical ? 1350 : 1650) + Math.random() * 550;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * (i % 2 === 0 ? 1.24 : 0.86), t + 0.09);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2500, t);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.022, t + 0.018);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(filter);
      filter.connect(env);
      env.connect(dest);
      osc.start(t);
      osc.stop(t + 0.12);
      osc.onended = () => {
        try { env.disconnect(); filter.disconnect(); } catch {}
      };
    }
  }

  private spawnWaterDroplet(ctx: AudioContext, dest: AudioNode, now: number) {
    const f = 680 + Math.random() * 440;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.9, now + 0.06);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.028, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.085);
    osc.onended = () => {
      try { env.disconnect(); } catch {}
    };
  }

  private spawnNocturnalOwl(ctx: AudioContext, dest: AudioNode, now: number) {
    const pitches = [392, 349.23];
    pitches.forEach((f, idx) => {
      const t = now + idx * 0.28;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.linearRampToValueAtTime(f * 0.96, t + 0.2);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.028, t + 0.05);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);
      osc.connect(env);
      env.connect(dest);
      osc.start(t);
      osc.stop(t + 0.25);
      osc.onended = () => {
        try { env.disconnect(); } catch {}
      };
    });
  }

  private spawnDistantThunder(ctx: AudioContext, dest: AudioNode, now: number) {
    const { brown } = this.getNoiseBuffers(ctx);
    const src = ctx.createBufferSource();
    src.buffer = brown;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(145, now);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.09, now + 0.22);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.45);
    src.connect(filter);
    filter.connect(env);
    env.connect(dest);
    src.start(now, Math.random() * 1.8, 1.5);
    src.onended = () => {
      try { env.disconnect(); filter.disconnect(); } catch {}
    };
  }

  private spawnOutbackCall(ctx: AudioContext, dest: AudioNode, now: number) {
    const f = 760 + Math.random() * 180;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.78, now + 0.26);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.026, now + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.3);
    osc.onended = () => {
      try { env.disconnect(); filter.disconnect(); } catch {}
    };
  }

  private schedulePluck(
    ctx: AudioContext,
    dest: AudioNode,
    echoInput: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ) {
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, startTime);
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.18, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(3200, freq * 5.2), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 1.6), startTime + duration);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.014);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);
    env.connect(dest);
    env.connect(echoInput);

    osc.start(startTime);
    harmonic.start(startTime);
    const stopAt = startTime + duration + 0.04;
    osc.stop(stopAt);
    harmonic.stop(stopAt);
    osc.onended = () => {
      try {
        env.disconnect();
        filter.disconnect();
        harmGain.disconnect();
      } catch {}
    };
  }

  private scheduleBassPad(
    ctx: AudioContext,
    dest: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number
  ) {
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq * 0.5, startTime);
    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.35, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + 0.08);
    env.gain.setValueAtTime(peakGain * 0.85, startTime + duration * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    sub.connect(subGain);
    subGain.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc.start(startTime);
    sub.start(startTime);
    const stopAt = startTime + duration + 0.05;
    osc.stop(stopAt);
    sub.stop(stopAt);
    osc.onended = () => {
      try {
        env.disconnect();
        filter.disconnect();
        subGain.disconnect();
      } catch {}
    };
  }

  private scheduleChordPad(
    ctx: AudioContext,
    dest: AudioNode,
    freqs: number[],
    startTime: number,
    duration: number,
    peakGain: number,
    cutoffHz: number
  ) {
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(320, cutoffHz * 0.65), startTime);
    filter.frequency.linearRampToValueAtTime(cutoffHz, startTime + duration * 0.42);
    filter.frequency.linearRampToValueAtTime(Math.max(340, cutoffHz * 0.72), startTime + duration);
    filter.Q.setValueAtTime(0.8, startTime);

    const attack = Math.min(0.42, duration * 0.28);
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    env.gain.setValueAtTime(peakGain * 0.85, startTime + duration * 0.7);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    filter.connect(env);
    env.connect(dest);

    const oscs: OscillatorNode[] = [];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 1 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, startTime);
      osc.detune.setValueAtTime(idx === 0 ? -3.5 : idx === 2 ? 4.2 : 0, startTime);
      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(idx === 0 ? 0.42 : 0.3, startTime);
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.06);
      oscs.push(osc);
    });

    const leadOsc = oscs[0];
    if (leadOsc) {
      leadOsc.onended = () => {
        try {
          env.disconnect();
          filter.disconnect();
        } catch {}
      };
    }
  }

  private scheduleHarmonyNote(
    ctx: AudioContext,
    dest: AudioNode,
    echoInput: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    brightness: number
  ) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(1800, brightness * 0.85), startTime);
    filter.Q.setValueAtTime(0.7, startTime);

    const attack = Math.min(0.08, duration * 0.25);
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);
    env.connect(echoInput);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
    osc.onended = () => {
      try {
        env.disconnect();
        filter.disconnect();
      } catch {}
    };
  }

  private scheduleBattleDrum(
    ctx: AudioContext,
    dest: AudioNode,
    kind: 'kick' | 'snare' | 'hat',
    startTime: number,
    accent = 1.0
  ) {
    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(122, startTime);
      osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.11);
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.2 * accent, startTime + 0.008);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.13);
      osc.connect(env);
      env.connect(dest);
      osc.start(startTime);
      osc.stop(startTime + 0.15);
      osc.onended = () => {
        try {
          env.disconnect();
        } catch {}
      };
      return;
    }

    if (kind === 'hat') {
      const { pink } = this.getNoiseBuffers(ctx);
      const src = ctx.createBufferSource();
      src.buffer = pink;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(4200, startTime);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(0.055 * accent, startTime + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.055);
      src.connect(filter);
      filter.connect(env);
      env.connect(dest);
      src.start(startTime, Math.random() * 1.5, 0.07);
      src.onended = () => {
        try {
          env.disconnect();
          filter.disconnect();
        } catch {}
      };
      return;
    }

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(215, startTime);
    osc.frequency.exponentialRampToValueAtTime(92, startTime + 0.07);
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(420, startTime);
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.062 * accent, startTime + 0.005);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.085);
    osc.connect(filter);
    filter.connect(env);
    env.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + 0.1);
    osc.onended = () => {
      try {
        env.disconnect();
        filter.disconnect();
      } catch {}
    };
  }

  private scheduleLeadNote(
    ctx: AudioContext,
    dest: AudioNode,
    echoInput: AudioNode,
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    brightness: number,
    warmBlend = 0.55
  ) {
    const osc = ctx.createOscillator();
    const breath = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    breath.type = 'sine';
    breath.frequency.setValueAtTime(freq * 1.0018, startTime);
    const breathMix = ctx.createGain();
    breathMix.gain.setValueAtTime(warmBlend, startTime);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.9, startTime);
    // Expressive vibrato blooms gently on sustained notes instead of buzzing instantly
    lfoGain.gain.setValueAtTime(0.0001, startTime);
    lfoGain.gain.linearRampToValueAtTime(
      duration > 0.35 ? freq * 0.0055 : freq * 0.0022,
      startTime + Math.min(0.24, duration * 0.55)
    );
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    lfoGain.connect(breath.frequency);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(brightness * 0.78, startTime);
    filter.frequency.linearRampToValueAtTime(brightness * 1.1, startTime + Math.min(0.18, duration * 0.45));
    filter.frequency.linearRampToValueAtTime(brightness * 0.72, startTime + duration);
    filter.Q.setValueAtTime(0.95, startTime);

    const attack = Math.min(0.055, duration * 0.22);
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peakGain, startTime + attack);
    env.gain.setValueAtTime(peakGain * 0.8, startTime + Math.max(attack + 0.01, duration * 0.68));
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    breath.connect(breathMix);
    breathMix.connect(filter);
    filter.connect(env);
    env.connect(dest);
    env.connect(echoInput);

    osc.start(startTime);
    breath.start(startTime);
    lfo.start(startTime);
    const stopAt = startTime + duration + 0.05;
    osc.stop(stopAt);
    breath.stop(stopAt);
    lfo.stop(stopAt);
    osc.onended = () => {
      try {
        env.disconnect();
        filter.disconnect();
        breathMix.disconnect();
        lfoGain.disconnect();
      } catch {}
    };
  }

  private scheduleStep(
    ctx: AudioContext,
    comp: BiomeComposition,
    bus: GainNode,
    echoIn: AudioNode,
    step: number,
    stepTime: number,
    eighthSec: number,
    isBattle = false
  ) {
    // 128-step (16-bar) evolving form: A -> B -> A' -> B' (64 steps) then A2 -> B2 -> A'2 -> B'2
    const barStep = step % 8;
    const barIndex = Math.floor(step / 8);
    const chord = comp.chords[barIndex % comp.chords.length];
    const nextChord = comp.chords[(barIndex + 1) % comp.chords.length];
    const phraseStep = step % 16;
    const phraseBlock = Math.floor(step / 16) % 4; // 0: A, 1: B, 2: A', 3: B'
    const isBSection = phraseBlock === 1 || phraseBlock === 3;
    const isRefrainLift = phraseBlock === 2 || phraseBlock === 3;
    const isGrandArc = step >= 64;

    // Gentle phrase dynamic envelope (swells cleanly across bars instead of static level)
    const phraseSwelling = 0.88 + 0.24 * Math.sin((step / 128) * Math.PI * 2);
    const barAccent = barStep === 0 ? 1.12 : barStep === 4 ? 1.04 : 0.92;

    const degreeToFreq = (degIdx: number, octaveShift = 0): number => {
      const clamped = Math.max(0, Math.min(comp.scale.length - 1, degIdx));
      const midi = comp.rootMidi + comp.scale[clamped] + octaveShift * 12;
      return midiToHz(midi);
    };

    // 1. Warm Polyphonic Chord Pad on every bar downbeat so harmony blooms richly
    if (barStep === 0) {
      const padOctave = isRefrainLift ? 1 : 0;
      const chordFreqs = [
        degreeToFreq(chord[0], padOctave),
        degreeToFreq(chord[1], padOctave),
        degreeToFreq(chord[2], padOctave),
      ];
      this.scheduleChordPad(
        ctx,
        bus,
        chordFreqs,
        stepTime,
        eighthSec * 7.8,
        (isBattle ? 0.055 : 0.068) * phraseSwelling,
        comp.leadBrightness * (isBSection ? 0.72 : 0.56)
      );
    }

    // 2. Evolving Bassline + Passing Lead-Ins + Battle Syncopated Percussion
    if (isBattle) {
      if (barStep === 0 || barStep === 4 || (barIndex % 4 === 3 && barStep === 6)) {
        this.scheduleBattleDrum(ctx, bus, 'kick', stepTime, barStep === 0 ? 1.05 : 0.86);
      } else if (barStep === 2 || barStep === 6 || (barIndex % 4 === 3 && barStep === 7)) {
        this.scheduleBattleDrum(ctx, bus, 'snare', stepTime, barStep === 7 ? 0.72 : 0.95);
      }
      if (barStep % 2 === 1 || (isRefrainLift && barStep % 2 === 0)) {
        this.scheduleBattleDrum(ctx, bus, 'hat', stepTime, barStep % 2 === 1 ? 0.85 : 0.45);
      }
      const bassDeg =
        barStep === 7
          ? Math.max(0, nextChord[0] - 1)
          : barStep % 2 === 0
          ? chord[0]
          : chord[barStep === 3 ? 1 : 2];
      const bassOct = barStep % 2 === 0 ? 0 : 1;
      this.scheduleBassPad(
        ctx,
        bus,
        degreeToFreq(bassDeg, bassOct - 1),
        stepTime,
        eighthSec * 0.92,
        0.13 * barAccent
      );
    } else {
      if (barStep === 0) {
        this.scheduleBassPad(ctx, bus, degreeToFreq(chord[0], 0), stepTime, eighthSec * 4.2, 0.125 * phraseSwelling);
      } else if (barStep === 4) {
        const midBassDeg = isRefrainLift ? chord[1] : chord[2];
        this.scheduleBassPad(ctx, bus, degreeToFreq(midBassDeg, 0), stepTime, eighthSec * 2.8, 0.092 * phraseSwelling);
      } else if (barStep === 7 && barIndex % 2 === 1) {
        // Subtle walking pickup note into next chord root
        const pickupDeg = Math.round((chord[2] + nextChord[0]) / 2);
        this.scheduleBassPad(ctx, bus, degreeToFreq(pickupDeg, 0), stepTime, eighthSec * 0.95, 0.068);
      }
    }

    // 3. Arpeggio Pattern with A'/B' Voicing Variation & Inversion
    const arpIdx = isRefrainLift ? (7 - barStep) : barStep;
    const arpChoice = comp.arpOrder[arpIdx];
    if (arpChoice >= 0) {
      const chordDeg = chord[arpChoice % chord.length];
      const arpOct = isGrandArc && isBSection && (barStep === 2 || barStep === 6) ? 2 : 1;
      const baseAcc = barStep === 0 || barStep === 4 ? 0.095 : 0.064;
      this.schedulePluck(
        ctx,
        bus,
        echoIn,
        degreeToFreq(chordDeg, arpOct),
        stepTime,
        eighthSec * (isBattle ? 1.15 : 1.85),
        baseAcc * phraseSwelling * (isBattle ? 1.08 : 1.0)
      );
    }

    // 4. Expressive Lead Voice + Counter-Harmony Duet + Call-and-Response Rest Fills
    const melodyArr = isBSection ? comp.melodyB : comp.melodyA;
    const noteDeg = melodyArr[phraseStep];
    if (noteDeg >= 0) {
      let heldSteps = 1;
      for (let look = phraseStep + 1; look < melodyArr.length; look++) {
        if (melodyArr[look] === -2) heldSteps++;
        else break;
      }
      const octaveLift = isGrandArc && isBSection && phraseStep < 8 ? 2 : 1;
      const freq = degreeToFreq(noteDeg, octaveLift);
      const dynamicGain = (isBattle ? 0.14 : 0.12) * phraseSwelling * barAccent;
      const dynamicBright = comp.leadBrightness * (isBSection ? 1.14 : 0.96) * (isGrandArc ? 1.06 : 1.0);
      this.scheduleLeadNote(
        ctx,
        bus,
        echoIn,
        freq,
        stepTime,
        eighthSec * heldSteps * 0.96,
        dynamicGain,
        dynamicBright,
        isBSection ? 0.68 : 0.5
      );

      // Add warm diatonic 3rd/6th harmony duet on lifted phrases or sustained cadence notes
      if ((isRefrainLift || isBSection) && (heldSteps >= 2 || phraseStep === 0 || phraseStep === 8)) {
        const harmDeg = noteDeg >= 4 ? noteDeg - 2 : noteDeg + 2;
        const harmFreq = degreeToFreq(harmDeg, octaveLift);
        this.scheduleHarmonyNote(
          ctx,
          bus,
          echoIn,
          harmFreq,
          stepTime + 0.015,
          eighthSec * heldSteps * 0.9,
          dynamicGain * 0.48,
          dynamicBright
        );
      }
    } else if (noteDeg === -1 && isRefrainLift && phraseStep % 4 === 2) {
      // Gentle call-and-response chime fill during open melodic breaths
      const fillDeg = chord[(phraseStep / 2) % chord.length];
      this.scheduleHarmonyNote(
        ctx,
        bus,
        echoIn,
        degreeToFreq(fillDeg, isGrandArc ? 2 : 1),
        stepTime,
        eighthSec * 1.4,
        0.045 * phraseSwelling,
        comp.leadBrightness * 0.85
      );
    }
  }

  private startCompositionLoop(comp: BiomeComposition, isBattle: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.musicBusGain || !this.musicEnabled) return;

    const eighthSec = 60 / comp.bpm / 2;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(isBattle ? 0.88 : 0.84, ctx.currentTime + 0.35);
    bus.connect(this.musicBusGain);

    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(Math.min(0.65, eighthSec * 1.5), ctx.currentTime);
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(1650, ctx.currentTime);
    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(isBattle ? 0.22 : 0.3, ctx.currentTime);
    const wetGain = ctx.createGain();
    wetGain.gain.setValueAtTime(comp.echoMix, ctx.currentTime);

    delay.connect(echoFilter);
    echoFilter.connect(feedback);
    feedback.connect(delay);
    echoFilter.connect(wetGain);
    wetGain.connect(bus);

    this.sessionBus = bus;
    this.stepIndex = 0;
    this.nextNoteTime = ctx.currentTime + 0.06;

    const tick = () => {
      if (!this.ctx || this.sessionBus !== bus || this.muted || !this.musicEnabled) return;
      if (this.ctx.state === 'suspended') return;
      const lookaheadSec = 0.28;
      while (this.nextNoteTime < this.ctx.currentTime + lookaheadSec) {
        this.scheduleStep(
          this.ctx,
          comp,
          bus,
          delay,
          this.stepIndex,
          this.nextNoteTime,
          eighthSec,
          isBattle
        );
        this.nextNoteTime += eighthSec;
        this.stepIndex = (this.stepIndex + 1) % 128;
      }
    };

    tick();
    if (typeof window !== 'undefined') {
      this.schedulerId = window.setInterval(tick, 100);
    }
  }

  public playRegionalAmbient(biomeId: BiomeId) {
    this.isPlayingAudio = true;
    this.desiredBiome = biomeId;
    this.desiredMode = 'ambient';
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (
      this.musicEnabled &&
      (this.activeMode !== 'ambient' || this.activeBiome !== biomeId || this.schedulerId === null)
    ) {
      this.stopMusicLoop();
      this.activeMode = 'ambient';
      this.activeBiome = biomeId;
      const comp = COMPOSITIONS[biomeId] ?? COMPOSITIONS.uk;
      this.startCompositionLoop(comp, false);
    } else if (!this.musicEnabled) {
      this.stopMusicLoop();
    }

    if (this.ambientEnabled && this.desiredEnvCtx) {
      this.startOrUpdateSoundscape(this.desiredEnvCtx);
    }
  }

  public playBattleTheme() {
    this.isPlayingAudio = true;
    this.desiredMode = 'battle';
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (this.musicEnabled && (this.activeMode !== 'battle' || this.schedulerId === null)) {
      this.stopMusicLoop();
      this.activeMode = 'battle';
      this.startCompositionLoop(BATTLE_COMPOSITION, true);
    } else if (!this.musicEnabled) {
      this.stopMusicLoop();
    }

    if (this.ambientEnabled && this.desiredEnvCtx) {
      this.startOrUpdateSoundscape(this.desiredEnvCtx);
    }
  }
}

export const regionalMusic = new RegionalMusicEngine();
