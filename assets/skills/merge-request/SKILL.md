---
name: merge-request
description: Open or update a GitLab merge request with glab. Use when the user requests it or the task's delivery policy authorizes it.
---

# Merge Request Skill

Do not push or publish from a read-only or local-only task. Authorization to open an MR does not authorize merging it.

## Flow

1. Check the source branch, worktree status, remote, destination GitLab project, and intended target branch. Verify `glab auth status --hostname <host>` for that host. Stop if `glab` is unavailable or unauthenticated, HEAD is detached, the source is the default branch, or the destination or target cannot be established.
2. Check for an open MR for the same source and target; reuse it rather than opening a duplicate. Inspect the commits and diff against the target, then write a concise title and description (see Description).
3. When MR delivery is authorized, push the source branch if needed and open the MR without asking the user to approve the draft. Update that same MR if the user requests changes. Do not force-push unless explicitly authorized.

## Description

Write it for the reviewer: what the MR changes and, when it isn't obvious, why.

- Title: conventional-commit style summary of the net change, e.g. `feat(tennis-iframe): migrate the tennis scoreboard`.
- Body: a one-line purpose, then the essential changes as short bullets in terms of behaviour and structure.
- If the MR relates to a Jira ticket, end the description with the ticket reference, e.g. `[ALAB-4613](https://evokeplc.atlassian.net/browse/ALAB-4613)`.
- Describe the net change relative to the target branch, not how it was built: no implementation diary, review history, fix-up notes or "addressed feedback" lists.
- No validation, test or check results (format, lint, typecheck, unit/e2e counts, pipeline status). The pipeline shows them.
- No request summaries, approval status, pending work, commit hashes, file inventories, generic caveats or "nothing else changed" disclaimers. Mention a limitation or rollout step only when it concretely affects reviewing or deploying, briefly and once.
- Keep it short; prefer deleting a line over qualifying it. When the MR changes later, update the description in place to match the current state.

## Create

Prefer a file for the description so quoting does not mangle markdown:

```sh
glab mr create --repo <repo-url> --source-branch "$branch" --target-branch "$target" --title "…" --description-file <path>
```

After creating or updating, report the MR URL. Use the `gitlab-ci` skill if the task requires following the pipeline or playing an authorized job.
