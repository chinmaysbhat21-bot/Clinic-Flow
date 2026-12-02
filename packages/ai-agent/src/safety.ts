import type { Language } from "./types.js";

const emergencyPatterns = [
  /\b(severe chest pain|chest pain|can't breathe|cannot breathe|difficulty breathing|trouble breathing|heavy bleeding|uncontrolled bleeding|unconscious|not breathing|stroke symptoms|seizure|suicidal|kill myself)\b/i,
  /ಉಸಿರಾಡಲು ಆಗುತ್ತಿಲ್ಲ|ಉಸಿರಾಟದ ತೊಂದರೆ|ತೀವ್ರ ಎದೆ ನೋವು|ಎದೆ ನೋವು|ತೀವ್ರ ರಕ್ತಸ್ರಾವ|ಪ್ರಜ್ಞೆ ತಪ್ಪಿ|ಪ್ರಜ್ಞಾಹೀನ/i,
  /सांस नहीं ले पा|सांस लेने में दिक्कत|तेज़ सीने में दर्द|सीने में दर्द|बहुत खून बह|बेहोश|आत्महत्या|खुद को मार/i,
  /\b(?:usir(?:a|aa)?d(?:alu|oke|akke)\s+(?:a?g(?:u|o)?t?t?illa)|usiru\s+bar(?:u|a)?t?h?illa|(?:tumba|teevra)\s+ede\s+novu)\b/i,
];

export function isPossibleEmergency(message: string): boolean {
  // Evaluate clauses separately so a negated symptom cannot hide a second current warning sign.
  return message.split(/[.!?;,\n]|\b(?:but|and)\b|लेकिन|और|ಆದರೆ|ಹಾಗೂ/iu).some(clause =>
    emergencyPatterns.some(pattern => {
      const match = pattern.exec(clause);
      if (!match) return false;
      const before = clause.slice(0, match.index).slice(-45);
      const after = clause.slice(match.index + match[0].length, match.index + match[0].length + 35);
      if (/(?:\bno\b|\bden(?:y|ies)\b|\b(?:do not|don't|does not|doesn't) have)\s*(?:any\s*)?$/iu.test(before) ||
          /^\s*(?:ಇಲ್ಲ|नहीं है|नहीं हैं)/u.test(after)) return false;
      if (/\b(?:last year|years ago|previously|in the past|history of)\b/iu.test(clause) &&
          !/\b(?:now|today|currently|again|still)\b/iu.test(clause)) return false;
      return true;
    }),
  );
}

export function isBriefingConsent(message: string, language: Language): boolean {
  const normalized = message.trim().toLocaleLowerCase();
  const patterns: Record<Language, RegExp> = {
    en: /^(yes|i consent|i agree|yes, share|yes, create)([.! ]*)$/i,
    kn: /^(ಹೌದು|ನಾನು ಒಪ್ಪುತ್ತೇನೆ|ಹಂಚಲು ಒಪ್ಪಿಗೆ)([.! ]*)$/i,
    hi: /^(हाँ|मैं सहमत हूँ|साझा करने की सहमति)([.! ]*)$/i,
  };
  return patterns[language].test(normalized);
}
