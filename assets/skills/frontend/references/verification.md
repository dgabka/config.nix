# Browser verification with chrome-devtools MCP

- [Start a real build](#start-a-real-build)
- [Open and drive the flow](#open-and-drive-the-flow)
- [Collect the evidence](#collect-the-evidence)
- [Playwright and cleanup](#playwright-and-cleanup)

## Start a real build

Use the repo's dev/preview command first. For a static build with an `index.html`, serve it over HTTP (not `file://`):

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

This does not supply SPA history fallback, proxy APIs, or production headers. Use the repo's matching preview for those. To test `/widgets/v2/`, serve the parent directory from which that path actually resolves. Keep servers in named terminals or record their PIDs so you can stop just those servers.

## Open and drive the flow

The examples below are separate **codemode** calls. `await describeNamespace("mcp__chrome_devtools")` lists the tools; `await describeTool("mcp__chrome_devtools__new_page")` gives the installed schema. Pass `pageId` to page tools so another selected tab can't change the target.

```js
text(await tools.mcp__chrome_devtools__new_page({url: "http://127.0.0.1:4173/"}));
text(await tools.mcp__chrome_devtools__list_pages({}));
```

Use the ID shown for your new page in place of `2`. Substitute a visible name from the target flow for `Settings` (or omit the wait if already ready). Read UIDs from the latest snapshot; take a new one after navigation or a state change.

```js
store("pageId", 2);
const pageId = load("pageId");
text(await tools.mcp__chrome_devtools__select_page({pageId, bringToFront: true}));
text(await tools.mcp__chrome_devtools__wait_for({pageId, text: ["Settings"], visible: true, timeout: 5000}));
text(await tools.mcp__chrome_devtools__take_snapshot({pageId}));
```

Use the matching element UID, not its CSS selector. Click to activate, fill controlled inputs, hover only for pointer-specific behavior:

```js
const pageId = load("pageId");
text(await tools.mcp__chrome_devtools__click({pageId, uid: "1_4", includeSnapshot: true}));
// In separate calls, with fresh UIDs from the resulting snapshot:
// await tools.mcp__chrome_devtools__fill({pageId, uid: "2_3", value: "Example"});
// await tools.mcp__chrome_devtools__hover({pageId, uid: "2_5"});
```

## Collect the evidence

Check console and network after reproducing the flow. Look for HTTP errors, transport/blocking failures, unexpected third-party requests, and responses with the wrong type or body even if the status is 200. Follow a listed `msgid` or `reqid` for details; request details can include cookies, so don't attach raw output without reviewing it. Use `includePreservedMessages` / `includePreservedRequests` if the action navigated.

```js
const pageId = load("pageId");
text(await tools.mcp__chrome_devtools__list_console_messages({pageId, types: ["error", "warn", "issue"]}));
text(await tools.mcp__chrome_devtools__list_network_requests({pageId}));
// Substitute IDs from the lists:
// text(await tools.mcp__chrome_devtools__get_console_message({pageId, msgid: 1}));
// text(await tools.mcp__chrome_devtools__get_network_request({pageId, reqid: 7}));
```

Capture after each resize and after the component settles. Resize or apply viewport emulation, not both at once: Chrome may clamp the real window, so use `emulate` for exact CSS viewport widths. An iframe width can differ from either. Inspect its actual box, then change the host/container width and confirm it follows the expected resize contract. For a baseline, reproduce the same steps on the old build with identical input, viewport, and state.

```js
const pageId = load("pageId");
for (const width of [390, 1024]) {
  text(await tools.mcp__chrome_devtools__emulate({pageId, viewport: `${width}x820x1`}));
  text(await tools.mcp__chrome_devtools__evaluate_script({pageId, waitForStableDom: false,
    function: "() => ({ viewport: [innerWidth, innerHeight], frames: [...document.querySelectorAll('iframe')].map(f => [f.clientWidth, f.clientHeight]) })"}));
  text(await tools.mcp__chrome_devtools__take_screenshot({pageId, filePath: `/tmp/frontend-${width}.png`}));
}
```

If resize triggers async UI, run one width per call and wait for the intended state before capturing. Omit `filePath` to attach the image, and render image blocks with `image(block)`. Use a new filename per state/build. To navigate to a baseline served on a second port, or resize a real window instead of emulating:

```js
const pageId = load("pageId");
text(await tools.mcp__chrome_devtools__navigate_page({pageId, type: "url", url: "http://127.0.0.1:4174/"}));
// For real window bounds, clear any viewport override first:
// await tools.mcp__chrome_devtools__emulate({pageId});
// text(await tools.mcp__chrome_devtools__resize_page({pageId, width: 1024, height: 820}));
```

Walk with `Tab` and `Shift+Tab`; use `Enter` or `Space` to activate and `Escape` where the widget supports it. Include a focusable control before and after the iframe to prove the user can leave it. Read the focused element in the a11y snapshot, and **look at** the focus indicator in the rendering; `:focus-visible` alone does not prove a visible indicator. The host's `document.activeElement` is just the iframe while focus is inside it; use the snapshot rather than trying to read a cross-origin document from host JavaScript.

```js
const pageId = load("pageId");
text(await tools.mcp__chrome_devtools__press_key({pageId, key: "Tab", includeSnapshot: true}));
text(await tools.mcp__chrome_devtools__take_snapshot({pageId}));
text(await tools.mcp__chrome_devtools__lighthouse_audit({pageId, mode: "snapshot", device: "desktop"}));
```

Run the audit in the relevant state: `navigation` reloads the URL; `snapshot` keeps the open or selected UI. A host audit can miss defects inside its iframe, so audit the child URL directly as a separate check. Read failing audit names and nodes, not just the score. The audit does not replace keyboard checks.

For an embed, use the project's host harness if it exists. Match the deployed origin split and attributes when checking host resize, allowed and rejected origins, event payloads, referrer/query defaults, CSP and sandbox behavior. Look for blocked scripts/frames in console and network. A same-origin local harness is useful for layout and message shape, not proof of cross-origin behavior or production policy.

## Playwright and cleanup

Use the repo's runner, config and browser matrix. In a repo with Playwright installed locally, examples with pnpm are:

```sh
pnpm exec playwright test --list --grep '@smoke'
pnpm exec playwright test --project=chromium --grep '@smoke'
pnpm exec playwright test path/to/flow.spec.ts
```

Use `--project` and `--grep` only for configured projects and tags. Record the selected tests and browser, not just the exit code. Include the changed flow if the smoke set omits it.

```js
text(await tools.mcp__chrome_devtools__close_page({pageId: load("pageId")}));
text(await tools.mcp__chrome_devtools__list_pages({}));
```

Close only your tabs and stop only your servers (Ctrl-C in the terminal or `kill` the recorded PID). Report URL/build, sizes, states, console/network findings, keyboard and accessibility results, test evidence, and gaps.
