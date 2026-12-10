---
name: clean-cr
description: "Reviews diffs, merge requests, and modules for correctness and maintainability. Use to identify regressions or propose evidence-backed splits, merges, and deletions."
---

# Clean code review

Findings only: do not make changes or post review comments.

For a GitLab MR URL or `!iid` with a project, start with [MR mode](references/mr-mode.md).

1. **Scope.** Identify the base and head for a diff; trace the changed behavior through its callers, dependencies, and tests at that revision. When comparing with review history, verify that each comment's code still exists; an anchor alone doesn't establish that. For a module review, find a real change, bug, or test that is harder than it needs to be.
2. **Intended behavior.** Use the task, public contract, tests, and existing behavior. If they disagree, identify the conflict and state what you cannot verify rather than assuming intent.
3. **Correctness first.** Trace a reachable input or event sequence to the wrong observable result. Use the smallest relevant test when permitted. Distinguish what the code or test shows from what you infer; compare the base before calling anything a regression.
4. **Design lenses.** Apply SOLID, KISS, YAGNI, DRY, and modularity as tests, not rules. Cite the concrete edit, failing path, or awkward test an improvement would simplify. Skip style, hypothetical extensions, and unrelated pre-existing issues.
5. **Smallest useful change.** Ask what changes together and what changes independently. Split at a real boundary, never by length. Imagine deleting a helper: if complexity disappears, inline or delete it; if callers must recreate hidden rules, keep it. Consider moving one rule or merging wrappers before adding modules or interfaces. State what moves, what callers no longer need to know, and what behavior stays fixed.
6. **Report.** Lead with correctness and regressions, then maintainability in impact order. Cite `path:line`, evidence, cost, smallest fix, and behavior to pin. If nothing actionable remains, say so and name material verification gaps.

## Severity

- **P0** — Demonstrably breaks production, loses or corrupts data, or breaches a security boundary.
- **P1** — Will cause a bug under a reachable condition or blocks an identified next change.
- **P2** — Worth doing: meaningful current maintenance or testing cost, but no blocking failure.
- **P3** — Optional: concrete low-impact improvement; omit if it is only a preference.

## References

- [Principles](references/principles.md) — Test whether an apparent design violation matters.
- [Smells](references/smells.md) — Match a symptom to evidence, a small refactor, and a reason to leave it alone.
- [Split proposal](references/split-proposal.md) — Specify interfaces and migration when proposing a split or merge.
- [Frontend](references/frontend.md) — Check React state, RxJS subscriptions, or Nx project boundaries.
- [Report template](references/report-template.md) — Format findings and calibrate evidence, impact, and tests.
