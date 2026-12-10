# OWASP Top 10:2025 for scanner triage

Use the [2025 categories](https://owasp.org/Top10/2025/) to describe the actual failing control, not a severity. Examples and CWE hints:

| Category | Typical evidence |
| --- | --- |
| A01 Broken Access Control | Express route lacks an object/tenant check; excessive Kubernetes RBAC or unsafe resource permissions (CWE-732). |
| A02 Security Misconfiguration | Exposed debug settings or a workload runs with privileges it doesn't need (CWE-250, context-dependent). |
| A03 Software Supply Chain Failures | A deployed dependency is vulnerable or unmaintained (CWE-1395/1104); build pulls unpinned components. |
| A04 Cryptographic Failures | Weak algorithms or hashes (CWE-327/328), or sensitive traffic lacks encryption. |
| A05 Injection | React raw HTML, unescaped Express output (XSS, CWE-79), or a query concatenated from input. |
| A06 Insecure Design | No abuse limits or tenant-isolation model; input validation cannot compensate for a missing control. |
| A07 Authentication Failures | Missing session protection or hard-coded authentication credentials (CWE-798). Rotate the credential before treating removal as a fix. |
| A08 Software or Data Integrity Failures | CI consumes unsigned artifacts or the app trusts serialized data without verifying integrity. |
| A09 Security Logging & Alerting Failures | Authorization failures are unobservable or no alert is routed to an owner. |
| A10 Mishandling of Exceptional Conditions | Backend checks fail open when a dependency times out, or an error leaks data. |

A CWE can map differently depending on the finding: excess privilege due to authorization logic belongs under A01, while an overly permissive workload setting is usually A02. Don't invent a CWE for a scanner result that lacks one; label an inferred mapping.

**Fix references:** [XSS Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html) for the actual output context; [Input Validation](https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html) for allow-lists; [NPM Security](https://cheatsheetseries.owasp.org/cheatsheets/NPM_Security_Cheat_Sheet.html); [Kubernetes Security](https://cheatsheetseries.owasp.org/cheatsheets/Kubernetes_Security_Cheat_Sheet.html); [Secrets Management](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html); [Cryptographic Storage](https://cheatsheetseries.owasp.org/cheatsheets/Cryptographic_Storage_Cheat_Sheet.html).

Use [ASVS 5.0](https://owasp.org/www-project-application-security-verification-standard/) as the verification bar for web controls. Cite the applicable versioned requirement and the test or observed control; a clean tool report is not an ASVS assessment.
