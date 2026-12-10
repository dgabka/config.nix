---
name: docs-writer
description: "Write, edit, or review documentation other people read: README.md, CONTRIBUTING.md, guides, reference pages, architecture notes and runbooks in docs/, Confluence pages, and proposals or design documents. Use when the deliverable is a document for a team or project, including one distilled from the current session."
---

# Docs writer

A document is read cold by someone who wasn't in the session. Write it from the session; don't copy it. Your chat answers, investigation steps and check results are source material, not content.

## 1. Reader and job

Follow the repository's instructions and docs conventions. Name the reader and the one job the page does for them: carry out a task, look something up, understand a design, or decide on a proposal. A page with two jobs becomes two pages, or one page that links to the other.

## 2. Shape

Pick the shape for that job from [references/shapes.md](references/shapes.md): how-to, reference, explanation, README, CONTRIBUTING, or proposal. Follow it unless the repository already has an established structure for that kind of page. Add sections only when they serve the job. For a targeted edit, keep the useful material around it.

## 3. Facts

Check the closest source of truth for commands, paths, defaults, requirements and behavior: the code, the configuration, the tool's help, or what the user ran. State the working directory when it matters. Use one realistic example where it makes a task easier. Describe deployment only when you can verify it.

Leave out what you can't verify rather than hedging it. If the reader needs a fact you can't resolve, ask in chat. When the user corrects a fact from domain knowledge, such as an environment that no longer exists or which team owns a system, fix it everywhere it appears.

Update outdated facts in place. Link to the maintained source for details that already have a home instead of copying them. Keep rationale when it explains a durable tradeoff or behavior readers would otherwise misread.

## 4. Cut

Read the draft as the reader opening it cold. Keep a paragraph only if removing it would make the page harder to use, operate, maintain or decide on. Each fact appears once, and a limitation sits next to the step it affects.

Then go through [references/cut-list.md](references/cut-list.md) and delete what it lists: session residue, status and history, padding, and chat formatting. Work status goes in chat, not on the page.

- Cut: "After reviewing the configuration, we confirmed the service listens locally by default."
- Keep: "The service listens on `127.0.0.1` by default."

## 5. Cold read

For a new page, a rewrite, or anything distilled from a long session, get a reader who doesn't share the session's context. In an interactive session with a subagent tool, spawn the `editor` agent with the file path, the page's shape and its reader, wait for its report, and apply the cuts you agree with. If you're an autonomous subagent yourself, don't spawn one: your session exits when your turn ends and cancels it. Reread the saved file as a separate pass and check each paragraph against the cut list instead.

Reply with the path and a one-line summary of what the page now covers.
