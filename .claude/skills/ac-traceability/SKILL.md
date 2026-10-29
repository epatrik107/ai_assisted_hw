---
name: ac-traceability
description: Verify that every acceptance criterion (AC1 to AC8) in docs/specification.md is covered by tests named after it, that the required case types exist (normal, edge, invalid/unauthorised, regression, faulty/fixed), and that docs/testing.md matches the test files. Use after adding or renaming tests and before a milestone submission.
---

# Acceptance criteria traceability

## Steps

1. List the ACs from the specification:
   ```bash
   grep -o '\*\*AC[0-9]\+ [^.]*' docs/specification.md
   ```

2. List the tests per AC (test names start with `ACn`):
   ```bash
   grep -rhoE "test\(['\`]AC[0-9]+[^'\`]*" test/ | sort
   ```
   For each AC report the number of tests and the case types found in the names (`edge`, `error`, `unauthorised`, or plain = normal).

3. Run the suite and confirm everything passes:
   ```bash
   npm test 2>&1 | tail -12
   ```

4. Check the assignment's required case types are all present and named in `docs/testing.md`:
   - at least one normal case
   - at least two edge cases
   - at least one invalid input or unauthorised case
   - at least one regression case
   - one faulty/fixed pair with both run outputs in `docs/fault-demo/` (`run-faulty.txt` must show failures, `run-fixed.txt` none)

5. Compare the table in `docs/testing.md` with the actual test files. Every test file linked there must exist, and every `test/api/acN-*.test.js` file must be linked.

6. Check each AC's expected values against its test (for example AC4 must test exactly 500.00 against a 500.00 budget; AC5 must test both inclusive bounds and from > to). Report any AC whose numbers in the spec are not asserted in a test.

## Output

A table `AC | tests | case types | gaps`, followed by a list of concrete fixes. Do not edit files unless the user asks; propose the changes.
