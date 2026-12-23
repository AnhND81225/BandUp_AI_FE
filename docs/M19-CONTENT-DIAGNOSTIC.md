# M19 · Diagnostic Studio

## Admin Console

Open Content → Diagnostics and expand **Diagnostic bank & skill coverage**. Choose the track to compare active diagnostic and transfer checks by eligible skill. A missing diagnostic means that no eligible published version covers that skill for this track.

Authors can select a verified source, add a title and objective, choose a duration and difficulty, then enter questions, distinct choices, answer keys and explanations. Each form targets one skill. Provide the independent reviewer and coverage reference. Save the draft and submit it from the revision list.

For optional assistance, choose an eligible indexed passage and confirm generation. Provider charges may apply. Use the completed job ID with the original track, source, reviewer and skill to load one private suggestion. Check the quote and answer before saving. Simulated suggestions cannot be used in assessments. Generation never publishes the draft.

## Learner

Open Diagnostic from Journey or My Progress. Search the loaded pages by title, objective or skill and narrow by time and difficulty. Load more checks if needed. After assessment, compare answers by skill. Incorrect and skipped responses are listed first in the skill summary. Results describe this attempt and do not estimate an IELTS band. Journey uses the existing server recommendation after the result is applied.

## Verification

After building, run `node tests/settings-ui.mjs --diagnostic-bank` with the Playwright setup in the README. Chrome checks the author form, source filter, duplicate choices and learner search at 390 and 1440 px with synthetic responses. The backend diagnostic100 scenario separately exercises real services with synthetic accounts. Neither check evaluates live AI quality.
