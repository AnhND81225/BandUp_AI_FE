# M10d · Exam Center

Use the paired backend m10d-exam changes and the M10d backend handoff for migration and integration gates. This branch includes the Listening player follow-up from 692d2c3.

1. In Admin → Content → Library, inspect published Listening and Reading versions. Open Mock exams to assemble a blueprint. A reviewer other than both authors chooses the same track, records evidence and confirms the exact versions and shared time. A publisher confirms publication. Retire to prevent new starts.
2. In Exam Center choose Timed practice. The server sets one deadline for both sections. Each choice saves immediately. Wait for confirmation before leaving. On failure reload saved answers. Returning or refreshing never resets time.
3. Lock Listening, then finish Reading. The server finalizes saved answers on expiry. Open history to refresh pending results or review each completed skill. The total counts correctly answered questions across both sections. Writing, Speaking and calibrated readiness remain outside this simulation.

## Local verification

Run npm run lint, npm run format:check, npm run test:api, npm run test:admin and npm run test:legacy. Build with Vite build({envDir:false}). With BANDUP_PLAYWRIGHT_MODULE and BANDUP_TEST_CHROME configured, run node tests/settings-ui.mjs separately with --exam, --all-routes, --listening, --reading, --listening-admin and --reading-admin.

The exam fixture generates WAV audio and mocks API responses. It covers review, publication, isolation from coaching, autosave, reload, resume, pending and complete results, expiry and six widths. Screenshots are written under artifacts/settings. These checks do not verify live broker delivery or licensed bank content.
