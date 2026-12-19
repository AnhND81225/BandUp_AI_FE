# Reference-inspired pastel workspace — 09/12/2026

This historical handoff describes the earlier design. See the [current study theme](UI-ROUNDED-HANDOFF.md) and [guided learning flow](M20-GUIDED-LEARNING.md).

Branch `ui-pastel-workspace` starts at merged rounded-system PR25/main `8677a051c0379ed74aaddfa9abb85dc0867f954a`. The owner supplied two design references and authorized a visual redesign while preserving functions.

## Result and scope

The shared theme now uses a pastel gradient canvas, one rounded app frame, a white sidebar with black active navigation, soft white cards and a violet accent. The Dashboard combines a violet study-plan hero with cream/blue/lilac summary cards. Settings retains its controls and group structure with lighter surfaces. Existing rounded tokens and native transform/opacity motion remain; no new package or animation runtime.

The summary cards show the existing explicit target band as a goal, `Dashboard.completedTaskCount`, and the number of skills with recorded measurements from the same DTO used by Priority Skills. Missing dashboard data renders an em dash for the two evidence counts. Target is labelled as unassessed; no IELTS score, trend, mastery, synthetic notification, subscription or messaging feature is introduced.

Desktop toolbar shortcuts navigate to the existing Knowledge Hub and Settings. The Coach toggle reuses the existing state so the panel can be reopened from every AppShell page. Sidebar collapse, mobile dialogs, independent diagnostic restrictions and all original controls/actions remain. No new API endpoint, contract, service/hook/provider logic, BE, hosted identity theme, database, volume or existing env change. No paid calls.

Rules preserved: BR-AUTH-03/08/10 (access/logout/privacy), BR-PRO-02/03/07 (preferences, goal/score distinction, import), BR-DIA-10 and assessed-evidence/mastery restrictions. Browser fixtures never publish corpus or grant real roles.

## Verification

```sh
npm run lint
npm run format:check
node --input-type=module -e "import {build} from 'vite'; await build({envDir:false});"
node ops/check-ui-presentation.mjs 8677a051c0379ed74aaddfa9abb85dc0867f954a --layout
npm run test:admin
npm run test:api
npm run test:legacy
BANDUP_PLAYWRIGHT_MODULE=/absolute/path/BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs \
BANDUP_TEST_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
npm run test:rounded-ui
```

The original class-only AST check remains the default. Explicit `--layout` checks the unchanged pre-render state/effects/core-handler source and retention of every original non-class JSX attribute in the two changed TSX files. This allows approved presentation DOM additions; it is not a proof of complete UI equivalence and must be paired with browser checks.

The browser suite uses the production build and isolated synthetic HTTP fixtures. It covers all18 routes at320/390/768/1024/1280/1680px (108 combinations), shape consistency, horizontal overflow and interactive controls clipped by the outer frame; all7 Admin tabs at3 widths; Settings save/failure/import/privacy/logout; native mobile dialog Escape/focus; Knowledge detail; Speaking consent; unauthorized Admin and signed-out state. Additional reference-design checks cover real-DTO summary versus unavailable values, selected duration/plan creation with CSRF/idempotency, sidebar collapse/expand, Coach close/reopen and Knowledge/Profile shortcuts. Local receipts: all108 route/viewport combinations and21 Admin tab/viewport combinations PASS, plus all interaction/unknown-data/clipping checks above, with zero browser runtime errors. Existing Admin7 + API43 + legacy4 =54 PASS; lint/format/build and the layout source/attribute audit PASS. Desktop/mobile screenshots were visually inspected. These are FE receipts, not new full-stack/paid-provider/acoustic acceptance.

Local production build: entry246.56kB/78.22kB gzip (previous246.56kB/78.23kB); shared CSS42.84kB/9.69kB gzip (previous36.96kB/8.32kB). Dashboard7.68kB/2.63kB gzip and shared AppShell17.56kB/4.31kB gzip remain deferred. Screenshots contain only synthetic learner data in ignored `artifacts/settings/`.

## Local application and backout

Source is synchronized to `Downloads/java/BandUp_AI_FE` and the workspace checkout. The running Docker frontend remains on its previous image until the owner runs `./scripts/run-local.sh` from sibling BE and refreshes `http://localhost:3000`. Agent checks do not load existing env secrets or replace those containers.

Backout uses the previous FE source/image; no DB or env rollback. Stop for PR review; no automatic merge or M10b work.
