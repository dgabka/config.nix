# Frontend review checks

## React

- **Split by state ownership, not markup length.** Trace who writes each value and who reads it. If two siblings need to coordinate selection, put the state at their nearest common owner. If a form draft is local, do not lift it just to make the view “stateless.” Check reset semantics when the record or component key changes.
- **Extract hooks for stateful behavior.** A useful hook hides a lifecycle (e.g. subscribe, cancel, discard stale results) behind state and operations. Verify cleanup on dependency changes and unmount. Two calls to the same custom hook do not share its state. Keep pure calculations as plain functions.
- **Container/presentational is a test seam, not a rule.** Separate data orchestration from the view if a real loading/error/interaction test can then run with plain values and events. Keep them together if the container merely renames props or forces tests to mock the glue.
- **Props versus context.** Props preserve explicit dependencies. Consider context when intermediate components only relay a value to multiple distant consumers and the provider has a clear scope. Check provider placement, value stability, and consumer rerenders before moving rapidly changing state into context.
- **Derived state versus effects.** If the value is entirely determined by current props/state, derive it during render, not with a set-state effect. Trace the stale render after an input changes. Effects synchronize with something external; do not erase intentional snapshots, editable drafts, or subscription cleanup.
- **Events versus snapshots.** If an intermediate event must leave a durable result, check two updates in one batch (e.g. invalid then valid). A functional update can fold both events even when the render sees only the last status; don't put a must-run transition solely in a render or effect that observes that status.

## RxJS

- **Separate transformations from effects.** Review operators such as `map` for mutation, requests, or dispatches that rerun on each subscription or retry. Keep derivations pure; place deliberate effects at an owned boundary (or an explicit `tap` when appropriate). A `tap` still reruns: test repeated subscriptions if the source is cold.
- **Find the subscription owner.** Trace subscribe, error handling, and teardown. A React effect cleanup or framework-managed binding can own the subscription; a finite source's completion can be sufficient only if leaving early is harmless. Avoid nested subscriptions that survive parent teardown. Pick flattening semantics for the requirement: latest result, ordered work, concurrent work, or ignore overlap. Pin what happens when inputs change before previous work completes.

## Nx

- **Check the project graph, not folder names.** Read project tags and the repo's module-boundary rules before suggesting a move. Apps are entry points; shared code lives in an appropriately scoped lib when there is a consumer and a stable contract. Do not turn every app-local helper into a lib.
- **Keep boundaries enforceable.** Cross-project imports should use the target's public entry point per repo convention, not relative paths or deep imports into private source. Report the source and target projects, their tags, and the rule or dependency direction violated. Moving a file to satisfy lint while preserving a cycle is not a fix.
