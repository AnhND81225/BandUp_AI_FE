# Solo administrator follow-up — 11/12/2026

Branch `solo-admin`, based on origin/main7c1c2e2; pair with BE `solo-admin`.
No merge, deployment or live owner-account changes are included.

Follow-up 11/12/2026: paired BE25/FE34 were merged. The `writing-publish-confirmation`
follow-up removes the publication-reason textarea and reason request field. Both acknowledgements
remain required. Backend generates audit/review confirmation evidence with content version/hash;
existing actor and timestamp columns retain who/when. No live owner-stack update is performed.

Multi-selection follow-up — 14/12/2026: `writing-bulk-publish` from merged FE35/main ef8eaf0.
Select saved drafts individually or Select all drafts (first 20 when more are available), then
Review selected. Full saved prompts are loaded before both acknowledgements for that displayed
set. Changing the selection or opening a new preview resets confirmations. Published/retired
items cannot be selected. Existing single-item preview/publication remains available.

Confirm and publish N practices sends the existing endpoint sequentially, preserving each
version's authorization/optimistic version/idempotency and server-generated audit. Stop on the
first unconfirmed response, list Published / Not confirmed / Not attempted per item, refresh
saved rows and require a new preview before another attempt. A lost response is not called a
failed publication; read back saved state, exclude committed publications and select remaining
drafts. This is not an all-or-nothing transaction and has no automatic write retry.

Validation for this follow-up: format/TypeScript, 47 API + 7 Admin + 4 legacy tests, envDir:false
build, Chrome solo-practice fixtures at 390/768/1440 and Admin-style fixtures at 320/390/768/1440.
The practice fixture covers single and selected publication, both acknowledgements, deselection,
selection changes, 20-item limit, stale saved-state rejection, partial completion and an HTTP503
returned after a real fixture commit (no replay). No backend runtime/schema/contract or live
owner data changed; no env files/provider calls/launcher execution. Stop at paired PR handoff.

Account access exposes one Admin toggle; existing granular grants remain in advanced details.
The paired backend composite expands into existing human roles without worker permissions or
access to another learner's private data. Initial provisioning stays owner-operated via the
existing hidden-credential BE setup script. Sign out/in after provisioning.

Admin → Content separates AI documents (RAG upload/index) from Writing imports (owner practice).
Download the ten-prompt starter JSON (8 Task 2, 2 text-only Task 1), select and preview it,
explicitly import drafts, then open each saved prompt and personally confirm content and
permitted display. No second account is needed. The server records OWNER_APPROVAL,
which does not count as independent review/calibration or eligibility for diagnostic banks.
Published tasks appear as Owner-confirmed practice in Learning Hub. Retirement uses the existing
Retire revision action in Advanced content workflows. No live starter tasks were auto-approved.

Checks: repository formatting, TypeScript, 47 API + 7 Admin + 4 legacy tests and envDir:false build;
Chrome synthetic fixture suites for identity, RAG upload, Admin layout and solo practice.
New `tests/solo-practice-ui.mjs` covers 390/768/1440, full prompt previews, explicit import,
acknowledgements without a typed reason, CSRF/version handling, saved publication, retained retirement action,
unknown-outcome recovery and legacy publisher denial. No owner stack, env file or paid provider.
Backend evidence: docs/engineering/SOLO-ADMIN-HANDOFF.md and verification-solo-admin.json in BE.
