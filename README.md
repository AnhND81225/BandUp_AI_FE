# BandUp AI Frontend

[Backend](https://github.com/AnhND81225/BandUp_AI_BE) · [Local setup][setup] · [Project guide][master] · [Engineering status][status] · [Journey rules][journey]

## 1. Product overview

BandUp AI helps IELTS learners decide what to practise today and whether a correction has stuck. A learner can resume a saved essay, review a passage cited in feedback and try the same skill on a fresh task. Learning Journey shows the next lesson. My Progress shows the evidence behind it.

**React 19 · TypeScript · Vite 8 · Tailwind CSS 4**

This checkout includes [M12 connected learning](docs/M12-LEARNING.md) and [M13 Adaptive Journey](docs/M13-JOURNEY.md) with [M15 Coach evidence](docs/UI-COACH-HANDOFF.md). [M16](docs/M16-SKILL-BANK.md) adds four themed sets of editable practice templates and four personal roleplays in Speaking Studio. [M17 Vocabulary and Grammar](docs/M17-LANGUAGE-STUDIO.md) adds personal word cards, recall statistics and level-based exercises. [M18 Personalized Learning Intelligence](docs/M18-PERSONALIZED-LEARNING.md) shows one next step for the selected session length. Active lessons come first, followed by assigned work. Without an assignment, the learner can start a diagnostic, review due words or practise a repeated grammar pattern. [M19 Diagnostic Studio](docs/M19-CONTENT-DIAGNOSTIC.md) lets authors check coverage and prepare diagnostic drafts for independent review. Learners can filter published checks and see correct, incorrect and skipped answers by skill. The [route manifest](src/services/routes.ts) records availability. A working screen can still require published content, permissions or a configured provider.

| Status | Meaning | Scope |
| --- | --- | --- |
| IMPLEMENTED | Executable application path | Onboarding, Learning Journey, Learning Hub, Writing, saved sessions, assessment review, Mistake DNA, My Progress and Settings |
| PARTIALLY IMPLEMENTED | Working subset with explicit limits | Diagnostic, AI Studio, Speaking, Reading, Listening, Knowledge Hub, Exam Center and Admin Console |
| PLANNED | Target without a verified delivery here | Full-length IELTS simulation, externally validated grading and a monitored learner pilot |
| MOCKED | Fixtures or simulation only | Browser test responses and legacy development previews |

## 2. Product screenshots

These are captures of the running frontend with synthetic accounts and API responses from the [Journey](tests/journey-ui.mjs) and [route](tests/settings-ui.mjs) browser checks. They demonstrate the interface only. Select an image for full resolution.

| Learning Journey | Assigned lesson |
| --- | --- |
| [![Daily plan and study streak](docs/screenshots/journey.png)](docs/screenshots/journey.png) | [![Practice step in a learning session](docs/screenshots/session.png)](docs/screenshots/session.png) |
| **Assessment and feedback** | **Mistake DNA** |
| [![Saved assessment review](docs/screenshots/assessment.png)](docs/screenshots/assessment.png) | [![Mistake review and evidence](docs/screenshots/mistake-dna.png)](docs/screenshots/mistake-dna.png) |
| **My Progress** | **Admin Console** |
| [![Skill progress view](docs/screenshots/my-progress.png)](docs/screenshots/my-progress.png) | [![Administrator permissions](docs/screenshots/admin.png)](docs/screenshots/admin.png) |

## 3. Core user journeys

1. **Set a goal.** Sign in, choose a target band and study preferences, then take an available diagnostic. A target stays separate from assessed ability.
2. **Choose a lesson.** [Learning Journey](docs/UI-LEARNING-JOURNEY-HANDOFF.md) shows stages toward the target, a daily plan and a study streak. Choose a time budget or resume an assigned step. The mission explains repeated mistakes and lessons carried over from yesterday. A missing reviewed task can leave a step unavailable.
3. **Submit work.** Open Writing Task 1 or 2, edit a revision and check the save state. Submission freezes that version. Learning Hub reopens saved work by ID.
4. **Review feedback.** Return to the assessment while processing continues. Inspect cited text, hints and a guided correction. [AI Coach](docs/UI-COACH-HANDOFF.md) uses a saved guided Writing attempt for personalized replies. Expand Sources on a verified reply to read the cited excerpts. The separate reference search lets you compare up to five matches across skills without sending a chat message.
5. **Check the skill again.** Mistake DNA groups findings. A guided correction starts repair. Fresh independent checks on separate dates supply evidence for resolution and mastery. My Progress suggests a studio based on recent misses, overdue checks and missing evidence. Milestones and skill accuracy stay separate from IELTS bands.
6. **Manage account data.** Settings supports explicit legacy import and confirmed export or deletion requests. Export completion requires a final manifest. Deletion goes through controlled processing.

| Practice area | Available interaction and limits |
| --- | --- |
| [Speaking](docs/M10A-HANDOFF.md) | Consent, private recorded turns, transcript review and language feedback. No pronunciation score |
| [Reading](docs/M10B-HANDOFF.md) and [Listening](docs/M10C-HANDOFF.md) | Published tasks, saved answers and review. Listening shadowing playback stays on the device |
| [Exam Center](docs/M10D-HANDOFF.md) | Server-timed Listening and Reading, with optional paired Writing and recorded Speaking |
| [Vocabulary and Grammar](docs/M10E-HANDOFF.md) | Save personal words from four skills, review by topic and track self-rated recall. Guided drills use approved lessons. Independent grammar checks feed progress |

## 4. Frontend architecture

```mermaid
flowchart LR
  B["Browser hash and resource IDs"] --> App["App and AuthGate"]
  App --> Shell["AppShell or focused workspace"]
  Shell --> L["Lazy learner features"]
  Shell -->|Granted access| A["AdminAccessView"]
  S["React Context and hooks"] <--> L
  L --> API["Typed API clients"]
  A --> API
  API -->|Same origin| P["Express in development or Nginx in container"]
  P --> G["Java Gateway and BFF"]
  G <-->|OIDC| K["Keycloak"]
  G --> D["Five domain services"]
```

[App](src/App.tsx) selects lazy feature views. Hash routes carry validated resource IDs so a saved attempt can be reopened. [AuthGate](src/features/auth/AuthGate.tsx) resolves session access. Admin-only users can reach authorized tools without completing learner onboarding.

[React Context](src/store/useAppStore.tsx) holds shared UI state. Feature hooks manage [drafts](src/hooks/useSavedDraft.ts), [coach conversations](src/hooks/useSavedCoach.ts) and [preferences](src/hooks/useLearnerPreferences.ts). The server owns saved revisions, results and access decisions. A browser recovery copy cannot confirm a successful save.

## 5. Backend integration

- **Session.** The [API client](src/services/api.ts) sends same-origin cookies under `/api/v1` and obtains CSRF headers from `/auth/csrf` for writes. The Java Gateway handles OAuth tokens and relay. The browser keeps no bearer token in local storage.
- **Reads.** Views distinguish loading, unavailable content and failed requests. The client uses a 15-second timeout and allows one retry for eligible transient reads with a bounded `Retry-After`. The [development proxy](server.ts) can time out earlier.
- **Writes.** Commands use revision checks and idempotency keys where required. After a conflict or an uncertain submission, reload saved state before another write. The client does not blindly replay mutations.
- **Asynchronous results.** Use `GET /assessments/by-attempt/{id}` to recover assessment status. My Progress can update later as the backend processes the result event.
- **Simulation boundary.** Production routes use service APIs or show unavailable states. No production learning endpoint was identified that substitutes fixture results. Legacy Express AI endpoints return HTTP 410. Development previews require `VITE_LEGACY_PREVIEW=true`.

## 6. Admin Console

[AdminAccessView](src/features/admin/AdminAccessView.tsx) loads `GET /admin/me/permissions`. The server checks each operation independently. Paths below are relative to `/api/v1`.

| Operator task | Integration |
| --- | --- |
| Edit language material | Set a shared topic for a Reading word set, add IPA and collocations, or edit guided Grammar material and the separate check before review |
| Prepare practice drafts | [Four-skill templates](src/features/admin/SkillBankTemplates.tsx) loads `GET /admin/content/bank/templates` for authors. Each save needs verified display rights and a reviewer. Listening also needs a matching WAV |
| Investigate work | [AI operations](src/features/admin/AiOperationsView.tsx) lists AI and assessment jobs. Eligible retry and cancel commands require operational grants |
| Review spend | Usage summaries and time series show token counts and estimated cost. Unknown amounts remain distinct from zero |
| Manage limits | Budget managers enable or disable policies via `PATCH /admin/ai/quotas/{id}` with a version and reason |
| Investigate incidents | [Operations client](src/services/operations.ts) reads incidents and sends authorized actions. Trace IDs support investigation |
| Manage access and privacy | Review application grants and account requests with separate permissions |
| Publish content | Inspect drafts, manage practice banks and upload knowledge for indexing. Owner Writing batches require explicit confirmation and use sequential single-item requests for up to 20 drafts |

Selection, previews and confirmation controls run in the browser. Publication, audit, quotas and review eligibility remain server decisions. Direct upload does not certify rights or independent grading review.

## 7. Design system and accessibility

[Theme tokens](src/index.css) define semantic surfaces, text, borders and status colors with Plus Jakarta Sans. [Shared controls](src/components/common/) include action buttons, text-labelled status badges, route error boundaries and mobile drawers. Keep links keyboard-accessible, preserve visible focus and pair color with readable status text. Responsive workspaces move navigation into drawers on narrow screens. Browser checks cover selected widths. A full assistive-technology audit remains open.

## 8. Project structure

```text
src/
  main.tsx, App.tsx   Entry point and route composition
  components/         Shared controls and layouts
  features/           Learner and administrator workflows
  hooks/, store/      Feature coordination and shared state
  services/, types/   API clients, route parsing and data types
  styles/             Brand and layout rules
server.ts             Development server and HTTP proxy
tests/                Browser fixtures and legacy safety checks
ops/                  Nginx configuration and container checks
```

## 9. Local development

Use Node.js 24 and npm. Place both repositories side by side. For development with hot reload, run `./scripts/run-local.sh --backend-only` from the backend root following [local setup][setup]. Run these commands in the frontend repository.

```sh
npm ci --ignore-scripts
npm run dev
```

Open [localhost:3000](http://localhost:3000). The Express server uses `PORT` and `BANDUP_GATEWAY_URL` (default `http://127.0.0.1:8080`). Keep the browser origin aligned with Keycloak redirects. For a containerized frontend use the backend launcher without flags and leave port 3000 free. Keep provider keys entirely on the backend. Vite variables are public.

For a 503, check Gateway reachability. For login loops, check the configured origin and cookies. An empty practice bank needs eligible content. Static Vite preview alone provides no authenticated proxy.

## 10. Frontend quality

```sh
npm run format:check
npm run lint
npm run build
npm run test:api
npm run test:admin
npm run test:legacy
npm audit --audit-level=critical
```

[Pull request CI](.github/workflows/ci.yml) runs these checks, scans for secrets and critical image vulnerabilities, and exercises the container. The lint script runs TypeScript with `--noEmit`. Lazy route imports defer feature code until needed.

For optional browser checks, install Playwright and Chromium using the [backend instructions](https://github.com/AnhND81225/BandUp_AI_BE). After building this frontend, run the following in the frontend root. Set `BANDUP_TEST_CHROME` to a local Chrome executable if needed.

```sh
export BANDUP_PLAYWRIGHT_MODULE="$PWD/../BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs"
node tests/settings-ui.mjs --m10e
node tests/settings-ui.mjs --diagnostic-bank
npm run test:journey-ui
npm run test:rounded-ui
```

For isolated service integration run `python3 scripts/local-check.py --frontend --operations --speaking` from the backend root with Docker and the backend prerequisites. This uses synthetic identities and simulated providers.

## 11. Deployment

`docker build -t bandup/frontend:local .` builds the [non-root Nginx image](Dockerfile). [Nginx](ops/nginx.conf) serves static files and proxies same-origin requests without upstream replay. Keep internal and management endpoints private. The [manual image workflow](.github/workflows/release-staging.yml) publishes to GHCR. See the [paired Compose overlay][compose] and [operations runbook][ops] for TLS and staging requirements. A running production deployment remains unverified.

## 12. Known limitations and roadmap

M10 studio coverage varies with content rights, review and provider configuration. M11 plans depend on eligible tasks and saved evidence. A study streak measures activity. Calibrated scores, a complete exam, live provider quality and a learner pilot require further evidence. Earlier [route integration notes][routes] describe the M8 baseline. Use the current manifest and [backend status][status] for later changes.

[master]: https://github.com/AnhND81225/BandUp_AI_BE/blob/fdae6d0a69e3f9e7aacaac12c116bd1b9920fccf/docs/MASTER.md
[status]: https://github.com/AnhND81225/BandUp_AI_BE/blob/fdae6d0a69e3f9e7aacaac12c116bd1b9920fccf/docs/engineering/STATUS.md
[journey]: https://github.com/AnhND81225/BandUp_AI_BE/blob/fdae6d0a69e3f9e7aacaac12c116bd1b9920fccf/docs/engineering/M11-JOURNEY.md
[setup]: https://github.com/AnhND81225/BandUp_AI_BE/blob/fdae6d0a69e3f9e7aacaac12c116bd1b9920fccf/docs/engineering/LOCAL-SETUP.md
[ops]: https://github.com/AnhND81225/BandUp_AI_BE/blob/fdae6d0a69e3f9e7aacaac12c116bd1b9920fccf/docs/engineering/M9-OPERATIONS.md
[routes]: https://github.com/AnhND81225/BandUp_AI_BE/blob/fdae6d0a69e3f9e7aacaac12c116bd1b9920fccf/docs/engineering/M8-ROUTES.md
[compose]: https://github.com/AnhND81225/BandUp_AI_BE/blob/fdae6d0a69e3f9e7aacaac12c116bd1b9920fccf/infra/compose.frontend.yaml
