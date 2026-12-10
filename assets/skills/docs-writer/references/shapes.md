# Shapes

Pick one shape per page. The skeletons show order, not required headings: drop any section that has nothing to say.

## How-to

A task the reader carries out: a runbook, a setup guide, a procedure.

```markdown
# <The task, as the reader would phrase it>

<One sentence: what it achieves, and when to use it instead of the alternative.>

| <Case> | <Value that differs per case> |
|---|---|

## <First group of steps>

1. <Action>, with the exact command or **Menu → Item**.

## Notes

- <Symptom>: <fix>.
```

- The title is the task, not the topic: "Serve a local build in place of the CDN version", not "Local development".
- Number the steps in the order they're done. Give copy-paste commands and the working directory when it matters. A caveat belongs in the step it affects.
- Use commands the user ran or you ran. Don't invent flags, menu paths or values.
- Mention prerequisites only when they change what the reader does. Options and arguments go in a table with one row per option.
- Two real alternatives get "Option 1" and "Option 2" sections. Don't list theoretical ones.
- Gotchas go last, one line each: the symptom, then the fix.

## Reference

Values the reader looks up: options, ports, environments, endpoints, field mappings.

- A table or a definition list, with at most a one-line introduction.
- One row per item, even when items look alike. The row count shows the scale.
- No prose that restates the rows.

## Explanation

How or why something works: a mechanism, a design, a decision that isn't obvious from the code.

```markdown
# <What it is, or the question it answers: "Why the build patches the SDK">

<One paragraph: what it does and why it exists.>

<How it works, in a few sentences. Quote only the code that carries the mechanism.>

## When <the thing it depends on> changes

<What breaks, and how that shows.>
```

- It fits on one screen. Explain the mechanism, not each line, and assume the reader knows the tools they use daily.
- Answer the alternative a reader would ask about ("why not tree-shaking?") in a sentence or two.
- Say where the code lives. An explanation of repository code belongs in the repository, as a comment at the code or a docs page.
- Keep a number when it is the reason (a bundle size, a latency). Drop the measurements that proved it.

## Log entry

What happened, for a work log, journal or changelog: one line per item, with the link where the details live.

- A line says what happened in a few words and links the ticket, MR or message. It doesn't summarize what's behind the link, quote messages or explain.
- Context the user gave you to write the entry (a pasted announcement, a thread) stays behind the link.
- Before: "- Pilot finished: set up the monorepo, rewrote the first widget, added fixture replay for local testing; assets deployed to staging and prod, but the loader still pointed at the old assets."
- After: "- Pilot finished ([announcement](https://chat.example.com/p456))."

## README

The entry point, not the manual. Say what the project is in one or two sentences, give the shortest supported path to a first useful result, then link to setup variants, reference and contribution details where they live.

## CONTRIBUTING

What someone needs for a first contribution: setup, the checks to run before submitting, and how to submit. Link to existing policy instead of restating it.

## Proposal

A decision other people make: a design proposal, a migration plan, an RFC pitched to a team.

```markdown
# <Proposal>

TL;DR: <the problem, with the numbers that matter>. <The proposal in one sentence>. <What it gains and what it costs.>

## Problem
## Proposal
## Pros
## Cons
## Alternatives considered
| Alternative | Why not |
|---|---|
## Next step
<One concrete, small step.>
```

- Propose something concrete and let people disagree. Don't add an "open questions" section; open questions rarely get answers, while a concrete proposal gets reactions.
- State the problem and the proposal without implementation detail. Detail goes in linked pages (inventory, architecture, estimates), each with one job.
- Check facts against the author's knowledge of the organization: which environments exist, which team owns what, which systems are still in use. A dependency on the author's own team is not a risk.
- List only real risks, each with what reduces it.
- Estimates cover implementation. Name what they exclude, such as testing or coordination, instead of padding the numbers.
- Write it as a document: no first person, no local paths or local links, no commands or methods used to gather the data, and no abandoned plans or out-of-scope systems.
