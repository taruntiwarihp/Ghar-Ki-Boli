# Ghar Ki Boli

A voice-first web app for Indian families who want their child to keep speaking the home language.

- **Listen**: tap the mic during dinner or play. The app estimates how much of the recognised speech in that sample was the home language, English, or unclear.
- **Ask**: ask by voice in Tamil, Hindi, English or another Indian language ("Aaj Tamil kitni boli?"). The answer is spoken back in the same language.
- **Practice**: a repeat check for a speech sound (R / S / L). The app says a word, the child says it back, and the result is saved. This is a practice aid, not a clinical score.
- **Week**: 7-day view of language share and practice. A **Sample data** switch shows clearly labelled demo data.

## Run

```bash
cp .env.example .env.local   # add your Sarvam key
npm install
npm run dev                  # http://localhost:3000
```

The microphone needs `localhost` or HTTPS. On a phone, use the deployed (HTTPS) link.

## How it works

| Part | What |
|---|---|
| Speech to text | Sarvam `saaras:v4`. Listen uses `codemix` mode with word timestamps; Ask uses `transcribe` with auto language; Practice uses `verbatim` in `en-IN` |
| Answers | Sarvam `sarvam-105b-conversations`, given only the app's own numbers |
| Voice | Sarvam `bulbul:v3`, falling back to the phone's voice |
| App | Next.js; the API key stays on the server (`src/app/api/*`) |
| Storage | This phone's localStorage. Totals only, never audio or transcripts |

**Language estimate**: each recognised word is timed from its word timestamp and sorted by script. The home-language script counts as home, Latin as English, and anything else as Unclear. "Mixed" is a badge, not a bucket, so no second is counted twice. With too little clear speech the app says it couldn't estimate, instead of showing a number. See `src/lib/classify.ts`.

Recording is done in 25-second clips (Sarvam's limit is 30 s). Silent clips are skipped without uploading.

## Limits (honest)

- Numbers cover only the recorded samples, not the whole day, and can be wrong.
- No speaker identification: the app does not know who spoke.
- Speech recognition may hear a mispronounced word as correct, so Practice "matched" can be generous.
- Clips go to Sarvam AI for transcription and may be kept under the account's retention setting.

## Tests

```bash
npm test         # language estimate + practice scoring
npm run typecheck
```
