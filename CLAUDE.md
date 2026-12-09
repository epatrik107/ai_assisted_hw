# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**Read [AGENTS.md](AGENTS.md) first.** It is the shared instruction file for all AI tools on this project: the stack, the commands (build, run, lint, full test suite, single test), the code map and the rules for changes. Do not duplicate its content here.

## Claude Code specific

- Project skills in `.claude/skills/`:
  - `spec-check`: verifies the three specification files are in sync and within 4,000 characters. Use after any edit to the specification.
  - `ac-traceability`: checks that every acceptance criterion has tests and that `docs/testing.md` matches the test files. Use after adding or renaming tests, and before a milestone submission.
  - `change-request`: step by step workflow for implementing the instructor's change request from the `v1.0` tag with regression tests.
- Custom agent in `.claude/agents/`:
  - `ac-reviewer`: reviews a diff against the acceptance criteria and the rules in AGENTS.md (ownership checks, integer cents, AC-named tests). Use before committing a feature.



- **Scope:** small individual app with a backend and a frontend; meaningful, testable business rules.

- **Change request:** the instructor said that none will be issued. If a requirement is changed anyway, it is implemented from the recorded first version (tag `v1.0`), with affected requirements and code identified and **regression tests showing existing behaviour and persisted data are preserved**.
- **Testing:** every AC mapped to a verification method; at least one normal, two edge, one invalid-input or unauthorised, one regression case; **one test with a faulty and a fixed version plus both run results** (see `docs/fault-demo/`).

- **AI-support files are graded:** keep AGENTS.md, this file and `.claude/` definitions accurate and actually used.

