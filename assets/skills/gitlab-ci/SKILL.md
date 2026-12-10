---
name: gitlab-ci
description: Follows the GitLab pipeline for an MR's current head, waits for jobs and downstream pipelines, reads failed-job logs and test reports, and plays authorized manual jobs. Use after pushing an MR or when asked to watch, diagnose, or advance GitLab CI.
---

# GitLab CI

Use `scripts/gl-pipeline` relative to this skill directory. It requires `glab` and `jq` and defaults to `gitlab.com`. Use the MR's actual project (numeric ID or unencoded full path). Put `--hostname HOST` before the subcommand for a different GitLab host.

## Follow the current MR head

1. `scripts/gl-pipeline resolve group/project 42` returns the pinned pipeline ID, project ID, SHA, status, source, and URL. Exit `5` means there is no verified match yet. Don't use an older pipeline. A merged-results pipeline tests a different SHA: verify that the temporary merge commit has the MR head as a parent.
2. `scripts/gl-pipeline wait group/project 12345 --mr 42 --timeout 30m` watches that ID and follows downstream pipelines. Polls are 30 seconds apart by default. `--mr` checks for a new push; on exit `4`, resolve again only if the task calls for following the new head. `--mr` expects the MR and pipeline in the same project. If `resolve` returns a pipeline in a fork, use the returned project ID to inspect it and check the MR head separately in the MR's project.
3. `wait` prints a summary before returning. For an existing snapshot without waiting, run `scripts/gl-pipeline summary group/project 12345 --log-lines 40`. Read the first actionable error, not just the runner's final exit line. Widen the trace window or use the job ID and [API reference](references/api.md) for a full trace, individual test failures, or artifacts.
4. If a manual job is authorized and needed, play its exact job ID in its own project: `scripts/gl-pipeline play group/project 67890 'CHECK_MODE=full'`. Then wait on the same pinned pipeline; don't switch to the branch's latest run.
5. Report with the template below.

**Firstmate crewmates:** When the brief calls for a pause marker, append `paused [wait=job] [at=<epoch>]: …` once just before the first hold. Use `gl-pipeline wait` as the single foreground blocking command, with the Bash tool timeout above `--timeout` so there is time for in-flight requests and the summary. If you reissue the wait, don't append the marker or make a separate status call.

| `wait` exit | Meaning |
| --- | --- |
| `0` | No failed or blocking pipeline remains. Check the summary for skipped pipelines and unrun jobs. |
| `1` | The pinned pipeline or a downstream pipeline failed or was canceled. |
| `2` | A pipeline is waiting on a manual job. |
| `3` | Poll deadline reached; report what is still pending. |
| `4` | The pinned pipeline no longer matches the current MR head. |
| `10` | Usage or API error, not a CI verdict. |

## Interpret the result

- Pipeline status `manual` means blocked on a person. A manual job with `allow_failure=true` can remain unrun under a green pipeline: green doesn't mean that check passed.
- A trigger without a waiting strategy (such as `strategy: depend` or `strategy: mirror`) passes as soon as the downstream pipeline is created. The parent can be green while its child is running or failed.
- When jobs fail in ways the configuration can't explain (runner errors, missing artifacts, timeouts across unrelated projects), check the open incidents in `gitlab-com/gl-infra/production` before changing configuration; status.gitlab.com lags behind them.
- A green security-scan job may only have submitted a scan. Use the `appsec` skill to verify findings. Zero published test results similarly doesn't prove that no tests ran.

## Authorization

Play only a job still in `manual` status (the script refuses others with exit `6`) and authorized by the task or standing project policy. Never play deploy, apply, release, restart, or unclear jobs without explicit approval. Don't play optional jobs just to clear the list. If the play response is ambiguous, recheck status before taking any further action. Never retry or cancel as a side effect of watching, and never merge.

## Report

- **Pipeline:** URL; tested SHA (and MR head if different).
- **Outcome:** Parent and downstream results; what passed, failed, or was skipped.
- **Failures:** Job name/URL and the first actionable error line.
- **Manual jobs pending:** Project, job ID, and whether it blocks.
- **Not verified:** Unrun checks, unavailable reports, or findings not reviewed.
