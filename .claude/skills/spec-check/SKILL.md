---
name: spec-check
description: Check that docs/specification.md, specification.txt and specification.pdf are in sync, that each is at most 4,000 characters, and that the .txt has no hyphens or dashes. Use after any edit to the specification or before submitting it to Moodle.
---

# Specification check

The assignment limits the specification to 4,000 characters. The same text exists in three files:

- `docs/specification.md` (Markdown, the version in the repo)
- `docs/specification.txt` (pasted into Moodle, written **without any hyphens or dashes**)
- `docs/specification.pdf` (same text as the .txt)

## Steps

1. Count characters (not bytes):
   ```bash
   wc -m docs/specification.md docs/specification.txt
   ```
   Both must be **≤ 4000**. Report the numbers and the remaining margin.

2. Check the .txt for hyphens and dashes:
   ```bash
   grep -n -- '[-–—]' docs/specification.txt
   ```
   Any hit is a problem: rewrite the phrase (e.g. "minus 50" instead of "-50", "1 Oct to 31 Oct" instead of a range dash).

3. Compare content. Strip Markdown markup from the .md (headings `#`, bold `**`, italics `*`) and compare the acceptance criteria AC1 to AC8 and the "Uncertainties" section with the .txt. Report any criterion whose numbers, dates or expected results differ. Read the PDF and do the same check; if it is out of date, tell the user to regenerate it from the .txt (do not edit the PDF by hand).

4. If the spec changed in a way that affects behaviour (for example the change request), list which ACs changed and which tests in `test/api/acN-*.test.js` must be updated, and remind the user to update `docs/testing.md` (use the `ac-traceability` skill).

## Output

A short report: character counts, dash check result, any differences between the three files, and follow-up actions.
