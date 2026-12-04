# M2 Auth/Profile integration — 01/12/2026

M1 FE PR #4 was merged with owner approval (`26c0b5f`). Current M2 is on `m2-auth-profile`, locally verified and awaiting CI/owner review; do not merge or start M3 without owner approval. Backend contract: Profile/BFF OpenAPI 1.2.0 in the separate BE repository.

- Hosted Keycloak sign-in/registration/reset and fixed password-change link; server-side session with PKCE and browser CSRF. Browser code receives no bearer/refresh token.
- Setup skip is persisted as incomplete, survives reload and leaves a visible continuation prompt. Completion waits for server success. Learning/diagnostic screens remain previews with no invented baseline.
- Exam countdown uses the saved timezone; passed dates are retained and identified in Settings. Self-reported score remains distinct from an assessment estimate.
- Optional legacy `bandup_profile` import requires an unchecked-by-default ownership/consent checkbox. Only editable preferences/self-report fields are sent; original browser data is retained. Schema/version/consent, revision and idempotent atomic ledger are enforced by BE.
- Logout/401 abort protected API and preview AI requests and unmount account state. Local preview drafts use the verified subject in their storage key; legacy unscoped drafts are retained without silent import. Durable server practice drafts remain M4.

Normal UI/routes/design and explicitly labeled Admin demo remain; role preview cannot grant backend access. Actual admin workflows are later milestones. No env rules/files or provider keys are changed, and legacy paid routes remain 410. Real staging SMTP/TLS is not certified by local acceptance.

Verification: lint/build PASS; API/profile/server 9, Admin 7 and legacy safety 1 tests PASS; npm audit zero vulnerabilities. Paired BE `python3 scripts/local-check.py --frontend` passed actual Chrome signup/email verification/password/reset/logout, expiry refresh, Gateway restart, account-switch essay isolation and disabled-account UI clearing. Source scan found zero Critical vulnerabilities/secrets. Remote exact-head CI is attached to paired PRs. This milestone is not merged or deployed.

v4 completion (02/12/2026): see M2-V4-HANDOFF.md for verified Admin access, production-preview exclusion and19-test evidence. Previous results remain historical. M2 merge/deploy and M3 require owner approval.
