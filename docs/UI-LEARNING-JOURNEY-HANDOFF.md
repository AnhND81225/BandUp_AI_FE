# Learning Journey — 11/12/2026

Branch `codex/learning-journey` starts from merged main `0c67d4b` (Admin styling PR31). Work is isolated at `/tmp/bandup-learning-journey`; the original checkout's in-progress Admin/RAG changes are untouched.

## Experience

Dashboard now opens as Learning Journey, keeping `#today` and the same deferred page module. A violet next-step hero prioritizes ACTIVE tasks, then READY tasks. Its ring reports completed tasks in this plan, never mastery or IELTS readiness. Completing all tasks changes the hero to a factual completion message. The path displays the actual ordered task list, with distinct completed, in-progress, ready and skipped states. It adds no artificial locks or required sequence.

The milestones panel renders existing server `Skill.achievements` with skill labels and recorded dates. No client XP, streaks, badges, achievement persistence, score claims or sample results are introduced. Unknown/empty/error states remain explicit. Existing goal/completed-task/evidence-count cards are retained and compact on small screens. Measurement details are progressively disclosed to reduce management-style text. Sidebar, back links and contextual copy use Learning Journey consistently.

Plan selection, generation, task navigation and owner-scoped recovery use the existing APIs and keys. Duration selection clears stale dashboard data while fetching; loading disables plan generation until a saved response or an error is available. Native auth, all 18 route keys, service boundaries, consent, task submission and independent-mastery rules remain unchanged. No dependencies, backend, owner-stack startup, environment files or providers are touched.

Owner layout correction: the whole overview group (target, completed tasks, skills with records, Skills you’re building and Mistake DNA) now appears directly below the greeting and above the hero/path. DOM and visual order match, including on mobile; the dedicated browser suite asserts that order at all six widths.

Owner spacing correction: reduced Dashboard gaps, summary-card minimum height, hero padding/ring size and task spacing. Desktop task actions sit beside the task text; the milestone panel follows the full-width path instead of leaving a vacant side rail. Mobile progress becomes a compact inline status. Re-ran the six-width Journey browser suite, lint and the env-free build; all PASS.

Owner typography follow-up: every shared text token, including the default sans and former mono token, now resolves to Nunito. Replaced the previous three Google text-font families with Nunito regular/italic weights 400–800 and retained Material Symbols for icons. Browser fixtures permit only the existing read-only Google font assets in addition to synthetic APIs. Settings checks assert regular and bold font faces actually load; route checks assert Nunito on body/headings. Public and Journey suites pass with the font assets enabled, and refreshed screenshots have been visually inspected.

## Verification

- TypeScript lint and format check PASS; production build with Vite `envDir:false` PASS.
- API 44, Admin 7 and legacy safety 4 checks PASS.
- New `test:journey-ui` PASS with synthetic HTTP fixtures: six widths 320/390/768/1024/1440/1680, no horizontal clipping, actual milestone and count rendering, active-before-ready priority, exact owner-scoped task selection, duration/CSRF/idempotent plan creation, fully completed plan, empty task bank, loading/unknown counts, error and refresh recovery, progress navigation and reduced motion.
- Existing combined Settings/rounded suite PASS: 108 route/width combinations, 21 Admin tab/width combinations, original Dashboard shortcuts, save/revision/CSRF, consented import, privacy controls, logout, mobile drawer focus and Speaking consent.
- Zero runtime errors and unexpected API calls in the dedicated Journey check. Screenshots at `artifacts/journey/journey-1440.png` and `journey-390.png` were visually inspected; synthetic learner data only. Current screenshots load the Nunito and Material Symbols assets; provider/identity requests remain synthetic or blocked.

Run the browser suite with the existing Playwright module through `BANDUP_PLAYWRIGHT_MODULE` and Chrome through `BANDUP_TEST_CHROME` if needed. All browser checks serve the built app directly with synthetic APIs, without running the owner stack or loading secret env files.

## Review and backout

Frontend-only review checkpoint. No merge, deployment or M10b. Revert the frontend commit to restore Today's Plan; no data, API or environment rollback is necessary. XP/streak/reward mechanics would require separately designed authoritative backend state before being presented as learner achievements.

## 2026-12-14 layout and recovery update

The three overview counts precede the next lesson. The task path now comes before the supporting panels on narrow screens. Journey previews up to three measured skills and three recent patterns. My Progress retains the full measurements, and Mistake DNA opens the saved evidence. The completion ring only reflects this plan.

The dashboard and saved plan load independently. Changing the duration reloads the plan only. An unavailable record does not hide a loaded plan, and an unavailable plan does not erase the record. After a failed plan read, refresh the saved data before generating. Duration, refresh and lesson selection are disabled during generation. A subject change resets the view. Existing endpoints and owner-scoped selection keys are unchanged.

The synthetic journey browser suite covers six widths, saved active-task priority, plan generation, partial failures in either direction, recovery, Mistake DNA and My Progress navigation. Real learner data and providers are outside this verification.
