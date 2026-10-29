---
name: change-request
description: Workflow for implementing the instructor's change request starting from the recorded first version (git tag v1.0), with impact analysis, regression tests that show existing behaviour and stored data are preserved, and the documentation the assignment requires. Use when the user brings the change request text.
---

# Change request workflow

The assignment grades: the new requirement is met and traceable from the first version (6 points), the affected requirements and code are identified and justified (3 points), regression checks show existing behaviour and stored data are preserved (6 points).

## Steps

1. **Baseline.** Confirm the tag exists (`git tag --list v1.0`). Create a branch from the current main: `git switch -c change-request`. Run `npm test` and save the output to `docs/change-request/baseline-tests.txt`.

2. **Data snapshot.** Start v1.0 with a separate database (`DB_PATH=test/fixtures/v1.db npm start` on the v1.0 checkout, or a small script using `src/db.js` and the API), create a realistic data set covering every AC (transactions in several months, a budget, a used and an unused category), and commit `test/fixtures/v1.db`.

3. **Impact analysis.** Write `docs/change-request/README.md` with:
   - the change request text (quoted)
   - the interpretation chosen for any ambiguity
   - the affected ACs (which change, which must stay the same)
   - the affected files and functions (from the code map in AGENTS.md)
   - schema changes, if any, and how existing rows are migrated

4. **Tests first.** Add tests for the new behaviour, named with the AC they belong to (a new criterion gets the next number, e.g. AC9). Add a regression test that copies `test/fixtures/v1.db` to a temp file, opens it with the new code (`startServer(tempCopy)`) and checks that the old transactions, categories, budgets and balances are unchanged.

5. **Implement** the smallest change that passes. If the schema changes, do it in `src/db.js` in a way that also upgrades an existing v1 database (e.g. `ALTER TABLE ... ADD COLUMN` guarded by a `PRAGMA table_info` check), never by dropping data.

6. **Verify.** `npm test` and `npm run lint`. Save the output to `docs/change-request/after-tests.txt`. Only tests whose expected result the change request really alters may be modified; list each one with the reason.

7. **Update docs.** Specification (all three files, use the `spec-check` skill), `docs/testing.md` (use `ac-traceability`), README summary of changes, and a decision case in `docs/ai-usage.md` if an AI suggestion was accepted or rejected.

8. Show the user `git diff v1.0 --stat` as the traceable summary.
