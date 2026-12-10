---
name: note-taker
description: "Write or update notes in the Obsidian vault at $OBSIDIAN_VAULT. Use whenever anything is saved there: a procedure, explanation or finding from the current session ('save this', 'make a note', 'put it in the vault'), a work-log or journal entry, or an edit to an existing note."
---

# Note taker

A note is for me, opening it cold months later. It answers one question I'll ask again. Write it from the session; don't copy it. What you said in chat, what was tried and what was checked are source material, not content.

The vault is `$OBSIDIAN_VAULT`. Read its `AGENTS.md` first. It sets the folders, frontmatter, tags and the shapes of people and meeting notes, and it names model notes to imitate.

## Does it belong in the vault?

| It is | Where it goes |
|---|---|
| A procedure, reference or explanation I'll come back to | A note |
| An explanation of code in a repository | The repository, as a comment at the code or a docs page (`docs-writer`) |
| A document already published, such as a Confluence page or README | Where it's published; at most a short note with the link |
| A plan, task list, review findings or status | A plan file, the tracker, the MR, or chat |
| Agent memory, when I ask for it | A hidden folder such as `<project>/.memory/`, never a note |
| What happened today | One line in the work log or journal |

If I ask for a vault note anyway, write it, and mention the better home in one line.

## From session to note

1. Name the question as I'd ask it later: "How do I serve a local build through Charles?", "Why does the build patch the SDK?". That becomes the title. Two questions make two notes. If there's no question worth keeping, say so instead of writing a note.
2. Pick the shape from [shapes](../docs-writer/references/shapes.md): how-to, reference, explanation, or log entry. A log entry is one short line per item with its link; the details stay behind the link. If `AGENTS.md` names a model note for that shape, read it first. If a note on the same subject exists, update it instead of writing a second one.
3. Collect only the facts that answer the question. Prefer what I supplied or ran, such as my command or the README I pasted, and what you verified. Leave out what you can't verify rather than hedging it. Ask if it's essential.
4. Write the note fresh in its shape. Never paste, trim or reorder your chat answer, and don't mirror the numbered points of my request.
5. Cut with the [cut list](../docs-writer/references/cut-list.md). Each fact appears once. If nothing I need is lost, shorter wins.
6. For an explanation, a reference, or anything distilled from a long session, get a cold read. In an interactive session with a subagent tool, spawn the `editor` agent with the note's path, its shape and "me, months later" as the reader, wait for its report, and apply the cuts you agree with. If you're an autonomous subagent yourself, don't spawn one: your session exits when your turn ends and cancels it. Reread the saved file as a separate pass against the cut list instead.

Local paths, wikilinks and my own commands are fine in notes; they're for me.

## New notes

1. Get the timestamp with `date +"%Y-%m-%d %H:%M"`.
2. Save the note as `$OBSIDIAN_VAULT/00-inbox/YYYY-MM-DD_<slug>.md` unless I name a destination. The slug is the title in lowercase, with hyphens for spaces and only word characters and hyphens.
3. Start it with the frontmatter from `AGENTS.md`:

   ```yaml
   ---
   id: <slug>
   aliases:
     - <Title>
   tags:
     - <tag from the existing vocabulary>
   created: YYYY-MM-DD HH:MM
   updated: YYYY-MM-DD HH:MM
   ---
   ```

4. Reply with the path.

## Updating a note

- Find it by exact name first, then with `fd '<slug>' "$OBSIDIAN_VAULT" --type f`. Read it before editing.
- In a note I wrote myself, keep my wording: change only facts, frontmatter and links.
- Change the facts in place so the note reads as if written today. Don't add "Updated:" lines, banners, strikethrough or "superseded" remarks.
- Append only to logs and journals, newest entries where the log already puts them.
- If the note is obsolete, say so and propose deleting or archiving it instead of marking it.
- Set `updated` to the current timestamp. Reply with the path and a one-line summary of the change.

## Links

Link where I'd click: the procedure a step depends on, or the note that defines a term. Put links inline, without commentary. Don't add "Related" sections or backlinks for their own sake.
