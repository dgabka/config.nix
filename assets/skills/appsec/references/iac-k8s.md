# KICS and Kubernetes: inspect deployment inputs, not patches

## Render what CI deploys

```bash
kustomize build k8s/overlays/prod
kubectl kustomize k8s/overlays/prod
helm template app ./chart -f ./chart/values-prod.yaml
```

Use one renderer matching CI's version, values, overlays, and post-render image substitution. Check every deployed overlay and each affected app, sidecar, and init container. These commands render locally; they don't tell you what namespaces, quotas, or admission defaults already exist in the cluster.

| Finding on raw YAML | What to check in rendered/deployed input |
| --- | --- |
| CPU/memory, probes, NET_RAW, seccomp, namespace | Compare the affected patch with the complete Deployment. If the setting is inherited, cite the base field and the rendered value in each overlay. Don't duplicate the base in every patch. |
| Root, writable root filesystem, escalation | Check actual security context and image runtime UID. An omitted or false setting in the render needs a fix or an independently verified admission control. |
| Missing LimitRange/ResourceQuota or shared service account | Scope to the namespace and check platform-owned objects separately. Container requests and limits do not establish that a namespace quota exists. Verify which workloads use the account and what its RBAC permits. |
| Missing image tag or digest | Compare with the deployed substitution. A render before substitution cannot establish the shipped image is mutable or pinned; a tag still isn't a digest. |
| Missing AppArmor or secrets as env vars | Verify node support and the applied profile. An env var backed by a Secret isn't a hard-coded credential, but it is still an env var; consider a mounted secret where supported and don't dismiss the policy finding as an overlay artifact. |

For a scan pipeline, render the full deployment set as artifacts, require a nonempty file for each target, and scan those instead of raw overlay fragments **for KICS only**. Keep the Terraform, SAST, and SCA inputs. Exclude raw fragments only after checking no relevant IaC loses coverage.

## Fix at the shared base

Pod template fragment for a Linux workload (deployment fields under `spec.template.spec`):

```yaml
serviceAccountName: app
automountServiceAccountToken: false
securityContext:
  runAsNonRoot: true
  seccompProfile:
    type: RuntimeDefault
containers:
  - name: app
    securityContext:
      allowPrivilegeEscalation: false
      capabilities:
        drop: [ALL]
      readOnlyRootFilesystem: true
    resources:
      requests: {cpu: 100m, memory: 128Mi}
      limits: {cpu: 500m, memory: 256Mi}
    livenessProbe:
      httpGet: {path: /live, port: 8080}
    readinessProbe:
      httpGet: {path: /ready, port: 8080}
```

Use actual app endpoints and measured resource needs; keep the runtime UID consistent with the image's writable paths. For writable scratch paths, mount a volume at those paths rather than making the whole root filesystem writable. Define a dedicated, minimally privileged ServiceAccount; disable token automount only if the workload doesn't require it, or use a scoped projected token if appropriate.

[Restricted Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/) requires non-root, no escalation, seccomp (`RuntimeDefault` or `Localhost`), and dropping ALL capabilities for Linux, with controlled exceptions; read-only root, resource bounds, probes and service account token settings are separate hardening checks.

For Dockerfiles, pin an approved base by digest and use a numeric non-root `USER` compatible with the runtime image. Don't put credentials in `ARG`, `ENV`, or copied files (later deletion doesn't remove earlier layers). Use an approved build-time secret mount instead.
