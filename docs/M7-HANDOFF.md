# M7 — live knowledge and governed RAG UI

Owner authorized M7 plus code clarity on06/12/2026. Branch `m7-rag` starts from merged FE PR9/main4c3fda3 and targets the matching BE M7 branch. Issue [FE10](https://github.com/AnhND81225/BandUp_AI_FE/issues/10); backend evidence and contracts are in BE docs/engineering/M7-HANDOFF.md and contracts/openapi/knowledge-v1.json. Stop before merge/deploy/M8.

Formatting-only commit7898e8b is separate from behavior. Pinned Prettier3.10.2 checks all source/test TS/TSX in CI; `npm run format` applies it. TypeScript and existing API tests remain required. No service secret or provider SDK is added to the browser.

- KnowledgeHubView loads published licensed knowledge, track/skill/keyword filters, cursor pages and exact cited details. Loading/empty/revoked/error states use real responses, abort stale requests and never substitute demonstrations. Source text is rendered as escaped React text; no raw HTML or unsafe Markdown execution. Existing AppShell/design and route lazy loading remain. The previous SRS demo source is preserved as KnowledgePrototypeView.tsx, outside the production route/import graph for later approved SRS work.
- KnowledgePipelineForm imports bounded TXT/MD/text PDF or requests metered generation from1–3 published chunks of one authorized source. Inputs supply learning metadata and a distinct reviewer. Successful operations create immutable drafts/jobs only, then refresh authoritative governance lists.
- RagAdminView uses small task components for index history/chunk metadata, synthetic retrieval debugger, case/report/threshold review and generation status. State versions, reasons and idempotency/CSRF travel to the authoritative service. No model/key/learner-ID override or UI permission simulator. Human label and external groundedness/citation evidence remain required.
- RagMetricsView exposes aggregate retrieval/report metrics to existing AI operation viewers and budgets. AI_OPERATOR can inspect/retry eligible ingestion jobs; it receives no publication/debugger permission. Provider mode and unknown cost remain explicit; existing AI ledger owns usage accounting.

Knowledge Hub search is an authorized library lookup, not a paid query embedding. The Admin debugger/evaluation/generation may require the existing AI runtime/quota configuration. No key is requested/read and no real provider call is made by these checks. Exact RAG remains default until100 genuine independently reviewed cases, real-provider evidence and approved quality thresholds satisfy backend gates. The local2-case simulated report is engineering evidence only. Automated session drills and calibrated exam generation remain disabled; reviewed-bank learner fallback is retained.

Verification: API adapter tests cover exact IDs/encoded filters, revoked errors, CSRF and one idempotency key without retries, file validation before network and byte payload handling. Native Chrome/BFF acceptance covers live search/cited detail/no-context, mobile width, author file upload into visible DRAFT and absence of publisher controls, alongside M1–M6 regression. Full final receipts and paired exact-head CI are attached to the owner handoff; no production corpus/quality claim follows from deterministic tests.

Commands: npm run format:check; npm run lint; npm run build; npm run test:api; npm run test:admin; npm run test:legacy; npm audit --omit=dev. Backend `python3 scripts/local-check.py --frontend` performs full isolated UI/Keycloak/PG/vector/Kafka checks with fake provider only. No secret env is opened or edited. Existing real deployment/SMTP/provider setup remains outside this milestone.

## Admin RAG follow-up · 2026-12-15

Admin → Content → AI documents → Documents for AI shows available, processing and failed counts over the latest 100 saved uploads. Removed records remain accessible through the status filter. The section progress bar uses persisted counts. Availability still requires the server’s completed state and a fully indexed document.

A failed or uncertain write stops status polling and requires a manual refresh before another mutation. Refresh, filtering or a changed source version invalidates the open removal confirmation. No automatic retry or model calls are triggered by expanding the advanced controls. Overview and index operations use the same 24-hour retrieval statistics. Missing latency displays as unavailable.

Verification uses tests/rag-upload-ui.mjs against synthetic data at six widths, the Admin presentation and full route suites, and the backend RAG, parser, assessment and AI integration suites. It does not measure live retrieval relevance or certify production quality.
