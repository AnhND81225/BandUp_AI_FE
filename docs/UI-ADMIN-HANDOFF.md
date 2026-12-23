# Admin workspace style — 19/12/2026

The production Admin workspace shares the study theme with the public and learner screens. The supplied study reference has no Admin screen, so the seven operator sections retain their existing labels, order and workflows.

## Presentation

[AdminAccessView](../src/features/admin/AdminAccessView.tsx) mounts directly under the authenticated Admin route. [FloatingBar](../src/components/layout/FloatingBar.tsx) renders the brand link, device language, return link and protected sign-out action without mounting the learner provider. [Admin CSS](../src/features/admin/admin.css) uses navy selection, a responsive section menu, white panels and blue accents. Narrow layouts retain accessible action names. The keyboard skip link appears on focus, including with reduced motion.

Content opens the [revision library](screenshots/admin-content.png). [ContentAdminView](../src/features/admin/ContentAdminView.tsx) owns data, permissions and workflow selection. [ContentLibrary](../src/features/admin/ContentLibrary.tsx) searches the titles of up to 200 assigned versions returned by GET `/admin/content/items`. Type, track and state filters combine locally. Changing the [interface language](screenshots/admin-content-vi.png) keeps the search and filters intact. Summary counts refer to the returned set and Show more reveals another ten matches. Published counts do not imply active display rights. Content readiness still checks bank availability separately.

Manage focuses the exact saved version in Reading, Listening, Writing imports or Advanced content workflows. Opening a revision does not submit a decision. Switching tools keeps editors mounted to preserve unsaved input within Content. Leaving Content or reloading can discard unsaved input. Review, publication, source rights, CSRF, version checks and owner acknowledgements stay in the original workflows. The library requires no new API or grant.

The access strip and permission chips reflect only the server snapshot. The expandable permission
list does not substitute for authorization. Account tools are unavailable until access is verified.

Account access, RAG documents, AI usage/quotas/jobs, privacy and incident panels share scoped
Admin styles. Upload controls use a light blue file panel; document accents accompany the original
text states, including stale-state labels. Overview adds an SVG daily-call bar chart from the existing `/admin/ai/usage/timeseries`
endpoint and a reported input/output token ring from `/admin/ai/usage/summary`, alongside
call/cost/latency cards and audio counts. Both requests use the same1/7/30-day range and abort
when the selection changes. UTC dates are labelled; only returned dates are plotted, without
interpolation or invented history. Charts have accessible descriptions and a data table.
Empty/unknown/malformed/failed responses stay explicit; numeric/date/range checks prevent
unverified values from entering chart scales. Costs remain estimates and null is never zero. No invented metrics, provider information, role simulator or demo
operations are introduced. Existing legacy prototype AdminConsoleView remains unmounted.

Server verification, effects, service calls, CSRF/idempotency, exact-email lookup, audited role
confirmation, recent reauthentication, file limits, polling, explicit retries/removal and error
recovery remain authoritative. Logout still uses the existing protected flow. A keyboard skip
link focuses content without changing the hash route. Reduced-motion preferences disable local
transitions; focus indicators reuse the shared system. No additional dependency, API, contract,
BE, migration, volume, provider call or existing secret-env change.

## Verification

Use the existing BE Playwright module and installed Chrome for synthetic browser checks:

```sh
npm run lint
npm run format:check
node --input-type=module -e 'import { build } from "vite"; await build({envDir:false});'
npm run test:admin
npm run test:api
npm run test:legacy
BANDUP_PLAYWRIGHT_MODULE=/absolute/path/BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs \
BANDUP_TEST_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:admin-ui
BANDUP_PLAYWRIGHT_MODULE=/absolute/path/BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs \
BANDUP_TEST_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node tests/settings-ui.mjs --content
BANDUP_PLAYWRIGHT_MODULE=/absolute/path/BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs \
BANDUP_TEST_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node tests/rag-upload-ui.mjs
BANDUP_PLAYWRIGHT_MODULE=/absolute/path/BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs \
BANDUP_TEST_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:rounded-ui
```

Run browser checks against a fixed build, without replacing dist files while a suite is running.
These checks use synthetic HTTP fixtures. Screenshots
contain only fixture data. The library captures are in docs/screenshots and the other suites use ignored artifacts folders. No owner
launcher or stack is operated. Review the PR before merge/deployment; the running local frontend
keeps its existing image until the owner rebuilds through the existing startup workflow.

Backout: restore the previous FE source/image. There is no data, migration or env rollback.

## Local receipts

TypeScript, Vite with environment file loading disabled and 76 tests passed. The Content suite covers combined filters, pagination, keyboard focus, draft preservation and request failure recovery at 320, 390 and 1440 px. The synthetic Admin suite passed all seven sections at 320, 390, 768 and 1440 px, keyboard navigation, access recovery, account lookup failure and chart states. The upload suite covers CSRF, polling, recovery and permission denial. Run the route suite for learner and Admin integration at six widths. These checks do not change real roles, publish material or call paid providers.
