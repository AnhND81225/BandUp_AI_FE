# M2 v4 frontend handoff

02/12/2026 — implementation complete, owner review pending. Paired BE PR5 owns OpenAPI1.3.0 and canonical docs. Existing M1 remains merged, M2 not merged/deployed; do not start M3.

- Reads server-verified /api/v1/admin/me/permissions. Learner/direct denied entry shows explicit denial; no UI/localStorage/header role can authorize. Admin-only accounts do not require the LEARNER Profile API. Login restores the allowlisted Admin hash.
- Existing 18 routes and source design components retained. Production Admin shows verified grants and pending operational sections; sample metrics/role simulator source remains as a reference but is not mounted or bundled. Navigation hides Admin unless server grants access. Future usage/job/budget integrations are M5/M8, not fabricated data.
- Logout reuses one existing CSRF/IdP browser navigation helper from both Settings and Admin; expiry still aborts protected requests and unmounts account data.
- npm run lint/build/test:api/test:admin/test:legacy passed:19 tests. Production-bundle negative check excludes role simulator/sample operations. Full paired real-browser smoke passed registration/reset/change, profile persistence, drafts/account isolation, Admin grants/deep-link/denial/revocation, mobile and session invalidation. npm audit0; source Trivy Critical0/secrets0.
- No provider calls, env access, migrations or deployment. Existing Vite native-config warning remains; exact-head CI is recorded on PR5, separate from local results.
