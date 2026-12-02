/** Voice preferences for Poslovođa. A provider must offer a suitable male voice.
 * Never silently fall back to a female voice. If none is available, show text.
 */
export const VOICE_PREFERENCES = {
  gender: "male",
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

export function selectMaleVoice(
  voices: ReadonlyArray<{ name: string; lang: string; voiceURI: string }>,
  language: string,
): (typeof voices)[number] | null {
  const locale = getVoiceLocale(language).toLowerCase();
  const base = locale.split("-")[0];
  const matching = voices.filter(v => v.lang.toLowerCase() === locale ||
    v.lang.toLowerCase().split("-")[0] === base);
  // Browsers do not expose a reliable voice gender property.
  // Only accept voices explicitly identifiable as male, since gender is not exposed as metadata.
  const maleNames = /\b(male|man|mann|herr|markus|daniel|stefan|thomas|michael|alexander|david|george|guy|ralph|fred|james|oliver|peter|paul|adam)\b/i;
  return matching.find(v => maleNames.test(v.name)) || null;
}
