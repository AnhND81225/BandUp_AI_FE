# M4 — server practice and lazy routes

Owner-approved scope: M4 only, on `m4-practice` from merged M3 main `d91d772`. Stop for owner review before merge/deploy/M5. Paired backend owns contracts, policy, persistence and event publication; see its `docs/engineering/M4-HANDOFF.md`.

All 18 routes retain their design and authentication boundaries. Native React.lazy/dynamic import defers page modules; Suspense shows loading and RouteBoundary provides explicit reload/return after chunk failure. Admin entry remains independent of learner Profile provisioning. No new dependency.

Writing Studio now starts/restores owned server attempts for exact published Content versions. Debounced autosave (2.5 seconds) acknowledges server receipt, expectedRevision detects conflicts, and explicit comparison preserves local text. Submitted text is read-only/pending assessment; a separate unsynced device buffer remains accessible if another device already submitted. Stable command keys protect creation/submit retries; unknown submit outcome requires checking saved status. Local backup is scoped by verified subject, content version and attempt, contains no token, and never claims a successful server save. Linked reattempt is explicit. No M5 assessment/provider calls or exam policy are implemented.

Validation: `npm run lint`, `npm run build`, `npm run test:api`, `npm run test:admin`, `npm run test:legacy`: 24 tests passed. Paired real Keycloak/Compose/Chrome acceptance verifies two-device restore/conflict/submit, retained unsynced buffer, account isolation, lazy chunk requests and chunk-failure recovery. npm audit: zero vulnerabilities; source scan: zero Critical vulnerabilities/secrets. Exact remote CI remains a distinct PR gate.

M3 entry build: 435.90 kB, gzip 113.39 kB (rounded build log). M4 final entry: 248051 bytes, gzip 78396 bytes (native zlib), approximately 43% smaller raw and 31% smaller gzip. Total page transfer includes requested shared and route chunks. No load-time/p95 or server throughput claim.

No secret-bearing env files, provider keys, existing migrations or user Docker volumes were changed. Existing M3 corpus requires human review before publication. Backout paired compatible app images/routes while retaining server drafts/submissions/outbox; do not erase Practice data or rewrite migrations.
