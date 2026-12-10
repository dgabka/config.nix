# Migration parity checklist

Run the old and new artifacts side by side. Use the same host contract, inputs, locale, viewport and data fixture. Drive each to the same state before comparing. Record intentional differences separately from regressions.

| Check | Evidence to collect |
| --- | --- |
| Public API | Inventory call sites for component props/defaults, URL query keys/aliases, events, exposed globals and init/teardown hooks. Exercise omitted and invalid inputs as well as valid ones. For embeds, compare message target/source, event order and payload fields, including resize and unload. |
| Asset and deploy paths | Serve both production builds from the intended base or versioned subpath, not only at `/`. Load and reload the entry URL; exercise lazy chunks, images, fonts, workers and other assets. Check network statuses and URLs for unexpected root-relative paths, missing assets and incorrect MIME types. |
| Visual and interaction diff | Pair screenshots at the same iframe/viewport dimensions and settled states (loading, populated, empty, error, and any open overlay). Compare wrapping, overflow, focus, and pointer/keyboard behavior. Include host resize and breakpoint transitions, not only static widths. |
| Analytics and telemetry | Record or stub the existing hooks locally: compare event names, payload fields, consent gates, and event counts. Repeated mount/unmount or a retry should not duplicate events. Don't send test events to production. |
| Browser support | Check the repo's support matrix against the emitted bundle and required APIs. Run the critical flow on supported browser engines or devices the change could affect; Chrome viewport emulation is not an engine or device test. |
| Bundle size | Compare raw and transfer-size estimates for the initial JS/CSS and the affected lazy chunks in comparable production builds. Check the network waterfall for newly eager requests; use the repo's size budget if it has one. |

For a changed or unverified contract, name the affected caller or browser and the specific difference. Don't use visual similarity as evidence of API parity.
