# Learning Journey · 16 December 2026

The learner sees their profile target and four suggested stages on #today. Each stage opens independently. An active timed exam takes priority, then the next lesson in a saved plan (active before ready). The learner can switch stages without losing the plan.

| Practice milestone | Source |
| --- | --- |
| Submit a diagnostic or transfer check | A submitted attempt in recent diagnostic history |
| Complete a study plan lesson | Dashboard completed task count or a completed task in this plan |
| Record a skill result | At least one measurement with evidence |
| Submit a timed exam | Submitted exam in available history |

The milestones describe recorded practice. They do not estimate a band or establish mastery. History lists are limited by the API, so older submissions can fall outside the window. The UI stores no new progress state. A missing history response leaves that stage unknown. Plan and dashboard reads can recover independently. The learner controls plan generation, duration and task selection.

The learning record disclosure retains activity counts, measurements, dated achievements, feedback and eligible grammar practice links. My Progress and Mistake DNA remain directly accessible.

## Verification

Use the existing synthetic Chrome harness with a Vite build using `envDir: false`. Run `node tests/journey-ui.mjs` and `node tests/settings-ui.mjs --all-routes`. Screenshots are written to `artifacts/journey/`. No live identity, production content or provider calls are needed.
