# Learning Journey · 16 December 2026

The [assigned lesson](screenshots/session.png) opens from Today with a saved plan selection. Without that selection, `#learning-session` offers Today and assessment history. An outdated selection still requires checking the current plan.

The learner sees their profile target and four suggested stages on #today. Choose **View details** in Journey to inspect the roadmap, streak, lesson controls and learning record. The details replace Skills and Review until closed. Each stage opens independently. An active timed exam takes priority, then an active lesson or completed plan, then the scheduled phase. The learner can switch stages without losing the plan.

| Practice milestone | Source |
| --- | --- |
| Answer a diagnostic independently | First scored diagnostic by skill on the current track |
| Complete a study plan lesson | Dashboard completed task count or a completed task in this plan |
| Record a skill result | At least one current-track measurement with evidence |
| Submit a timed exam | Submitted exam in available history |

The milestones describe recorded practice. They do not estimate a band or establish mastery. Older exam submissions can fall outside recent history. Missing baseline data leaves the starting stage unknown. Reading and Listening practice samples are separate from the baseline. The UI stores no new progress state. A missing history response leaves that stage unknown. Plan and dashboard reads can recover independently. The learner controls plan generation, duration and task selection.

The learning record disclosure retains activity counts, measurements, dated achievements, feedback and eligible grammar practice links. My Progress and Mistake DNA remain directly accessible.

The roadmap uses server dates and minutes. The saved daily duration is the default. A session override is scoped to the learner and profile revision. The calendar is advisory and does not generate a plan automatically.

## Verification

Use the existing synthetic Chrome harness with a Vite build using `envDir: false`. Run `node tests/journey-ui.mjs` and `node tests/settings-ui.mjs --all-routes`. Screenshots are written to `artifacts/journey/`. No live identity, production content or provider calls are needed.

## M11c · Daily mission

Today highlights the next assigned lesson, reason, estimated minutes and skip count above the four stages. Continue uses the existing owned session selection. An active timed exam takes priority. Without a saved plan, the suggested stage remains available and plan generation stays explicit.

## M11d · Remaining lessons

While the current plan is pending, Journey checks the saved session with up to five GET requests over about 14 seconds. A change of session or navigation cancels the check. The user can refresh manually after an error or timeout. Active work stays accessible and unstarted lessons wait for the new plan. A completed mission excludes skipped minutes. The Journey browser fixture verifies that the replacement appears without a second plan creation request.

Verify with npm run lint, npm run format:check, npm run test:api, npm run test:admin and npm run test:legacy. Build with Vite envDir disabled and use the browser commands above.

## M11e · Study history

Journey renders the optional activity summary below the daily mission. The seven-day strip uses the profile service’s calendar dates, including accessible text for each day. A missing summary is hidden. A known empty summary explains how to begin. The expandable achievement list shows the latest award first, with historical dates displayed in the browser timezone. Independent skill awards are separate from streaks and come from the existing skill projection.

Run node tests/journey-ui.mjs with the isolated build above to check the date strip, active streak, empty state, missing data and achievement disclosure at mobile and desktop widths.

## M11f · Seven-day activity comparison

The calendar shows days studied in the last seven days including today. It compares them with the preceding seven days only when the dashboard supplies previousStudyDays. Zero is a valid count. New learners keep the first-day prompt. The comparison is independent of achievement and skill results. Run `npm run test:journey-ui` after the isolated build to check the six widths, older responses and empty history. Revert the view, calendar CSS and optional DTO field together to restore the original strip.

## M11g · Study day details

Select a checked date to see its attempt count and task skills. The newest available summary opens initially. Dates without a matching trend row keep their static markers. A missing skill list leaves the count visible. Selection uses the current dashboard only and does not persist or trigger a request.

Run `npm run test:journey-ui` after the isolated build. The six-width fixture checks keyboard and pointer selection, counts, names and older payloads. Revert the calendar changes to return to the static strip.

## M11h · My Progress calendar

Select a bar in Assessment activity to inspect attempts and skills. The chart shares the profile calendar with Learning Journey. A check indicates recorded activity with a missing count. A dash indicates no recorded assessment. Expand Earlier study days to inspect older dates available in the dashboard response. The server limits the history to 30 study dates.

Run npm run test:api for the calendar boundary tests and npm run test:journey-ui after the isolated build for pointer, keyboard and responsive checks. npm run test:rounded-ui covers the older dashboard response and the empty state.
