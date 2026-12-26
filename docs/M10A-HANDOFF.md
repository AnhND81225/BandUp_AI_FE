# M10a recorded Speaking

Owner-authorized08/12/2026 on new `m10a-speaking` from merged FE19/main66890f6, paired with BE issue19 and FE issue20. Stop for paired PR review before merge/deploy/M10b. Backend [task and complete evidence](https://github.com/AnhND81225/BandUp_AI_BE/blob/m10a-speaking/docs/engineering/M10A-HANDOFF.md), [local key/setup guide](https://github.com/AnhND81225/BandUp_AI_BE/blob/m10a-speaking/docs/engineering/LOCAL-SETUP.md).

BR-SPK-01–06: existing lazy Speaking route now includes `RecordedSpeaking.tsx`, native `recording.ts` and owner-bound `services/speaking.ts`. Explicit storage/provider consent, actual microphone permission/error/cleanup, mono16k PCM WAV conversion, unsaved preview, private save/playback, uncertain original STT with timestamps/confidence, separate correction/confirmation, immutable follow-up/final, reload recovery and deletion. Preserve existing typed-only conversation and18-route design; no pronunciation/acoustic band claim. Confidence and raw WPM are labeled recognition/descriptive measures. [SpeakingReview](../src/features/speaking/SpeakingReview.tsx) uses the signed playback URL and original word times. Selecting a word starts playback at its timestamp. Without a link or timestamps the transcript remains readable. Recording disables saved playback. The browser keeps the provider transcript separate from edited turns. Reopening a completed review shows cited excerpts alongside the next action. The short retry acknowledgement preserves the previous attempt count until polling returns a fresh job.

`services/api.ts` preserves an explicit binary Content-Type while keeping CSRF, session cancellation and no mutation replay. Media links are confined to signed same-origin owned routes; DTO validation rejects malformed timing/metadata. Confirm command text stays only in memory, not localStorage. Static Nginx permits microphone only from self and media only self/blob; private/internal/legacy path gates remain. Admin reports audio seconds separately from tokens and unknown costs.

Validation: format/type/build,54 node checks (admin7/API43/legacy4), zero-critical npm audit, private canonical WAV/URL/malformed-output/binary CSRF tests, native paired Docker/Chrome fake-device acceptance and static nonroot readonly container checks. Exact final pass receipts are recorded in backend verification-m10a.json/paired CI; no real provider/voice quality result is inferred from synthetic tests.

Run `node tests/settings-ui.mjs --speaking-feedback` against the built frontend with the existing Playwright harness for synthetic playback, read-only review, citations and responsive layouts at 1440, 390 and 320 pixels.

No FE API key/env needed; owner supplies keys only to ignored BE env. Personal topics allow storage/STT without a prior Writing task; grounded response still needs reviewed corpus and fails honestly when unavailable. Provider/privacy retention, real keys, corpus/calibration/staging and M10b–e remain separate gates. No merge or deployment performed by this checkpoint.

## Speaking Studio workspace follow-up

The topic and recorder share a responsive workspace. The timer uses the existing 180-second capture limit. Changing sessions resets consent. Save or discard the local preview before switching sessions. Refreshing the same completed transcription retains edits in memory. Changing recordings or sessions asks before dropping those edits. Reloading the browser still loses unsaved work.

The full route browser suite covers consent, denial, generated audio through MediaRecorder, preview and track cleanup. The focused Speaking check also verifies transcript refresh and cancelled navigation with synthetic API responses. No provider or backend contract changed.

Run `python3 scripts/local-check.py --speaking-e2e` alone in the sibling backend with Docker and dependencies installed in this checkout and the backend’s `scripts/browser`. The paired Playwright check signs in through Keycloak and opens Practice → Speaking → Part 2. The timer never requests microphone access. Record and review requires consent before recording and again checks it before saving. Denial, discard and local preview precede a single private upload. Leaving an active session releases the microphone without saving.

The check reviews a simulated transcript, confirms an edit, asks a follow-up, opens cited language feedback and reloads the saved session. It checks English and Vietnamese review labels, private playback, access restrictions, cancellation and confirmed deletion. Browser recording and private storage run locally with a virtual microphone. The test does not measure real speech recognition or grading quality.

The backend writes 13 pairs of full-page views to `artifacts/speaking/`. Examples include [recording](screenshots/speaking-e2e-recording.png), [mobile preview](screenshots/speaking-e2e-preview-mobile.png) and [Vietnamese review](screenshots/speaking-e2e-review-vi.png).
