# M10e · Knowledge Hub studios

Use with the paired backend m10e-vocabulary-grammar changes. The Library remains the default. My vocabulary, Due for review and Grammar practice are direct hash destinations under #knowledge-hub with study=words, study=due and study=grammar. Desktop uses a left-hand index with the exercise on the right. Narrow containers use a labelled select above the exercise.

- Save a word after Reading assessment. Browse saved cards without changing due dates. A scheduled review requires revealing the meaning and rating the word. The server supplies the next date. If confirmation fails, reload the queue before continuing.
- Admin → Content → Grammar → Create grammar lesson offers author templates. Select a verified source covering the material and provide review details. Use Advanced content workflows to inspect the revision, submit, review independently and publish. Learners see only approved active versions for their track.
- A guided rewrite is local to the selected lesson and disappears when switching lessons. Compare it with the example. The separate transfer question uses the existing independent diagnostic workflow and server grading. Learning Journey and My Progress link to the relevant skill group. No changes to AI Coach.

## Studio practice panels

Free practice shows position within the loaded page. Previous word and Hide meaning do not update the review schedule. Scheduled review still needs a confirmed rating. Grammar highlights the change from the exercise sentence to the reviewed model. A match ignores whitespace differences only. Other rewrites receive a neutral comparison and editing clears feedback. Only independent checks can contribute progress evidence.

## Integration follow-up on 16 December

After the last confirmed rating in a batch, Due for review asks Profile for the next batch. It shows completion only after an empty response. A failed lookup keeps the last confirmed receipt and offers a retry. The Grammar form keeps templates readable and disables saving when there is no verified source with a recorded check and current display rights.

The live Brave check found no reviewed Academic passages, Grammar lessons or saved words. Admin displayed all 14 templates and zero verified display sources. Progress linked to the correct tense filter. The full submission and scheduling paths below use isolated fixtures.

## Checks

TypeScript and Prettier passed. The isolated Vite build used envDir disabled. The API, Admin and legacy suites passed 47, 7 and 4 tests. Run node tests/settings-ui.mjs separately with --m10e, --reading, --reading-admin, --exam and --all-routes after configuring BANDUP_PLAYWRIGHT_MODULE and BANDUP_TEST_CHROME. The M10e fixture covers Admin authoring, choosing words and lessons, scheduled review, reload, guided correction, independent answers and progress links. Screenshots are in artifacts/settings. All browser data is synthetic. Live rights, review and projection still need verification.

## My Progress

Skill Tree groups skills by parent ID, including nested Writing skills. Expand or collapse a group with Enter or Space. Skills without a returned parent remain visible. Grammar links keep the skill name in their accessible labels and use the existing Knowledge Hub filters. Measurement contexts and historical milestones stay separate. The M10e browser suite uses synthetic nested skills at six widths and writes skills-390.png and skills-1680.png.
