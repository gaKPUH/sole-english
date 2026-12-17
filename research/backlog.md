# SOLE Lab research backlog and changelog

Baseline: 2dd6401 (v0.2). Work on develop only; no production deployment or live API usage without explicit approval and isolated credentials.

## 2026-12-11 — Offline infrastructure and question coding
- CI at e452afb: verified four backend mock tests passed, frontend syntax check passed, Python self-test passed. [Run](https://github.com/gaKPUH/sole-english/actions/runs/48906370930).
- b5c5b4d: question coding handles colon-prefaced collaborative prompts, discourse markers and some formatting; summary includes unclassified questions in denominator and reports closed/unclassified counts. Synthetic self-test cases added. Verified: [CI run 48913761523](https://github.com/gaKPUH/sole-english/actions/runs/48913761523), four backend tests, syntax and Python self-test passed.
- Heuristic counts punctuation-marked questions, not semantic openness; quoted questions, alternatives, rhetorical questions and unpunctuated prompts require manual coding. Do not infer acquisition from scripted probes.

## 2026-12-11 — Lab request safety
- 3d5c966: require explicit isolated HTTPS endpoint, reject known classroom host, disable redirects, cap HTTP attempts (default 20), report stop reason and suppress raw HTTP error bodies. Offline assertions added; verified in CI run 48920041269 (four backend tests passed, frontend syntax step passed, Python self-test passed; job logs inspected). Endpoint validation cannot establish ownership or isolation of arbitrary hosts; operator must verify lab deployment. No live requests made. Checkpoint/resume and noninteractive secret injection remain pending.

## 2026-12-11 — Request reporting consistency
- 6099d87: removed redundant request counter; summaries now use the authoritative reserved count, including reservations interrupted before dispatch. This is conservative accounting, not a count of confirmed HTTP transmissions. Verified existing offline suite in CI runs [48952790951](https://github.com/gaKPUH/sole-english/actions/runs/48952790951) and [48952796952](https://github.com/gaKPUH/sole-english/actions/runs/48952796952): job logs inspected, four backend mock tests passed per run, frontend syntax and Python self-test passed. No dedicated interrupted-reservation integration test verified; no live requests. Persistent accounting and atomic checkpoints remain pending.

## Next work (priority order)
1. Verify CI for each new commit; add a dedicated interrupted-reservation regression test. Existing suite verified through 4d0ffde. Track nonblocking Node 20 action deprecation warning.
2. Complete checkpoint/resume, noninteractive secret injection and safe diagnostics; test offline. Update lab README for explicit endpoint and request budget. No live requests until authorized.
3. Refine tutor prompt: natural encouragement, selective feedback, clarify intended meaning, useful input, varied peer tasks and meaningful questions. Add mock prompt tests.
4. Inspect review/quiz UI for answer leakage; separate assessment from teaching, test transfer and answer positions.
5. Browser regression tests, session isolation, navigation and accessibility.
6. Vocabulary tracking and dictionary integration; keep restricted lists private.
7. Audio controls and pronunciation evaluation; human validation needed.
8. Compare repeated scripted scenarios in isolated lab after approval; adaptive learners and supervised human pilot later.

## Constraints
Public repository: no credentials, actual learner data, restricted vocabulary lists or raw transcripts. No production deployment, paid services or major policy changes without approval. Offline tests establish software behavior only, not live model quality or learning outcomes.


## 2026-12-16 — Experimental interface, tutor and natural speech
- Fixed header/navigation/composer, independently scrolling conversation, newest-first display with chronological storage and API context; distinct Lab storage key.
- Explicit continue/new session with reset of session-specific word bank, grammar, review, consent and nickname; retains locally imported vocabulary/course notes. Added optional additional word list.
- Refined tutor prompt for authentic, meaning-first input, selective correction, clarification, varied peer tasks and vocabulary recycling. Separate transfer-focused quiz prompt, rejects duplicate/review-copy items and shuffles options; local optional names for the unverified practice badge only.
- Added selectable Gemini natural AI voices with authenticated isolated Lab health check and opt-in speech route, bounded input, teacher-reviewed pronunciation cues, WAV response validation, in-memory audio cache, manual playback and stop; device voice option. No automatic API calls.
- Frontend mock tests cover display/data order, new-session isolation, refusal of classroom backend, and scripted mode. Backend tests cover auth, disabled speech, mocked TTS/wav and quiz validation. No actual voice or live model quality claims. No live calls; production main unchanged.
- To deploy: create separate Lab frontend host and Worker with dedicated credentials, rates and budgets. Actual voices, Hawaiian pronunciation, accessibility, real browser regressions, transfer validity and autonomous virtual-lab checkpoint/resume remain pending.

## 2026-12-17 — Assessment phrase leakage guard
- Reject literal multiword correct options in question stems and (for review) pre-answer teaching notes or hints, ignoring case and punctuation. Post-answer explanations remain allowed; quiz metadata is still stripped. Added mocked route regression. Single-word and semantic leakage, near-duplicate items and client-side answer visibility remain outside this narrow check. No live calls or deployment.
