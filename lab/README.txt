SOLE English Virtual Learner Testing Lab — v0.1
Designed for the deployed SOLE English v0.2 backend. No changes to app files.

1. Extract this ZIP in Downloads. Open a new Terminal window.
2. cd ~/Downloads/sole-test-lab
3. python3 virtual_lab.py --self-test
4. python3 virtual_lab.py
   Paste the CLASS_TOKEN (not the Gemini API key or teacher token). Input is hidden.
   Type RUN when prompted. The default smoke run uses 2 scenarios, 5 turns each,
   plus 4 review/quiz calls and any dictionary probes. Calls are sequential.
5. To run all ten scenarios, use:
   python3 virtual_lab.py --full
   This attempts 150 learner turns, 20 review/quiz calls and additional dictionary
   probes. Provider quotas or errors may interrupt it; partial results are saved.
6. To include your target vocabulary list, use --avl followed by its file path.
   Example: python3 virtual_lab.py --full --avl ~/Downloads/avl.html
   A saved AVL webpage or ranked tab/pipe-delimited file with 500 ranks is accepted.
   A one-word-per-line custom list is also accepted but is not called verified AVL.
   Use the exact list imported into the app for comparable results. Without a list,
   target measures are unavailable and the tutor receives an empty target list.
7. For one scenario: python3 virtual_lab.py --case 6 --avl ~/Downloads/avl.html
8. Results appear in lab-results/<timestamp>/; zip that timestamped folder and
   upload it to ChatGPT for analysis. Keep the API token private.

The harness sends only fictional learner statements to the existing Cloudflare
backend and Gemini. It never calls /history or teacher endpoints. Provider-side
processing still applies. No credentials are written to output files. It uses
only Python 3 standard library. There is no automatic retry; stops on auth,
quota or chat provider failure. A missing dictionary key is recorded and the
chat fallback is tested. Ctrl-C writes completed measurements before exiting.

This is a scripted regression baseline, not an adaptive virtual student engine.
The turns are fixed to enable comparison across releases; later student turns
may not naturally follow the model's replies. Group utterances are fictional
summaries of peer discussion, not observations of real students. The quiz is
inspected, not answered automatically; answer keys are preserved for review.
Direct HTTP calls do not test browser layout, timer, storage, audio, or badges.
The token matching metrics are spelling-based, not sense/lemma disambiguation.
Question classification is approximate; manual transcript coding is required.

Local checks: syntax and built-in self-test. No authenticated live run performed
by the author. This lab does not change or deploy your app.
