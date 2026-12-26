# M12 · Connected learning

Use the paired backend M12-LEARNING specification and adaptive-v1 and content-v1 schemas. The local branch includes the M11h calendar.

- Admin Console groups assigned revisions by track and type. The list is scoped and capped. Current source rights are checked separately at delivery.
- Learning Journey links scheduled words to the finite review queue and the focus skill to Grammar. Settings stores an optional reminder time per learner on this browser. The reminder appears when opening Journey after that time.
- My Progress shows assessed practice by skill. Diagnostic and Exam Center can fetch the same record on request. Missing results do not produce zero scores.
- Coach reference search retrieves reviewed explanations for the current track. Coach suggestions fill an editable question. They do not post automatically. Saved chat stays scoped to a guided Writing task. Diagnostic and active exam links suppress chat requests.
- Guided Writing supports a local outline and the last five prior saved drafts kept in memory during this editor session. Explicitly append notes to save them with an essay. Roleplay uses personal voice topics and the existing recording consent and follow-up flow.
- Reading and Listening group errors by question type after submission. Vocabulary lookup searches the visible page of saved cards. The schedule is unchanged by lookup.
- Exam Center supports a two-section exam or a four-skill simulation. Admin selects two distinct Writing Task 2 prompts for an essay and oral discussion. All sections share a server deadline. Writing autosaves after 800 ms of inactivity. Save essay is also available. Wait for confirmation and stop recording before time runs out. Only Listening and Reading have automatic scores. No calibrated IELTS score is inferred. Full-length IELTS mocks, durable revision archives, background notifications and broader tutoring are outside the verified behavior.

Build with Vite envDir disabled. Run the paired acceptance checks listed in backend STATUS. No provider credentials are needed.
