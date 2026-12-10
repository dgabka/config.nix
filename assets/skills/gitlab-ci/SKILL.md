---
name: gitlab-ci
description: Track the exact GitLab MR pipeline, wait for required jobs, and trigger authorized manual jobs. Use for GitLab CI follow-through after pushing an MR or when asked to watch a pipeline or play a job.
---

# GitLab CI

Use `glab` against the MR's actual project and host. Get the MR's head and pipeline with `glab mr view <iid> --repo <repo-url> --output json` or `glab ci get --repo <repo-url> --merge-request <iid> --output json`. Match the pipeline to the commit in scope before using it. For a merged-results pipeline, verify it belongs to that MR head; its SHA can differ. If the matching pipeline has not appeared, don't substitute an older or unrelated pipeline.

- **Watch:** Pin the pipeline ID and query it with `glab ci get --repo <repo-url> --pipeline-id <pipeline-id> --output json`. Use the caller's existing watcher or bounded checks around 30 seconds apart for up to 10 minutes by default. Stop early on a terminal result or when a manual action needs authorization. At the deadline, report what is still pending. If the MR head changed, report that rather than attributing the result to the newer commit.
- **Play:** Inspect the job in that pipeline. Trigger only a still-manual job authorized by the task or standing project policy, using its job ID: `glab ci trigger <job-id> --repo <repo-url> --pipeline-id <pipeline-id>`. Recheck before retrying any ambiguous response. Don't play optional jobs just to clear the list, retry or cancel jobs as a side effect of watching, or trigger deploy, apply, restart, or unclear side effects without explicit approval.
- **Report:** Give the pipeline URL, tested commit, and what passed, failed, was skipped, or still needs action. A green pipeline with an unrun manual check doesn't prove that check passed. Don't merge the MR.
