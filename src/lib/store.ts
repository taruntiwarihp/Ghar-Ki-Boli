// Everything the app keeps lives in this phone's localStorage.
// Stored: profile, per-session bucket totals, practice results. NEVER audio or transcripts.
// Sample (demo) data is generated on the fly and never written here.

import type { Buckets } from './classify';
import type { Result, Sound } from './practice';

export type Profile = {
  homeLanguage: string; // HomeLang id
  childName: string;
  goalPct: number; // goal for the home-language share of recorded samples
  sound: Sound;
};

export type Session = {
  id: string;
  date: string; // YYYY-MM-DD local
  capturedSec: number; // wall-clock recording length
  buckets: Buckets; // estimated recognised speech seconds
  hasBoth: boolean;
  source?: 'listen' | 'boli'; // 'boli' = the child's own replies in Talk with Boli
  homeWords?: number; // home-language words the child said (Boli chats)
  topic?: string; // Boli chat topic (for the Storyteller badge)
};

export type PracticeAttempt = {
  date: string;
  sound: Sound;
  word: string;
  result: Result;
};

const K_PROFILE = 'gkb_profile_v1';
const K_SESSIONS = 'gkb_sessions_v1';
const K_PRACTICE = 'gkb_practice_v1';

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function today(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const loadProfile = () => read<Profile | null>(K_PROFILE, null);
export const saveProfile = (p: Profile) => write(K_PROFILE, p);

export const loadSessions = () => read<Session[]>(K_SESSIONS, []);
export function addSession(s: Session) {
  write(K_SESSIONS, [...loadSessions(), s].slice(-500));
}

export const loadPractice = () => read<PracticeAttempt[]>(K_PRACTICE, []);
export function addPractice(a: PracticeAttempt) {
  write(K_PRACTICE, [...loadPractice(), a].slice(-2000));
}

export function clearHistory() {
  window.localStorage.removeItem(K_SESSIONS);
  window.localStorage.removeItem(K_PRACTICE);
}

export function resetAll() {
  clearHistory();
  window.localStorage.removeItem(K_PROFILE);
}
