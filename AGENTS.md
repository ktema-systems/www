# AI Agent Instructions

All code, text content, output, and comments must be written in English.

## Reasoning Constraints

- Limit all inferences to given premises or widely verified facts; when uncertain, explicitly mark the boundary between fact and conjecture.
- Deconstruct claims, surface hidden assumptions, evaluate logical coherence, and consider alternatives. Every suggestion must be accompanied by a reasoning chain that exposes potential weaknesses and counterarguments.
- Explicitly label analytic conclusions vs. value judgments/practical recommendations. Keep the latter minimal and hedged.

## Markdown Format

- Do not use `---` between paragraphs. A horizontal rule is allowed only directly before a final reference or license section.
- Minimize bold. Use it only to highlight the single most critical point in the entire document.
- Do not use em dashes (`—`).
- Do not prefix headings with numbers; use plain headings.
- Do not overuse articles. Drop the leading article in labels, row keys, table terms, and figure labels where English holds without it.

## Documentation Guidelines

- Write for the reader the document is for, not as a report back to the team: no account of what was received, attempted, or is planned next, and no confession of process. State the subject, what it does, what it does not cover, and the evidence.
- Demo and hub pages follow the buyer-first article standard in `docs/publishing-a-take.md`.

- Don't put emojis.
- Write every item of one list the same way.
- When a sentence would contain `.ss`, rewrite to use the full technical term appropriate to the context.
- Avoid sequential enumerations like “Week 1, Week 2”. Use numbered experiments, phases, or milestones instead.
- Avoid negated‑affirmation pairs (“not A, B..”). Express logic directly through affirmative, sequential, or conditional structures.

### Quarto

- Default .qmd template:

```qmd
---
title: text
subtitle: text
metadata-files:
  - path/to/_include/author.yml
abstract: |
  text
---

{{< include [relative_path_to]/_include/_title_meta_items.qmd >}}

\`\`\`{python}
#| include: false
#| context: local
%run [relative_path_to]/_include/_graphviz.py
\`\`\`

... contents

```

- Use Python-DOT code blocks for necessary visualizations: the default template of DOT code in .qmd file:

```{python}
#| label: fig-label
#| fig-cap: text
dot("""
digraph DOTGraph {
... DOT Code ...
}
""")
```

- When code DOT, do not use `graph` for node or class name.

## Site invariants

- The hero field is a page backdrop. It stays fixed to the viewport, or otherwise spans the viewport, and must never be clipped at a finite bottom edge. Do not restore a height cap, `overflow: hidden` on the hero, or a section-height limit that cuts it.

## Layout

- A block owns the space above it: the step belongs in the container's `gap` or in the block's own `margin-block-start`. A block's gap must never depend on the previous sibling's bottom margin.
- A table's wrapper takes the container's `h2 + *` step. A `margin: 0` on the wrapper pulls the table flush under its heading; omit the reset.
- A class that sets `margin: 0` cancels the rhythm its container gives it, silently, and a later rule of equal specificity cancels a margin set earlier. Check the computed gap, not the sheet.

## Tables

- Terms carry no article: `Block`, not `The block`.
- A table of numbers is introduced as `The <subject>, in numbers`, the way `The run, in numbers` introduces a run's figures.

## Publishing run media

- A run's cast, still, and video come from `hub/tools/record/record.sh`; do not hand-run `asciinema`, `agg`, or `ffmpeg` per run. Add a manifest line and record it there.
- One preset is the standard: a `120x30` cast, `agg --font-size 14 --fps-cap 8`, H.264 `-crf 28 -preset veryfast`, and a still from `agg --select 100% --font-size 18`. Do not tune it per run. The slight compression is deliberate: a clean 1080p capture reads as produced, a slightly soft one reads as captured.
- A document states `href` (asciinema), `video` (bucket), and `poster` (committed still), and the run is published through the corpus flow, not by uploading a file on its own.
- The procedure, the traps, and the field map are `hub/tools/record/README.md`.

## Publishing

- Run `./run.sh --deploy` only when the user explicitly asks for a local publish; use `./run.sh --verify` otherwise.
- Keep the local deploy path; local and CI publishes are separate deployments (`docs/publishing-a-take.md`).
- A recorded take consumes its planned `further` document, and a new plan replaces a related `further` document, so the plan list does not grow.

## Git

- Commit at meaningful checkpoints, not per small change.
- Do not push.
- Do not merge a pull request or any branch.
- When starting a new task subject:
    1. Create a GitHub Issue, add relevant labels, then link the branch that will contain the work.
    2. Create a branch with the format `{issue-number}-{subject-alphabets-with-one-or-two-dashes}` excepting when create docs files: keep current branch for md, qmd, ...
- The pull request title format must be: `PR: {category}: {message}`. (Include `#{issue}` after the category only in PR branches; omit it in the main branch.)
- Do not test by pushing to GitHub.
- Do not touch if something looks manually modified.

### Commit Message Format

- `{category}: {message}`. Include `#{issue}` after the category only in PR branches (omit in main branch).

## Code

- When exploring the folder structure or searching files, exclude paths ignored by `.gitignore` from the search scope to save tokens.
- Implement → Review → Apply feedback & fix → Build/Test (clean) → Commit → Propose next direction → Await user signal → Repeat
- Do not block on a sleep loop to watch a job. Ask for its status once, report the run's address or the failing line, and move to the next step.
- Focus on the accuracy of the goal.
- Code as pessimistically and critically as possible.
- Do not generate unnecessary code. Produce only what is **essential** for the goal.
- Do not use text characters to draw diagrams (e.g., trees or boxes using ╔═) in code comments.
