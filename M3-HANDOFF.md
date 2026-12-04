# M3 frontend handoff

04/12/2026. New m3-content branch was created from main9c668f6 after M2 merge. Paired backend owns Content OpenAPI1.0.0 and BFF permissions1.4.0. Stop before M3 merge/deploy/M4 for owner review.

Learning Hub renders server catalog with track/type filters and cursor continuation. Studio revalidates item+version and shows the published prompt, revision/provenance and device-local draft; separate subject/version storage prevents cross-account or cross-task display. Unsupported reference remains unavailable instead of using the previous hardcoded prompt. Existing18 route names and layout conventions retained. Old sample Studio component remains unmounted; AI feedback, durable submission and assessed scores are honestly unavailable until owning milestones.

Admin Content uses explicit server effective content grants, source provenance/license/terms, independent assigned review, draft create/submit, version detail, approve/reject, explicit publish/retire and Markdown export. Mutations require evidence/reason, idempotency key and optimistic version; failures retain forms and do not retry blindly. Server checks are authoritative. No simulated authorization.

Verification: TypeScript lint/build;21 tests (12 API/profile/catalog +7 fixture Admin utilities +2 safety/bundle checks). Paired real Keycloak/browser acceptance covers catalog selection→actual editor, version reference, owner draft isolation and mobile Admin author workflow; exact result in paired backend evidence/PR. Existing Vite native-config warning retained, no suppressed checks. Source scans Critical0/secrets0 and npm audit0.

Human corpus gate: candidate20 fixtures remain UNKNOWN/DRAFT until real independent reviewer rights/content evidence. Synthetic test publication is in disposable acceptance database only. No real-user data, provider call, env-secret access or deployment.
