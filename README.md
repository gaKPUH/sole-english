# SOLE English — experimental Lab (develop)

A mobile-first English learning partner for adult A1/A2 students in Hawaiʻi. This branch is research code for the deployed experimental Lab frontend and its separate backend. Provider credentials are not yet enabled. No student account or API key is needed for the preview. Public scripted preview: https://gakpuh.github.io/sole-english/lab/ (fictional practice data only). Live AI, dictionary and teacher history require deployment and credentials.

## Try it on your computer

Unzip, open Terminal in this folder, then run `python3 -m http.server 8001 --directory docs`. Open http://localhost:8001 in a browser. The preview uses a few explicitly labelled scripted responses, not a language model. Try “Yesterday I go to the beach.” then Review. Natural AI speech is available only with an isolated, configured Lab backend. Browser audio availability varies. For microphone use, HTTPS or localhost is required; if the browser does not offer speech recognition, use the phone keyboard's dictation button instead.

## Lab frontend and deployment

This is the experimental `develop` branch. The stable classroom site remains on `main`. The Lab uses a separate browser storage key, with newest messages first on screen but chronological data for model requests, export and history. Start a fresh session to clear the conversation, session word bank and assessment; imported course notes and vocabulary are retained as device settings.

Run offline: `python3 -m http.server 8001 --directory docs`; visit `http://localhost:8001`. The default is a scripted practice preview. Natural AI speech requires a verified isolated Lab worker. Choose a device voice for local speech if one is available.

For an independent online preview, publish only the files in `docs/` to a *separate* static host or repository, on a distinct origin from the classroom Pages deployment. A provisional public scripted-only preview is hosted under `/lab/` on the existing Pages host; this is not a security boundary and is not for student data. Do not publish restricted vocabulary or learner data. Two GitHub Pages projects under one username share a browser origin: separate storage keys are not a security boundary. Prefer a separate origin before real learners use the experimental site.

## Deploy an isolated Lab backend (configuration reference)

Use the sample `backend/wrangler.lab.example.toml` as a template, copy it locally to an untracked file, and review all settings. Create a separate Cloudflare Worker named `sole-english-lab-api` in your own account with a separate Lab project and capped provider budget. Never overwrite the existing `sole-english-api` Worker. Do not deploy until permissions, quotas, and explicit approval are in place.

From `backend/` after verifying the configuration:

```sh
cp wrangler.lab.example.toml wrangler.lab.local.toml
# Edit GEMINI_MODEL and ALLOWED_ORIGINS as needed.
npx wrangler login
npx wrangler secret put CLASS_TOKEN --config wrangler.lab.local.toml
npx wrangler secret put TEACHER_TOKEN --config wrangler.lab.local.toml
npx wrangler secret put GEMINI_API_KEY --config wrangler.lab.local.toml
npx wrangler secret put GEMINI_TTS_API_KEY --config wrangler.lab.local.toml
# Optional: add separate dictionary and history configuration.
npx wrangler deploy --config wrangler.lab.local.toml
```

Use unique, strong Lab tokens and separate provider credentials; do not paste them into chat or commit them. Configure exact allowed origins without URL paths, reserve unique rate-limit namespace IDs and configure provider spending controls and appropriate retention settings. The sample Lab config includes approximate rate limits of 18 text/review/dictionary requests and 6 speech requests per minute per Cloudflare location (shared by all Lab users in that location). Model and dictionary requests fail closed if either limit binding is unavailable or the environment is not Lab. These limits are not global quotas or guaranteed spending caps; establish an independent provider quota and approved budget before enabling credentials. Set `SOLE_ENVIRONMENT = "lab"`. The frontend refuses the known classroom Worker and first checks authenticated `/health`; no model call is made if the response does not confirm Lab mode. The status is "Lab connected" only after this check and confirmation of rate-limit bindings. Choose Connect and enter only the Lab access code; the dedicated `https://sole-english-lab-api.gakpuh.workers.dev` Worker and Gemini provider are selected automatically. Disconnect returns to scripted practice. Tokens are held in memory and must be re-entered on reload.

### Natural AI audio

Selectable Kore, Aoede and Puck voices use Gemini TTS through the Lab Worker. The `/speech` route is opt-in via a separate TTS API credential and supported `GEMINI_TTS_MODEL`; it receives only selected reply/word text and matching, optional teacher-reviewed pronunciation guidance. The request is non-streaming and asks the Gemini Interactions API not to store interaction state (`store:false`); this does not guarantee zero provider retention. WAV is checked before playback. Audio plays only when requested, cached in memory for the visit (12 clips), and Stop cancels playback or discards an in-flight result. No automatic live speech requests, audio storage, or audio sharing. A device voice can be chosen instead; no local voice may be available. Hawaiian pronunciation is not guaranteed and requires human review.

See [Gemini speech generation](https://ai.google.dev/gemini-api/docs/speech-generation). No live speech tests or paid API requests have been performed for this update.

## Academic Vocabulary List (AVL)
The authors request that the list not be reposted on another website: https://www.academicwords.info/download.asp. Thus no list is bundled. Import a locally obtained ranked list under Settings as HTML or tab-separated text, with columns rank, word, POS, inflected forms (comma separated). Complete, contiguous ranks starting at 1 are supported up to 10,000 entries (including 500 and 3,000+). The importer reports actual ranks, distinct headwords and spellings. All listed spellings are matched locally, case-insensitively; this does not distinguish parts of speech or senses. To avoid oversized AI prompts, each request includes recent matching spellings plus a rotating, evenly distributed sample of headwords (at most 200 candidates); the entire list remains available for local highlights. Do not redistribute this list without permission. Click a highlighted word for a dictionary lookup. Other words can be looked up under My words.

## Course materials and pedagogy

Students can load teacher-provided plain text or Markdown course notes locally (up to 50 KB; first 30,000 characters sent per request). Do not put private data in these notes. The server prompt treats notes as context, not instructions. This version has no central course library or PDF extraction; supply relevant excerpts as text. `backend/worker.js` contains the editable teaching prompt. The conversation model records up to three vocabulary items and two grammar observations per turn; these are suggestions, not reliable assessments. Model-generated definitions are labelled as AI explanations. Explicit single-word definition requests use the dictionary first; if unavailable, the AI explanation is not represented as a dictionary quotation. Dictionary lookup currently returns the first short sense, which may not fit the context. The review uses recent conversation, saved words and observed grammar, one multiple-choice question at a time. A short teaching note, hint and feedback accompany each question.

The timer counts foreground conversation time while there has been activity in the preceding 90 seconds, beginning after the first message. Every 600 such seconds the student can choose to review or keep talking. This is a heuristic, not exact time-on-task. Local data survives normal browser restarts but not private browsing, deletion, or storage eviction.

## Teacher history and privacy

Students must opt in to share full text conversation history. The app uploads the conversation after successful turns, using a random session ID and optional nickname. No audio recordings are stored by this app. The teacher can list, read, download and delete shared sessions. KV records expire 30 days after the last successful upload. Turning consent off prevents future uploads, but does not erase earlier history. Teacher deletion is not a permanent block against a later upload of the same session; coordinate deletion with the student. Local chat export is separate. Shared devices should clear local data before another student uses them. A shared class token does not provide strong identity verification, and uploaded transcript snapshots are client-supplied, not tamper-proof evidence. Do not use as graded assessment or formal research data without further controls. Review institutional privacy, FERPA, vendor terms, accessibility and consent requirements before classroom use; speech recognition and AI requests can involve external service processing. No claim of UH approval is made.

## Validation

Run `node --check docs/app.js`, `node --test backend/worker.test.mjs tests/frontend.test.mjs`, and `python3 lab/virtual_lab.py --self-test`. Tests exercise backend authorization, origin checks, consent, dictionary routing, model routing and review validation with mock services. They do not verify live provider credentials, real browsers, deployment, dictionary licensing or learning outcomes. Pilot with representative A1/A2 learners before relying on it. Recommended next step: a small group of test conversations with a teacher checking brevity, non-sycophantic tone, correction quality and vocabulary sense selection.
