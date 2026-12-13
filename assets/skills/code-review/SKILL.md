---
name: code-review
description: "Review a diff, branch, merge request, or module for correctness, requirements, standards, and maintainability. Use for findings-only reviews and evidence-backed design improvements."
---

# Code review

Report findings only. Do not edit code or post review comments. For a GitLab MR URL or `!iid` with a project, start with [MR mode](references/mr-mode.md).

## 1. Establish scope and intent

- Honor the requested scope. For a diff, pin base and head, including working-tree and untracked files when requested. A supplied fixed point uses its merge base with HEAD; list intervening commits. Ask for a base if the scope cannot be determined. For an MR, use its pinned refs. For a module, identify a real change, bug, or test that is harder than necessary.
- Read the changed code, callers, dependencies, and tests at the relevant revisions. Compare the base before calling an issue a regression.
- Find requirements in the user's request, linked issue or MR, and relevant spec files. Use the project's tracker workflow if needed. If no spec is available, review against the public contract and existing behavior, and report the gap. If sources conflict, state the conflict rather than assume intent.
- Find applicable repository standards, including `AGENTS.md`, `CONTRIBUTING.md`, and `CODING_STANDARDS.md` where present.

## 2. Review independently

1. **Correctness and spec:** Check each available requirement for missing, partial, incorrect, or unrequested behavior. Trace reachable inputs or events to observable results; use the smallest relevant test when permitted. Distinguish evidence from inference.
2. **Standards and design:** Check applicable documented rules and cite each rule. Use smells and SOLID, KISS, YAGNI, DRY, and modularity as heuristics, not violations. A smell merits a finding only when it causes a concrete failure or makes a real change or test harder. Respect repository conventions; skip style preferences, tooling-enforced issues, hypothetical extensions, and unrelated pre-existing issues.

For design findings, compare keeping, moving/merging, and splitting around a real change or test. Prefer the smallest fix: state what moves, what knowledge callers no longer need, and what behavior stays fixed. A helper earns its place when it hides a rule callers would otherwise recreate.

## 3. Report

Keep correctness/spec and standards/design findings separate, ordered by impact within each section. Report each issue once. Cite `path:line`, the relevant requirement or rule when applicable, evidence, reachable impact or concrete maintenance cost, the smallest fix, and behavior to pin with a test. Label inferred impact and in-scope pre-existing issues. Use the [report template](references/report-template.md).

- **P0:** Demonstrable production breakage, data loss/corruption, or security boundary breach.
- **P1:** Bug under a reachable condition or an identified change blocked.
- **P2:** Meaningful current maintenance or testing cost.
- **P3:** Concrete low-impact improvement; omit preferences.

For each section with no actionable findings, say so. Note material verification gaps, including unavailable requirements or tests. Do not add a diff recap or compliments.

## References

- [Principles](references/principles.md) — Test whether a design concern has a concrete cost.
- [Smells](references/smells.md) — Triage common symptoms and avoid false positives.
- [Split proposal](references/split-proposal.md) — Specify boundaries and migration for a split or merge.
- [Frontend](references/frontend.md) — Review React, RxJS, or Nx changes.
