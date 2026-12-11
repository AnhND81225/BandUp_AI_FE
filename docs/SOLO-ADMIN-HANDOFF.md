# Solo administrator follow-up — 11/12/2026

Branch `solo-admin`, based on origin/main7c1c2e2; pair with BE `solo-admin`.
No merge, deployment or live owner-account changes are included.

Follow-up 11/12/2026: paired BE25/FE34 were merged. The `writing-publish-confirmation`
follow-up removes the publication-reason textarea and reason request field. Both acknowledgements
remain required. Backend generates audit/review confirmation evidence with content version/hash;
existing actor and timestamp columns retain who/when. No live owner-stack update is performed.

Account access exposes one Admin toggle; existing granular grants remain in advanced details.
The paired backend composite expands into existing human roles without worker permissions or
access to another learner's private data. Initial provisioning stays owner-operated via the
existing hidden-credential BE setup script. Sign out/in after provisioning.

Admin → Content now separates Documents for AI (RAG upload/index) from Writing practice.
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
