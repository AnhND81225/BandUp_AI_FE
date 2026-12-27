# Unified AI Coach

16 December 2026

AI Studio uses the app shell conversation. Its right-hand drawer overlays the desktop workspace. The drawer and full-screen dialog share one draft, history and loading state. Escape returns to the previous view. Page tips identify their screen. Coaching remains scoped to the saved guided attempt. The text-only Speaking session retains its separate practice endpoints.

The client restores the latest pending job with bounded status reads. Refresh reads saved state. Neither action posts another question. Existing authentication, idempotency and diagnostic restrictions remain in place.

## M15 · 18 December 2026

The sidebar and expanded view share source excerpts, attribution, HTTPS links and status notices. If the service withholds an answer, the client discards the text and citations and offers a refresh. Older responses without source metadata remain readable. Independent reference lookup lists up to five matches and checks the selected document, track and version before showing its first excerpt. It makes no generation request.

## Verification

From the paired backend, run `python3 scripts/local-check.py --coach-e2e` with Docker and the existing browser dependencies. It signs in two disposable learners, opens Coach before a draft exists, saves a guided Writing draft, sends one question and compares the displayed quote with the job and saved thread. A peer cannot read the conversation. After the disposable publisher revokes the evidence, refresh must keep the question and remove the answer and citation. Desktop and mobile screenshots go to `artifacts/coach/`.

On a failed conversation read, the panel retains user messages and the unsent draft and hides assistant replies. Refresh again to load the latest verified history. The browser fixture injects HTTP 503 and checks recovery without a second send.

Build with Vite and `envDir: false`. With the existing browser harness configured, run `node tests/settings-ui.mjs --coach`. The isolated Chrome fixture covers missing context, switching views with a draft, a pending reply across reload, a single message POST, manual refresh, review status and the 320px layout. It uses synthetic responses and makes no live provider call.
