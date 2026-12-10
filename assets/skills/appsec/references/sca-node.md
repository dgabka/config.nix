# Node SCA: resolve the dependency, then verify the artifact

Use the package manager and version from CI and `packageManager`; do not swap package managers to get a cleaner audit. Start from the scanned revision and workspace. Check the finding's lockfile path before touching the dependency: a stale second lockfile can describe a tree that CI never builds.

## Inspect

| Manager | Why it is present | Audit (all; production subset) | Check parent releases |
| --- | --- | --- | --- |
| npm | `npm explain <pkg>`, `npm ls <pkg> --all`; lockfile only: `npm ls <pkg> --all --package-lock-only` | `npm audit --json`; `npm audit --omit=dev --json` | `npm outdated <parent>` |
| pnpm | `pnpm why <pkg>`; pnpm 12 lockfile tree: `pnpm list --lockfile-only --depth 20 <pkg>` | `pnpm audit --json`; `pnpm audit --prod --json` | `pnpm outdated <parent>` |
| Yarn Classic (1.x) | `yarn why <pkg>`, `yarn list --pattern <pkg>` | `yarn audit --json`; `yarn audit --groups dependencies optionalDependencies --json` | `yarn outdated <parent>` |
| Yarn Modern (2+) | `yarn why -R <pkg>` | `yarn npm audit --all --recursive --json`; add `--environment production` | Check the registry metadata/changelog for the parent; Classic's `outdated` command is not part of modern Yarn. |

Run these from the root (or select the affected workspace); repeat for every importer that ships. Check `pnpm list --lockfile-only --prod --depth 20 <pkg>` for production classification on pnpm 12. Do not equate audit-tool counts across tools. A proxy or registry error is not a clean audit; audit sends package-tree metadata to the configured endpoint, so use only an approved one.

## Change and re-resolve

- Direct: bump the manifest to a supported patched version; respect exact-version, catalog, and workspace policies. For a transitive, inspect the immediate parent's dependency range and trace it back to every direct ancestor. Upgrade those roots, or refresh the resolution when their existing ranges already admit the fix. Prefer removing an unused parent over pinning its descendants.
- If policy allows an override, scope it to the affected parent and document when to remove it (for example, once that parent resolves the patched child itself). These examples target `example-child` only under `example-parent`; review peer and compatibility constraints first.
  - npm, root `package.json`: `"overrides": {"example-parent": {"example-child": "1.2.3"}}`.
  - pnpm, root `pnpm-workspace.yaml`: `overrides:` with `"example-parent>example-child": "1.2.3"` indented below it. Use the existing root `pnpm.overrides` in older repos that support that form; don't define both.
  - Yarn, root `package.json`: `"resolutions": {"example-parent/example-child": "1.2.3"}`. Modern Yarn supports one level of specificity; Classic also supports path globs. Don't use a global child override just because the selector is easier.
- Re-resolve in a clean checkout without the old `node_modules`. Start with the existing lockfile so unrelated packages don't move. Use `npm install --package-lock-only --ignore-scripts`, `pnpm install --lockfile-only --ignore-scripts` in update mode, or `yarn install` in the repo's lockfile-update mode. npm may reuse the old resolution on a plain install; recheck it and regenerate the lockfile from scratch only if necessary. Diff the lockfile for unexpected removals, version downgrades, or registry changes before accepting it.
- Reinstall with CI's lockfile enforcement: `npm ci`, `pnpm install --frozen-lockfile`, `yarn install --frozen-lockfile` (Classic), or `yarn install --immutable` (Modern). These validate the revised lockfile; they are not repair commands.

## Verify shipped code

1. Confirm every affected resolved version in the lockfile and installed tree. An updated manifest alone does not establish that the vulnerable version disappeared.
2. Build the actual deployable target. For a browser bundle, inspect the build's module stats or source map for the package paths, then map those paths to installed versions; a blind string search in minified output is not proof. For a Node image, inspect the pruned production tree or its SBOM in the built image. For a published package, inspect the packaged output and its runtime dependencies.
3. Run focused tests and audit both views. Compare the next approved branch scan to an equivalent baseline; some scanners still flag a declaration even when the lockfile override is effective. Report separately what the scanner sees and what actually ships.

References: [npm overrides](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#overrides), [pnpm overrides](https://pnpm.io/settings/dependency-resolution#overrides), [Yarn Classic resolutions](https://classic.yarnpkg.com/en/docs/selective-version-resolutions), [modern Yarn resolutions](https://yarnpkg.com/configuration/manifest#resolutions).
