# Unified AI Coach

16 December 2026

AI Studio uses the app shell conversation. Its right-hand drawer overlays the desktop workspace. The drawer and full-screen dialog share one draft, history and loading state. Escape returns to the previous view. Page tips identify their screen. Coaching remains scoped to the saved guided attempt. The text-only Speaking session retains its separate practice endpoints.

The client restores the latest pending job with bounded status reads. Refresh reads saved state. Neither action posts another question. Existing authentication, idempotency and diagnostic restrictions remain in place.

## M15 · 18 December 2026

The sidebar and expanded view share source excerpts, attribution, HTTPS links and status notices. If the service withholds an answer, the client discards the text and citations and offers a refresh. Older responses without source metadata remain readable. Independent reference lookup lists up to five matches and checks the selected document, track and version before showing its first excerpt. It makes no generation request.

## Verification

Build with Vite and `envDir: false`. With the existing browser harness configured, run `node tests/settings-ui.mjs --coach`. The isolated Chrome fixture covers missing context, switching views with a draft, a pending reply across reload, a single message POST, manual refresh, review status and the 320px layout. It uses synthetic responses and makes no live provider call.
