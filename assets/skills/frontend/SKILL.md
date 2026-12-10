---
name: frontend
description: "Build and verify frontend changes: UI behavior, accessibility, responsive layout, iframe embeds, and design-system work in React and legacy web apps. Use when the deliverable is user-visible UI, or when a UI change must be verified in a real browser."
---

# Frontend

Before editing, read the repo's `AGENTS.md` and README, follow the affected user flow through its components and tokens, and read `PRODUCT.md` and `DESIGN.md` if present. Repo rules override this skill.

For interface design, resolve `~/.pi/agent/role-skills/impeccable/SKILL.md` against your home directory. If present, read it and use its containing directory as the skill base, not the project's `.pi/skills`. Run its bundled launcher from the project directory with `IMPECCABLE_NO_TELEMETRY=1 IMPECCABLE_OFFLINE=1` on every invocation. Don't install hooks, use a remote design catalog, or upload project material.

Reuse existing primitives and keep state local until another caller needs it. Start with native semantics; account for keyboard operation, visible focus, and relevant loading, empty and error states.

## From a Figma link

Use [Figma to browser](references/figma.md) to read the frame, map its tokens to the repo, and compare the implemented view at the frame's dimensions.

## Verify the rendered flow

1. Run the app locally: use its dev server for iteration or a built preview to check packaged paths and assets. For a regression, run the pre-change build too, with the same data and settings.
2. Drive the changed flow with **chrome-devtools MCP through codemode**. Follow [Browser verification](references/verification.md) for exact calls. Inspect console errors and failed or unexpected requests after the interaction, not only after page load.
3. Capture screenshots at the sizes the UI ships at. For an embed, measure the iframe itself, not just the host viewport. Compare the same state and dimensions against the baseline. Walk the flow with the keyboard in both directions: check tab order, visible focus, activation, and escape from dialogs or embedded controls.
4. Inspect the accessibility tree with `take_snapshot` and audit with `lighthouse_audit`. Audit an iframe document directly as well as in context when the host result doesn't cover it. Run the affected Playwright tests if the repo has them; use its smoke tag or equivalent for a quick pass.
5. For embeds, test inside a host that uses the shipping query parameters, sizing/resizing and `postMessage` contract. Check the real origin boundaries, CSP, sandbox permissions and third-party scripts when they affect the flow. A direct iframe URL is not an embed test.
6. Close the pages and stop the servers you started. Report what you observed, including failures, and what you did not verify.

For a legacy-to-new rewrite, use the [Migration parity checklist](references/migration-parity.md) before calling the replacement compatible.
