# Cut list

Delete these on sight. Each entry comes from a real correction: "Before" is what got written, "After" is what the reader needed.

## Session residue

**The conversation's shape.** Sections that follow the order of the discussion or the numbered points of the request, a follow-up question turned into a section, "Initial findings".

- Before: `## 0. The ticket`, `## 1. Packages`, `## 2. Node.js`, `## 3. Dependencies`, mirroring the four points the user asked about.
- After: sections named for what the reader looks up, or a single table.

**Method and provenance.** How you found it, what you scanned, which tools you ran, when it was checked.

- Before: "Based on local checkouts, I scanned all 381 repositories and classified every frontend repository with a `package.json` (89)."
- After: "89 frontend repositories."
- Before: "'Latest' means the version recorded during this investigation, not a freshly checked release."
- After: (deleted)

**Check results and measurements.** Test runs, counts and timings that proved something during the session.

- Before: "Compression check (2026-10-15): 2,153 messages decompressed without errors; 2,119 of 2,145 values identical to the reference client's."
- After: (deleted; the page already says compression works)

**Session identifiers.** MR, commit and ticket numbers, and the dates of the session. Keep them only in a log, or when the identifier is how the reader finds the thing.

- Before: "`sdkPlugin()` in `src/vite.ts` (MR !13) bundles the modular core."
- After: "`sdkPlugin()` in `src/vite.ts` bundles the modular core."
- Before: "[The SDK plugin](https://git.example.com/app/-/merge_requests/13/diffs) bundles the modular core."
- After: link the code where it lives now, by path or a link to the file on the default branch, not the MR that introduced it.

**Pasted context.** Messages, READMEs or logs the user gave you to explain the situation. They are context for you, not content for the page.

- Before: a work-log entry quoting the whole announcement posted to the team channel.
- After: "Posted the proposal to the team channel ([message](https://chat.example.com/p123))."

## Status and time

**Banners, supersession, change history.** The page reads as if written today.

- Before: "**Historical findings checked October 9–12.** The later pilot supersedes the options below; don't treat these next steps as current."
- Before: "~~No other repository references these packages.~~ Superseded: see below."
- After: the facts updated in place, or the page deleted or archived.

**Hedges and unverified claims.** Verify it or leave it out, and ask if it's essential. When sources disagree, use the one the user confirmed or ask; don't print both with "or, if that's where it's listening".

- Before: "> HMR forwarding has not been verified; it may need additional configuration."
- After, once verified: "Hot reload works through the proxy: each dev server points HMR at `ws://localhost:<port>`."

**Pending work.** "Open questions", "Next steps", "TODO" and "Follow-ups" sections in a note or reference page. Work status goes in chat, the tracker or a log. A proposal's single next step is the exception.

## Padding

**Restating.** Sections that repeat a table or an earlier paragraph in other words: "Observations", "Summary", "Key points". A proposal's TL;DR is the exception.

- Before: a table of repositories with their Node versions, followed by "Observations: three repositories are still on Node 10…"
- After: the table alone.

**Link sprays and annotated links.** "Related" lists added for navigation, and links carrying caveats.

- Before: "- [[repro-checklist]]: integration-focused test cases; recorded execution status remains ambiguous."
- After: a plain inline link where the reader needs it, or none.

**Out of scope.** Systems, repositories or options the page isn't about, abandoned plans, "adjacent" or "probably dead" lists.

**Generic advice and speculation.** "Test thoroughly before deploying", "consider adding a unit test", "worth asking the vendor at the next upgrade".

**Walkthroughs.** Line-by-line commentary on code, or explanations of tools the reader uses daily. Explain the mechanism once.

- Before: "`transform(code, id)`: the Vite plugin hook, called for every loaded file; `code` is its content and `id` its resolved path."
- After: (deleted; say what the transform does to the one file it touches)

## Chat formatting

**Bold-label bullets as the default structure.** A page built from `- **Label:** sentence` items reads like slides. Use sentences, a table or numbered steps. Bold UI labels and the one warning that matters.

**Compressed notation.** Chains of arrows, semicolons and parentheses in place of sentences.

- Before: "On upgrade: no `var sdk` → build fails (loud); `zlib` renamed → compression off (quiet, harmless)."
- After: "After an SDK upgrade, check that the core still declares `var sdk`, or the build fails, and still reads `zlib`, or compression silently turns off."

**Chat openers.** "Short answer:", "In short", "Here's how it works", rhetorical headings such as "The problem it solves".

## In documents other people read

Also cut first person, local paths (`~/…`) and local links, the commands or queries used to gather the data, and "how to reproduce this analysis" sections. Personal notes may keep local paths and the user's own commands.
