# Findings-only report

For each finding, lead with `[P#] Actionable title — path:line`. Add only the lines that justify the action:

- **Observed:** Changed line and supporting caller, test, or comparison with the base. Label in-scope pre-existing findings as such.
- **Impact (observed or inferred):** Give the reachable sequence and result, or the real change/test that costs more than it should. Don't present an inference as a reproduced failure.
- **Smallest change:** Name the owner or boundary. For a split/merge, say what moves and what knowledge disappears from callers.
- **Pin with:** Observable outcomes and the test boundary, not a prescription to mock private helpers.

If there are no actionable findings, say so. Add one verification note only for gaps that affect confidence. Don't include compliments, a recap of the diff, or speculative cleanup.

## Worked finding

### [P1] Keep the active filter when a stale request finishes — `src/orders/OrdersPage.tsx:74`

- **Observed (new in diff):** Every request completion calls `setOrders`. The effect runs when `status` changes, but cleanup neither aborts nor invalidates that request. The list always renders the last assigned orders under the current filter label.
- **Impact (inferred from completion order, not run):** Select Open, then Closed while Open is still loading. If Closed resolves first and Open last, the page displays open orders under “Closed.”
- **Smallest change:** Invalidate the previous effect instance on cleanup and ignore its late success and error results. Keep request lifetime in the effect; the list should not need request IDs.
- **Pin with:** In a component test, control both responses, resolve Closed then Open, and assert that only Closed orders remain visible. Repeat with a late Open failure and assert that the current list does not show its error.
