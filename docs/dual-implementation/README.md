# One feature implemented with two AI tools: AC5 filtering

The assignment asks for one requirement implemented twice with two different AI tools, with the results compared. The feature chosen is **AC5, filtering the transaction list** (`GET /api/transactions?from&to&categoryId` in [src/routes/transactions.js](../../src/routes/transactions.js)). It has exact boundary rules and six existing tests, so both versions can be judged by the same objective check.

| | Implementation A | Implementation B |
|---|---|---|
| Tool and model | Claude Code, Claude Opus 5.5 | TODO (e.g. Gemini in Antigravity, GitHub Copilot agent mode) |
| Where | current `main` (first version) | branch `alt/ac5-<tool>` |

## Starting point

[remove-filtering.patch](remove-filtering.patch) removes the filtering from the handler, so it returns all of the user's transactions and ignores the query string. With the patch applied, **5 of the 6 AC5 tests fail** ([run-without-filtering.txt](run-without-filtering.txt)); only "without filters all transactions are listed" passes. Lint also reports the now unused `isValidDate` import. This shows the tests really check the feature.

## Steps

1. Commit the first version, then create a branch: `git switch -c alt/ac5-<tool>`.
2. Apply the patch and commit it, so the diff of the second tool is easy to see:
   ```bash
   patch -p1 < docs/dual-implementation/remove-filtering.patch
   git commit -am "Remove AC5 filtering for the dual implementation"
   ```
3. Open the project in the second tool, start a **new conversation**, and paste the prompt below unchanged.
4. Let it work. Note every extra prompt or correction you had to give.
5. Save the results into this folder on the branch:
   ```bash
   npm run test:one -- test/api/ac5-filtering.test.js > docs/dual-implementation/run-b-ac5.txt 2>&1
   npm test > docs/dual-implementation/run-b-full.txt 2>&1
   npm run lint > docs/dual-implementation/run-b-lint.txt 2>&1
   git diff HEAD~1 -- src/routes/transactions.js > docs/dual-implementation/b.diff
   ```
6. Commit on the branch, switch back to `main`, and fill in the comparison below (on `main`, linking to the branch).

## The prompt (paste unchanged)

```text
You are working in a small Node.js 22 + Express 5 + SQLite (node:sqlite) project: a
personal finance tracker written for a university course. Read AGENTS.md first and
follow its rules.

Task: implement filtering of the transaction list (acceptance criterion AC5) in the
GET /api/transactions handler in src/routes/transactions.js. At the moment the handler
returns all transactions of the logged in user and ignores the query string.

Requirements (AC5 in docs/specification.md):
- Optional query parameters: from (YYYY-MM-DD), to (YYYY-MM-DD), categoryId (integer).
  A missing or empty parameter means "no filter" for that field.
- Both date bounds are inclusive. All given filters apply together (AND).
- If from is after to, respond 400 with JSON { "error": "<message>" }. The message must
  mention the start date, e.g. "Start date must not be after end date."
- An invalid date (e.g. 2026-10-99) or a non-integer categoryId also gives 400 with an
  error message. Use isValidDate from src/validation.js for dates.
- Only the logged in user's transactions may ever be returned (filter on
  t.user_id = req.userId), as required by AC6.
- Keep the order: newest first (date DESC, id DESC), and the response shape: an array
  of toJson(row).
- Use parameterised SQL only. Never put request values into the SQL string.

Constraints:
- Change only src/routes/transactions.js. Do not change tests, other files or
  package.json, and add no dependencies.
- Keep the code short and easy to read: the student must explain every line in an oral
  defence without AI. No helper classes or query builders.

When done, run these commands and show their output:
  npm run test:one -- test/api/ac5-filtering.test.js
  npm test
  npm run lint
Then explain your solution in at most 5 sentences, including any assumption you made.
```

## Comparison

Fill in after both runs. Implementation A is the current code; its results are the normal `npm test` run.

| Criterion | A: Claude Code | B: TODO |
|---|---|---|
| AC5 tests passing on the first attempt | 6 / 6 | |
| Full suite and lint | 58 / 58, lint clean | |
| Extra prompts or manual corrections needed | | |
| Lines in the handler | 29 | |
| How the SQL is built | list of conditions + params array, joined with AND | |
| Empty parameter (`from=`) treated as "no filter" | yes | |
| Invalid date / invalid categoryId | 400 / 400 | |
| from > to message | "Start date must not be after end date." | |
| User isolation kept (`user_id` filter) | yes | |
| Changed files outside the task | none | |
| Readability, could you explain it without AI? | | |

**Things to check by hand in B** (the tests do not cover all of them): try `?from=&to=` (empty values), `?categoryId=abc`, `?categoryId=<id of another user's category>` (must return an empty list, not their data), and look for any request value concatenated into the SQL string.

**Conclusion:** TODO: which version you keep and why, what each tool did better, and the limitation of the comparison. Implementation A was written with the whole project in context, while B got only this prompt and the repository, and six tests cannot cover every edge case.
