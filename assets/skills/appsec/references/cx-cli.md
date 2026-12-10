# Checkmarx One CLI

Syntax checked against `cx` 2.3.68. Use the tenant's wrapper if one is provided. Run `cx auth validate` first; follow the tenant's sign-in procedure if credentials are invalid (`cx auth login` opens browser sign-in). Do not inspect credentials or print tokens.

## Find the exact scan

```bash
cx project list --filter "name=$project_name" --format json
cx project show --project-id "$project_id" --format json
cx scan list --filter "project-id=$project_id,statuses=Completed,limit=10" --format json
cx scan show --scan-id "$scan_id" --format json
cx scan logs --scan-id "$scan_id" --scan-type sast
cx results exit-code --scan-id "$scan_id" --scan-types sast,sca,iac-security
```

- Project lookup by `name` works in 2.3.68 even though it is absent from the help's filter list. Check the exact `.Name` in the array and take its `.ID`; do not default to the first match.
- Scan list filters: `limit`, `offset`, `scan-ids`, `tags-keys`, `tags-values`, `statuses`, `project-id`, `from-date`, `to-date`. Use commas between filters and semicolons between values for one key. Select `.Branch` in JSON; widen or page the list for older branches. Check `.Engines` and `.Status` and match the job's scan ID to its commit SHA. `scan show` may not give the commit.
- `results exit-code` reports scan status; `Completed` does not mean zero findings. Keep unredacted logs out of reports.

## Export and triage

```bash
cx results show --scan-id "$scan_id" --report-format json \
  --output-path "$report_dir" --output-name results --sast-redundancy
cx results bfl --scan-id "$scan_id" --query-id "$query_id" --format json
cx utils learn-more --query-id "$query_id" --format json
cx triage get-states --scan-type sast
cx triage show --project-id "$project_id" --similarity-id "$similarity_id" \
  --scan-type SAST --format json
```

- Report formats include `json`, `summaryJSON`, `sarif`, `sbom`, `markdown`, `gl-sast`, `gl-sca`. The JSON export writes `results.json` in the output directory, not findings to stdout. Keep reports in a private directory.
- `--filter` accepts `scan-id,limit,offset,sort,include-nodes,node-ids,query,group,status,severity,state` as keys; for example `--filter 'severity=HIGH;MEDIUM,state=TO_VERIFY'`. Start unfiltered for counts; `--sca-hide-dev-test-dependencies` changes the reporting view, not scan coverage. Zero rows may mean an excluded or incomplete engine.
- `--sast-redundancy` adds `.data.redundancy` (`fix` or `redundant`). Use `.data.queryId` for BFL and learn-more; it can exceed JavaScript's safe integer range, so pass it as an exact decimal string. BFL output is per query, not per similarity ID, and may give no location for a particular flow. Use `.data.nodes[] | [.fileName,.line]` to locate its source and sink instead of applying another flow's BFL.
- `triage show` reads history (help examples use `SAST`, `IAC-SECURITY`, `SCS`); `triage get-states` lists states. A proposed state is not a verified control.

Counts (columns: engine / severity / state / rows):

```bash
jq -r '.results | group_by([.type,.severity,.state])[] |
  [.[0].type,.[0].severity,.[0].state,length] | @tsv' results.json
```

SCA JSON shape: `.data.scaPackageData` carries the package and paths; `.data.packageData` is advisory links, not that graph. A blank recommendation is not proof that no fix exists. Some path nodes omit the version; retain the scanner package ID. This query recovers an omitted leaf version from the verified Npm ID shape only:

```bash
jq -c '.results[] | select(.type=="sca") |
  .data.scaPackageData as $p | (.data.packageIdentifier // $p.id // "") as $id |
  ($p.dependencyPaths[0][-1] // {}) as $leaf |
  ("Npm-" + ($leaf.name // "") + "-") as $prefix |
  {finding: .similarityId, package: $id, name: $leaf.name,
   version: ($leaf.version // (if $leaf.name and ($id | startswith($prefix))
                               then $id | ltrimstr($prefix) else null end)),
   recommended: (.data.recommendedVersion | select(. != "") // null),
   paths: [$p.dependencyPaths[]? |
     map(if .version then "\(.name)@\(.version)" else (.id // .name) end) | join(" > ")]}' results.json
```

Compare keys across matching reports. For SCA do not deduplicate on CVE alone: the same similarity ID can appear for multiple package versions. Compare paths when one package/version is shared by several consumers.

```bash
jq -n --slurpfile base baseline.json --slurpfile head results.json '
  def keys_for($report): [$report.results[] |
    [.type,.similarityId,(if .type == "sca" then .data.packageIdentifier else null end)]] | unique;
  keys_for($base[0]) as $b | keys_for($head[0]) as $h |
  {absent_from_head: ($b - $h), new_in_head: ($h - $b)}'
```

## Local tools (not substitutes for a matched branch scan)

- `cx scan sca-realtime -p .` runs SCA Resolver on the current directory. The [CLI docs](https://docs.checkmarx.com/en/34965-68643-scan.html) describe it as local and not synced to the tenant. That does not establish offline operation; confirm what the installed resolver contacts and sends before running it on private code.
- `cx scan kics-realtime --file "$rendered_file"` analyzes one file via a supported container engine (Docker by default; `--engine podman` if approved).
- `cx utils remediation sca --package "$package" --package-files "$manifest" --package-version "$version"` and `cx utils remediation kics --results-file "$kics_results" --kics-files "$absolute_dir"` can edit local files. Use only in the task's own worktree with authorization; inspect the diff.
- `cx mcp` exposes shell/prompt guardrails, not findings lookup.
