/** Voice preferences for Poslovođa. A provider must offer a suitable female voice.
 * Never silently fall back to a male voice. If none is available, show text.
 */
export const VOICE_PREFERENCES = {
  gender: "female",
  tone: "gentle, warm, calm, clear",
  pace: "unhurried",
  languages: {
    ba: "bs-BA",
    de: "de-AT",
    uz: "uz-UZ",
    cz: "cs-CZ",
    en: "en-GB",
  },
} as const;

export type VoiceLocale = keyof typeof VOICE_PREFERENCES.languages;

export function getVoiceLocale(language: string): string {
  return VOICE_PREFERENCES.languages[language as VoiceLocale] || "bs-BA";
}

export function selectFemaleVoice(
  voices: ReadonlyArray<{ name: string; lang: string; voiceURI: string }>,
  language: string,
): (typeof voices)[number] | null {
  const locale = getVoiceLocale(language).toLowerCase();
  const base = locale.split("-")[0];
  const matching = voices.filter(v => v.lang.toLowerCase() === locale ||
    v.lang.toLowerCase().split("-")[0] === base);
  // Browsers do not expose a reliable voice gender property.
  // Only accept voices explicitly listed by the voice provider as female.
  const femaleNames = /\b(female|woman|frau|žena|zira|samantha|victoria|karen|anna|helena|milena|jenny|aria|sonia|natasha|katja|hedda|marlene|vicki|tessa|amelie|lena|amala)\b/i;
  return matching.find(v => femaleNames.test(v.name)) || null;
}
