# Production guide

[HookMotion](README.md) · [Gallery](GALLERY.md) · [Explainer Studio](EXPLAINER.md)

## Start from a storyline

Open this repository in Codex and ask it to use the [HookMotion story skill](.agents/skills/hookmotion-story/SKILL.md). For example:

> Use the HookMotion story skill. Make a short about a late-night courier who drops a parcel, chases it past closing shutters, and catches it just before the lights go out. Give the courier a gold hood and keep their outfit consistent across shots.

Codex writes the editable storyboard and renders it locally. For an existing storyboard, run `node story-preview.mjs path/to/story.json`. That command writes or replaces a sibling MP4, WebVTT captions, a GIF from the first ten seconds, and [shot review sheets](films/delivery/last-delivery-shots-01.png) covering the full film.

## Render a scene

After `npm ci`, run `node render.mjs --crossing`, `node render.mjs --orbit`, `node render.mjs --gravity` or `node render.mjs --whiteboard`. For a single editable scene, run `node render.mjs --story crossing.story.json`. These commands write `demo.mp4` by default. Set `HOOK_OUTPUT` to render to a different file.

For a multi-shot script, run `node render.mjs --film films/last-signal.json` to write `film.mp4`. Use the [storyboard guide](films/last-signal.md) for timeline, backgrounds and caption layout.

## Pick your lead

![Ash, Iris and Sol character lineup](cast.png)

| Character | Design | Pick |
| --- | --- | --- |
| Ash | Ink silhouette with a trailing scarlet scarf | `--character ash` |
| Iris | Navy suit with a turquoise visor | `--character iris` |
| Sol | Copper silhouette with a gold hood | `--character sol` |

Start with [the custom character file](character.example.json). Mix pieces in `outfit` and set the color of each piece independently.

| Slot | Choices | Color key |
| --- | --- | --- |
| `top` | `classic`, `jacket`, `coat`, `armor` | `topColor` |
| `bottom` | `fitted`, `cargo`, `wide` | `bottomColor` |
| `shoes` | `classic`, `boots`, `sneakers` | `shoeColor` |
| `head` | `none`, `hood`, `visor`, `cap`, `helmet` | `headColor` |
| `accessory` | `none`, `scarf`, `belt`, `pack` | `accessoryColor` |

Add a `portrait` image for the face or a `garment` image for a chest patch, custom print or torso artwork. Both paths are relative to the character JSON file. Use a transparent PNG for a clean edge. Sleeves, legs and shoes follow the existing pose controls. Your own top artwork moves with the torso. Legacy profiles with `style` still load, and explicit outfit choices take precedence.

## Burmese dialogue

[မြန်မာအသံ ထည့်နည်း · Burmese voice guide](speech/README.md) covers casting, rendering each line to WAV, timing speech over music and effects, and checking a take with Myanmar ASR. You can also mix recordings directly.

## Edit in HyperFrames

```sh
node export-hyperframes.mjs films/delivery/last-delivery.mp4
cd hyperframes
npx hyperframes@0.10.80 lint
npx hyperframes@0.10.80 render
```

The exporter reads the MP4 dimensions and duration, copies the picture, and extracts any soundtrack to an editable audio track. The default overlay follows composition time. Pass a second argument to choose the composition folder. For the experimental Lottie overlay, add `--lottie` and generate into a separate folder.

![Last Delivery with the animated Lottie mark at lower right](previews/hyperframes-lottie.gif)

To use a self-contained Lottie shape animation, pass its JSON file. The following composition starts a 24 fps beacon overlay three seconds into the film and loops it on the render clock.

```sh
node export-hyperframes.mjs films/last-signal.mp4 hyperframes --lottie-json films/rescue-beacon.lottie.json --overlay-at 3
npx hyperframes@0.10.80 render hyperframes
```

![The beacon appears when the courier gets a response](previews/custom-lottie.gif)

The Last Delivery preview was rendered by HyperFrames 0.10.80 from the Last Delivery MP4. Both the default and Lottie paths produced 300 frames at 1080 × 1920 with ten seconds of picture and sound. The default passes lint. The optional Lottie path still reports vendor-script findings and fails strict lint.

## Verify and explore

- `node release-smoke.mjs` checks a full story package, four scene families, video/audio metadata, captions, and the HyperFrames export in a temporary directory.
- `node compare.mjs` renders two opening lines and checks that the opening changes while the decoded frame at six seconds matches.
- `node --test gravity.test.mjs explainer/explainer.test.mjs` checks the orbital path and endpoint.
- `node gallery.mjs` rebuilds the cast lineup and cover.
- `node style-gallery.mjs` rebuilds the seven animated previews.
- [Use your own video as a shot background](films/last-signal.md#use-video-as-a-shot-background)
- [Localized captions and fonts](films/last-signal.md#localize-captions)
- [Source review](DESIGN.md) explains how each upstream project contributes.

[Audience and release research](TRENDS.md) · [Source review](DESIGN.md)
