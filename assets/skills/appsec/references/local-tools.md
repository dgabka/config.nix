# Local AppSec verification

Run from the target checkout. Use the same tool version, rules, database snapshot and input scope for baseline and head. Keep reports in a private `report_dir` outside the checkout and caches in a separate `cache_dir`; create these directories before running the examples. Compare the specific version, flow or control, not the total number of findings. Confirm the fix in the next comparable Checkmarx scan.

## OSV-Scanner: resolved dependencies

Set `lockfile` to the scanned workspace's `pnpm-lock.yaml`, `package-lock.json` or `yarn.lock`, and `package` to the finding's package name. OSV-Scanner 2 uses `scan source -L` (`--lockfile`). With `--all-packages`, JSON shows the resolved version even if OSV reports no advisory for it.

```bash
export OSV_SCANNER_LOCAL_DB_CACHE_DIRECTORY="$cache_dir/osv"
osv-scanner scan source --offline --download-offline-databases -L "$lockfile"
osv-scanner scan source --offline --all-packages --format json -L "$lockfile" \
  > "$report_dir/osv.json"
jq -c --arg package "$package" '[.results[]?.packages[]? |
  select(.package.name == $package) | {package,vulnerabilities:[.vulnerabilities[]?.id]}]' \
  "$report_dir/osv.json"
```

The first scan seeds or refreshes the cache by downloading the ecosystem database from OSV's public storage. Skip that command when using a pre-seeded cache; `--offline` alone requires a cached database. Without `--offline`, vulnerability lookup sends dependency identifiers and versions to the public OSV API. Filtering the output with `jq` does not limit those requests. Do not query the public API with private dependency data. Check scanner status before interpreting JSON: exit 1 can mean findings, and a database or parse failure is not a clean scan. Compare the resolved version and advisory to Checkmarx SCA; a missing OSV match does not invalidate a Checkmarx advisory.

## Gitleaks: files and Git history

```bash
gitleaks dir --redact --report-format json --report-path "$report_dir/gitleaks-tree.json" .
gitleaks git --redact --report-format json --report-path "$report_dir/gitleaks-history.json" .
```

Both scans run locally; the second reads the history available in the clone. A shallow clone omits earlier commits. Keep even redacted reports private and share only counts or non-secret locations. Compare the affected file or commit to Checkmarx secret detection. Finding nothing in the current tree says nothing about history or whether the credential was rotated.

## Semgrep: flagged source paths

Fetch an approved ruleset separately; for JavaScript/TypeScript XSS, the public `p/xss` pack is a starting point. The registry URL serves a moving snapshot. Save and review the YAML, record its SHA-256, and reuse those exact bytes for both revisions or use a rules file from an approved pinned revision.

```bash
curl -fsSL -o "$rules_file" https://semgrep.dev/c/p/xss
semgrep scan --config "$rules_file" --metrics=off --disable-version-check --json \
  "$flagged_path" > "$report_dir/semgrep.json"
```

The fetch requests the pack, not your source. The scan uses the local YAML with telemetry and version checks off. Compare the specific rule and flow against Checkmarx SAST; a missing Semgrep match does not establish that the Checkmarx flow is safe. Check the source, sink and output context directly.

## Trivy: configuration, packages and image SBOMs

Set `target` to the directory of rendered manifests or to a Dockerfile. For these inputs, the following flags suppress telemetry and version checks and skip the checks-bundle download. Trivy uses cached checks from `cache_dir`, or checks embedded in the binary if the cache is empty.

```bash
trivy config --cache-dir "$cache_dir" --disable-telemetry --skip-version-check \
  --skip-check-update --format json "$target" > "$report_dir/trivy-config.json"
```

For fresher checks, omit `--skip-check-update` on an approved connection; Trivy pulls the checks bundle from a public OCI registry. Compare the rendered field on the same resource to KICS. Check IDs and policy thresholds differ, and rendered input does not establish what is deployed.

For a local filesystem artifact, use `fs`. For a built image SBOM, use `image` with a local saved image archive (`image_tar`) to avoid registry lookups for the image itself.

```bash
trivy fs --scanners vuln --offline-scan --cache-dir "$cache_dir" \
  --disable-telemetry --skip-version-check --format json "$artifact_dir" \
  > "$report_dir/trivy-fs.json"
trivy image --scanners vuln --offline-scan --cache-dir "$cache_dir" \
  --disable-telemetry --skip-version-check --skip-db-update --skip-java-db-update \
  --input "$image_tar" --format cyclonedx > "$report_dir/image.cdx.json"
```

`--offline-scan` disables dependency identification requests, not database downloads. The `fs` example can populate or refresh the vulnerability DB cache from a public OCI registry. For a cached run, use `--skip-db-update` and `--skip-java-db-update` as in the image example. Pre-seed the cache with the vulnerability DB and, if needed, the Java index; these flags do not install missing databases. Compare the affected package and version in the artifact against Checkmarx, not totals from different databases.

## Kubeconform: rendered schema validation

From the checkout, set `overlay` to the deployable Kustomize overlay. In Bash:

```bash
set -o pipefail
kubectl kustomize "$overlay" | kubeconform -strict -summary
```

The default schema lookup fetches JSON from `yannh/kubernetes-json-schema` on GitHub and sends resource types and versions in schema URLs, not the manifests. For offline validation, pre-stage built-in and custom schemas and use only a local schema location:

```bash
kubectl kustomize "$overlay" | kubeconform -strict -summary -schema-location "$schema_dir"
```

The local directory uses the same layout as the default registry (for example `master-standalone-strict/deployment-apps-v1.json`). Use schemas for the target Kubernetes and CRD versions. Keep missing schemas visible as coverage gaps; a rendered manifest can be schema-valid and still fail a KICS security policy.
