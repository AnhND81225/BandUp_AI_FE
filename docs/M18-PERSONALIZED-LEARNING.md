# M18 · Personalized Learning Intelligence

Learning Journey reads the saved plan and a matching dashboard snapshot for the selected session length. The backend specification in `BandUp_AI_BE/docs/engineering/M18-PERSONALIZED-LEARNING.md` defines decision order, data ownership and release gates.

## Learning Journey

Keep the four existing stages, target band and milestone history. At #today show the current stage, one next action and one short explanation above secondary progress details. Example copy for a returning learner is “Continue Reading · 10 min” with “You have a saved attempt.” Show minutes only when the plan supplies them. Keep alternative practice and review counts secondary. A target band is a goal and never a measured result.

Read optional nextAction on `GET /api/v1/profile/dashboard?minutes=15`. The default is 15 minutes. Changes of track and duration invalidate prior requests. Use the existing plan and mission for legacy responses. Do not rerank assigned tasks in StudyFocus. Validate all destinations locally and reject unknown identifiers. Never interpret a server string as a URL.

| Action | Learner interaction |
| --- | --- |
| RESUME | Reopen the owned active attempt after matching planId, taskId, planVersion and attemptId. Never start a second attempt. |
| START | Show the saved task title and explain its reasonCode. Use the existing versioned start flow only on activation. |
| DIAGNOSTIC | Open #diagnostic with an explanation of how a baseline helps. |
| REVIEW_WORDS | Link to #knowledge-hub?study=due with the dueCount. Recheck the queue before showing text. |
| GRAMMAR | Open the existing grammar link for a supported skillId. Label guided work as practice. |
| PLAN | Offer the existing session lengths and require explicit plan generation. |
| STUDIO | Use an allowlisted skillId and the existing studio routes for optional practice. |

## Evidence and feedback

Explain an assigned check using its supported reason. Link to the learner's Mistake DNA evidence only when authorized. Show relatedPatterns by mapped grammar skill and source skill. A missing topic shows an availability message and a return link. Keep provisional observations separate. Never sum skill counts to infer recurrence. Review ratings update recall statistics only. Show assessed progress after the independent result arrives.

Reuse one Coach conversation. Offer an editable question for eligible guided Writing and require explicit send. With no eligible context or citation, show local guidance without manufacturing replies or forwarding personal notes. No network call to an AI provider on page load.

## Recovery and acceptance

Returning from a scored diagnostic or transfer rechecks the current plan. The shortcut requires the same saved selection, active task and attempt. A refresh can change future lessons while the learner reads feedback. The session still checks the selected version before showing actions. If the return check fails, go back to Today to review the assignment. The Playwright fixture in `npm run test:journey-ui` changes the plan version and then replaces the attempt while the result stays open. Only the first change permits the return.

Run `python3 scripts/local-check.py --adaptive-e2e` in the paired backend. Follow the [new plan](screenshots/adaptive-plan.png), [weekly progress](screenshots/adaptive-week.png) [mobile calendar](screenshots/adaptive-month-mobile.png) and [recurring mistakes](screenshots/adaptive-mistakes.png). The fixture uses one grammar question per attempt. It tests the same-day mastery guard, without establishing long-term mastery or an IELTS band.

- On stale evidence allow only confirmed resume. On unknown actions, missing tasks or conflicts, request a fresh snapshot and never replay a write. Distinguish loading, unavailable and genuinely empty states. Never present an unavailable bank as completed work.
- After review, refresh the queue and dashboard. A review conflict triggers one queue reload. An empty queue offers a return link to Journey, which reloads the dashboard. After submission show pending assessment until projection catches up. Ignore late responses after account or track changes.
- Exercise a new learner, an active task with due cards, a repeated independent error, depleted or revoked content, an offline return, session expiry and two accounts. Verify old dashboard payloads, version conflicts and no automated Coach send.
- Run type, format, API and browser checks with envDir disabled for builds. Cover 320, 390, 767, 768, 1024 and 1440 px, keyboard focus, accessible status updates, semantic labels and native button-styled links. Require one primary action without horizontal scrolling.
- Enable after the additive Profile contract is verified. Restore the previous Journey rendering to roll back. Keep existing plans, attempts and review history.
