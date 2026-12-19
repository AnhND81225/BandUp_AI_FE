# Settings visual polish — 09/12/2026

This historical handoff describes the earlier design. Current Settings groups the language switch with learning preferences and uses the shared navigation to open Coach. See the [screen comparison](M20-UI-PARITY.md). See the [current study theme](UI-ROUNDED-HANDOFF.md) and [guided learning flow](M20-GUIDED-LEARNING.md).

Owner requested clearer UI and subtle effects with high-end-visual-design, preserving features. Branch `ui-settings-polish` uses merged FE M10a main `61835edb31a486924785120bd1d9df7d52545377` (PR21, unchanged source tree from `601061a`). Review against `main`; do not start M10b through this task.

## Change

Settings now groups learning preferences, study setup, account access and privacy requests into distinct sections. Soft layered enclosures, existing Plus Jakarta Sans/DM Sans typography, pill actions and light SVG arrows retain the light/indigo identity. Legacy import and data-retention details use native disclosures. All original controls remain available, including export download/cancellation and identity/password/sign-out destinations.

Scoped CSS prevents changes to other routes. One-shot IntersectionObserver reveals and CSS hover/press effects animate only opacity/transform. Reduced-motion preference skips reveals, including changes while mounted; keyboard focus reveals off-screen sections. No new packages, scroll listeners or animation runtime. The Settings route remains lazy. No backend, API contract, auth/state policy, migration, volume or existing secret env changes.

Business rules preserved: BR-PRO-02 (validated/versioned preferences), BR-PRO-07 (consented preference-only import), BR-AUTH-08 (native session logout), BR-AUTH-10 (confirmed controlled account data requests). No content publication, AI calls or fabricated learner scores.

## Verification

- `npm run lint` — PASS.
- `npm run format:check` and explicit Prettier check for new CSS/MJS — PASS.
- `node --input-type=module -e "import {build} from 'vite'; await build({envDir:false});"` — PASS; env loading disabled. Entry 246.46 kB / 78.20 kB gzip; Settings JS 8.56 kB / 2.59 kB gzip; shared PrivacyPanel JS 8.70 kB / 3.21 kB gzip; scoped CSS 7.48 kB / 2.02 kB gzip. No animation library in the build graph.
- Existing deterministic tests — Admin 7 + API 43 + legacy 4 = 54 PASS.
- `npm run test:settings-ui` with existing BE Playwright and native Chrome — PASS, six groups: save/reload/revision/CSRF and failed-save edit preservation; consented import excluding roles; exact privacy confirmation/kind reset/single submission/details/cancel; onboarding/diagnostic/identity destinations; six widths (320,390,768,1024,1280,1680), scroll reveals/reduced motion/keyboard focus; native logout CSRF and zero browser runtime errors.
- Manual visual inspection of generated desktop/mobile screenshots — PASS. Images use synthetic learner data and are ignored under `artifacts/settings/`.

The new browser check serves only the production FE build with intercepted synthetic HTTP fixtures. It does not authenticate against or mutate the owner's database, exercise real provider calls, or establish a new full-stack backend acceptance receipt. Existing service adapter tests retain export-stream validation coverage.

Run the browser check after building, using Playwright already installed for BE's `scripts/browser` harness:

```sh
BANDUP_PLAYWRIGHT_MODULE=/absolute/path/BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs \
BANDUP_TEST_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
npm run test:settings-ui
```

## Local application and backout

Source is in `Downloads/java/BandUp_AI_FE`. The running Docker frontend still uses its previous image until the owner runs `./scripts/run-local.sh` from sibling BE and reloads `http://localhost:3000/#settings`. The agent has not run that secret-env launcher or replaced the owner's containers.

Backout: use the preceding FE image/source. No DB or env rollback is required. The BE milestone lifecycle and future milestones remain separate.
