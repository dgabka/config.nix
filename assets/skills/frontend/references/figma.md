# Figma to browser

## Read the frame

Use a Figma `/design/` link to the specific frame. Extract the `fileKey` from the path (use the branch key for a `/branch/` link), and convert `node-id=123-456` into `nodeId: "123:456"`. Ask for a frame link if the node ID is missing.

Before requesting design context, read Figma's official guidance, pinned at `~/.pi/agent/role-skills/figma-design-to-code/SKILL.md` (resolve `~`). Skip its steps that need tools this setup keeps hidden, such as `create_session`, `send_feedback` and anything that writes to Figma. Keep this workflow read-only.

In codemode, check the installed schemas with `describeTool`, for example `text(await describeTool("mcp__figma__get_design_context"))`. Run these calls separately so you can inspect each result before proceeding:

```js
// Substitute the actual values, then reuse them in each codemode call.
store("figmaFrame", {fileKey: "AbCdEfGhIjKlMnOpQrStUv", nodeId: "123:456"});
text((await tools.mcp__figma__get_metadata(load("figmaFrame"))).content);
```

Metadata gives you the hierarchy and frame dimensions. Request the reference PNG at its natural size: set `maxDimension` to at least the longer frame edge if it exceeds 1024 px, then confirm the returned image dimensions. Download the PNG from the returned short-lived URL; keep that URL out of reports and source files.

```js
const r = await tools.mcp__figma__get_screenshot(load("figmaFrame"));
text(r.content.filter(block => block.type === "text"));
```

Design context provides layout, values, assets and reference code, typically React with Tailwind. Treat it as a specification, not a patch. Translate it to the repo's layout and styling conventions; don't paste Tailwind into a repo that doesn't use it. If the context is sparse, use the hierarchy to ask for the relevant child nodes instead.

```js
const r = await tools.mcp__figma__get_design_context(load("figmaFrame"));
for (const block of r.content) {
  if (block.type === "text") text(block.text);
  else if (block.type === "image") image(block);
}
```

## Map tokens and components

When available, read variables and Code Connect mappings:

```js
const frame = load("figmaFrame");
text((await tools.mcp__figma__get_variable_defs(frame)).content);
text((await tools.mcp__figma__get_code_connect_map(frame)).content);
```

Match Figma variables to existing semantic tokens for color, spacing, typography, and other styling. Reuse mapped components at their intended nodes. Report values with no matching token instead of silently hard-coding them.

The allowlist works without `create_session` for ordinary frame reads. If a server requires a session, report the error rather than enabling a hidden tool; clients that already have a session must pass its exact `sessionId` on subsequent file calls. If throttled, wait for the stated retry time instead of repeating requests. For sign-in, seat, or file permission errors, ask for the needed access or a frame export and identify which reads you could not verify.

## Verify at the frame size

Serve the implemented view locally and use [Browser verification](verification.md) to emulate the frame's CSS width and height at DPR 1. Match the design's state, data and color scheme as closely as possible, wait for fonts and assets to load, and save the visible viewport as `build.png`. For a frame representing an embedded component, capture the same bounds in the implemented view. Don't scale either image to force the dimensions to match.

```sh
nix run nixpkgs#odiff -- figma.png build.png diff.png --fail-on-layout
```

Record the differing-pixel ratio at the threshold used (odiff defaults to `0.1`) and inspect `diff.png`. A dimension mismatch is not a pixel comparison. If odiff is unavailable, use ImageMagick `magick compare -metric AE figma.png build.png diff.png` (or `compare -metric AE` on ImageMagick 6) and divide the count by width × height. Report expected differences such as fixture/live data or font rendering separately from layout and style regressions.
