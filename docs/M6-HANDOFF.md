# M6 adaptive learning frontend

Scope: M6 only on new m6-adaptive branch, paired with BandUp_AI_BE M6 / issue9. M1–M5 paired PR4–8 are already merged in main. Stop before M6 merge/deploy/M7.

Today, Mistake DNA, Skill Tree, Diagnostic and Learning Session read owned Profile/Practice/Content/Assessment APIs. Removed demonstration progress, scores, preselected diagnostic answers and hardcoded lesson completion on these screens. Existing theme/layout primitives,18 routes and deferred route imports remain.

Today supports server plans for5/15/30/60 minutes with actual tasks/reason codes/pending states. Lesson start binds a fresh independent attempt; skip/complete use idempotency and expected plan version, server outcome controls completion. Writing resumes the exact assigned attempt. Diagnostic answers begin blank, save/version/restore on server, lock at submit, disclose outside help and partial/unassessed writing; hints are unavailable during assessment. Skill accuracy is explicitly objective and separate from the IELTS target band. Historical gate records do not override current evidence. Mistake detail uses owned, source-checked evidence and real dated denominators.

Job/evidence/model/lesson errors are surfaced; no fake success fallback. API429 exposes a validated Retry-After interval without automatically replaying mutations. Owner-specific local selection keys do not grant access; backend remains authoritative. Refresh/reload does not silently discard visible unsaved answer edits.

Validation: lint/build/API/Admin/legacy tests, paired backend real Chrome/Keycloak/Compose synthetic-provider checks, source scan and npm production audit; exact results/PR CI in final handoff. Canonical rules, API/event contracts, migrations and release gates live in the BE docs/engineering/M6-HANDOFF.md. Production corpus and grading review plus final API-key integration remain pending. No paid provider key is read or embedded in FE.
