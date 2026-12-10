# GitLab CI API recipes

These examples use `glab` 1.133.0. Pass the host explicitly; otherwise `glab api` can use the current checkout's host. Use a numeric project ID or URL-encode the full path once.

```bash
api() { glab api --hostname gitlab.com "$@"; }
p=group%2Fproject
mr=42
pipeline=12345
job=67890
```

## Pin and inspect an MR pipeline

```bash
api "projects/$p/merge_requests/$mr" | jq '{sha, head_pipeline, detailed_merge_status}'
api "projects/$p/merge_requests/$mr/pipelines?per_page=100" --paginate |
  jq -s 'add | map({id, project_id, sha, status, source, ref, web_url})'
api "projects/$p/pipelines/$pipeline" | jq '{id, sha, status, source, ref, web_url}'
```

`detailed_merge_status` is mergeability, not CI status. For a merged-results candidate (`merge_request_event` and `refs/merge-requests/<iid>/merge`), set `merge_sha` to its tested SHA and use the pipeline's project to check its parents:

```bash
api "projects/$p/repository/commits/$merge_sha" | jq '.parent_ids'
```

`glab ci get --merge-request 42 --output json` shows the MR's head pipeline; still compare it with the MR SHA. `glab ci status --wait --branch main` waits on the latest pipeline selected for that branch, not a pinned ID, the current MR head, or its downstream graph.

## Jobs, downstream, traces, and test reports

```bash
api "projects/$p/pipelines/$pipeline/jobs?per_page=100" --paginate |
  jq -s 'add | map({id, stage, name, status, allow_failure})'
api "projects/$p/pipelines/$pipeline/jobs?per_page=100" --paginate --method GET \
  -f 'scope[]=failed' -f 'scope[]=manual' | jq -s 'add'
api "projects/$p/pipelines/$pipeline/bridges?per_page=100" --paginate |
  jq -s 'add | map({name, status, downstream_pipeline})'
api "projects/$p/jobs/$job/trace" | tail -n 40
api "projects/$p/pipelines/$pipeline/test_report_summary" | jq '.total'
api "projects/$p/pipelines/$pipeline/test_report" |
  jq '[.test_suites[] | .test_cases[] | select(.status != "success" and .status != "skipped")]'
```

`--paginate` follows all pages; slurp and join the list endpoint's page arrays with `jq -s 'add'`. A bridge with a `downstream_pipeline` points to `downstream_pipeline.id` in `downstream_pipeline.project_id`. Use both values; the child's project may differ. Test reports only cover published report artifacts. Check job status and its trace if the report is empty or unavailable.

## Job artifacts

Use the job ID for a pinned result. `artifact` is the path inside the archive; URL-encode special characters in each path segment. The ref form uses the latest successful pipeline for that ref, not the pipeline you're watching; use it only when latest is intentional. URL-encode the ref as one segment and the query value if the job name needs it.

```bash
artifact=reports/junit.xml
api "projects/$p/jobs/$job/artifacts/$artifact" > junit.xml
api "projects/$p/jobs/artifacts/main/raw/$artifact?job=test" > latest-junit.xml
```

## Play an authorized manual job with variables

Prefer `scripts/gl-pipeline play`. `glab ci trigger` has no variables flag and prompts if no job identifier is supplied. The play API expects a JSON array of key/value objects under `job_variables_attributes` (not literal bracketed field names in the JSON). Check the job's actual project, pipeline, and `manual` status before any authorized POST. Don't pass secrets as manual job variables.

```bash
api "projects/$p/jobs/$job" | jq '{id, name, status, pipeline, web_url}'
printf '%s\n' '{"job_variables_attributes":[{"key":"CHECK_MODE","value":"full"}]}' |
  api "projects/$p/jobs/$job/play" --method POST --input - | jq '{status, web_url}'
```

## CI config: compile, lint, simulate

`glab ci config compile .gitlab-ci.yml` runs from a GitLab project checkout and prints YAML with includes and extends resolved. Compiled YAML alone does not establish which jobs are selected for a pipeline.

```bash
# Validate committed config in two explicit ref contexts (here both are main).
api "projects/$p/ci/lint?content_ref=main&dry_run=true&dry_run_ref=main&include_jobs=true" |
  jq '{valid, errors, warnings, jobs: [.jobs[]?.name]}'

# Simulate with local YAML content; ref sets the branch/tag context.
jq -n --rawfile content .gitlab-ci.yml '{content: $content, dry_run: true, include_jobs: true, ref: "main"}' |
  api "projects/$p/ci/lint" --method POST --input - |
  jq '{valid, errors, warnings, jobs: [.jobs[]?.name]}'
```

`dry_run` simulates pipeline creation; it does not start a pipeline. `include_jobs` exposes the resulting job list. A branch/tag simulation is not an MR or merged-results run; don't use it as proof of which `merge_request_event` jobs ran.
