---
name: merge-request
description: Open or update a GitLab merge request from the current branch with glab. Use when the user asks to create, open, or update an MR, or when the task's delivery policy authorizes MR delivery.
---

# Merge Request Skill

Use `glab` to open or update a GitLab merge request from the current branch. Don't push or publish from a read-only or local-only task. Opening an MR never authorizes merging it.

## Preflight

```sh
command -v glab && git rev-parse --abbrev-ref HEAD && git status --short && git remote get-url origin
```

- Host and project come from `origin`: `git@gitlab.com:group/sub/project.git` → host `gitlab.com`, project `group/sub/project`. Check `glab auth status --hostname <host>`.
- Target branch: the one the task names, otherwise the project default: `glab repo view <project> -F json --jq .default_branch`.
- Stop and report if `glab` is missing or unauthenticated, HEAD is detached, the current branch is the target branch, or uncommitted changes belong in the MR.

## Flow

1. Inspect what the MR will contain:
   ```sh
   git fetch origin "$target"
   git log --oneline "origin/$target..HEAD"
   git diff --stat "origin/$target...HEAD"
   ```
2. Look for an open MR from this branch and update it rather than opening a duplicate:
   ```sh
   glab mr list -R <project> -s "$branch" -t "$target" -F json
   ```
3. Push the branch if the remote is missing it or behind: `git push -u origin HEAD`. Never force-push unless explicitly authorized; then use `--force-with-lease`.
4. Write the title and description (see Description), then create or update the MR without asking for draft approval. If the user asks for changes, update the same MR.

## Description

Write it for the reviewer: what the MR changes and, when it isn't obvious, why.

- Title: conventional-commit style summary of the net change, e.g. `feat(tennis-iframe): migrate the tennis scoreboard`.
- Body: a one-line purpose, then the essential changes as short bullets in terms of behaviour and structure.
- If the MR relates to a Jira ticket, end the description with the ticket reference, e.g. `[ALAB-4613](https://evokeplc.atlassian.net/browse/ALAB-4613)`.
- Describe the net change relative to the target branch, not how it was built: no implementation diary, review history, fix-up notes or "addressed feedback" lists.
- No validation, test or check results (format, lint, typecheck, unit/e2e counts, pipeline status). The pipeline shows them.
- No request summaries, approval status, pending work, commit hashes, file inventories, generic caveats or "nothing else changed" disclaimers. Mention a limitation or rollout step only when it concretely affects reviewing or deploying, briefly and once.
- Keep it short; prefer deleting a line over qualifying it. When the MR changes later, update the description in place to match the current state.

## Create or update

Write the description to a file so quoting can't mangle markdown, then:

```sh
glab mr create -R <project> --source-branch "$branch" --target-branch "$target" \
  --title "…" --description-file <path> --yes
glab mr update <iid> -R <project> --title "…" --description-file <path> --yes
```

`--yes` skips glab's confirmation prompt. Optional flags: `--draft`, `--assignee <user>`, `--reviewer <user>`, `--label <label>`.

After creating or updating, report the MR URL. To follow its pipeline or play an authorized manual job, use the `gitlab-ci` skill.
