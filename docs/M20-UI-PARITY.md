# M20 screen comparison

The reference is the supplied `bandup-ai-new/src/components/views` tree. The table maps each reference view to the production entry point. It records layout and interaction differences. Browser checks use synthetic data and do not certify pixel equality.

| Reference view | Production entry | Layout and behavior |
| --- | --- | --- |
| LandingPage | Public entry | Floating bar, glow and lazy 3D mascot with a static fallback. Account actions use the configured identity service. |
| AuthView | Sign in or register | The production handoff goes to Keycloak. Its hosted credential form is outside this frontend. |
| OnboardingView | `#onboarding` | Language, goal and time preferences feed the real plan request. Save failures, retry and skip remain available. |
| HomeView | `#today` | The [desktop](screenshots/journey.png) and [mobile](screenshots/today-mobile.png) layouts show the daily mission with the original Three.js mascot, goal progress, up to three personalized suggestions and Review. Explore all practice opens the four skill cards. View details replaces the shortcuts with the four server-backed stages, activity and learning record. An active exam takes priority. |
| PracticeHubView | `#learning-hub` | All shows four illustrated cards. Choose a card or skill tab to open that skill. Only `#learning-hub?skill=writing` requests Writing tasks and saved essays. The task list comes first. The [desktop](screenshots/library-desktop.png) and [mobile](screenshots/library-mobile.png) examples use synthetic tasks. Run `node tests/settings-ui.mjs --library` to capture all four libraries and the filtered view in `artifacts/settings`. |
| WritingStudio | `#writing-task1`, `#writing-studio`, `#assessment` | Prompt and editor alongside a local word count and optional countdown. The timer starts from the task duration, resets on a new attempt and never submits work. Guided outlines use planning prompts. Draft and Feedback share a toolbar. Feedback pairs the annotated essay with the selected finding and a comment list. Apply fix and Undo require a unique, non-overlapping quote span with a validated replacement. Older feedback retains guided correction. Both leave the submitted essay intact. |
| ReadingStudio | `#reading-studio` | Scroll the passage and questions independently on wide screens. Focus a lettered paragraph and track answered questions. Opening Hint selects assisted practice for the current draft even after the tip is closed. Review can highlight the exact passage evidence. Answer keys stay unavailable during practice. |
| ListeningStudio | `#listening-studio` | Full-width playback above the practice columns. The decorative bars follow playback position. Practice offers ten-second skips and speed buttons for 0.75×, 1× and 1.25×. Timed exams retain their existing speed selector. Transcript replay and consent-gated shadowing appear after submission when cues are available. |
| SpeakingStudio | `#speaking-studio` | Three topic cards switch the cue, sample opener and local clock. Timing alone requests no microphone access. Open Record and review for saved sessions. Consent, session selection, actual recording limits, transcript review and the text alternative stay available. |
| ReviewView | `#knowledge-hub?study=due` | A centered deck supports reveal, four ratings and movement through remaining cards. Grammar, personal vocabulary and Library stay accessible. The plain hash still opens Library. |
| ExamCenterView | `#exam-center` | Filter reviewed exams and confirm the duration before starting. Resume and assessment history use saved identifiers. The server owns the deadline. |
| ProgressView | `#my-progress` | Milestones, the weekly time chart, a single illustrated skill grid and focus areas come first. Expand assessment details for the evidence behind a suggestion. Recall, assessed activity and the skill tree remain below. |
| SettingsView | `#settings` | Display name, band, date and language share a form. Changing language has its own save request. Account security, optional import, reminders and confirmed privacy requests remain available. |

The [loading view](screenshots/loading.png) uses the local mascot and an indeterminate bar. It respects reduced motion. The [draft](screenshots/writing.png), [feedback](screenshots/assessment.png), [reading review](screenshots/reading.png), [listening review](screenshots/listening.png) and [speaking timer](screenshots/speaking.png) screenshots come from browser tests with synthetic accounts. The [assigned lesson](screenshots/session.png) comes from an active Today selection. With no selection, the learner can return to Today or open assessment history.

The shared Coach opens over the right edge on desktop. Full screen and the drawer share a draft. Escape returns to the prior view. Saved conversations still require an eligible attempt. Diagnostics and independent checks retain their coaching restrictions.

The reference has no Admin view. Admin, diagnostic management, assigned sessions, assessment evidence and Mistake DNA retain their production workflows and permissions. The [Admin handoff](UI-ADMIN-HANDOFF.md) describes those controls.

## Verify locally

Use the [README browser commands](../README.md#10-frontend-quality) after building. The route matrix checks 320, 390, 768, 1024, 1280 and 1680 px. The focused fixtures exercise populated, missing and failed data, keyboard controls and saved-state recovery. The weekly chart uses recorded seconds. Incomplete dates leave the total unavailable. The studio timers and illustrated milestones grant no assessment credit.
