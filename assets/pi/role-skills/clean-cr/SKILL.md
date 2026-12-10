---
name: clean-cr
description: Review code for correctness and maintainability. Find simpler responsibilities, interfaces, and dependencies; recommend a concrete split, merge, or deletion where it pays off.
---

# Clean code review

1. Establish the intended behavior and review scope. For a diff, trace affected callers, tests, and their dependencies before blaming the changed lines. For a module review, find a real change, bug, or test that is harder than it needs to be.
2. Lead with correctness, regressions, and missing tests for behavior that matters. Separate defects from optional design improvements.
3. Look for misplaced responsibilities. What changes together? What changes for a different reason? Keep related rules together. Split at a real boundary, such as a decision versus I/O, when it lets callers or tests deal with less. Don't split by file length.
4. Judge interfaces by what callers have to know: invariants, call order, errors, and dependencies, not just signatures. Prefer modules that hide complexity. Imagine deleting a helper: if the complexity disappears, delete it; if it reappears across callers, the helper is earning its keep.
5. Favor the smallest fix. Move a rule to the module that owns it, merge thin wrappers, or keep things as they are. Add an interface or adapter only for a real boundary, not a future one. Preserve behavior and say which tests should cover it.

Report the highest-impact findings first. For each, cite `path:line`, distinguish observed behavior from inferred risk, and propose the smallest actionable change. State the failure or maintenance cost. Don't present a pre-existing issue as a regression. For a split or merge, name what moves and what callers no longer need to know. Skip style preferences and pre-existing issues unrelated to the requested scope. If there are no actionable findings, say so and note any material verification gap.

Findings only: do not make the changes.
