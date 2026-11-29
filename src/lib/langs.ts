// Home languages the app supports, with the Unicode block of their script.
// Word classification is by script: a word in the home language's script counts
// as home language, a Latin-script word counts as English, anything else is Unclear.
// Hindi and Marathi share Devanagari, which is fine because a family picks ONE.

export type HomeLang = {
  id: string;
  name: string; // English name
  native: string; // name in its own script
  code: string; // Sarvam / BCP-47 code
  script: [number, number]; // Unicode range
};

export const HOME_LANGS: HomeLang[] = [
  { id: 'tamil', name: 'Tamil', native: 'தமிழ்', code: 'ta-IN', script: [0x0b80, 0x0bff] },
  { id: 'hindi', name: 'Hindi', native: 'हिन्दी', code: 'hi-IN', script: [0x0900, 0x097f] },
  { id: 'marathi', name: 'Marathi', native: 'मराठी', code: 'mr-IN', script: [0x0900, 0x097f] },
  { id: 'bengali', name: 'Bengali', native: 'বাংলা', code: 'bn-IN', script: [0x0980, 0x09ff] },
  { id: 'gujarati', name: 'Gujarati', native: 'ગુજરાતી', code: 'gu-IN', script: [0x0a80, 0x0aff] },
  { id: 'kannada', name: 'Kannada', native: 'ಕನ್ನಡ', code: 'kn-IN', script: [0x0c80, 0x0cff] },
  { id: 'telugu', name: 'Telugu', native: 'తెలుగు', code: 'te-IN', script: [0x0c00, 0x0c7f] },
  { id: 'malayalam', name: 'Malayalam', native: 'മലയാളം', code: 'ml-IN', script: [0x0d00, 0x0d7f] },
];

export function homeLang(id: string): HomeLang {
  return HOME_LANGS.find((l) => l.id === id) ?? HOME_LANGS[0];
}

// Languages Sarvam text-to-speech can speak. Anything else falls back to en-IN.
const TTS_CODES = new Set([
  'bn-IN', 'en-IN', 'gu-IN', 'hi-IN', 'kn-IN', 'ml-IN', 'mr-IN', 'od-IN', 'pa-IN', 'ta-IN', 'te-IN',
]);

export function ttsCode(code: string | null | undefined): string {
  return code && TTS_CODES.has(code) ? code : 'en-IN';
}

const CODE_NAMES: Record<string, string> = {
  'ta-IN': 'Tamil', 'hi-IN': 'Hindi', 'mr-IN': 'Marathi', 'bn-IN': 'Bengali', 'gu-IN': 'Gujarati',
  'kn-IN': 'Kannada', 'te-IN': 'Telugu', 'ml-IN': 'Malayalam', 'en-IN': 'English', 'pa-IN': 'Punjabi',
  'od-IN': 'Odia', 'ur-IN': 'Urdu',
};

export function codeName(code: string | null | undefined): string {
  return (code && CODE_NAMES[code]) || 'English';
}
