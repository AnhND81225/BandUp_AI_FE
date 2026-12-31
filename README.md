# BandUp AI Frontend

[Backend](https://github.com/AnhND81225/BandUp_AI_BE) · [Local setup][setup] · [Project guide][master] · [Engineering status][status] · [Journey rules][journey] · [AI evaluation](docs/AI-EVALUATION.md)

## 1. Product overview

BandUp AI helps IELTS learners choose a daily lesson, review feedback with cited examples and practise the same skill on a fresh task.

**React 19 · TypeScript · Vite 8 · Tailwind CSS 4**

**AI Coach** · [Full evaluation](docs/AI-EVALUATION.md)

| Test | Result | Status |
| --- | ---: | --- |
| v6.0 · Offline checks | **200/200** | Passed |
| v5.4 · Latest OpenAI run | **19/80** turns | Stopped at turn 20 |
| v5.3 · Longest OpenAI run | **80/80** turns | 8 review flags |

Across 18 live runs, **818/822 API requests succeeded**. Answer quality still needs independent review.

<details>
<summary>Explore the learning features</summary>

- **Plan** · [Learning Journey](docs/M13-JOURNEY.md) · [Personalized lessons](docs/M18-PERSONALIZED-LEARNING.md) · [Daily plan](docs/M20-GUIDED-LEARNING.md)
- **Practise** · [Skill bank](docs/M16-SKILL-BANK.md) · [Vocabulary and grammar](docs/M17-LANGUAGE-STUDIO.md) · [Diagnostics](docs/M19-CONTENT-DIAGNOSTIC.md)
- **Review** · [Connected learning](docs/M12-LEARNING.md) · [AI Coach](docs/UI-COACH-HANDOFF.md)

</details>

| Delivery | Scope |
| --- | --- |
| Implemented | Onboarding, Learning Journey, Learning Hub, Writing, saved sessions, feedback, Mistake DNA, My Progress and Settings |
| Partial | Diagnostics, AI Studio, Speaking, Reading, Listening, Knowledge Hub, Exam Center and Admin Console |
| Planned | Full-length exams, validated grading and a monitored learner pilot |
| Simulated | Browser fixtures and test providers |

Check the [route manifest](src/services/routes.ts) for availability. Some screens require published content, permissions or a configured provider.

## 2. Product screenshots

Select a screenshot to enlarge it. Browser tests use synthetic data.

[Today](tests/today-ui.mjs) · [Journey](tests/journey-ui.mjs) · [public entry](tests/public-ui.mjs) · [route](tests/settings-ui.mjs)

| Learning Journey | Assigned lesson |
| --- | --- |
| [![Today, recommendations and review shortcuts](docs/screenshots/journey.png)](docs/screenshots/journey.png) | [![Practice step in a learning session](docs/screenshots/session.png)](docs/screenshots/session.png) |
| **Assessment and feedback** | **Mistake DNA** |
| [![Annotated essay and correction panel](docs/screenshots/assessment.png)](docs/screenshots/assessment.png) | [![Mistake review and evidence](docs/screenshots/mistake-dna.png)](docs/screenshots/mistake-dna.png) |
| **My Progress** | **Admin Console** |
| [![Skill progress view](docs/screenshots/my-progress.png)](docs/screenshots/my-progress.png) | [![Administrator permissions](docs/screenshots/admin.png)](docs/screenshots/admin.png) |

## 3. Core user journeys

| Step | What learners do |
| --- | --- |
| 1. Set a goal | Choose a target band, daily study time and optional exam date. |
| 2. Choose a lesson | Resume the [daily plan](docs/UI-LEARNING-JOURNEY-HANDOFF.md) or browse the [practice library](docs/screenshots/library-desktop.png). |
| 3. Practise | Save a [Writing draft](docs/screenshots/writing.png), answer [Reading](docs/screenshots/reading-draft.png) or [Listening](docs/screenshots/listening-draft.png) questions, or record a speaking task. |
| 4. Review | Inspect highlighted feedback, preview edits and check [AI Coach](docs/UI-COACH-HANDOFF.md) citations. The submitted version stays unchanged. |
| 5. Check progress | Revisit mistakes with a fresh task. Compare study time across [7 days](docs/screenshots/my-progress.png) or [30 days](docs/screenshots/progress-month.png). |
| 6. Manage data | Change language and goals or confirm an export or deletion request in Settings. |

<details>
<summary>Practice modes, scoring and mobile views</summary>

| Area | Available actions and limits |
| --- | --- |
| [Speaking](docs/M10A-HANDOFF.md) | Time practice without a microphone. Record with consent for [transcripts](docs/screenshots/speaking-transcript.png) and [language feedback](docs/screenshots/speaking-feedback.png). No pronunciation score. |
| [Reading](docs/M10B-HANDOFF.md) and [Listening](docs/M10C-HANDOFF.md) | Review missed answers with passage evidence or transcript replay. Opening a hint starts assisted practice. |
| [Exam Center](docs/M10D-HANDOFF.md) | Resume a timed [mock test](docs/screenshots/mock-tests.png). Only Listening and Reading receive scores. |
| [Vocabulary and grammar](docs/M10E-HANDOFF.md) | Rate due cards and practise with guided drills or independent checks. |
| Mobile progress | Inspect recorded time by [week](docs/screenshots/progress-week-mobile.png) or [month](docs/screenshots/progress-month-mobile.png). |

</details>

## 4. Frontend architecture

```mermaid
flowchart LR
  B["Browser hash and resource IDs"] --> App["App and AuthGate"]
  App -->|Signed out| Public["PublicEntry"]
  App -->|Learner| Shell["AppProvider and lazy learner views"]
  Shell --> L["AppShell or focused workspace"]
  App -->|Admin route| A["AdminAccessView"]
  Public & L & A -.-> Bar["FloatingBar"]
  S["React Context and hooks"] <--> L
  L --> API["Typed API clients"]
  A --> API
  API -->|Same origin| P["Express in development or Nginx in container"]
  P --> G["Java Gateway and BFF"]
  G <-->|OIDC| K["Keycloak"]
  G --> D["Five domain services"]
```

- **Routing** — [App](src/App.tsx) loads views on demand. Validated hash routes reopen saved attempts.
- **Access** — [AuthGate](src/features/auth/AuthGate.tsx) displays the [loading view](docs/screenshots/loading.png) while checking the session.
- **State** — [React Context](src/store/useAppStore.tsx) shares UI state across [drafts](src/features/writing/CatalogWritingView.tsx), [Coach](src/hooks/useSavedCoach.ts) and [preferences](src/hooks/useLearnerPreferences.ts). The server confirms saves and permissions.
- **Navigation** — The [floating header](src/components/layout/FloatingBar.tsx) accepts controls from each workspace.

## 5. Backend integration

| Area | Behavior |
| --- | --- |
| Session | The [API client](src/services/api.ts) uses cookies under `/api/v1`. Each tab requests fresh CSRF tokens sequentially. OAuth tokens stay at the gateway. |
| Reads | The client allows 15 seconds and one eligible retry with bounded `Retry-After`. The [development proxy](server.ts) may time out earlier. |
| Writes | Use revision checks and idempotency keys where required. Reload uncertain saves before retrying. |
| Review | Again, Hard, Good and Easy reschedule due cards. Hard preserves the streak. Free practice leaves the schedule unchanged. |
| Study time | Send activity every 15 seconds while focused. Pause after one idle minute. My Progress requests 60 days. |
| Assessment | Recover status via `GET /assessments/by-attempt/{id}`. Progress may update later. |
| Production | Show unavailable states when service data is missing. Legacy Express AI routes return HTTP 410. |

## 6. Admin Console

[AdminAccessView](src/features/admin/AdminAccessView.tsx) fetches `GET /api/v1/admin/me/permissions` before enabling the [Admin workspace](docs/UI-ADMIN-HANDOFF.md). The server checks every operation.

| Operator task | Integration |
| --- | --- |
| Find revisions | Search up to 200 assigned revisions by title, type, track or status. [Library](docs/screenshots/admin-content.png) · [mobile](docs/screenshots/admin-content-mobile.png) |
| Edit lessons | Add IPA and collocations to word sets. Review guided grammar and independent checks separately. |
| Prepare drafts | [Four-skill templates](src/features/admin/SkillBankTemplates.tsx) require verified rights and a reviewer. Listening also needs a matching WAV. |
| Investigate work | [AI operations](src/features/admin/AiOperationsView.tsx) lists AI and assessment jobs. Eligible retry and cancel commands require operational grants |
| Review spend | Usage summaries and time series show token counts and estimated cost. Unknown amounts remain distinct from zero |
| Manage limits | Budget managers enable or disable policies via `PATCH /admin/ai/quotas/{id}` with a version and reason |
| Investigate incidents | [Operations client](src/services/operations.ts) reads incidents and sends authorized actions. Trace IDs support investigation |
| Manage access and privacy | Review application grants and account requests with separate permissions |
| Publish content | Confirm up to 20 owner Writing drafts. The client submits each one separately and stops on an unconfirmed response. |

- **[RAG evaluation](docs/M7-HANDOFF.md)** — Compare Exact and Hybrid on up to 200 cases. Review 20% of judgments plus every flagged result. Export CSV or JSON. [Desktop](docs/screenshots/rag-benchmark.png) · [Mobile](docs/screenshots/rag-benchmark-mobile.png)
- **[Retrieval preview](docs/M7-HANDOFF.md#admin-rag-follow-up--2026-12-15)** — Publishers should use synthetic text only. Each query can spend embedding budget. Source or query changes invalidate the preview.

Selection, previews and confirmation controls run in the browser. Publication, audit, quotas and review eligibility remain server decisions. Direct upload does not certify rights or independent grading review.

## 7. Design system and accessibility

| Area | Design choices |
| --- | --- |
| Visuals | [Theme tokens](src/index.css) and [study styles](src/styles/study.css) define typography, navy text and blue accents. |
| Mascot | Three.js loads separately, respects reduced motion and falls back to a local image without WebGL. |
| Accessibility | [Shared controls](src/components/common/) support keyboard navigation, visible focus and text labels alongside color. |
| AI Coach | A desktop drawer becomes a full-screen dialog on mobile. Escape closes it. |
| Practice | Skill cards and tabs open the same [library](src/features/learning/PracticeLibrary.tsx). Each page shows eight tasks. |

[Compare 13 reference screens](docs/M20-UI-PARITY.md) · A full assistive technology audit remains open.

Deploy the Content search extension before this UI. The library reads attempt history in batches of 50, so sparse filters can require multiple requests.

## 8. Project structure

```text
src/
  main.tsx, App.tsx   Entry point and route composition
  components/         Shared controls, layouts and the lazy Three.js mascot
  data/               Localized display copy and illustration metadata
  features/           Learner and administrator workflows
  hooks/, store/      Feature coordination and shared state
  services/, types/   API clients, route parsing and data types
  styles/             Shared tokens, study theme and layout rules
public/study/         Skill illustrations and the WebGL fallback image
server.ts             Development server and HTTP proxy
tests/                Browser fixtures and legacy safety checks
ops/                  Nginx configuration and container checks
```

<details>
<summary>Key components and hooks</summary>

- **Studios** · [Loading](src/components/common/StudyLoading.tsx) · [Draft and feedback](src/features/writing/WritingModes.tsx) · [Navigation](src/components/layout/StudioHeading.tsx)
- **Progress** · [Overview](src/features/skill-tree/ProgressOverview.tsx) · [Practice history](src/hooks/usePracticeHistory.ts) · [Recommendations](src/features/dashboard/Recommendations.tsx) · [Weekly totals](src/services/adaptive.ts)
- **Review** · [Word cards](src/features/reading/WordCard.tsx) · [Due ratings](src/features/reading/DueReview.tsx)

</details>

[useStudyTime](src/hooks/useStudyTime.ts) sends a short activity signal through the authenticated API client. [StudyTimeChart](src/features/skill-tree/StudyTimeChart.tsx) reads the separate dashboard series.

## 9. Local development

1. Install Node.js 24 and npm. Place the two repositories side by side.
2. Follow [local setup][setup] and run `./scripts/run-local.sh --backend-only` in the backend.
3. Start the frontend with hot reload.

```sh
npm ci --ignore-scripts
npm run dev
```

Open [localhost:3000](http://localhost:3000). Express uses `PORT` and `BANDUP_GATEWAY_URL` (default `http://127.0.0.1:8080`). **Keep provider keys on the backend.** Vite variables are public.

<details>
<summary>Docker alternative and troubleshooting</summary>

- **Docker** — Leave port 3000 free and run the backend launcher without flags.
- **503** — Check Gateway connectivity. Static Vite preview lacks the authenticated proxy.
- **Login loop** — Match the browser origin to Keycloak redirects and check cookies.
- **Empty library** — Check that eligible tasks are published.

</details>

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

[Pull request CI](.github/workflows/ci.yml) runs these checks, scans for secrets and critical image vulnerabilities, and tests the container. Lint uses TypeScript with `--noEmit`. Vite builds use `envDir: false`.

<details>
<summary>Optional Playwright setup and browser commands</summary>

Install Playwright and Chromium using the [backend instructions](https://github.com/AnhND81225/BandUp_AI_BE). Build the frontend and run these commands from its root. Set `BANDUP_TEST_CHROME` if needed.

```sh
export BANDUP_PLAYWRIGHT_MODULE="$PWD/../BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs"
npm run test:study-ui
node tests/settings-ui.mjs --reading
node tests/settings-ui.mjs --listening
node tests/settings-ui.mjs --coach
node tests/settings-ui.mjs --coach --slow-coach
node tests/settings-ui.mjs --exam
node tests/settings-ui.mjs --m12
node tests/settings-ui.mjs --m20
node tests/settings-ui.mjs --library
node tests/settings-ui.mjs --writing-feedback
node tests/settings-ui.mjs --speaking-feedback
node tests/settings-ui.mjs --progress
node tests/settings-ui.mjs --today
node tests/settings-ui.mjs --diagnostic-bank
npm run test:admin-ui
node tests/settings-ui.mjs --content
node tests/settings-ui.mjs --reading-admin
node tests/settings-ui.mjs --listening-admin
node tests/solo-practice-ui.mjs
node tests/rag-upload-ui.mjs
npm run test:public-ui
npm run test:journey-ui
npm run test:rounded-ui
```

The browser suites use synthetic responses. They cover 18 routes at six widths, keyboard controls, draft recovery and study tracking. The mascot check requires WebGL 2.

</details>

**Paired checks** · Run one command at a time from the backend root.

| Workflow | Command |
| --- | --- |
| [AI Coach](docs/UI-COACH-HANDOFF.md) · [200 offline checks](docs/AI-EVALUATION.md) | `python3 scripts/coach-v6.py` |
| [Registration and recovery](docs/M20-GUIDED-LEARNING.md) | `python3 scripts/local-check.py --auth-onboarding` |
| [Reading and Listening](docs/M16-SKILL-BANK.md) | `python3 scripts/local-check.py --skills-e2e` |
| [Speaking and recording](docs/M10A-HANDOFF.md) | `python3 scripts/local-check.py --speaking-e2e` |
| [Mock Tests](docs/M10D-HANDOFF.md) | `python3 scripts/local-check.py --exam-e2e` |
| [Adaptive learning and progress](docs/M18-PERSONALIZED-LEARNING.md) | `python3 scripts/local-check.py --adaptive-e2e` |

The skills and exam checks require macOS with the Daniel voice installed. Speaking uses a virtual microphone and simulated providers.

Browser fixtures use the local build. Docker checks clean up temporary image tags and preserve personal images and volumes.

For isolated integration with simulated providers, run `python3 scripts/local-check.py --frontend --operations --speaking` in the backend.

## 11. Deployment

1. Update [Learning Profile and AI Tutor][status]. Apply Profile V12 for language and V13 for Hard and study time.
2. Verify language changes, a due review, the dashboard and both progress ranges.

3. Build the [Nginx image](Dockerfile) with `docker build -t bandup/frontend:local .`. [Nginx](ops/nginx.conf) proxies same-origin requests. Keep management endpoints private.

[Manual GHCR workflow](.github/workflows/release-staging.yml) · [Compose overlay][compose] · [TLS and staging][ops]

Production deployment remains unverified.

## 12. Known limitations and roadmap

- Studio coverage depends on content rights, review and provider configuration.
- Study time can undercount passive reading, playback or network loss. Streaks count assessed days.
- Score calibration, full exam coverage, live AI quality and a learner pilot remain open.

[Earlier route notes][routes] · [Current backend status][status]

[master]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/MASTER.md
[status]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/STATUS.md
[journey]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/M11-JOURNEY.md
[setup]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/LOCAL-SETUP.md
[ops]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/M9-OPERATIONS.md
[routes]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/M8-ROUTES.md
[compose]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/infra/compose.frontend.yaml
