# Ghar Ki Boli 🗣️ — keep the home language alive

**A voice-first app that gets children talking in their family's language — Tamil, Hindi, Marathi, Bengali, Gujarati, Kannada, Telugu or Malayalam — through a friendly AI buddy called Boli.**

Built for **Build for Bharat** (Scaler × Wispr Flow), Round 2 — theme *Inclusive education*.

| | |
|---|---|
| 🌐 **Live app** | **https://ghar-ki-boli.vercel.app** (open on your phone in Chrome) |
| 🎬 **3-min demo** | https://youtu.be/5zim_OLbsGc |
| 📑 **Pitch deck** | [docs/Ghar-Ki-Boli-Pitch-Deck.pdf](docs/Ghar-Ki-Boli-Pitch-Deck.pdf) |
| 🚀 **Deploy your own** | [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Ftaruntiwarihp%2FGhar-Ki-Boli&env=SARVAM_API_KEY&envDescription=Your%20Sarvam%20AI%20API%20key&envLink=https%3A%2F%2Fdashboard.sarvam.ai&project-name=ghar-ki-boli&repository-name=ghar-ki-boli) — asks for one key, done in ~1 minute |

---

## The problem

Children of Indian families — in Bengaluru, Pune, Dubai or New Jersey — often start replying in English once school begins. Parents notice too late, grandparents can no longer talk to their grandchildren, and "speak Tamil at home" is advice nobody can measure. Language apps teach *adults* with text and quizzes; a 6-year-old needs someone to **talk** with.

## What it does

| Tab | What happens |
|---|---|
| 😊 **Boli** (start here) | A smiling buddy chats with the child **in the home language** about *My day, Food, Animals, Family* or a *Story* they make up together. It waits for the child to finish, answers in under 16 words, gently re-says English answers in the home language, and **corrects mistakes the way parents and speech therapists do** — by saying the sentence back correctly (*"मैं खाना खाया"* → *"अच्छा, तुमने खाना खाया!"*), never by saying "wrong". Every home-language word the child says **lights up** and counts toward a daily ★, a streak and **sticker badges**. At goodbye Boli teaches **one new word** for tomorrow, and one tap shares *"Aarav said पानी, खाना, मम्मी… today!"* with Dadi on WhatsApp. |
| 🎙️ **Listen** | Tap during dinner. Shows how much of the family's talk was home language vs English vs unclear, speaks a summary, and gives a tip when below the family's goal. |
| 💬 **Ask** | Grandparents ask by voice in **any Indian language** — *"इस हफ़्ते हिंदी कितनी बोली?"* — and hear the answer back in the same language, from the app's own numbers. |
| 🔊 **Practice** | Repeat-after-me for the R / S / L sounds, a practice aid between speech-therapy sessions (not a clinical score). |
| 📊 **Week** | 7-day home-language share, Boli words per day, practice accuracy. A **Sample data** switch shows a full demo week. |
| ⚙️ **Settings** | Home language, child's name, goal, practice sound, privacy note, delete history. |

## Run it with one command (Docker)

```bash
git clone https://github.com/taruntiwarihp/Ghar-Ki-Boli.git && cd Ghar-Ki-Boli
docker compose up --build        # open http://localhost:3000
```

The app starts **without any secret key**: every screen opens and Week's *Sample data* works. For the voice features, copy `.env.example` to `.env.local`, paste a free [Sarvam AI key](https://dashboard.sarvam.ai) after `SARVAM_API_KEY=`, and run the command again.

## Run it locally without Docker (about 2 minutes)

**You need:** [Node.js 22 or newer](https://nodejs.org) and a free [Sarvam AI API key](https://dashboard.sarvam.ai). That's all.

```bash
git clone https://github.com/taruntiwarihp/Ghar-Ki-Boli.git
cd Ghar-Ki-Boli
npm install
cp .env.example .env.local      # Windows: copy .env.example .env.local
# open .env.local and paste your key after SARVAM_API_KEY=
npm run doctor                  # checks Node, packages and your key, and says what to fix
npm run dev                     # open http://localhost:3000
```

The microphone works on `localhost` or HTTPS. To try it **on a phone**, deploy with the button above (free), or tunnel your laptop: `npx cloudflared tunnel --url http://localhost:3000`.

### Do I need to download any AI models?

**No.** Nothing is downloaded and nothing runs on your GPU. All three models are hosted by [Sarvam AI](https://www.sarvam.ai) — an Indian AI lab whose models are trained for Indian languages and code-mixed speech — and are reached with the one key above:

| Job | Sarvam model | Used for |
|---|---|---|
| Speech → text | `saaras:v4` | `codemix` mode with word timings (Boli, Listen) · `transcribe` with auto language (Ask) · `verbatim` (Practice) |
| Text → speech | `bulbul:v3`, voice `priya` | Boli's voice and every spoken answer (falls back to the phone's own voice) |
| Chat | `sarvam-105b-conversations` | Boli's replies and Ask's answers |

## How it works

```mermaid
flowchart LR
  Child([Child speaks]) --> Mic[Phone mic<br/>turn ends on silence]
  Mic --> T[/api/transcribe/]
  T -->|saaras:v4 codemix<br/>+ word timings| W[Words sorted by script<br/>home / English / unclear]
  W --> Stars[Lit-up words · ★ · streak · badges<br/>saved as totals on the phone]
  W --> B[/api/boli/]
  B -->|sarvam-105b| R[Boli's short reply<br/>in the home language]
  R --> S[/api/speak/]
  S -->|bulbul:v3| Voice([Boli talks back])
```

**Counting the home language.** Each recognised word is classified by its script: a word in the home language's script (Tamil, Devanagari, …) is *home*, Latin letters are *English*, anything else is *unclear*. Seconds come only from word timestamps, so nothing is counted twice; "mixed" is a badge, not a bucket. With too little clear speech the app says it couldn't estimate rather than showing a made-up number. See [`src/lib/classify.ts`](src/lib/classify.ts).

## Where's what

```
src/
  app/
    page.tsx            tabs + app shell
    api/                server routes — the only place the API key is used
      boli/             Boli's next line (chat model + child-safety prompt)
      transcribe/       speech → text, returns language buckets (Listen never returns a transcript)
      ask/              answers a question from the app's own numbers
      speak/            text → speech (mp3)
  components/           one file per screen: Boli, Listen, Ask, Practice, Week, Setup
  lib/
    classify.ts         home / English / unclear word sorting   (tested)
    streak.ts           daily stars and streaks                  (tested)
    badges.ts           sticker badges                           (tested)
    practice.ts         repeat-check scoring                     (tested)
    rateLimit.ts        per-IP limit so a public link can't drain the key (tested)
    recorder.ts         mic, loudness meter, turn-taking by silence
    sarvam.ts           the three Sarvam API calls
    store.ts            everything saved on the phone (localStorage)
scripts/doctor.mjs      npm run doctor
docs/                   original plan, reviewed plan, build handoff
```

## Privacy and safety

- **No account, no server database.** Everything is saved in the phone's own storage as **totals only** — never audio, never transcripts. Settings → *Delete history* wipes it.
- Audio clips go to Sarvam AI for transcription and are not stored by this app (Sarvam's own retention setting applies).
- The API key stays on the server; the browser never sees it. Each IP is rate-limited.
- Boli never asks for names of schools, addresses, phone numbers or photos, avoids scary topics, and tells a child who sounds hurt or scared to talk to a grown-up right away.

## Honest limits

- Numbers cover only recorded samples, not the whole day. There is no speaker identification.
- Script-based counting can't tell an English loan word written in the home script from a home word.
- Speech recognition may hear a mispronounced word as correct, so Practice "matched" can be generous.
- Not yet tested with many real children; Boli's reply takes ~2–3 s (mostly the voice).

## Roadmap

Streaming voice for faster replies · bedtime-story mode · grandparent call mode (Dadi joins the chat) · dinner-time reminders and PWA install · school and speech-clinic dashboards · a pronunciation model trained on Indian children's speech.

## Tests

```bash
npm test            # language counting, stars, badges, practice scoring, rate limit
npm run typecheck
npm run build
```

## License

[MIT](LICENSE)
