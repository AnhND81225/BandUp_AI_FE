# M10d · Exam Center

The paired backend owns the deadline, section order, revision checks and finalization. See [learning flows](M12-LEARNING.md) for the four-section format.

1. In Admin → Content → Library, inspect published Listening and Reading versions. Open Mock exams to assemble a blueprint. For four sections, include two distinct published Task 2 versions for the essay and discussion. A reviewer other than any section author chooses the same track, records evidence and confirms the exact versions and shared time. A publisher confirms publication. Retire to prevent new starts.
2. In Mock Tests filter by format and confirm the order and duration. The server sets one deadline for all sections. Each choice saves immediately. Wait for confirmation before leaving. On failure reload saved answers. Returning or refreshing never resets time.
3. Lock Listening, then complete Reading. In a four-section exam continue to Writing and Speaking. Writing saves after an 800 ms pause or on Save essay. You can type during a save. The next save uses the confirmed revision. On a failed save, check the text before reloading because unsaved changes will be lost. Stop and save the recording before time runs out.
4. The server finalizes saved answers on expiry. Open history to refresh pending results or review each completed skill. The total counts correct answers in Listening and Reading. Skips remain in the denominator but do not create a measured wrong answer in Progress. Writing and Speaking show submission status only. The result is not a calibrated IELTS band.

## Local verification

Run npm run lint, npm run format:check, npm run test:api, npm run test:admin and npm run test:legacy. Build with Vite build({envDir:false}). With BANDUP_PLAYWRIGHT_MODULE and BANDUP_TEST_CHROME configured, run node tests/settings-ui.mjs separately with --exam, --all-routes, --listening, --reading, --listening-admin and --reading-admin.

For the paired check, run `python3 scripts/local-check.py --exam-e2e` alone from the sibling backend on macOS with Docker, the Daniel voice and dependencies installed in this frontend and the backend’s `scripts/browser`. The harness signs into Keycloak, plays local speech, uses a virtual microphone and stores private test audio in disposable storage. The shortened expiry case changes only one test deadline. Full-page images under `artifacts/exams/` show the same browser session at widths of 1280 and 390 pixels.

The paired check captured 15 desktop and mobile pairs. See [restored Writing](screenshots/exam-e2e-writing.png), [submitted results](screenshots/exam-e2e-results.png) and [mobile expiry](screenshots/exam-e2e-expired-mobile.png). The submitted fixture scored 2/3 Listening and 1/3 Reading. The expired fixture retained one saved answer out of six.

The standalone frontend exam fixture generates WAV audio and mocks API responses. It covers review, publication, isolation from coaching, autosave, manual essay clearing, blank draft stability, reload, resume, pending and complete results, expiry and six widths. Screenshots are written under artifacts/settings. These checks do not verify live broker delivery or licensed bank content.
