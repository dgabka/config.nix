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
- **Verified:** resolved lockfile and artifact versions, focused tests or local scanner results against the same baseline finding, and comparable scan ID with remaining/new/missing finding keys.
- **Unverified:** missing artifact, runtime control, or comparable rescan; describe the concrete evidence still needed.

For MR text, follow the `merge-request` skill: describe the change (the **Changed** line) and keep **Verified**/**Unverified** in the report to the user.

## Proposed not exploitable (draft)

> **Finding and scope:** [engine/query, similarity ID, scan/commit, affected artifact].  
> **Why:** [reported source → sink or dependency path; where the flow stops, safe context, or applied compensating control].  
> **Evidence:** [exact file:line and rendered/deployed or test evidence].  
> **Residual risk / invalidation:** [what still runs and what change would invalidate the conclusion].

Use this only when supported by evidence. An absent dependency from the production artifact may still run in build or test jobs. If a necessary control is unverified, leave the finding open and name the evidence needed.

### Confirmed submission

For SAST or IaC, identify the exact project, similarity ID and engine (`SAST` or `IAC-SECURITY`). Keep the finding's current severity. Use the tenant wrapper if available. Confirm the tenant's exact state name; `get-states` returns the same tenant-wide list for every engine, so it doesn't prove the state applies to this result. Check the result's current state and history with `triage show` first.

```bash
cx triage get-states
cx triage show --project-id "$project_id" --similarity-id "$similarity_id" --scan-type "$scan_type" --format json
```

Show the user the target, state and exact note before asking for approval. Only in interactive `pi-appsec` with the roles extension loaded and writes allowed, pass the approved note as `comment` to the following command. The roles extension prompts again before executing it. If the user declines or the guard is unavailable, leave it as a draft. Autonomous runs and Firstmate are draft-only.

```bash
cx triage update --project-id "$project_id" --similarity-id "$similarity_id" \
  --scan-type "$scan_type" --severity "$severity" \
  --state PROPOSED_NOT_EXPLOITABLE --comment "$comment"
```

If the tenant denies the state change, leave the draft for someone with the required permission. Do not substitute `NOT_EXPLOITABLE` or another state.
