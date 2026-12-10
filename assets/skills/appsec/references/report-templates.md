# AppSec report templates

## Findings

**Scope:** project · scan ID · branch/commit or artifact digest · scan date · completed engines  
**Baseline:** scan ID and commit; note engine/filter/input differences  
**Totals:** engine / severity / state / count

| Finding ID / similarity ID | Engine / severity / state | CWE / OWASP 2025 | Ships? / reachable? | Evidence (file:line or dependency path) | Decision / fix version |
| --- | --- | --- | --- | --- | --- |

When several results share a root cause, group the rows but keep all IDs. Distinguish scanner state from your assessment. Do not include secret values or paste raw reports into chat.

## Remediation summary

- **Changed:** package or control, old → new, why this is the smallest supported change.
- **Verified:** resolved lockfile and artifact versions, rendered manifests or focused tests, scan ID with remaining/new/missing findings and their keys.
- **Unverified:** missing artifact, runtime control, or comparable rescan; describe the concrete evidence still needed.

For MR text, follow the `merge-request` skill: describe the change (the **Changed** line) and keep **Verified**/**Unverified** in the report to the user.

## Proposed not exploitable (draft)

> **Finding and scope:** [engine/query, similarity ID, scan/commit, affected artifact].  
> **Why:** [reported source → sink or dependency path; where the flow stops, safe context, or applied compensating control].  
> **Evidence:** [exact file:line and rendered/deployed or test evidence].  
> **Residual risk / invalidation:** [what still runs and what change would invalidate the conclusion].

Use this only when supported by evidence. An absent dependency from the production artifact may still run in build or test jobs. If a necessary control is unverified, leave the finding open and name the evidence needed. Draft the note; don't submit a triage update.
