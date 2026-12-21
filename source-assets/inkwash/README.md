# Idle Dyson Swarm · Ink wash artwork

These are editable story and illustration references for review. The game does not load them. Keep new art separate from the earlier IDS2 paintings.

## Start here

- Open [Character references](character-references/IDS-Character-References.html) from a local checkout to compare the inventor and the bots. The viewer reads the original PNGs, including the Chapter 1 paintings.
- Read the [continuity guide](character-references/Continuity.md) before illustrating a new scene. The [character prompts](character-references/Prompts.md) and [scene prompts](chapter-one/Prompts.md) record the reference order.
- [Storyboard](Storyboard.md) covers all six chapters. Purple italic passages are proposals. Preserve the original narrative and the alternating words in 3.2. The [interactive storyboard](storyboard.template.html) works without building and uses still descriptions.
- [Chapter 1](chapter-one/README.md) has seven [unlettered paintings](chapter-one/art/), the [story text and brush positions](chapter-one/src/chapter.json) and the editable reader. The source keeps the wording independent of the artwork.

## Build an illustrated copy

Use Node, desktop Chrome and a local Playwright installation. The scripts accept an absolute path to the Playwright module in `PW` if it is installed outside the checkout. They use disposable browser sessions. No game installation or player save is needed.

From this directory run the following commands in order.

```sh
node chapter-one/src/pack.cjs
node chapter-one/src/build.cjs
node chapter-one/src/storyboard.cjs
```

Open `chapter-one/IDS-Chapter-1.html` or `IDS-Story-and-Ink-Plan.html`. Both work offline. The board embeds the chapter reader. To update the story plan, keep the Markdown and interactive template in sync. Rebuild the board after changing the reader.

PNG originals are stored once. Generated maps, single-file previews, captioned exports, videos and archives stay out of Git.
