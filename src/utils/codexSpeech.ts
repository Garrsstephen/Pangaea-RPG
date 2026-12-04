// Self-contained Web Speech API helper for Codex lore voiceover with automatic cancellation hooks

const CODEX_VOICEOVER_KEY = 'pangaea_codex_voiceover';

export function isCodexVoiceoverEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const raw = window.localStorage.getItem(CODEX_VOICEOVER_KEY);
    return raw === '1' || raw === 'true';
  } catch {
    return false;
  }
}

export function setCodexVoiceoverEnabled(enabled: boolean): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CODEX_VOICEOVER_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }
  if (!enabled) {
    cancelCodexSpeech();
  }
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function cancelCodexSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors in restricted runtimes
  }
}

export function speakCodexText(text: string, options?: { force?: boolean; rate?: number; pitch?: number }): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  if (!options?.force && !isCodexVoiceoverEnabled()) return false;
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.rate = options?.rate ?? 0.96;
    utterance.pitch = options?.pitch ?? 0.94;
    utterance.volume = 0.85;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}
