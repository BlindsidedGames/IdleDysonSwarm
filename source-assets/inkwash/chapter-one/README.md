# Idle Dyson Swarm · Chapter I

Follow the [build instructions](../README.md) and open **IDS-Chapter-1.html** in a browser. It is a self-contained review copy with seven new illustrations. The original three English passages match the IDS text at commit `09db2205`. “Huh it works...” gets a line of its own. There is no change to the game or to player saves.

## Read and revise

- Tap the picture, swipe left or right, or use the arrow keys. The scene holds until you move on. **R** replays the current wash. **Home** and **End** go to the first and last still.
- The four squares open the chapter overview. **Skip** and **Done** return to that overview, or to the storyboard if you opened the reader there.
- **Aa** edits the current line and changes text size, typeface and wash speed. **Replay** closes the panel and shows the result. Reduced motion turns off the wash by default.
- **Save reader** downloads a separate HTML copy with the revised text and display choices. **Save text** exports the seven lines in reading order. You can restore the original wording for each scene. Changes stay in the open tab until exported.
- To link directly to a page, append `#still-2` or another number from 1 to 7 to the file URL. To read just one passage, use `#entry-1.1`, `#entry-1.2` or `#entry-1.3`.

## Illustrations and copy

| Passage | Pages | Action |
|---|---|---|
| 1.1 | 1 to 3 | The idea, the first hovering bot and the first panel |
| 1.2 | 4 and 5 | Ten bots and the assembly line |
| 1.3 | 6 and 7 | The solar array in orbit and the first payment |

The unlettered PNGs in `art` are the full-resolution 1254 × 1254 originals. **Prompts.md** records the exact illustration prompts and references. The design of the inventor and bot came from page 2. Page 7 brings the shot of Earth from page 6 back onto the workshop monitor.

The text remains separate from the artwork. The shader and Canvas fallback reveal the ink across the paper without moving the figures. A separate ink mask reveals real text. The browser stops rendering after the pigment dries.

## Rebuilding the review copy

- Edit `src/chapter.json` for the seven passages, descriptions, highlights and brush touches. Use `node src/build.cjs` to regenerate the reader from this folder. The packed paintings are generated locally.
- Run `node src/pack.cjs` on first use and before rebuilding if the original paintings, pigment calculation or brush touches change. Each touch is [x, y, start time] in normalised coordinates. The glow is [x, y].
- Run `node src/film.cjs` after building to render the captioned PNGs and portrait film. It writes to `stills` and `IDS-Chapter-1.mp4`. The film is silent, with the reading time chosen for each passage. Its controls are hidden.
- The packer and film renderer use Chrome and the Playwright Node library. They accept a local Playwright module path in `PW`. The film renderer also needs FFmpeg with libx264.
- Run `node src/storyboard.cjs` to embed the rebuilt reader in the illustrated storyboard. The HTML template and its Markdown counterpart stay untouched.

## Review scope

This is an English story concept. The existing Story screen remains the reference for wording and passage order. The full-page paper, large centred serif type and ink controls are proposed for this preview. Lexend is available in **Aa** for comparison. These choices do not change the shared interface rules or the game's unlock timing.

The reader was reviewed in isolated desktop Chrome, including touch emulation, portrait and landscape layouts, larger type, a French passage, keyboard navigation, reduced motion and the Canvas fallback. Native app behaviour and performance on physical phones remain unverified.
