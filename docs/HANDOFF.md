# Ghar Ki Boli: handoff (end of 29 Nov 2026 session)

Start here in the next session.

## The hackathon
- **Build for Bharat** (Scaler × Wispr Flow), Round 2. Theme: **Inclusive education**.
- **Deadline: 30 Nov 2026, 11:59 pm.** You can submit only ONCE.
- Submit:
  1. Public GitHub repo with no secret keys. ✅ https://github.com/taruntiwarihp/Ghar-Ki-Boli (make sure it is **public**)
  2. YouTube demo, up to 3 min. ❌ not done
  3. Pitch deck PDF covering the problem, users, what it depends on, and the launch plan. ❌ not done
  4. Live link, optional bonus. ❌ not deployed (only a temporary tunnel)
- Round 1 answers (idea, prompt, impact) were submitted. Idea = Mother Tongue + Carryover combined.

## What the app is
Voice-first web app (Next.js 16, phone-first, Google-simple UI) for Indian families who want a child to keep the home language.

| Tab | What it does |
|---|---|
| **Boli** (default) | A smiling AI buddy chats with the child in the home language (topics: My day, Food, Animals, Family, Story). Turn-taking by silence. Live "N Tamil words!" counter. A star for 10 home-language words a day, streak, confetti, share to grandparents (WhatsApp / share sheet). |
| **Listen** | Records family talk in 12-second clips. Shows a Tamil / English / Unclear estimate from Sarvam codemix word timestamps, a spoken summary, and a tip when below the goal. |
| **Ask** | Ask by voice in any Indian language; answer is spoken back in the same language, from the app's own numbers. |
| **Practice** | Repeat check for R / S / L: hear a word, say it, see ✓ / ✗. Labelled a practice aid, not a clinical score. |
| **Week** | 7-day family language share, Boli words per day, practice accuracy. A "Sample data" switch shows clearly labelled demo data. |
| ⚙ Settings | Home language (8 Indian languages), child name, goal, practice sound, privacy notice, delete history. |

## Tech
- One **Sarvam AI** key (`SARVAM_API_KEY` in `.env.local`, git-ignored; `.env.example` is in the repo):
  - speech-to-text `saaras:v4` (`codemix` + word timestamps for Listen and Boli, `transcribe` for Ask, `verbatim` en-IN for Practice);
  - voice `bulbul:v3`, speaker `priya`, mp3;
  - chat `sarvam-105b-conversations`.
- Server routes: `src/app/api/{transcribe,ask,speak,boli}`. The key never reaches the browser.
- Pure logic with tests (`npm test`, 6 passing): `src/lib/classify.ts` (script-based word classification, time only from timestamps, "mixed" is a badge not a bucket), `practice.ts`, `streak.ts`.
- Storage: localStorage only. Totals, no audio or transcripts. `source: 'boli'` sessions are kept apart from family listening.
- Plans: `docs/PLAN.md` (original), `docs/PLAN_REVIEWED.md` (ChatGPT review). We chose a "middle scope" and later added Boli.

## Run locally
```
cd "C:\Users\Tarun\OneDrive\Desktop\Ghar Ki Boli\app"
npm run dev -- --port 3100
```
- `.claude/launch.json` in `C:\dev\evenstocks-app` has a `ghar-ki-boli` preview config (port 3100).
- Phone testing needs HTTPS. The earlier quick tunnel was `npx cloudflared tunnel --url http://localhost:3100`. Its URL changes on every run, and `next.config.mjs` allows `*.trycloudflare.com` and ngrok.
- The owner's **ngrok is busy with something live on port 8080. Don't touch it.**
- The Sarvam key also sits in `Ghar Ki Boli\New Text Document.txt`. The owner was told to delete it, since OneDrive syncs it.

## Tested (29 Nov)
- All flows were tested end to end in the browser with a fake microphone: TTS-generated speech fed into `getUserMedia`, one clip per `MediaRecorder.start`. The harness snippet can be rebuilt from this description.
- Results: a Boli chat of 6 turns with goodbye and save, 17 Tamil words, star and confetti; Listen gave Tamil 48 / English 44 / Unclear 8; Ask in Hindi was answered in Hindi; Practice gave rabbit ✓ and "wed" for red ✗.
- Latency: about 2–3 s from the end of the child's turn to Boli speaking. Speech-to-text takes about 0.4 s and chat about 0.3 s; the rest is mostly the voice request (1–3 s).
- Fixed: phone uploads labelled `audio/webm;codecs=opus` were rejected (the `;codecs` part is now stripped), and a Boli crash caused by an effect returning the Promise from `scrollIntoView`.
- **NOT yet tested with a real child's voice on a phone.**

## Next steps (in order, deadline tonight)
1. Deploy to **Vercel** (owner logs in once; set `SARVAM_API_KEY` in the Vercel project env) to get the permanent live link.
2. Test on a real Android phone over the live link: Boli, Listen, Ask, Practice.
3. Make the GitHub repo public, and add the live link and screenshots to the README.
4. **Pitch deck PDF**, 8–10 slides:
   - problem (language loss + speech carryover);
   - users and use cases (NRI parents, grandparents, therapy between sessions);
   - the product (Boli first);
   - why voice-first;
   - how it works (Sarvam);
   - privacy and limits;
   - impact and how we'd measure it;
   - buyer hypothesis (NRI parents ₹300–500/mo, unvalidated; schools; clinics later);
   - launch plan and roadmap.
5. **Demo video, 3 min or less**: problem, Boli chat with a child (star + confetti + share), Listen on mixed speech, Ask in Hindi, Week, privacy and roadmap.
6. Submit before 11:59 pm, leaving a buffer.

## Ideas not built (roadmap / if time)
- Faster Boli: stream TTS, or try `bulbul:v4-flash`.
- Bedtime story mode; grandparent call mode; a word of the day.
- Real pronunciation scoring (phoneme model trained on Indian child speech).
- Push reminders at dinner time; a PWA install.
