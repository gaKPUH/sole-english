# SOLE Lab research backlog and changelog

Baseline: 2dd6401 (v0.2). Work on develop only; no production deployment or live API usage without explicit approval and isolated credentials.

## 2026-12-11 — Offline infrastructure and question coding
- CI at e452afb: verified four backend mock tests passed, frontend syntax check passed, Python self-test passed. [Run](https://github.com/gaKPUH/sole-english/actions/runs/48906370930).
- b5c5b4d: question coding handles colon-prefaced collaborative prompts, discourse markers and some formatting; summary includes unclassified questions in denominator and reports closed/unclassified counts. Synthetic self-test cases added. New CI result pending verification.
- Heuristic counts punctuation-marked questions, not semantic openness; quoted questions, alternatives, rhetorical questions and unpunctuated prompts require manual coding. Do not infer acquisition from scripted probes.

## Next work (priority order)
1. Verify CI for b5c5b4d and later commits; fix failures before further changes.
2. Add request budget, explicit isolated endpoint, checkpoint/resume and safe diagnostics; test offline. No live requests until authorized.
3. Refine tutor prompt: natural encouragement, selective feedback, clarify intended meaning, useful input, varied peer tasks and meaningful questions. Add mock prompt tests.
4. Inspect review/quiz UI for answer leakage; separate assessment from teaching, test transfer and answer positions.
5. Browser regression tests, session isolation, navigation and accessibility.
6. Vocabulary tracking and dictionary integration; keep restricted lists private.
7. Audio controls and pronunciation evaluation; human validation needed.
8. Compare repeated scripted scenarios in isolated lab after approval; adaptive learners and supervised human pilot later.

## Constraints
Public repository: no credentials, actual learner data, restricted vocabulary lists or raw transcripts. No production deployment, paid services or major policy changes without approval. Offline tests establish software behavior only, not live model quality or learning outcomes.
