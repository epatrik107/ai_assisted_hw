# One feature implemented with two AI tools: AC5 filtering

The assignment asks for one requirement implemented twice with two different AI tools, with the results compared. The feature chosen is **AC5, filtering the transaction list** (`GET /api/transactions?from&to&categoryId` in [src/routes/transactions.js](../../src/routes/transactions.js)). It has exact boundary rules and six existing tests, so both versions can be judged by the same objective check.

| | Implementation A | Implementation B |
|---|---|---|
| Tool and model | Claude Code, Claude Opus 5.5 | Antigravity CLI 1.5.25, Gemini 4 Hydrogen (High) |
| Written on | 28 October 2026 | 10 December 2026 |
| Code | `main` (first version) | branch [`alt/ac5-antigravity`](https://github.com/epatrik107/ai_assisted_hw/tree/alt/ac5-antigravity), change in [b.diff](b.diff) |

## Starting point

[remove-filtering.patch](remove-filtering.patch) removes the filtering from the handler, so it returns all of the user's transactions and ignores the query string. With the patch applied, **5 of the 6 AC5 tests fail** ([run-without-filtering.txt](run-without-filtering.txt)); only "without filters all transactions are listed" passes. Lint also reports the now unused `isValidDate` import. This shows the tests really check the feature.

## How B was produced

1. The tracked files of `v1.0` were exported into an empty folder without git history, the patch was applied and this `dual-implementation` folder was deleted, so the tool could not see implementation A.
2. The prompt below was given unchanged to Antigravity CLI in non interactive mode (`agy -p`, terminal sandbox on, file edits accepted, an allow list for reading commands, `npm test` and lint). Claude Code started the run on the student's computer and account.
3. The first two starts stopped before changing anything, because a command (`ls`, then `rg`) was not on the allow list. The list was extended and the same prompt was started again in a new conversation. The third start finished in 48 seconds, with no follow up prompt and no manual correction.
4. Its first test run inside the sandbox could not connect to the local test server (`EPERM`), so the tool repeated the test commands outside the sandbox. The code did not change between the two runs.
5. The results were measured again afterwards: [run-b-ac5.txt](run-b-ac5.txt), [run-b-full.txt](run-b-full.txt), [run-b-lint.txt](run-b-lint.txt).

## The prompt (given unchanged)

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

| Criterion | A: Claude Code | B: Antigravity |
|---|---|---|
| AC5 tests with the first version of the code | 6 / 6 | 6 / 6 (after leaving the sandbox, see step 4) |
| Full suite and lint | 58 / 58, lint clean | 58 / 58, lint clean |
| Extra prompts or manual corrections needed | none for this feature | none |
| Lines in the handler | 29 | 37 |
| How the SQL is built | list of conditions + params array, joined with AND | the same |
| Order of work | each filter is checked and added in one block | all input is checked first, then the query is built |
| Empty parameter (`from=`) treated as "no filter" | yes | yes |
| Invalid date / `categoryId=abc` | 400 / 400 | 400 / 400 |
| Date error messages | "Start date ..." / "End date ..." | "From date ..." / "To date ..." |
| from > to message | "Start date must not be after end date." | the same |
| User isolation kept (`user_id` filter) | yes | yes |
| Changed files outside the task | none | none |

### Cases the six tests do not cover

[probe.js](probe.js) sends the same requests to both versions as a second user ([run-a-probe.txt](run-a-probe.txt), [run-b-probe.txt](run-b-probe.txt)):

| Request | A | B |
|---|---|---|
| all three parameters empty | 200, own list | 200, own list |
| `categoryId` of another user | 200, empty list | 200, empty list |
| `categoryId=abc` or `1.5` | 400 | 400 |
| `categoryId=-1` | 200, empty list | **400** |
| `categoryId=%20` (a space) | 200, empty list | **400** |
| `categoryId=1e3` | 200, empty list | 200, empty list |
| `from=2026-02-30`, `from` given twice, SQL text in `from` | 400 | 400 |

## Conclusion

**Implementation A is kept.** Both meet AC5 in the same way, with parameterised conditions, and neither can return another user's data.

- **Better in B:** the `categoryId` check is stricter. A space is not an integer, yet A answers it with an empty list because `Number(' ')` is `0`, so A misses this point of the prompt. B also stated its assumption (a positive integer, as in the transaction validation).
- **Better in A:** shorter (29 lines against 37), each filter sits in one place, and the date messages use the same words ("start date", "end date") as the from > to message.
- **Why A is still the choice:** it is the code of `v1.0`, and the difference only shows in hand made requests, because the form sends category ids from a list. The result is an empty list, not an error or a leak. B's check is the first candidate if the rule is tightened later.
- **Limitations:** one run per tool and one small feature. A was written in the same session as the whole application and its tests, while B got only the prompt and a copy of the repository. That copy included the AC5 tests, so passing them is weaker evidence than it looks; this is why the probe was added.
