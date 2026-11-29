# Ghar Ki Boli — Reviewed Build Plan
**Review date:** 29 Nov 2026  
**Build window:** about 30 hours, ending 30 Nov 2026 at 11:59 pm  
**Purpose:** A scoped, honest prototype plan based on the original [PLAN.md](./PLAN.md).

## Review verdict

The product idea has a strong human story, but the original plan combines three hard products in one deadline: ambient language measurement, multilingual voice interaction, and speech-practice assessment. The current nine-feature scope is not realistic for one person in roughly 30 hours, and some proposed numbers would imply more certainty than the prototype can provide.

The core correction is to make the prototype a **short, parent-started speech sample**. It can estimate the mix of recognized speech in that sample. It cannot measure a child’s all-day language exposure: there is no speaker or listener identification, the phone only hears the area around its microphone while recording, and transcription can miss or misclassify speech. The app should say this wherever it shows a percentage.

Keep the demo centered on one validated language pair, such as Tamil and English. Build a small, reliable sample flow and a visibly separate sample dashboard. Treat speech therapy scoring, therapist reporting, and claims about bilingual speech errors as future research. Keep passive listening out of this product scope.

## Review of the five questions

1. **Scope for 30 hours:** Cut voice setup, voice Q&A, generated stories, automatic articulation scoring, and therapist reporting from the build. Prioritize manual setup, one short recording, a post-session estimate, saved session aggregates, and a dashboard clearly marked as sample data. Add one stretch only after the demo, README, device check, and submission files are ready.
2. **Speech recognition:** Try **Sarvam Saaras v4** first for the India-focused, code-mixed demo. Its current API documents a **codemix** mode and word timestamps. The REST endpoint accepts clips up to 30 seconds. The plan’s “Saarika” fallback is stale: Sarvam marks Saarika v2.5 deprecated and recommends Saaras v4. Give the API a short spike; if the account/key or timestamp output blocks progress, use Groq Whisper and degrade the display to a dominant-language/unclear estimate. Don’t build two full providers. These are capability-based choices, not a guarantee that one model will be more accurate on this family's audio. [Sarvam STT overview](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/overview), [REST limit](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api), [word timestamps](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/how-to/word-level-timestamps), [Saarika status](https://docs.sarvam.ai/api/getting-started/models/saarika)
3. **Text to speech:** Browser speech synthesis is acceptable only as a demo convenience after checking the actual Android phone and chosen locale. Keep the answer visible and provide a replay/fallback message if that voice is absent. Do not add a second TTS provider under this deadline.
4. **Mixed-language split:** Do not divide a whole clip by script word counts or report those counts as minutes. For the Tamil-English demo, use Saaras **codemix** output plus word timestamps to estimate recognized speech time by script; put everything ambiguous in “Unclear.” This remains an approximation, not a language-identification guarantee. If using Groq, its documented word timestamps help with timing, but Whisper's clip-level language result is insufficient to confidently split every code-switched word. [Sarvam timestamp docs](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/how-to/word-level-timestamps), [Groq STT docs](https://console.groq.com/docs/speech-to-text)
5. **Pitch buyer:** Lead with the family goal: helping children maintain a home-language connection with grandparents. Treat NRI parents as the first *buyer hypothesis* to validate, not proven demand or proven ₹300–500/month pricing. Defer clinics as buyers until the product has validated, clinician-reviewed practice measures.

## Product statement and boundaries

**Updated one-line:** *A parent-started voice tool that estimates the language mix in a short family speech sample, giving families a starting point for home-language conversations.*

The UI and pitch must use **“this captured sample”** or **“recognized speech in this sample,”** not “what the child hears today,” “daily exposure,” or “how much the family spoke today.” A percentage is only for the recorded interval and is subject to transcription and classification errors.

For the prototype:

- One manually selected home language and English; validate Tamil + English first.
- Recording is explicit, visible, foreground-only, and stopped by the parent. No background or passive listening.
- No child voice identity, speaker attribution, comprehension measurement, diagnosis, or inference about language disorder versus bilingual transfer.
- Do not present an ASR-based result as a child’s articulation accuracy or clinical evidence.

## Revised scope

| Priority | Feature | Acceptance criteria |
|---|---|---|
| P0 | Manual setup | Choose the demo home language (Tamil), set an optional session goal, and continue without voice parsing. Do not require the child’s name or age. |
| P0 | Short speech sample | Parent sees a recording indicator and “recording is sent to speech recognition” notice, grants mic access, records one clip up to 25 seconds, and can stop/cancel. No background recording. |
| P0 | Transcription and estimate | Server sends the clip to Saaras v4 in **codemix** mode with word timestamps. Estimate Tamil, English, and Unclear recognized speech-time shares. Show the transcript only transiently if needed for debugging; never save it in app storage. |
| P0 | Honest result | Show clip length, approximate category shares, an “estimate” label, and a brief limitation note. If transcription fails or classification is uncertain, show “Couldn’t estimate this sample” instead of inventing a value. |
| P0 | Local session history | Persist only date, clip length, aggregate category estimates, and whether the record is sample/demo data. No audio, transcript, or child identity. |
| P0 | Weekly view | Show saved session aggregates. If seeded history is needed for a polished chart, put it in a separate “Sample data” mode/banner; never blend it into a family’s real history. Include captured-sample coverage so a few short sessions cannot look like a full week of measurement. |
| P0 | Submission | README with setup/privacy notes, public repo with no secrets, pitch deck PDF, and a demo video under three minutes. |
| Stretch, only after P0 | Spoken summary | Use browser TTS if the selected locale exists on the demo Android device; always keep the text visible. |
| Stretch | One reviewed story | Use a short, human-reviewed story in the validated home language. Avoid open-ended story generation and avoid claiming it treats a speech sound. |
| Roadmap | Voice setup and Q&A | Add only after the core capture, locale handling, output-language behavior, and voice availability are tested. |
| Roadmap | Practice/therapist view | Do not score pronunciation with Whisper. A later prototype may record parent-marked repetitions, clearly labeled as self-reported; clinical accuracy requires clinician input and a suitable phoneme-level evaluation method. |

## Measurement contract

Use labels that make the denominator clear:

- **Recorded clip:** wall-clock length of the parent-started recording.
- **Estimated recognized speech time:** sum of word timestamp spans returned by the recognizer. This can omit speech the model missed and can include recognition/timing errors.
- **Tamil / English / Unclear:** each recognized word is categorized only when the output is sufficiently clear for the Tamil-English demo. Unrecognized scripts, ambiguous text, and unsupported speech go to Unclear.
- **Share:** each category’s estimated time divided by the sum of all three categories, including Unclear. If there are no usable timestamps, do not show a percentage.
- **Mixed:** a clip-level badge shown when both Tamil and English were recognized. It is not a fourth bucket and must not cause the same seconds to be counted twice.

Do not implement the original rule “two scripts each ≥20%” or convert word share to duration. Script is a useful clue for the selected pair, not proof of a speaker’s language. Keep additional language pairs out until their script, code-mixing, and recognition behavior are individually checked.

## Updated user flow

1. **Welcome/setup:** Explain that the parent starts a short sample; choose Tamil as the demo home language. Show the privacy notice before recording.
2. **Record:** Tap Start, show a clear recording state and elapsed time, then Stop or Cancel. Enforce a 25-second cap on the client and server.
3. **Process:** Upload the WebM clip to the server route. Show progress and allow a retry on network/API failure.
4. **Result:** Show “Estimate from this 24-second sample,” a Tamil/English/Unclear bar, and a short limitation note. Do not call it a daily or child-exposure score.
5. **History:** Save aggregate session data locally and show it in a weekly view. A demo-data toggle/banner makes seeded records unmistakable.
6. **Demo close:** Show the limitation and roadmap; do not show a therapist score or assert that the child’s speech is improving.

## Architecture and API

~~~text
Mobile browser
  ├─ Manual language selection
  ├─ MediaRecorder: one standalone WebM clip, max 25 seconds
  ├─ Result chart + localStorage aggregates
  └─ POST /api/transcribe (audio only)
       └─ Server calls Sarvam Saaras v4
            model=saaras:v4
            mode=codemix
            language_code=unknown
            timestamp_granularity=word
~~~

Keep the Sarvam key on the server in **.env.local** and the deployment environment. The browser must never receive it. The **/api/transcribe** route should validate file type and size, reject clips above the cap, normalize the provider response to the app’s small response shape, and return safe errors without logging transcript or audio.

**App response shape:**

~~~ts
{
  capturedSec: number,
  categories: {
    homeLanguageSec: number,
    englishSec: number,
    unclearSec: number
  },
  hasBothLanguages: boolean
}
~~~

Do not return or persist raw transcript text in the normal UI response. If a temporary development-only transcript is needed, keep it behind a local development flag and never include it in analytics or request logs.

## Data model

~~~ts
type Profile = {
  homeLanguage: "tamil";
  sessionGoalPct?: number; // A goal for a captured sample, not a daily exposure target.
};

type Session = {
  id: string;
  date: string; // local date, YYYY-MM-DD
  capturedSec: number;
  estimatedSpeechSec: {
    homeLanguage: number;
    english: number;
    unclear: number;
  };
  isSampleData: boolean;
};
~~~

Use a separate seed dataset for screenshots/demo mode, with every record explicitly marked **isSampleData: true**. Never seed fake history into a live family profile without a visible sample-data state.

## Privacy and child-speech handling

The app may avoid retaining audio itself, but that does **not** mean the speech provider immediately deletes it. Sarvam’s documentation says content retention is configurable, with a 30-day default described in its privacy policy; workspace settings control retention. Groq documents up to 30 days of retention for inference inputs/outputs unless zero data retention is enabled. Check the account’s actual setting before using real family or child audio, disclose the external processing, and use staged/demo audio unless a parent or guardian has knowingly agreed. Keep provider, browser, and deployment logs free of raw audio/transcripts. [Sarvam FAQ](https://docs.sarvam.ai/api/platform/faq), [Sarvam privacy policy](https://www.sarvam.ai/privacy-policy), [Groq data retention](https://console.groq.com/docs/your-data)

The notice should say, in plain language: recording starts only when the parent taps Start; the short clip is sent to the named speech provider for transcription; this prototype saves only aggregate estimates locally; and estimates may be wrong. Provide Cancel and Delete history controls. Do not say “audio is deleted after each chunk” unless the provider’s configured retention actually supports that statement.

## Build order for the remaining window

Protect the deliverables and device check. Do not start a stretch feature until the P0 demo path works.

| Order | Work | Time box |
|---|---|---:|
| 1 | Verify API key, one Tamil-English sample, Saaras v4 **codemix**, word timestamp response, and retention setting. Freeze provider choice; use Groq only if blocked quickly. | 1.5 h |
| 2 | Scaffold the mobile page and server route; manual language setup; mic permission, record/stop/cancel, duration cap, loading/error states. | 5 h |
| 3 | Implement transcript normalization and Tamil/English/Unclear estimate. Test with a few staged clips; tune labels or fall back to Unclear instead of adding heuristics. | 4 h |
| 4 | Result view, local aggregate history, clear-history control, and separate sample dashboard mode. | 4 h |
| 5 | Test the full path on the actual Android demo phone: permission, WebM upload, Tamil, English, code-mixing, silence/no-speech, network failure, and missing locale voice if TTS stretch is attempted. Fix only showstopper bugs. | 3 h |
| 6 | README, **.env.example**, public-repo secret check, 8-slide deck, demo recording, final upload/submission. Keep a buffer for deployment and re-recording. | 8 h |
| — | Optional spoken summary or reviewed story only if all previous work and submission artifacts are complete. | Remaining time |

If time collapses, submit a working single-session estimate with a clear limitation and a polished, truthful demo. A broken live meter, inaccurate therapy score, or unmarked synthetic dashboard hurts trust more than a smaller prototype.

## Revised pitch and demo

**Demo video (≤3 min):**

- 0:00–0:20: Grandparent connection and the problem of maintaining a home-language routine.
- 0:20–0:35: Explain that this is a short, parent-started sample, not all-day monitoring.
- 0:35–1:25: Record a staged Tamil-English sample, stop, and show the estimate.
- 1:25–1:55: Show the weekly view and point out the sample-data label/recorded coverage.
- 1:55–2:25: Show privacy handling and the limits of ASR-based estimates.
- 2:25–3:00: Roadmap: validated more language pairs, optional reviewed stories, then clinician-informed practice research.

**Deck (8 slides):** title and one-line; family problem; what the prototype measures; demo flow; architecture; privacy and limits; validation plan and impact measures; buyer hypothesis and roadmap. Mark pricing and NRI willingness-to-pay as assumptions to test. Remove claims that a language split diagnoses bilingual influence or that the therapist view proves improvement.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| A sample is mistaken for all-day child exposure | Put “this captured sample” and clip duration beside every estimate. |
| Code-mixing or accents are misrecognized | Use one validated Tamil-English pair, **codemix**, and Unclear; report no estimate when data is insufficient. |
| Tamil and English assignment is wrong | Treat script classification as approximate; keep ambiguous words in Unclear; do not generalize to shared-script languages. |
| Child speech is attributed to the wrong person | Make no speaker/child attribution claim; future diarization does not itself identify a child without consented enrollment. |
| Provider retains audio | Disclose upload and configured retention; check settings; use staged audio absent informed guardian consent. |
| Browser TTS lacks a voice | Text remains visible; TTS is a stretch and is tested on the demo phone first. |
| LLM/API limits or outages | Keep the core flow free of LLM calls; provide a sample-data/demo mode with visible labeling. |
| Prototype makes clinical claims | Remove automated accuracy and therapist score; describe speech practice as future clinician-informed work. |
| Deadline slips | Freeze scope after provider spike; reserve time for Android QA, README, deck, and video. |

## Acceptance checklist

- [ ] A parent can manually select Tamil and complete a mic-permission flow on the target Android phone.
- [ ] A clip over 25 seconds is stopped/rejected, and cancel does not save it.
- [ ] The API key exists only server-side; the app does not persist audio or transcript.
- [ ] A clear Tamil-English clip produces a result with an Unclear bucket; silence, API failure, or missing timestamps never produces a made-up percentage.
- [ ] The result says it is an estimate from the captured clip and does not claim all-day exposure or identify the child.
- [ ] Real session aggregates and sample data are visibly separated; the parent can delete local history.
- [ ] README, **.env.example**, deck PDF, public repo, and ≤3-minute demo are ready before final submission.

