# M20 guided learning

Choose a goal, add an exam date if known and pick daily minutes. Prepare my lesson saves preferences and requests a plan with the returned revision. Retry reuses the plan key in the current screen. Opening Learning Journey reads saved progress. Skip setup leaves the profile incomplete. After an assigned task changes state, its server response updates the session selection. Returning from the studio still checks the exact plan version, task state and attempt.

## Choose an activity

Today shows the next action, Journey, Skills and Review. Open **View details** in Journey for the goal, activity, stages, session duration and learning record. Close details to restore the shortcuts. Reminders and active exam handling remain independent of that toggle.

The [shared header](../src/components/layout/FloatingBar.tsx) contains different actions for public visitors, learners and operators. Today, Practice, Review, Mock Tests and Progress keep the existing hashes `#today`, `#learning-hub`, `#knowledge-hub`, `#exam-center` and `#my-progress`. Review adds `?study=due` to the Knowledge Hub hash. A direct `#knowledge-hub` link still opens Library. The [screen comparison](M20-UI-PARITY.md) explains the studio controls and differences from the reference. The menu retains AI Studio and authorized Admin access. The [Admin workspace](UI-ADMIN-HANDOFF.md) reads its own permission snapshot independently of the learner provider.

- Learning Hub starts with four skill cards. The cards and tabs open Reading, Listening and Speaking directly. Writing opens `#learning-hub?skill=writing` and focuses the task list. All returns to the cards and closes the Writing library. Expand Details for the objective and source. The first two saved essays stay visible and the rest can be expanded.
- Writing switches between Draft and Feedback. On a draft, Feedback explains the submission step without sending work. On a submitted attempt, it opens the saved assessment. Choose a marked passage or comment to inspect evidence. Apply fix and Undo preview eligible replacements until the review closes. Practise your own correction opens the guided check. Both preserve the submitted text. Tools and history groups draft recovery links and saved version details. Assessment history remains below the review.
- AI Studio separates full Writing and Speaking sessions from outlines, roleplay and shadowing.
- Knowledge Hub opens the library, personal vocabulary, scheduled review or grammar. Personal cards keep topic, IPA and collocation under Optional details. Closing a reference returns to the list with the current search.
- Speaking Studio opens with three topics, a sample opener and a local timer. Changing the topic resets the timer. Record and review offers seven scenarios and an editable prompt. A saved session shows the cue beside the three-minute recorder. Recording still requires consent. Word capture follows the voice controls. Text practice expands for an existing Writing context.
- Mock Tests shows the duration and timer warning before starting. Cancel or Escape dismisses the dialog without creating an attempt. Resume opens the existing attempt directly.
- My Progress groups learning milestones, weekly study time, skill shortcuts and focus areas above the detailed learning record. Expand Assessment details for per-skill evidence. My Progress shows a seven-day total only with complete assessed counts for the recorded study dates. A dash indicates incomplete data. Active study time has its own seven-day chart with a daily breakdown in seconds, minutes and hours. My Progress counts distinct skills with assessed attempts and highlights the next suggested studio directly on its card. This count measures coverage, not proficiency.
- AI Coach opens on demand in these hubs, Speaking Studio and My Progress. The saved conversation uses the same access and evidence rules.

New learners choose English or Vietnamese before setup. Navigation and Settings use PATCH `/api/v1/profile/language` and apply the choice after confirmation without reloading the page. A new session reads the account choice first, then the device choice or browser language (Vietnamese or English). Public and admin controls save locally.

i18next loads paired JSON resources from `src/i18n`. Keep keys aligned across locales. IELTS content, existing replies, source quotations and some operational labels remain in their original language. Coach and revision prompts request explanations in the account language.

## Active study time

After trusted input in the main study area, a focused, visible tab sends POST `/api/v1/profile/study-time` every 15 seconds. This covers diagnostic, four skill studios, study sessions, Knowledge Hub, assessment, Mistake DNA and the timed exam room. Navigation, Admin, Settings and My Progress do not start the clock. Moving away stops tracking and attempts one last update. A minute without interaction pauses tracking, including passive reading or audio. Return to the study area and interact to resume.

The browser sends only the previous server cursor. No typed text, audio, task ID, device time or duration is submitted. Lost or delayed signals can leave gaps. A failed request stops that chain without blocking study or replaying the write. Refresh Progress to see the latest confirmed seconds. An absent or incomplete week shows unavailable. Zero means no whole seconds recorded for that date, including dates before rollout.

## Browser checks

Use `node tests/settings-ui.mjs --m10e` for keyboard and pointer flips and all four due ratings. Run `npm run test:study-ui` for both that suite and the Playwright clock, CSRF, idle, blur, conflict, offline recovery and chart tests. Use `--exam` to exercise Escape, Cancel, explicit start and resume. Run `npm run test:journey-ui` for an incomplete week and `npm run test:rounded-ui` for a complete week across six widths.

After building, run `node tests/settings-ui.mjs --m20` with the existing Chrome and Playwright configuration. Synthetic cases cover language save failure and retry, switching with unsaved text, planning failure and retry, free practice, saved essays, library navigation, four skill links, saved voice sessions, scenario selection and horizontal overflow at 320, 390 and 1440 pixels. The paired backend acceptance flow checks the persisted plan, language across two sessions and a saved draft with disposable accounts.
