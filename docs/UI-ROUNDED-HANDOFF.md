# BandUp brand unification · 14 December 2026

The current presentation starts at FE PR38 (6f7c9b6). This section replaces the older colour and shape guidance below. The verification commands still apply.

- Landing, Login and application views share Brand, ActionPillButton and src/styles/brand.css. Keep native links for destinations and use explicit submit buttons in forms. Focus and hover expand the mint dot. Disabled and busy buttons stay inactive.
- The blue and lavender gradient sits behind translucent navigation. Use ink for primary actions and selected navigation, violet for accents, cream, blue and lilac for categories. Keep dense tables, saved writing and the editor white. Cards use 24–28px corners. Preserve warning colours and text labels.
- Motion belongs to mounted containers. Keep polling independent of animation keys and respect reduced motion. Retain the compact copy from PR38.
- Browser checks use synthetic data. Compare artifacts/public with artifacts/settings at desktop and mobile sizes. The Admin pass captures each of the seven tabs at 1440px and 390px in artifacts/admin-style. The route pass checks the task colours, CTA expansion, contrast, keyboard controls and viewport fit.

## Earlier UI redesign · 14 December 2026

The `ui-redesign` pass supersedes the earlier pill and Nunito specifications below.
The FE base is the merged PR37 tree. This is a frontend release with no API or data migration.
Revert the FE commit to restore the prior presentation.

- Local Plus Jakarta Sans variable font from Google Fonts (ofl/plusjakartasans, license in public/fonts), existing Lucide navigation and actions, violet primary controls, soft neutral surfaces, 10px controls and 18px cards. Existing Material Symbols remain on other controls.
- Learning Hub separates saved attempts from published practice. Diagnostic keeps existing attempts accessible when the bank is empty. Exam Center prioritizes history. Settings keeps native details, identity verification and exact confirmations.
- Admin keeps all seven tabs. AI Jobs filters the loaded rows by canonical state, with human labels. Quotas and jobs use compact rows. Draft selection is highlighted, with the same 20-item bound, fresh previews, both confirmations and stop-on-uncertain behavior.
- No live data, paid calls or owner stack used. Browser checks exercise synthetic APIs. The all-route suite stores full screenshots at 1680 and 390 in artifacts/settings. Settings is captured in the scroll-aware pass.

Verification on the redesign branch

```sh
npm run format:check
npm run lint
npm run test:api
npm run test:admin
npm run test:legacy
node --input-type=module -e 'import { build } from "vite"; await build({envDir:false});'
node tests/settings-ui.mjs --all-routes
node tests/admin-style-ui.mjs
node tests/solo-practice-ui.mjs
node tests/rag-upload-ui.mjs
node tests/identity-ui.mjs
node tests/journey-ui.mjs
node tests/public-ui.mjs
```

Use BANDUP_PLAYWRIGHT_MODULE and BANDUP_TEST_CHROME for the existing browser harness.
The 58 tests cover API, Admin and legacy protections. Browser checks cover all 18 routes at
1680/1280/1024/768/390/320, drawer focus, native navigation, status and primary contrast,
history links, empty states, AI job filtering, permission changes and publication recovery.

---

# Rounded presentation across the FE — 09/12/2026

Owner approved the Settings visual direction and requested it across the project. Branch `ui-rounded-system` starts at merged Settings PR23/main `370ac154e59d9187ddc1b9975ce645f2f5607a83`. Scope is production FE presentation, not a new business milestone.

## Implementation

- Shared `src/styles/rounded.css` and theme tokens define 29px surfaces, 18px nested panels, 14px form controls and pill actions. Existing semantic colours and layout utilities remain authoritative. Structural card rails use CSS instead of adding wrapper components throughout the application.
- Presentation classes cover every production route, Admin content/RAG/AI/operations, native auth gate/error recovery, notices, form controls, tables, file selection and studios. Settings retains its approved layout. Existing development-only prototypes are not re-enabled.
- AppShell navigation and AI Coach use detached rounded enclosures. Mobile drawers retain native dialog semantics, focus trap, Escape, focus return and viewport closing. Writing and Assessment headers/editor panes use the same shape system.
- CSS hover/press/entry motion uses transforms/opacity and custom curves, with reduced-motion support. Sidebar width animation was removed. No new runtime dependencies, scroll listeners or persistent animation layers. Existing lazy route boundaries remain.

The production TSX diff changes only className attributes and formatting. `ops/check-ui-presentation.mjs` parses the before/after TSX and compares the AST after removing presentation attributes/position metadata. It verifies preserved JSX structure/text, handlers, validation, ownership, consent, role attributes and disabled conditions in all32 affected TSX files. API/service/hooks and provider code are unchanged. BR-AUTH-01/03/08/10, BR-PRO-02/07, diagnostic independence and voice consent policies remain intact.

No backend, hosted Keycloak theme, API contract, database, volume or existing secret env changes. No paid calls. The agent does not run the owner's env-loading launcher or replace their containers.

## Verification

Commands from the FE checkout:

```sh
npm run lint
npm run format:check
node --input-type=module -e "import {build} from 'vite'; await build({envDir:false});"
node ops/check-ui-presentation.mjs 370ac154e59d9187ddc1b9975ce645f2f5607a83
npm run test:admin
npm run test:api
npm run test:legacy
BANDUP_PLAYWRIGHT_MODULE=/absolute/path/BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs \
BANDUP_TEST_CHROME='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' \
npm run test:rounded-ui
```

Browser verification reuses the Settings regression harness and existing BE Playwright installation. It serves the production build with isolated synthetic HTTP fixtures, not the owner's stack. All18 routes are checked at320,390,768,1024,1280,1680px (108 route/viewport combinations), including shape consistency and horizontal overflow. Seven Admin tabs are additionally checked at320,390,1680px. It also verifies Settings save/error/reload/import/privacy/logout, mobile dialog Escape/focus return, Knowledge detail, Speaking consent gating, unauthorized Admin and signed-out state. Zero browser runtime errors required. Artifacts under ignored `artifacts/settings/` contain only synthetic data.

Local results: lint/format/build PASS; AST comparison PASS32/32; Admin7 + API43 + legacy4 =54 PASS; all108 browser route/viewport combinations and21 Admin tab/viewport combinations PASS, with the remaining interaction/auth checks above PASS and zero browser runtime errors. Desktop/mobile Today, studios and Admin screenshots were visually inspected.

These are FE fixture acceptance checks, not new backend, acoustic, paid-provider, corpus or deployment receipts. The AST comparison complements browser checks; it does not establish equivalence of every possible layout state.

Production build entry:246.56kB /78.23kB gzip (previous246.46kB /78.20kB). Shared CSS:36.96kB /8.32kB gzip (previous30.88kB /6.74kB). No new animation runtime.

## Apply locally / backout

Source is kept in `Downloads/java/BandUp_AI_FE` and the workspace checkout on `ui-rounded-system`. After review, the owner may run `./scripts/run-local.sh` from sibling BE to rebuild their local frontend, then refresh `http://localhost:3000`. Agent checks do not load existing env secrets.

Backout uses the previous frontend image/source; no data or env rollback. Stop at PR handoff; no auto-merge or next milestone.


## Buttons and readable status labels — 14/12/2026

Owner requested button presentation for hyperlinks throughout the FE, plus readable enum labels
and clearly coloured statuses. Branch `content-status-ui` starts from merged FE36/main17da484.
All rendered navigation/download anchors use the existing ui-button treatment without underlines.
Keep native href, download, target/rel, hash scrolling and keyboard behavior; brand/skip links
retain their established layout/focus behavior. Remove underlining from existing action buttons.
No click interception, provider call, extra navigation state or dependencies are added.

A shared StatusBadge/displayLabel renders friendly task/status names across learner and Admin
screens. Draft is blue, pending/review/unconfirmed amber, processing violet, published/completed
green, failed/revoked red, retired/cancelled/unassessed/unknown neutral grey. Every badge has text
and measured contrast >=4.5:1; colour is supplemental. Unknown states remain neutral, not a
fabricated success. Writing Task 1/2 labels replace raw enum spellings. Select option values and
API payload/state comparisons remain unchanged. Audit, ownership, consent and review gates stay
server-enforced. Technical identifiers and structured diagnostic/provenance data remain intact.

Verification: formatter/TypeScript and 47 API + 7 Admin + 4 legacy checks pass; envDir:false build.
Chrome practice/RAG/public/Admin suites pass, including real starter-file download and unchanged
write/unknown-outcome recovery. All18 routes pass at1680/1280/1024/768/390/320px; the Learning Journey functional suite also
passes. Shared browser assertions check button-size link targets, no underlines, readable
status labels, distinct palettes and contrast. No owner-stack/env access, real model calls, data
mutation or deployment. BE runtime/API/schema remain unchanged; evidence is added to open BE27.
