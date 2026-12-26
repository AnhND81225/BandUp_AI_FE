# M16 Four-skill practice templates

Open Admin Console → Content → Templates → Four-skill practice templates with content:author. Choose a topic and activity. Edit the populated fields or discard the changes before selecting another activity. Saving requires a source covering this material with verified DISPLAY rights and an independent reviewer. Supply a coverage reference for Reading and Listening. Replace the suggested Listening timings with those of your WAV recording.

Each save adds one draft to the existing review queue. Discussion creates a second Task 2 prompt for use in a four-skill exam alongside a different Writing prompt. The blueprint needs its own review. Speaking Studio also offers four personal roleplays without access to the author catalogue. Learners can search local timed scenarios by title or cue and select a Part. Recordings retain the separate consent flow. Reading, Listening and Writing search the published bank through `GET /content/items` with `q`, `difficulty` and `includeLevels=true`. Progress uses the latest owner attempt per content version.

Run the Chrome fixture from the frontend checkout with the backend checkout alongside it and the usual Playwright and Chrome paths configured.

```sh
node tests/settings-ui.mjs --skill-bank ../BandUp_AI_BE/services/content-service/src/main/resources/skill-bank-drafts.json
node tests/settings-ui.mjs --reading-admin
node tests/settings-ui.mjs --listening-admin
node tests/settings-ui.mjs --all-routes
```

The test runner reads the backend file directly and intercepts API calls. It checks that form submissions reproduce the templates and exclude the ineligible source. No live publication or provider calls occur.

## Isolated integration check

Run `python3 scripts/local-check.py --skills-e2e` alone from the backend checkout, alongside `BandUp_AI_FE`, with Docker and both frontend and browser harness dependencies installed. This local check requires macOS `say` and the Daniel voice. It creates a short recording from three original sentences, using the generated PCM frame counts for cue boundaries. The test exercises playback and timing, not speech recognition or IELTS calibration. Neither the recording nor the synthetic bank is deployed.

| Exercise | Correct choices in question order | Learner response | Expected |
| --- | --- | --- | --- |
| A garden above the station | Saturday, Herbs, East | Saturday, skipped, West | 1/3, one mistake |
| Library orientation | Nine, Lockers, Thursday | Nine, skipped, Monday | 1/3, one mistake |

The browser filters by difficulty and title, checks the draft for hidden answer data, saves and reloads, cancels once and then confirms one submission. A skipped question is available for review but does not create a mistake. A second learner must be denied the first learner’s attempts. Opening Hint marks the second learner’s Reading attempt as assisted even after reload. Neither standalone exercise completes a plan task.

Playwright captures the [Reading evidence](screenshots/skills-reading-vi.png), [Listening transcript](screenshots/skills-listening-vi-mobile.png), [Progress](screenshots/skills-progress.png) and [Mistake DNA](screenshots/skills-mistakes.png) at 1280 and 390 CSS pixels. It checks an offline draft save and explicit retry, interrupts the first audio request, verifies playback recovery and seeks, then replays the second cue at 0.75×. Only Reading offers a question-type summary. Listening uses cue-level review.

On 18 December 2026, Chrome connected through the frontend proxy to Keycloak, Gateway, Content Service and PostgreSQL. In two runs, the author saved 20 templates per run and fetched the drafts after reload. A separate learner account could access neither the catalogue nor the drafts. Five activities per track went through submission, review and publication using disposable identities. The learner could then retrieve a four-section exam in each track. Downloaded Listening audio matched the uploaded synthetic WAV files byte for byte.

The test stack required Kafka for Profile readiness. The speech capabilities endpoint returned HTTP 500 while AI Tutor was offline and HTTP 200 after it started. All four roleplay selections worked. The rehearsal used synthetic rights and reviews and made no paid provider calls. The temporary harness and database were local to this check.
