# M10b · Reading Studio and basic Vocabulary

Paired branch m10b-reading, 15 December 2026. Requires the matching backend and a published, independently reviewed Reading passage for the learner's track.

1. In Learning Hub choose Open Reading, select a passage, answer a question and save a draft. Reopen it from history and submit. Blank answers remain skipped.
2. Once grading completes, compare the answer with the explanation. Show evidence highlights the exact quote. Use the word buttons to reach the glossary and save a contextual card.
3. Open Knowledge Hub → My vocabulary. Reveal the meaning and context, advance to completion and optionally restart. Repeated saves return the existing card.

App, AppShell, routes and practice types connect ReadingPractice, Vocabulary and reading.css to Learning Hub, Exam Center and Knowledge Hub. LandingFeaturesSection updates availability. No automatic spaced repetition or Grammar in this release.

## Verification

Use synthetic fixtures with Playwright and Chrome configured via BANDUP_PLAYWRIGHT_MODULE and BANDUP_TEST_CHROME. The Vite build disables env file loading.

```sh
npm run lint && npm run format:check
npm run test:api && npm run test:admin && npm run test:legacy
node --input-type=module -e 'import {build} from "vite";await build({envDir:false})'
node tests/public-ui.mjs
node tests/settings-ui.mjs --reading
node tests/settings-ui.mjs --all-routes
git diff --check
```

58 unit tests passed. The reading-ui fixture covers draft recovery, delayed assessment, skipped answers, evidence, duplicate saves and deck completion. The settings-ui harness checks 320, 390, 768, 1024, 1280 and 1680 px. Local screenshots are in artifacts/settings/reading-{studio,review}-{390,1680}.png. Browser responses are simulated. A live integrated run remains pending. Roll back by restoring the previous frontend while retaining backend data.
