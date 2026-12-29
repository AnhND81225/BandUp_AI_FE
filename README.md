# BandUp AI Frontend

[Backend](https://github.com/AnhND81225/BandUp_AI_BE) · [Local setup][setup] · [Project guide][master] · [Engineering status][status] · [Journey rules][journey]

## 1. Product overview

BandUp AI helps IELTS learners decide what to practise today and whether a correction has stuck. A learner can resume a saved essay, review a passage cited in feedback and try the same skill on a fresh task. Learning Journey shows the next lesson. My Progress shows the evidence behind it.

**React 19 · TypeScript · Vite 8 · Tailwind CSS 4**

This checkout includes [M12 connected learning](docs/M12-LEARNING.md) and [M13 Adaptive Journey](docs/M13-JOURNEY.md) with [M15 Coach evidence](docs/UI-COACH-HANDOFF.md). [M16](docs/M16-SKILL-BANK.md) adds four themed sets of editable practice templates and four personal roleplays in Speaking Studio. [M17 Vocabulary and Grammar](docs/M17-LANGUAGE-STUDIO.md) adds personal word cards, recall statistics and level-based exercises.

[M18 Personalized Learning Intelligence](docs/M18-PERSONALIZED-LEARNING.md) shows one next step for the selected session length. Active lessons come first, followed by assigned work. Without an assignment, the learner can start a diagnostic, review due words or practise a repeated grammar pattern. [M19 Diagnostic Studio](docs/M19-CONTENT-DIAGNOSTIC.md) lets authors check coverage and prepare diagnostic drafts for independent review. Learners can filter published checks and see correct, incorrect and skipped answers by skill.

[M20 guided learning](docs/M20-GUIDED-LEARNING.md) prepares a daily plan from saved preferences and lets learners choose English or Vietnamese at first use, in navigation or in Settings. The account preference applies on the next load on other devices. AI Coach and revision prompts request explanations in that language. IELTS tasks, examples and source quotations stay in English. Today pairs the daily mission and the interactive 3D mascot with a goal summary. **Recommended for you** brings back unfinished practice and highlights a skill to work on. **View details** opens the full journey. Review offers four ratings, and My Progress separates active study time from assessed attempts.

The [route manifest](src/services/routes.ts) records availability. A working screen can still require published content, permissions or a configured provider.

| Status | Meaning | Scope |
| --- | --- | --- |
| IMPLEMENTED | Executable application path | Onboarding, Learning Journey, Learning Hub, Writing, saved sessions, assessment review, Mistake DNA, My Progress and Settings |
| PARTIALLY IMPLEMENTED | Working subset with explicit limits | Diagnostic, AI Studio, Speaking, Reading, Listening, Knowledge Hub, Exam Center and Admin Console |
| PLANNED | Target without a verified delivery here | Full-length IELTS simulation, externally validated grading and a monitored learner pilot |
| MOCKED | Fixtures or simulation only | Browser test responses and simulated providers |

## 2. Product screenshots

These are captures of the running frontend with synthetic accounts and API responses from the [Today](tests/today-ui.mjs), [Journey](tests/journey-ui.mjs), [public entry](tests/public-ui.mjs) and [route](tests/settings-ui.mjs) browser checks. They demonstrate the interface only. Select an image for full resolution.

| Learning Journey | Assigned lesson |
| --- | --- |
| [![Today, recommendations and review shortcuts](docs/screenshots/journey.png)](docs/screenshots/journey.png) | [![Practice step in a learning session](docs/screenshots/session.png)](docs/screenshots/session.png) |
| **Assessment and feedback** | **Mistake DNA** |
| [![Annotated essay and correction panel](docs/screenshots/assessment.png)](docs/screenshots/assessment.png) | [![Mistake review and evidence](docs/screenshots/mistake-dna.png)](docs/screenshots/mistake-dna.png) |
| **My Progress** | **Admin Console** |
| [![Skill progress view](docs/screenshots/my-progress.png)](docs/screenshots/my-progress.png) | [![Administrator permissions](docs/screenshots/admin.png)](docs/screenshots/admin.png) |

## 3. Core user journeys

1. **Set a goal.** Choose a target band, an optional exam date and daily practice time. Prepare a lesson or skip setup and return later. A target stays separate from assessed ability.
2. **Choose a lesson.** [Learning Journey](docs/UI-LEARNING-JOURNEY-HANDOFF.md) shows stages toward the target, a daily plan and a study streak. Choose a time budget or resume an assigned step. Returning from an exercise uses the assignment version confirmed by the server. The mission explains repeated mistakes and lessons carried over from yesterday. A missing reviewed task can leave a step unavailable.
3. **Submit work.** Open Writing Task 1 or 2, edit a revision and check the save state. The [Draft view](docs/screenshots/writing.png) keeps the prompt beside the editor. Guided practice offers numbered outline prompts and optional notes. Open Tools and history for saved status, earlier drafts and the attempt link. The word count and remaining words update against the task minimum as you write. The progress bar does not change submission rules. Start, pause or reset the optional practice timer without submitting. Submission freezes that version. Without a selected attempt, Choose a writing task opens the Writing library directly. Feedback on a draft explains how to submit and leaves the editor open. Once submitted, choose Feedback or Inspect feedback to see the saved revision. In [Reading](docs/screenshots/reading-draft.png) and [Listening](docs/screenshots/listening-draft.png), select a question number or jump to the first unanswered question. After grading, Review mistakes opens the first incorrect or skipped answer. Only Reading groups results by paraphrase and distractor. Reading lets you focus on a paragraph and return to a question from its highlighted evidence. Opening Hint selects assisted practice. Listening places playback above the questions. Each graded answer includes its transcript excerpt and replay control. Learning Hub starts with four skill cards. Choose a skill to open its [practice library](docs/screenshots/library-desktop.png). Search Reading, Listening and Writing by title or learning objective, then filter by difficulty and progress. Resume a draft or review the latest submission for that exact version. Clear the filters to see recent attempts, including older versions. Speaking supports topic search and Part selection before timing. Knowledge Hub groups optional vocabulary fields under Optional details. Mock Tests shows the duration and timer rules before you confirm a new exam.
4. **Review feedback.** Choose Review to open the due queue. Previous and Next move between unrated cards without changing the schedule. Flip a vocabulary card to reveal its meaning and see the last saved rating when available. Only a confirmed Again, Hard, Good or Easy review changes its schedule. Return to the assessment while processing continues. Select a highlighted passage or a comment to inspect the explanation, hints and guided correction. When the server supplies an exact replacement, Apply fix previews it locally and selects the next available suggestion. Select a fixed passage to undo its change. Compare Original and Revised, then use Download revision to keep a UTF-8 text file. Leaving or refreshing the review clears the preview. The submitted version and score stay unchanged. Practise your own correction opens the guided check. Only that check sends a correction. The summary, criteria, sources and assessment history follow the essay. Draft returns to the read-only submission. Start a linked reattempt for a new version. [AI Coach](docs/UI-COACH-HANDOFF.md) uses a saved guided Writing attempt for personalized replies. Expand Sources on a verified reply to read the cited excerpts. The separate reference search lets you compare up to five matches across skills without sending a chat message.
5. **Check the skill again.** Mistake DNA groups findings. A guided correction starts repair. Fresh independent checks on separate dates supply evidence for resolution and mastery. My Progress brings together milestones, study time, four skill shortcuts and focus areas. Open **Assessment details** under the shortcuts for independent checks and dates when coverage is available. My Progress highlights the suggested studio on one of four skill cards based on recent misses, overdue checks and missing evidence. The count shows how many skills have assessed work. The seven-day total counts assessed attempts and shows a dash when a studied day lacks detail. Switch between the [7-day chart](docs/screenshots/my-progress.png) and [30-day calendar](docs/screenshots/progress-month.png) to compare recorded time with the previous period. Select a date for its exact duration. On mobile, see the [week](docs/screenshots/progress-week-mobile.png) and [month](docs/screenshots/progress-month-mobile.png). A focused study tab pauses tracking after one minute without input. Milestones and skill accuracy stay separate from IELTS bands.
6. **Manage account data.** Settings groups language, target band and exam date with learning preferences. Language changes save separately. Settings supports explicit legacy import and confirmed export or deletion requests. Export completion requires a final manifest. Deletion goes through controlled processing.

| Practice area | Available interaction and limits |
| --- | --- |
| [Speaking](docs/M10A-HANDOFF.md) | Three timed practice topics with sample openers. The timer uses no microphone. Open Record and review for seven roleplay scenarios or a personal topic, consent, private recording, [transcript review](docs/screenshots/speaking-transcript.png) and [language feedback](docs/screenshots/speaking-feedback.png). With saved audio and timestamps, select a word to replay from that point. Duration, recognized words per minute and recognition confidence describe the transcription. The review includes the next step and sources. No pronunciation score |
| [Reading](docs/M10B-HANDOFF.md) and [Listening](docs/M10C-HANDOFF.md) | Published tasks, saved answers and review. Listening shadowing playback stays on the device |
| [Exam Center](docs/M10D-HANDOFF.md) | Filter [Mock Tests](docs/screenshots/mock-tests.png) by Listening and Reading or all four skills. Confirm section order and duration before starting. Choices save immediately. Writing autosaves after a short pause. Stop recording before the deadline. Resume a timed attempt or reopen saved results. Only Listening and Reading are scored. Expand Practice options and Assessment history for other work. |
| [Vocabulary and Grammar](docs/M10E-HANDOFF.md) | Save personal words from four skills, review by topic and track self-rated recall. Guided drills use approved lessons. Independent grammar checks feed progress |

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

[App](src/App.tsx) selects lazy feature views. Hash routes carry validated resource IDs so a saved attempt can be reopened. [AuthGate](src/features/auth/AuthGate.tsx) resolves session access. The [loading view](docs/screenshots/loading.png) stays visible during the session check so learners avoid a flash of the public page. A direct link to an unselected lesson offers Today and assessment history. Admin-only users can reach authorized tools without completing learner onboarding.

The [floating header](src/components/layout/FloatingBar.tsx) accepts controls from its caller and has no dependency on learner context. Public and Admin screens use device language. Learner screens save language through the profile service. [React Context](src/store/useAppStore.tsx) holds shared UI state. Feature hooks manage [drafts](src/hooks/useSavedDraft.ts), [coach conversations](src/hooks/useSavedCoach.ts) and [preferences](src/hooks/useLearnerPreferences.ts). The server owns saved revisions, results and access decisions. A browser recovery copy cannot confirm a successful save.

## 5. Backend integration

- **Session.** The [API client](src/services/api.ts) sends same-origin cookies under `/api/v1` and obtains CSRF headers from `/auth/csrf` for writes. Within one tab, the frontend waits for each CSRF response header before requesting the next token so a study pulse and a submission cannot initialize competing cookies. Each write still obtains its own token response and is never replayed automatically. The Java Gateway handles OAuth tokens and relay. The browser keeps no bearer token in local storage.
- **Reads.** Views distinguish loading, unavailable content and failed requests. The client uses a 15-second timeout and allows one retry for eligible transient reads with a bounded `Retry-After`. The [development proxy](server.ts) can time out earlier.
- **Writes.** Commands use revision checks and idempotency keys where required. After a conflict or an uncertain submission, reload saved state before another write. The client does not blindly replay mutations.
- **Scheduled review.** After revealing a due card, choose Again, Hard, Good or Easy. Hard means recall took effort. The server shortens future intervals while keeping the recall streak. Free practice never reschedules a card.
- **Active study time.** The focused study view sends `POST /profile/study-time` every 15 seconds after interaction. The request carries only a server cursor after the first signal. `GET /profile/dashboard` defaults to seven local dates. My Progress requests `?studyDays=60` once for both ranges through today. Daily averages include zero days. Goal counts use the current daily target when available. A seven-day response supports the chart alone. Invalid or incomplete dates show as unavailable.
- **Asynchronous results.** Use `GET /assessments/by-attempt/{id}` to recover assessment status. My Progress can update later as the backend processes the result event.
- **Simulation boundary.** Production routes use service APIs or show unavailable states. No production learning endpoint was identified that substitutes fixture results. Legacy Express AI endpoints return HTTP 410. Development and production use the same lazy studio routes. The old prototype screens and their fixture store have been removed.

## 6. Admin Console

[AdminAccessView](src/features/admin/AdminAccessView.tsx) loads `GET /admin/me/permissions`. The [Admin workspace](docs/UI-ADMIN-HANDOFF.md) presents seven sections below a shared floating header. Controls wait for a verified snapshot. The server checks each operation independently. Paths below are relative to `/api/v1`.

| Operator task | Integration |
| --- | --- |
| Find assigned revisions | Open Content → [Library](docs/screenshots/admin-content.png) on desktop or [mobile](docs/screenshots/admin-content-mobile.png). Search titles and combine type, exam track and status filters. Manage jumps to the matching saved revision. Counts and filters cover up to 200 assigned revisions from `GET /admin/content/items` |
| Edit language material | Set a shared topic for a Reading word set, add IPA and collocations, or edit guided Grammar material and the separate check before review |
| Prepare practice drafts | [Four-skill templates](src/features/admin/SkillBankTemplates.tsx) loads `GET /admin/content/bank/templates` for authors. Each save needs verified display rights and a reviewer. Listening also needs a matching WAV |
| Investigate work | [AI operations](src/features/admin/AiOperationsView.tsx) lists AI and assessment jobs. Eligible retry and cancel commands require operational grants |
| Review spend | Usage summaries and time series show token counts and estimated cost. Unknown amounts remain distinct from zero |
| Manage limits | Budget managers enable or disable policies via `PATCH /admin/ai/quotas/{id}` with a version and reason |
| Investigate incidents | [Operations client](src/services/operations.ts) reads incidents and sends authorized actions. Trace IDs support investigation |
| Manage access and privacy | Review application grants and account requests with separate permissions |
| Publish content | Select a bank or open Advanced content workflows for assigned reviews and source rights. Use AI documents for indexing and Writing imports for owner practice. Owner Writing batches require explicit confirmation and use sequential single-item requests for up to 20 drafts |

For [RAG evaluation](docs/M7-HANDOFF.md), open Content → Advanced content workflows → Evaluation and release gates. Import 1–200 non-private drafts for independent review, then compare Exact and Hybrid. The [desktop](docs/screenshots/rag-benchmark.png) and [mobile](docs/screenshots/rag-benchmark-mobile.png) examples use synthetic data. Filter by skill or flow and download summary CSV or JSON. Editors can also export case IDs. The assigned reviewer checks 20% of judgments plus all flagged results. AI usage shows measured job latency and estimated cost where available. The full baseline and new thresholds remain pending.

For a source check, open Content → Advanced content workflows → Test retrieval with publisher access. Use synthetic text only. Each submitted query can spend embedding budget. Changing the query or retrieval settings clears the previous preview. The client rejects mismatched policies, inconsistent result counts and incomplete evidence. Refreshing documents, uploading, retrying or removing a source invalidates earlier results, including late responses. Submit again explicitly to inspect current evidence. See the [RAG verification steps](docs/M7-HANDOFF.md#admin-rag-follow-up--2026-12-15).

Selection, previews and confirmation controls run in the browser. Publication, audit, quotas and review eligibility remain server decisions. Direct upload does not certify rights or independent grading review.

## 7. Design system and accessibility

[Theme tokens](src/index.css) define semantic surfaces, text, borders and status colors with Inter Tight from Google Fonts and bundled Plus Jakarta Sans as fallback. The [study theme](src/styles/study.css) uses navy text, blue accents, a floating navigation bar and illustrated practice cards. The public page uses a canvas glow and the supplied interactive Three.js mascot. The model loads separately on the landing page, dashboard and studios, respects reduced motion and falls back to a local image when WebGL is unavailable. [Shared controls](src/components/common/) include action buttons, text-labelled status badges, route error boundaries and mobile drawers. Keep links keyboard-accessible, preserve visible focus and pair color with readable status text. The navigation menu exposes all available destinations, including AI Studio and authorized Admin access. AI Coach opens in a right-hand drawer on desktop and a full-screen dialog on mobile. Escape closes the active dialog. The [screen comparison](docs/M20-UI-PARITY.md) maps all 13 reference views to production and explains where live workflows differ. Today ends with review shortcuts. Choose **View details** in Journey to see the goal, activity, lesson options and learning record in place of the shortcuts. Practice cards and skill tabs open the same destination. All returns to the four cards. Only `#learning-hub?skill=writing` loads the Writing catalog and saved essays. [PracticeLibrary](src/features/learning/PracticeLibrary.tsx) combines published Content pages with the current learner’s attempt summaries. It reads history in batches of 50 and displays eight matching tasks per page. Long histories and sparse progress filters can require multiple requests. Deploy the Content search extension before this UI. Mock Tests filters reviewed exams by section count. Browser checks cover selected widths. A full assistive-technology audit remains open.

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

[StudyLoading](src/components/common/StudyLoading.tsx) covers session, profile, route and studio loading. [WritingModes](src/features/writing/WritingModes.tsx) connects Draft and Feedback through the existing saved-attempt routes. [StudioHeading](src/components/layout/StudioHeading.tsx) provides a shared return to Practice. [ProgressOverview](src/features/skill-tree/ProgressOverview.tsx) combines dashboard evidence with exam history through [usePracticeHistory](src/hooks/usePracticeHistory.ts). Today uses the same hook. [Recommendations](src/features/dashboard/Recommendations.tsx) reads up to 50 recent attempt summaries and uses dashboard coverage to suggest at most three distinct skills. It excludes tasks in the current plan from draft links. [WordCard](src/features/reading/WordCard.tsx) presents both practice modes. [DueReview](src/features/reading/DueReview.tsx) owns rating submissions and checks the returned revision. [studyWeek](src/services/adaptive.ts) builds the shared date range for Today and My Progress and returns a nullable total when evidence is incomplete.

[useStudyTime](src/hooks/useStudyTime.ts) sends a short activity signal through the authenticated API client. [StudyTimeChart](src/features/skill-tree/StudyTimeChart.tsx) reads the separate dashboard series.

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

[Pull request CI](.github/workflows/ci.yml) runs these checks, scans for secrets and critical image vulnerabilities, and exercises the container. The lint script runs TypeScript with `--noEmit`. The Vite configuration sets `envDir: false` so `npm run build` skips environment files. Lazy route imports defer feature code until needed.

For optional browser checks, install Playwright and Chromium using the [backend instructions](https://github.com/AnhND81225/BandUp_AI_BE). After building this frontend, run the following in the frontend root. Set `BANDUP_TEST_CHROME` to a local Chrome executable if needed.

```sh
export BANDUP_PLAYWRIGHT_MODULE="$PWD/../BandUp_AI_BE/scripts/browser/node_modules/playwright/index.mjs"
npm run test:study-ui
node tests/settings-ui.mjs --reading
node tests/settings-ui.mjs --listening
node tests/settings-ui.mjs --coach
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

`npm run test:study-ui` runs two Playwright suites against the built frontend with synthetic responses. They cover all four ratings, keyboard controls, lost focus, inactivity, connection failures and daily chart selection. Run `npm run test:rounded-ui` for all 18 routes at six widths, the Writing timer, draft protection, highlighted comments, Settings and the Admin tabs. The Today check requires WebGL 2 and verifies the live Three.js canvas, practice navigation, unavailable history and active exam priority. The Reading and Listening suites check paragraph focus, answer counts, playback layout and transcript gating. For the [paired Reading and Listening check](docs/M16-SKILL-BANK.md), run `python3 scripts/local-check.py --skills-e2e` alone from the backend on macOS with the Daniel voice installed. It exercises the published fixtures, real browser audio, offline draft recovery, independent and assisted practice and the resulting study record. Desktop and mobile screenshots are in the backend’s `artifacts/skills/`. The Coach suite checks history, drafts, full screen and mobile recovery.

For [AI Coach](docs/UI-COACH-HANDOFF.md), run `python3 scripts/local-check.py --coach-e2e` alone from the paired backend. Playwright checks the guided draft, saved reply, source quote, account isolation and withdrawal with a simulated provider. Screenshots go to the backend’s `artifacts/coach/`. Run `python3 scripts/coach-browser.py --quality` in the backend for 30 simulated English and Vietnamese turns in one thread. See `artifacts/coach-quality/` there for screenshots and per-turn timings. The frontend fixture checks that a failed refresh hides unverified replies while preserving the question and draft. If a follow-up was already accepted, refresh recovers it without resending.

For [Mock Tests](docs/M10D-HANDOFF.md), run `python3 scripts/local-check.py --exam-e2e` alone from the paired backend on macOS with the Daniel voice installed. Playwright uses published synthetic exams, a virtual microphone and a disposable stack. It checks recovery, section locks, saved responses, results, ownership and expiry. Screenshots go to the backend’s `artifacts/exams/`.

For [Adaptive Learning and Progress](docs/M18-PERSONALIZED-LEARNING.md), run `python3 scripts/local-check.py --adaptive-e2e` alone from the paired backend. The isolated Playwright flow follows a new learner from setup through a diagnostic, two transfer exercises and Progress. Desktop and mobile captures go to the backend’s `artifacts/adaptive/`. Planned minutes and recorded study time are separate measures.

For [Speaking and recording](docs/M10A-HANDOFF.md), run `python3 scripts/local-check.py --speaking-e2e` alone from the paired backend. Playwright uses a virtual microphone with real browser recording and private storage. It checks permission denial, consent, playback, transcript correction, follow-up, saved feedback and deletion. Speech recognition and AI use simulated providers. The backend saves 13 desktop and 13 mobile screenshots in `artifacts/speaking/`.

For the first learner session, run `python3 scripts/local-check.py --auth-onboarding` from the paired backend checkout with the repositories side by side. It builds this frontend, drives registration and recovery through Keycloak with a local mail sink and verifies a saved diagnostic against the learner’s assigned lesson. It also saves a Task 2 draft before logout, resumes the same attempt in a fresh browser context after password reset and checks one submission, simulated feedback and a saved guided correction after reload. See [guided learning](docs/M20-GUIDED-LEARNING.md) for the completion rules. Screenshots are in the backend’s `artifacts/auth-onboarding/`.

For isolated service integration run `python3 scripts/local-check.py --frontend --operations --speaking` from the backend root with Docker and the backend prerequisites. This uses synthetic identities and simulated providers.

## 11. Deployment

Before publishing the frontend, update [Learning Profile and AI Tutor][status]. Learning Profile requires Flyway V12 for the saved language and V13 for Hard and active time. Verify a language change, a due review and the default dashboard and both Progress ranges with a test account.

`docker build -t bandup/frontend:local .` builds the [non-root Nginx image](Dockerfile). [Nginx](ops/nginx.conf) serves static files and proxies same-origin requests without upstream replay. Keep internal and management endpoints private. The [manual image workflow](.github/workflows/release-staging.yml) publishes to GHCR. See the [paired Compose overlay][compose] and [operations runbook][ops] for TLS and staging requirements. A running production deployment remains unverified.

## 12. Known limitations and roadmap

M10 studio coverage varies with content rights, review and provider configuration. M11 plans depend on eligible tasks and saved evidence. A study streak counts assessed days. Recorded time may undercount long periods of passive reading, audio playback or network loss. A zero means no whole seconds were recorded, including dates before tracking began. Calibrated scores, a complete exam, live provider quality and a learner pilot require further evidence. Earlier [route integration notes][routes] describe the M8 baseline. Use the current manifest and [backend status][status] for later changes.

[master]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/MASTER.md
[status]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/STATUS.md
[journey]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/M11-JOURNEY.md
[setup]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/LOCAL-SETUP.md
[ops]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/M9-OPERATIONS.md
[routes]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/docs/engineering/M8-ROUTES.md
[compose]: https://github.com/AnhND81225/BandUp_AI_BE/blob/da63f8b77016d3e239c49d71206a376803c6b51f/infra/compose.frontend.yaml
