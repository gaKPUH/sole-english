# SOLE English — version 0.1 (pilot)

A mobile-first English learning partner for adult A1/A2 students in Hawaiʻi. This is source code and a local preview, not a deployed service. No student account or API key is needed for the preview. Live AI, dictionary and teacher history require deployment and credentials.

## Try it on your computer

Unzip, open Terminal in this folder, then run `python3 -m http.server 8000 --directory docs`. Open http://localhost:8000 in a browser. The preview uses a few explicitly labelled scripted responses, not a language model. Try “Yesterday I go to the beach.” then Review. Browser audio availability varies. For microphone use, HTTPS or localhost is required; if the browser does not offer speech recognition, use the phone keyboard's dictation button instead.

## Deploy the frontend (GitHub Pages)

Create a **new** GitHub repository named `sole-english` (do not overwrite another project). Upload the folder contents, including `docs` and `backend`, but never upload secrets or private course materials. In Settings → Pages choose Deploy from a branch → main → /docs. The student page is `https://YOUR-GITHUB-USERNAME.github.io/sole-english/`, and the teacher page is `/sole-english/teacher.html` at the same origin. The teacher page itself is public HTML; all history requests are protected by the backend teacher token.

## Deploy the secure backend (Cloudflare Workers)

Install Node.js and run these commands from `backend/`:

```sh
npx wrangler login
npx wrangler kv namespace create HISTORY
```

Edit `wrangler.toml`: uncomment the KV binding, insert the returned ID, set `ALLOWED_ORIGINS` to the exact GitHub Pages origin (no path), and choose model IDs currently available in your own provider accounts. Set at least one model and corresponding secret. For example, use `npx wrangler secret put OPENAI_API_KEY` and paste the secret at the prompt. The other provider secrets are `GEMINI_API_KEY` and `ANTHROPIC_API_KEY`. OpenAI and Gemini use chat-completions-compatible requests; Anthropic uses Messages. Some models do not support the selected JSON mode or token parameters; choose compatible models. API access and billing are separate from ordinary chat subscriptions.

```sh
npx wrangler secret put CLASS_TOKEN
npx wrangler secret put TEACHER_TOKEN
npx wrangler secret put DICTIONARY_KEY
npx wrangler deploy
```

Generate distinct, strong random tokens (e.g. `openssl rand -hex 24`). Share only the class token with students. Obtain a learner dictionary key from https://dictionaryapi.com/products/api-learners-dictionary and review its terms for your deployment. Keep all secrets on the Worker, not in GitHub. Enter the Worker HTTPS URL and class token in student Settings, select a provider, and save. The class token is held only in browser memory and must be reentered after refresh. The teacher enters the separate teacher token on teacher.html. Configure provider spending limits, Cloudflare rate limiting, and origin allowlists before distributing the site. A shared class code is suitable for a small supervised pilot, not a public production service.

## AVL 1–500

The authors request that the list not be reposted on another website: https://www.academicwords.info/download.asp. Thus no list is bundled. On each device, visit https://www.eapfoundation.com/vocab/academic/other/avl/ (AVL 1–500), save the page as HTML, then import it under Settings. The importer checks for all 500 numbered rows and stores headwords and listed inflections locally. The matching is case-insensitive by spelling; it does not distinguish parts of speech or senses. If HTML import fails, create a local tab-separated file with columns rank, word, POS, inflected forms (comma separated), preserving all 500 ranks. Do not distribute this file on a website without permission. Highlights appear in both sides of chat. Click a highlighted word for a dictionary lookup. Other words can be looked up under My words.

## Course materials and pedagogy

Students can load teacher-provided plain text or Markdown course notes locally (up to 50 KB; first 30,000 characters sent per request). Do not put private data in these notes. The server prompt treats notes as context, not instructions. This version has no central course library or PDF extraction; supply relevant excerpts as text. `backend/worker.js` contains the editable teaching prompt. The conversation model records up to three vocabulary items and two grammar observations per turn; these are suggestions, not reliable assessments. Model-generated definitions are labelled as AI explanations. Explicit single-word definition requests use the dictionary first; if unavailable, the AI explanation is not represented as a dictionary quotation. Dictionary lookup currently returns the first short sense, which may not fit the context. The review uses recent conversation, saved words and observed grammar, one multiple-choice question at a time. A short teaching note, hint and feedback accompany each question.

The timer counts foreground conversation time while there has been activity in the preceding 90 seconds, beginning after the first message. Every 600 such seconds the student can choose to review or keep talking. This is a heuristic, not exact time-on-task. Local data survives normal browser restarts but not private browsing, deletion, or storage eviction.

## Teacher history and privacy

Students must opt in to share full text conversation history. The app uploads the conversation after successful turns, using a random session ID and optional nickname. No audio recordings are stored by this app. The teacher can list, read, download and delete shared sessions. KV records expire 30 days after the last successful upload. Turning consent off prevents future uploads, but does not erase earlier history. Teacher deletion is not a permanent block against a later upload of the same session; coordinate deletion with the student. Local chat export is separate. Shared devices should clear local data before another student uses them. A shared class token does not provide strong identity verification, and uploaded transcript snapshots are client-supplied, not tamper-proof evidence. Do not use as graded assessment or formal research data without further controls. Review institutional privacy, FERPA, vendor terms, accessibility and consent requirements before classroom use; speech recognition and AI requests can involve external service processing. No claim of UH approval is made.

## Validation

Run `node --check docs/app.js` and `node --test backend/worker.test.mjs`. Tests exercise backend authorization, origin checks, consent, dictionary routing, model routing and review validation with mock services. They do not verify live provider credentials, real browsers, deployment, dictionary licensing or learning outcomes. Pilot with representative A1/A2 learners before relying on it. Recommended next step: a small group of test conversations with a teacher checking brevity, non-sycophantic tone, correction quality and vocabulary sense selection.
