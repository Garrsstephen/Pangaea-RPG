// Character name validation & profanity / hate-speech / leetspeak filter.
// Enforces clean public Character Names across character creation, settings rename,
// and cross-platform Realm Damage-Push leaderboards.

export interface NameValidationResult {
  valid: boolean;
  normalized: string;
  error?: string;
}

export const CHARACTER_NAME_MIN_LENGTH = 3;
export const CHARACTER_NAME_MAX_LENGTH = 18;

const ALLOWED_CHARS_REGEX = /^[a-zA-Z0-9 _-]+$/;

// Blocked root terms (matched against normalized tokens & obfuscated collapsed strings).
// Kept focused on profanity, slurs, hate speech, and sexually explicit terms.
const BLOCKED_SUBSTRING_TERMS: readonly string[] = [
  'fuck',
  'fuk',
  'fck',
  'phuck',
  'shit',
  'shyt',
  'bitch',
  'btch',
  'cunt',
  'cnt',
  'whore',
  'slut',
  'bastard',
  'dickhead',
  'cocksuck',
  'motherf',
  'asshole',
  'arsehole',
  'jackass',
  'dumbass',
  'dipshit',
  'bullshit',
  'horseshit',
  'pussy',
  'blowjob',
  'handjob',
  'rimjob',
  'dildo',
  'porn',
  'hentai',
  'cumshot',
  'jizz',
  'orgasm',
  'penis',
  'vagina',
  'clitoris',
  'testicle',
  'scrotum',
  'nipple',
  'boobs',
  'titties',
  'wanker',
  'tosser',
  'bellend',
  'twat',
  'prick',
  'bollocks',
  'piss',
  'nigger',
  'nigga',
  'nigr',
  'faggot',
  'fagot',
  'dyke',
  'tranny',
  'retard',
  'spastic',
  'chink',
  'gook',
  'kike',
  'spic',
  'wetback',
  'beaner',
  'cracker',
  'raghead',
  'towelhead',
  'cameljockey',
  'zipperhead',
  'nazi',
  'hitler',
  'swastika',
  'holocaust',
  'genocide',
  'rapist',
  'rape',
  'molest',
  'pedophile',
  'pedo',
  'incest',
  'bestiality',
  'zoophile',
  'kys',
  'killurself',
  'killyourself',
  'suicid',
];

// Shorter terms checked on word-token boundaries (and standalone collapsed forms)
// so legitimate fantasy names like "Knight", "Assassin", "Titan", "Cassius", or "Arsenal"
// are not falsely rejected.
const BLOCKED_EXACT_TOKENS: readonly string[] = [
  'ass',
  'arse',
  'cock',
  'dick',
  'cum',
  'fag',
  'hoe',
  'ho',
  'tit',
  'tits',
  'fuk',
  'fuc',
  'fuq',
  'sex',
  'xxx',
  'kkk',
  'anal',
  'anus',
  'jiz',
  'nig',
  'std',
  'wtf',
  'stfu',
  'milf',
  'dilf',
  'bdsm',
  'nude',
  'nudes',
  'slut',
  'thot',
  'cuck',
  'simp',
  'rape',
];

// Legitimate RPG/fantasy words that contain benign substrings of blocked words
// (stripped before deep substring scan so names like "Grim Assassin" or "Titan Slayer" pass cleanly).
const SAFE_RPG_WHITELIST: readonly string[] = [
  'assassin',
  'assassins',
  'arsenal',
  'cassius',
  'cassandra',
  'compass',
  'classic',
  'titan',
  'titans',
  'titanium',
  'knight',
  'knights',
  'night',
  'scunthorpe',
  'phoenix',
  'therapist',
  'drape',
  'grape',
  'scrape',
  'trapeze',
  'parapet',
  'serape',
  'analysis',
  'banal',
  'canal',
  'annals',
  'arsenic',
  'grass',
  'brass',
  'glass',
  'mass',
  'pass',
  'bass',
  'class',
  'vassal',
  'cockatrice',
  'peacock',
  'woodcock',
  'shogun',
  'shih',
  'dickens',
  'benedict',
  'verdict',
  'predict',
  'addict',
  'spicer',
  'spice',
  'spicy',
  'auspice',
  'suspicion',
  'conspicuous',
  'despicable',
  'circumspect',
  'accumulate',
  'document',
  'scum',
  'succumb',
  'incumbent',
  'cucumber',
  'cumulus',
  'titania',
  'appetite',
  'constitute',
  'institute',
  'restitute',
  'substitute',
  'destitute',
  'title',
  'entitle',
  'mishit',
  'unshaken',
];

function decodeLeetspeak(input: string, oneAs: 'i' | 'l'): string {
  return input
    .toLowerCase()
    .replace(/ph/g, 'f')
    .replace(/0/g, 'o')
    .replace(/1/g, oneAs)
    .replace(/[!|]/g, 'i')
    .replace(/3/g, 'e')
    .replace(/[4@]/g, 'a')
    .replace(/[5$]/g, 's')
    .replace(/[7+]/g, 't')
    .replace(/8/g, 'b')
    .replace(/9/g, 'g')
    .replace(/2/g, 'z');
}

function collapseRepeats(input: string): string {
  return input.replace(/(.)\1{2,}/g, '$1$1');
}

function collapseAllRepeats(input: string): string {
  return input.replace(/(.)\1+/g, '$1');
}

function maskSafeWhitelistWords(text: string): string {
  let masked = text;
  for (const safe of SAFE_RPG_WHITELIST) {
    if (masked.includes(safe)) {
      masked = masked.split(safe).join(' ');
    }
  }
  return masked;
}

function containsBlockedLanguage(normalizedName: string): boolean {
  const variants: string[] = [
    decodeLeetspeak(normalizedName, 'i'),
    decodeLeetspeak(normalizedName, 'l'),
  ];

  for (const rawVariant of variants) {
    // 1. Word-token checks (split on spaces, underscores, hyphens)
    const tokens = rawVariant
      .split(/[\s_-]+/)
      .map((t) => t.replace(/[^a-z]/g, ''))
      .filter(Boolean);

    for (const token of tokens) {
      const tokenSquashed = collapseAllRepeats(token);
      if (
        BLOCKED_EXACT_TOKENS.includes(token) ||
        BLOCKED_EXACT_TOKENS.includes(tokenSquashed)
      ) {
        return true;
      }
    }

    // 2. Mask known safe RPG words before deep substring scan
    const masked = maskSafeWhitelistWords(rawVariant);
    const stripped = masked.replace(/[^a-z]/g, '');
    const strippedDouble = collapseRepeats(stripped);
    const strippedSingle = collapseAllRepeats(stripped);

    if (
      BLOCKED_EXACT_TOKENS.includes(stripped) ||
      BLOCKED_EXACT_TOKENS.includes(strippedSingle)
    ) {
      return true;
    }

    for (const term of BLOCKED_SUBSTRING_TERMS) {
      const termSingle = collapseAllRepeats(term);
      if (
        stripped.includes(term) ||
        strippedDouble.includes(term) ||
        (termSingle.length >= 4 && strippedSingle.includes(termSingle))
      ) {
        return true;
      }
    }

    // Also scan each individual unmasked token (excluding exact whitelist matches)
    for (const token of tokens) {
      if (SAFE_RPG_WHITELIST.includes(token)) continue;
      const tokenSingle = collapseAllRepeats(token);
      for (const term of BLOCKED_SUBSTRING_TERMS) {
        const termSingle = collapseAllRepeats(term);
        if (
          token.includes(term) ||
          (termSingle.length >= 4 && tokenSingle.includes(termSingle))
        ) {
          return true;
        }
      }
    }
  }

  return false;
}

/**
 * Validates and normalizes a player's public Character Name.
 * - Trims leading/trailing whitespace & collapses consecutive internal spaces.
 * - Requires 3–18 characters using only letters, numbers, spaces, underscores, and hyphens.
 * - Blocks profanity, hate speech, slurs, explicit terms, and leetspeak obfuscations.
 */
export function validateCharacterName(rawName: string): NameValidationResult {
  const normalized = (rawName ?? '').trim().replace(/\s+/g, ' ');

  if (normalized.length < CHARACTER_NAME_MIN_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `Name must be at least ${CHARACTER_NAME_MIN_LENGTH} characters long.`,
    };
  }

  if (normalized.length > CHARACTER_NAME_MAX_LENGTH) {
    return {
      valid: false,
      normalized,
      error: `Name cannot exceed ${CHARACTER_NAME_MAX_LENGTH} characters.`,
    };
  }

  if (!ALLOWED_CHARS_REGEX.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Use only letters, numbers, spaces, hyphens (-), or underscores (_).',
    };
  }

  const alphaNumCount = (normalized.match(/[a-zA-Z0-9]/g) ?? []).length;
  if (alphaNumCount < 2) {
    return {
      valid: false,
      normalized,
      error: 'Name must include at least 2 letters or numbers.',
    };
  }

  if (containsBlockedLanguage(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'That character name is not permitted. Please choose another.',
    };
  }

  return {
    valid: true,
    normalized,
  };
}

export function isCharacterNameValid(rawName: string | undefined | null): boolean {
  if (!rawName) return false;
  return validateCharacterName(rawName).valid;
}
