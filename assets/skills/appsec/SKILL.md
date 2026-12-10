---
name: appsec
description: "Triage and remediate security findings: Checkmarx SAST, SCA, KICS/IaC, secrets and container results, CVEs and advisories, npm/pnpm/yarn audit failures. Use when asked to analyze a security scan, resolve vulnerabilities, upgrade vulnerable dependencies, judge exploitability, or justify a finding as not exploitable."
---

# Application security

If the `checkmarx-work` skill is available, load it for any Checkmarx task.

## Checklist

- [ ] **Scope:** Record project, branch, exact commit or artifact, scan ID, date, and completed engines. Find the commit in the CI job that emitted the scan ID if the scan metadata omits it. Count findings by engine, severity, and state. Keep different revisions and scanner inputs separate.
- [ ] **Triage:** For each finding, record true positive, false positive, or uncertain; shipped, dev/test-only, or vendored/generated; whether the flagged code path is reached; fix availability; CWE and OWASP Top 10:2025 category. Cite file:line or a resolved dependency path. Dev-only is not the same as unreachable in CI.
- [ ] **Choose:** Use the engine rules below. Remove dead code, dependencies, and scaffolding before introducing overrides or duplicating configuration.
- [ ] **Implement:** For authorized remediation only, make the smallest supported change and add the relevant regression check.
- [ ] **Verify:** Before pushing, run the matching [local tool](references/local-tools.md) and regression tests on the changed revision. Compare the same finding against the baseline using the same inputs, rules and database. For dependencies, check both the resolved lockfile and the shipped artifact. Confirm with the next comparable Checkmarx scan: match engine and similarity ID, and for SCA also compare package versions and dependency paths. A missing result after changing scan inputs is not proof of a fix. State what remains unverified.
- [ ] **Report:** Use [report templates](references/report-templates.md). In interactive `pi-appsec` with the roles extension loaded, submit a drafted triage note only after the user approves the text and confirms the tool call. Autonomous runs, Firstmate and sessions without the guard stay draft-only.

## Choose the fix

- **SCA:** Upgrade a direct dependency to a supported patched version; prefer patch/minor and read the changelog for majors. For a transitive finding, use `pnpm why`, `npm explain`, or `yarn why` and upgrade its parent. If no parent release resolves a fix, replace or remove the parent. Use a scoped override only as a last resort if policy permits, with a removal condition. Never use `npm audit fix --force` (it can downgrade or cross majors). Re-resolve in a clean tree after changing overrides, diff the lockfile for unexpected downgrades, and remove unused lockfiles. Scanners can report manifest declarations instead of effective resolutions; confirm in a comparable scan.
- **SAST:** Read the flow, query description (`cx utils learn-more`), and best fix location (`cx results bfl`). Use `--sast-redundancy` to identify results that may share a fix; still check each flow. For XSS, validate allowed inputs and encode for the output context; do not build HTML from untrusted input. Where a control already prevents the reported flow, draft a justification rather than churning code. Update vendored files upstream or propose excluding them from SAST only with approval and retained coverage elsewhere; don't patch generated or vendor copies.
- **KICS/IaC:** Render the deployable manifests before judging missing settings; a partial overlay can omit values inherited from its base. Fix shared fields in the base. For Linux containers, check Restricted Pod Security Standards (non-root, drop ALL, RuntimeDefault seccomp, no privilege escalation) and separate hardening controls (read-only root filesystem, requests/limits, probes, dedicated service account and no token mount when feasible). For Dockerfiles, pin an approved base, use a non-root runtime user, and keep secrets out of layers.
- **Secrets:** Treat confirmed credentials as exposed. Have the owner rotate or invalidate them, then remove them from the tree and, if required, history. File deletion alone is not remediation. Never print secret values.
- **Containers:** Use a patched base from the approved registry; rebuild and verify the resulting image digest and packages before rescanning it.

Defensive only: no exploit development or reproduction. No source upload or `cx scan create` without explicit authorization. An explicit read-only restriction also rules out triage submission. Do not suppress or ignore findings without the user's decision.

## References

- [Local verification tools](references/local-tools.md)
- [Checkmarx CLI and report JSON](references/cx-cli.md)
- [Node package-manager triage](references/sca-node.md)
- [Rendered Kubernetes and IaC triage](references/iac-k8s.md)
- [OWASP Top 10:2025, CWE, and ASVS](references/owasp.md)
