# M6 adaptive learning frontend

Scope: M6 only on new m6-adaptive branch, paired with BandUp_AI_BE M6 / issue9. M1–M5 paired PR4–8 are already merged in main. Stop before M6 merge/deploy/M7.

Today, Mistake DNA, Skill Tree, Diagnostic and Learning Session read owned Profile/Practice/Content/Assessment APIs. Removed demonstration progress, scores, preselected diagnostic answers and hardcoded lesson completion on these screens. Existing theme/layout primitives,18 routes and deferred route imports remain.

Today supports server plans for5/15/30/60 minutes with actual tasks/reason codes/pending states. Lesson start binds a fresh independent attempt; skip/complete use idempotency and expected plan version, server outcome controls completion. Writing resumes the exact assigned attempt. Diagnostic answers begin blank, save/version/restore on server, lock at submit, disclose outside help and partial/unassessed writing; hints are unavailable during assessment. Skill accuracy is explicitly objective and separate from the IELTS target band. Historical gate records do not override current evidence. Mistake detail uses owned, source-checked evidence and real dated denominators.

Job/evidence/model/lesson errors are surfaced; no fake success fallback. API429 exposes a validated Retry-After interval without automatically replaying mutations. Owner-specific local selection keys do not grant access; backend remains authoritative. Refresh/reload does not silently discard visible unsaved answer edits.

Validation: lint/build/API/Admin/legacy tests, paired backend real Chrome/Keycloak/Compose synthetic-provider checks, source scan and npm production audit; exact results/PR CI in final handoff. Canonical rules, API/event contracts, migrations and release gates live in the BE docs/engineering/M6-HANDOFF.md. Production corpus and grading review plus final API-key integration remain pending. No paid provider key is read or embedded in FE.

## My Progress follow-up · 2026-12-14

My Progress uses the existing owned dashboard response. The summary counts completed plan tasks and skills whose overall state is MASTERED. A skill counts once for review if any of its measurements is REVIEW_DUE. The activity chart shows up to seven recorded study dates in chronological order. Gaps do not create zero scores. The first three returned patterns link through to Mistake DNA via the shared action.

Skill Tree keeps each track and difficulty separate. Only non-null accuracy gets a meter. Past achievements do not determine current status. A failed first load offers retry without invented counts, while a failed refresh identifies previously loaded results. Account changes reset the view.

Run the rounded browser suite with synthetic fixtures for mixed contexts, missing scores, failed load, retry, empty activity and navigation to Mistake DNA and Diagnostic.

## Exam Center · 2026-12-14

Exam Center reads the latest 50 owned evaluation records. It enriches titles from up to 50 recent practice attempts. If metadata is unavailable, type and date remain available and the assessment can still be opened. Filters apply to the loaded records only.

Writing links carry both attempt and evaluation IDs, including older revisions. For exact-choice work the Diagnostic & Transfer screen fetches by attempt, so Exam Center shows only the newest revision for each such attempt and uses the existing subject-scoped selection key. Assessment details and feedback availability remain server-checked on the destination screen.

Full four-skill mock exams and band predictions are outside this change. The rounded browser suite covers filtering, empty history, refresh after failure and both result destinations with synthetic data.
