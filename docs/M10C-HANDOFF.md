# M10c · Listening Studio

16 December 2026 · Paired m10c-listening branches target m10b-reading. Requires Content V11 and the v4 submission consumer.

- Admin Console → Content → Listening → Listening bank. Choose a registered DISPLAY source, assign an independent reviewer, attach a canonical mono PCM16 16 kHz WAV (1–20 seconds), enter one transcript segment per line as start milliseconds, end milliseconds and text. Map each question to a line and answer starting at 1. Verify rights, preview the revision, submit, independently review and publish. RAG uploads alone are ineligible.
- Learning Hub → Listening Studio. Select a reviewed recording, answer independently, save or resume and submit. The completed result unlocks transcript replay and answer evidence. Reopen through recent attempts or Exam Center.
- Shadowing uses a consent checkbox and microphone access on HTTPS or localhost. Play back or discard locally. No upload, pronunciation scoring, band estimate or automatic mastery. Only exact-choice quizzes are included.

## Checks

TypeScript, Prettier, Vite build with envDir disabled, API, Admin and legacy tests passed (58 tests). With the built app, run tests/settings-ui.mjs using Node with --listening, --listening-admin, --reading, --reading-admin and --all-routes separately. Also run tests/public-ui.mjs. The Listening checks use synthetic HTTP replies, a generated PCM tone and a simulated Chromium microphone. They exercise draft recovery, delayed grading, replay, consent, recording, discard, review controls and responsive widths 320–1680. No live publication or real microphone test is claimed.

## Listening panel follow-up

The prompt now precedes the original recording. The custom player provides seek, mute and playback rates from 0.5× to 2× for the original. Each transcript line replays its cue. The consent-gated voice player has separate styling and pauses the original when played. The --listening check covers speed, mute, pause, active transcript, cue replay and local playback. It captures the recorded state at 320, 390 and 1680 px.
