# Admin workspace style — 11/12/2026

Owner requested Admin to follow the existing BandUp design. This FE-only follow-up starts
from merged PR30/main `c297198` on `codex/ui-admin-style`; it is not a new business milestone.

## Presentation

The production AdminAccessView now uses the approved pastel canvas and rounded workspace:
white navigation rail, black selected section, lilac section header, white content panels,
shared typography, pill controls and existing Lucide icons. At narrower widths the rail becomes
a wrapping navigation above the workspace. All seven existing sections and their labels remain.
The access strip and permission chips reflect only the server snapshot. The expandable permission
list does not substitute for authorization. Account tools are unavailable until access is verified.

Account access, RAG documents, AI usage/quotas/jobs, privacy and incident panels share scoped
Admin styles. Upload controls use a lilac file panel; document accents accompany the original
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
BANDUP_TEST_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' node tests/rag-upload-ui.mjs
BANDUP_PLAYWRIGHT_MODULE=/absolute/path/BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs \
BANDUP_TEST_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:rounded-ui
```

Run browser checks against a fixed build, without replacing dist files while a suite is running.
These are isolated synthetic HTTP fixtures, not full-stack or paid-provider receipts. Screenshots
contain only fixture data in ignored artifacts/admin-style and artifacts/rag-upload. No owner
launcher or stack is operated. Review the PR before merge/deployment; the running local frontend
keeps its existing image until the owner rebuilds through the existing startup workflow.

Backout: restore the previous FE source/image. There is no data, migration or env rollback.

## Local receipts

Lint, formatting and Vite envDir:false production build passed. Admin7 + API44 + legacy4 =55
checks passed. The dedicated Admin browser suite passed all7 sections at320/390/768/1440px,
including active navigation while hovered, control clipping, keyboard skip without a route
change, access-denial clearing/recovery, lookup failure, range switching and populated, empty,
unknown-cost, malformed and failed chart states. The file-upload suite passed its original
CSRF/polling/availability/retry/removal/failure cases. Overview, Content and account-access
screenshots were visually inspected at desktop/mobile sizes. These screenshots contain only
synthetic fixture data.

Final fixed-build rounded regression passed all18 routes at320/390/768/1024/1280/1680px
(108 combinations), all7 Admin sections at three widths, native mobile dialog focus/Escape,
Settings actions/CSRF/error preservation, consent gates, original navigation and unauthorized/
signed-out states, with zero browser runtime errors. The earlier interrupted run overlapped a
build replacement; it is not counted as successful evidence. No build was replaced during the
final successful run.
