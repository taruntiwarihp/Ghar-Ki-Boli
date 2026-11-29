# Ghar Ki Boli — Build Plan (Round 2, Build for Bharat)

**Deadline:** 30 Nov 2026, 11:59 pm (submit only once).
**Submit:** public GitHub repo (no secret keys) · YouTube demo ≤ 3 min · pitch deck PDF · live link (optional bonus).
**Theme:** Inclusive education.
**One line:** A voice-first app that measures how much of the family language a child hears at home, and gives the child daily speech-sound practice that their therapist can see.

---

## 1. Problem (short)

1. **Language loss.** Indian kids in English-medium schools (and NRI kids abroad) slowly lose Tamil / Hindi / Marathi etc. Parents *think* they speak it enough; nobody measures it. Loss shows only when the child can't talk to grandparents.
2. **Speech-practice carryover.** Kids with speech-sound difficulties (lisp, "r" → "l") improve in the therapist's room but slip at home. Therapists are few, mostly in big cities, and can't see home practice.
3. **Bilingual confusion.** For a bilingual child, an error may be a real speech problem or just the home language's influence. Today it's guessed.

## 2. Users

| User | Languages | What they do in the app |
|---|---|---|
| Parent (main) | English + one home language, often mixed ("dinner ready hai") | Setup, start listening, ask questions, start stories |
| Child (3–10) | Bilingual, unclear speech | Listens to stories, does word practice |
| Grandparent | Home language only, doesn't read apps | Asks questions by voice, hears answers |
| Speech therapist | English | Sets target sound, reads weekly practice score |

## 3. Real use cases (for the pitch)

- **Grandparent gap:** dashboard shows "Tamil 12%"; family starts Tamil dinners + bedtime stories.
- **NRI parents:** already pay for language classes; app shows if it's sticking at home. (Main paying buyer.)
- **Language classes / schools:** prove progress to parents; buy for many families.
- **Between therapy sessions:** 5 min daily word practice at home; therapist sees the score.
- **Small towns:** online therapy + home practice where no therapist exists.
- **Bilingual error check (both features together):** error in both languages → likely real; English only → language influence. Clinics buy this.

## 4. Scope

### IN (Round 2 prototype — one flow that works end to end)

| # | Feature | Done when |
|---|---|---|
| F1 | **Voice setup** | Parent says "Tamil, 30 percent, Aarav, 6 years" → app fills profile. Manual fields as fallback. |
| F2 | **Start listening** | Records in 10-second chunks; each chunk transcribed by Whisper with detected language; audio discarded after. |
| F3 | **Live language bar** | Shows minutes per language + "Mixed", updated after each chunk, with goal line. |
| F4 | **Spoken summary** | On Stop: one-line summary shown + read aloud. |
| F5 | **Ask by voice** | Hold mic, ask "Aaj Aarav ne kitni Tamil boli?" → spoken answer (≤ 20 words) in the **same language** as the question. |
| F6 | **Story nudge** | If today's home-language share < goal → "Want a 3-minute story in Tamil?" → generated story read aloud in Tamil, includes target-sound words. |
| F7 | **Weekly dashboard** | 7-day stacked bars per language vs goal + streak; preloaded 14 days of sample data for "Aarav". |
| F8 | **Word practice (Carryover-lite)** | Target sound (R/S) set → app says a word → child repeats → ✅ / ❌ / "unsure" → daily accuracy saved → shown on dashboard. |
| F9 | **Therapist view** | One read-only screen: practice accuracy per sound per day (last 7 days) + language split. Sample data OK. |

### OUT (shown in deck as roadmap)
- Passive pronunciation scoring in everyday talk (Whisper auto-corrects child errors; needs phoneme model + child data).
- Per-language error comparison ("both languages vs English only") — needs the above.
- Child-voice identification (who is speaking).
- Login / accounts / cloud sync / payments / push notifications.

## 5. User flow (demo order)

1. First open → **Setup** screen → tap mic → say "Tamil, 30 percent, Aarav, six" → chips filled → Save.
2. **Home** → tap **Start listening** → family talks (Tamil + English + mixed) → live bar moves → **Stop** → "Today: Tamil 4 min, English 11 min — 27%, just below your 30% goal." (spoken).
3. Nudge card → **Yes, story** → Tamil story read aloud.
4. **Ask** tab → grandparent asks in Tamil / Hindi → answer spoken in the same language.
5. **Practice** tab → target "R" → app says "rabbit" → child repeats → ✅ → 5 words → "4 of 5 correct".
6. **Week** tab → 7-day chart + practice accuracy trend.
7. **Therapist** view → weekly table.

## 6. Architecture

```
Phone browser (Next.js page, React)
 ├─ MediaRecorder: 10 s chunks (restart recorder each chunk → standalone webm)
 ├─ Web Audio AnalyserNode: loudness check → skip silent chunks (no upload)
 ├─ Web Speech API speechSynthesis: speaks replies (ta-IN, hi-IN, en-IN …)
 ├─ localStorage: profile, daily language seconds, practice results
 └─ fetch → Next.js API routes (server, holds the key)
        ├─ POST /api/transcribe  → Groq Whisper large-v3 (verbose_json: text, language, segments, no_speech_prob)
        ├─ POST /api/setup       → LLM: parse spoken setup → JSON
        ├─ POST /api/ask         → LLM: answer from stats, same language, ≤ 20 words
        └─ POST /api/story       → LLM: short story in home language with target-sound words
```

**Why this stack:** one API key (Groq) covers speech-to-text and the LLM; free tier; very fast. Browser TTS is free and has Indian voices on Android Chrome. Deploys to Vercel in minutes (live-link bonus).

| Part | Choice | Fallback |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | — |
| Speech to text + language ID | Groq `whisper-large-v3` | Sarvam AI Saarika (better for Indian accents / code-mixing) |
| LLM | Groq `llama-3.3-70b-versatile` | any OpenAI-compatible model |
| Text to speech | Browser `speechSynthesis` | Sarvam Bulbul (Indian voices) if a language has no browser voice |
| Storage | localStorage | — |
| Hosting | Vercel | Render / Railway |

**Secrets:** `GROQ_API_KEY` only in `.env.local` (git-ignored) and Vercel env. Repo has `.env.example` only.

## 7. API contracts

**POST /api/transcribe** — `multipart/form-data`: `audio` (webm), optional `language` (force, e.g. `en` for practice)
→ `{ text, language, durationSec, segments: [{ text, start, end, noSpeechProb }] }`

**POST /api/setup** — `{ transcript }`
→ `{ homeLanguage: "tamil", goalPct: 30, childName: "Aarav", childAge: 6, targetSound: "r" | null }`

**POST /api/ask** — `{ question, questionLanguage, stats }` where `stats` = today + last 7 days per-language minutes, goal, practice accuracy
→ `{ answer, speakLang: "ta-IN" }`

**POST /api/story** — `{ language, childName, childAge, targetSound }`
→ `{ title, story }` (~120 words, native script)

## 8. Data model (localStorage)

```ts
Profile   { homeLanguage, goalPct, childName, childAge, targetSound }
DayLang   { date: "2026-11-29", seconds: { tamil: 240, english: 660, mixed: 60 } }
Practice  { date, sound: "r", word: "rabbit", heard: "rabbit", result: "correct" | "wrong" | "unsure" }
```
Seed: 14 days of realistic sample data for Aarav (Tamil share drifting 28% → 15%, then rising after nudges; R accuracy 50% → 70%).

## 9. Key logic

### 9.1 Language per chunk
1. Whisper returns one `language` per chunk.
2. Count words by script in `text`: Tamil (U+0B80–0BFF), Devanagari (U+0900–097F), Bengali, Gujarati, Kannada, Latin.
3. If ≥ 2 scripts each ≥ 20% of words → split the chunk's seconds by word share, and count the overlap as **Mixed** when both are present in one sentence.
4. Latin-script words in a chunk Whisper labels `hindi` → count as Hindi (romanised Hinglish).
5. Seconds counted = speech segments only (`end − start` of segments with `noSpeechProb < 0.6`), not the full 10 s.

### 9.2 Noise and silence
- Client loudness check: if peak RMS in the chunk < threshold → don't upload ("quiet").
- Drop segments with `noSpeechProb ≥ 0.6`.
- Drop known Whisper silence hallucinations ("Thank you.", "Thanks for watching", "Subtitles by…").
- TV/radio: not solved in prototype — shown in deck as roadmap. (Stretch: show "possible TV" if one chunk has > 9 s continuous speech with no pauses.)

### 9.3 Word practice scoring (F8)
- Word lists per sound (R: rabbit, red, rain, carrot, car, tree, …; S: sun, sock, bus, snake, …).
- App speaks the word (en-IN), records 3 s, transcribes with `language=en`, `temperature=0`, **no prompt** (a prompt would bias Whisper toward the right word).
- Normalise (lowercase, strip punctuation); exact or 1-edit match → ✅; different word → ❌; empty/low confidence → "unsure" (not counted in accuracy).
- **Known limit (say it in the deck):** Whisper tends to "correct" mispronunciations, so ❌ is under-detected. Real product = phoneme-level scoring model trained on child speech.

### 9.4 Same-language answers (F5)
- Whisper detects the question's language → passed to `/api/ask` → LLM told: "Reply in {language}, native script, ≤ 20 words, one number + one suggestion" → spoken with the matching voice (`ta-IN`, `hi-IN`, `mr-IN`, `bn-IN`, `kn-IN`, `gu-IN`, `te-IN`, `ml-IN`, `en-IN`).
- No browser voice for that language → show text + say "Voice not available on this phone" (fallback: Sarvam TTS).

### 9.5 Misheard voice command
- Empty / very short transcript → "Sorry, I didn't catch that — try again."
- Two failures → show 3 tappable suggested questions.
- Unsupported language → "I'm still learning that language" in English/Hindi.

## 10. Screens (mobile-first, 412 px)

1. **Setup** — big mic button, "Say: home language, goal, child's name and age"; chips + manual inputs.
2. **Home / Listen** — Start/Stop button, timer, live stacked bar (language colours), goal line, today's summary card, story nudge card.
3. **Ask** — hold-to-talk mic, transcript bubble, answer bubble + replay, 3 suggested questions.
4. **Practice** — target sound chips (R / S), big word card, "Listen" + "Say it" buttons, ✅/❌ animation, session score.
5. **Week** — 7-day stacked bars vs goal, streak, practice accuracy line.
6. **Therapist** — read-only table: per day minutes per language + practice attempts/accuracy per sound. "Evidence for the clinician, not a diagnosis."

Design: large text, high contrast, every button has an icon + label, works one-handed.

## 11. Folder structure

```
Ghar Ki Boli/
  PLAN.md
  app/            (Next.js project)
    app/layout.tsx, page.tsx, globals.css
    app/api/transcribe/route.ts, setup/route.ts, ask/route.ts, story/route.ts
    components/  Setup, Listen, Ask, Practice, Week, Therapist, LangBar, MicButton
    lib/         groq.ts, recorder.ts, loudness.ts, langSplit.ts, speak.ts, store.ts, seed.ts, words.ts, score.ts
    .env.example, README.md
  deck/           pitch deck source + PDF
  demo/           video script, recordings
```

## 12. Timeline

| When | Work |
|---|---|
| 29 Nov evening | Project setup, /api/transcribe, recorder + loudness, language split, Listen screen + live bar (F2–F4) |
| 29 Nov night | Setup (F1), Ask (F5), Story (F6), seed data + Week (F7) |
| 30 Nov morning | Practice (F8), Therapist (F9), deploy to Vercel, test on a real Android phone with Tamil/Hindi/English/mixed speech |
| 30 Nov afternoon | Fix bugs, README, pitch deck PDF, record + upload ≤ 3 min video |
| 30 Nov by 8 pm | Submit (buffer before 11:59 pm) |

## 13. Demo video (≤ 3 min)

- 0:00–0:20 Problem: grandmother can't talk with grandson; therapy slips at home.
- 0:20–1:20 Listen → live bar → spoken summary → Tamil story.
- 1:20–1:50 Grandparent asks in Tamil, answer spoken in Tamil.
- 1:50–2:30 Word practice ✅/❌ → Week dashboard → Therapist view.
- 2:30–3:00 Who pays, privacy (audio deleted), roadmap.

## 14. Pitch deck (8–10 slides)

1. Title + one line · 2. Problem · 3. Users + use cases · 4. Product (screenshots) · 5. Why voice first · 6. How it works (architecture) · 7. Impact + how we measure · 8. Business model (NRI parents ₹300–500/mo, schools, therapy clinics) · 9. Risks + mitigations · 10. Launch plan + roadmap.

## 15. Risks

| Risk | Mitigation |
|---|---|
| Whisper weak on child speech / Indian accents / code-mixing | "unsure" instead of guessing; Sarvam as fallback; roadmap: fine-tune on Indian child speech |
| Whisper auto-corrects mispronunciation | Prototype states it; real product uses phoneme model |
| Privacy — device listening at home | Audio deleted after each chunk; only counts stored; on-device model in roadmap |
| No TTS voice for a language on some phones | Text fallback; Sarvam TTS |
| Groq rate limits during demo | Short chunks; skip silent chunks; demo with seeded data as backup |
| Time (≈ 30 h) | Strict scope (Section 4 OUT list) |

## 16. Questions for review

1. Is the scope right for ~30 h solo, or cut F9 (Therapist) / F1 (voice setup)?
2. Groq Whisper vs Sarvam Saarika for Tamil/Hindi + code-mixed speech — which first?
3. Is browser TTS good enough for the demo, or use Sarvam Bulbul?
4. Is the word-split heuristic for mixed-language chunks reasonable?
5. Does the pitch lead with NRI parents or therapy clinics?
