# HookMotion

Make vertical animated shorts with reusable characters, timed captions and frame-driven action. Render locally to 1080 × 1920 MP4.

![Three moments from The Crossing](cover.png)

**The Crossing** · A runner races the edge of a collapsing cliff.

[Watch the short](crossing.mp4) · [Animated preview](reel.gif) · [Read the scene brief](crossing.story.json)

## Explainer Studio

Browse 133 explainer styles, customize scenes and export with NVIDIA NVENC. Use charts, maps and timed dialogue to build your own story in both formats.

| Widescreen · 16:9 | Vertical · 9:16 |
| --- | --- |
| ![The last ticket in widescreen](previews/explainer/last-ticket-16x9.webp) | ![The last ticket in portrait](previews/explainer/last-ticket-9x16.webp) |
| [Watch with sound](previews/explainer/last-ticket-16x9.mp4) | [Watch with sound](previews/explainer/last-ticket-9x16.mp4) |

[Studio and storyboard guide](EXPLAINER.md) · [Editable story](explainer/example.json)

## Story previews

[Paper Lantern · 48-second Burmese short](films/paper-lantern/preview.mp4) · [Re-render from Codex, Claude Code, Antigravity or Gemini CLI](INTEGRATIONS.md)

[Copy a story prompt](PROMPTS.md#the-last-signal) · [Customize your lead](#pick-your-lead)

| **[The Last Signal](films/last-signal.md)** | **[Last Delivery](films/delivery/last-delivery.md)** |
| :--- | :--- |
| [![A courier searches for a signal and meets a lookout by dawn](films/last-signal.gif)](films/last-signal.md) | [![A courier chases a falling parcel over a rooftop](films/delivery/last-delivery.gif)](films/delivery/last-delivery.md) |
| Three connected shots, two characters and an animated signal prop. [Storyboard and render command](films/last-signal.md). | Three illustrated locations, one persistent outfit and a parcel that moves across cuts. [Storyboard and render command](films/delivery/last-delivery.md). |

Build a story from your own shots with `node render.mjs --film films/last-signal.json`. Use the [storyboard guide](films/last-signal.md) to turn an outline into shot timing, motion and captions.

### Start from a storyline

Open this repository in Codex and ask it to use the [HookMotion story skill](.agents/skills/hookmotion-story/SKILL.md). For example:

> Use the HookMotion story skill. Make a short about a late-night courier who drops a parcel, chases it past closing shutters, and catches it just before the lights go out. Give the courier a gold hood and keep their outfit consistent across shots.

Codex writes the editable storyboard and renders it locally. For an existing storyboard, run `node story-preview.mjs path/to/story.json`. That command writes or replaces a sibling MP4, WebVTT captions, a GIF from the first ten seconds, and [shot review sheets](films/delivery/last-delivery-shots-01.png) covering the full film.

## Style gallery

Click a moving preview to open its [copyable prompt](PROMPTS.md). The first four previews show the same cliff jump with different art direction. Orbital Rescue and Gravity Loop have their own action and timing. All seven clips below come from the local renderer.

| **Ember Western** | **Blueprint** |
| :--- | :--- |
| [![Scarf runner leaps across rust-colored cliffs](previews/ember.gif)](PROMPTS.md#ember-western) | [![Cliff jump drawn with cyan drafting lines](previews/blueprint.gif)](PROMPTS.md#blueprint) |
| Layered sandstone, a sunset disk and windblown dust. **Use for** chase scenes and western-style action. | Cyan contours, a drafting grid and a dashed target. **Use for** diagrams and engineering explainers. |
| `--crossing --style ember` · [Full sample](crossing.mp4) | `--crossing --style blueprint` |
| **Ink & Newsprint** | **Afterimage** |
| [![Monochrome cliff jump with printed dots](previews/newsprint.gif)](PROMPTS.md#ink-and-newsprint) | [![Cliff jump lit by magenta and teal](previews/afterimage.gif)](PROMPTS.md#afterimage) |
| Charcoal silhouettes, off-white paper and halftone dots. **Use for** editorial stories and flashbacks. | Violet ridges, a pink sun and horizontal scanlines. **Use for** retro sci-fi and suspense. |
| `--crossing --style newsprint` | `--crossing --style afterimage` |
| **Orbital Rescue** | **Gravity Loop** |
| [![A rotating pod sends a cable to a drifting character](previews/orbit.gif)](PROMPTS.md#orbital-rescue) | [![A character flips around a planet](previews/gravity.gif)](PROMPTS.md#gravity-loop) |
| An oxygen countdown, a rotating pod and a rescue cable. **Use for** timed jeopardy and reversals. | An orbit that returns to the opening pose. **Use for** loops and visual physics challenges. |
| `--orbit --character iris` · [Full sample](orbit.mp4) | `--gravity --character sol` · [Full sample](gravity.mp4) |

### Whiteboard explainer

[![A presenter demonstrates how moving a lever pivot changes the mechanical advantage](previews/whiteboard.gif)](PROMPTS.md#whiteboard-explainer)

A four-beat mechanics lesson with a movable pivot, distance markers and a load that rises as the presenter pushes down. Use `--whiteboard --character ash` to render it. [Watch the full lesson](whiteboard.mp4).

Run these flags after `node render.mjs`. Add `--character` followed by a cast name or a character JSON path to change the lead. In a story JSON with `"scene": "crossing"`, set `"style"` to `ember`, `blueprint`, `newsprint`, or `afterimage`.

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

## Render

Install Node.js 24 and make sure FFmpeg with libx264 and ffprobe are on PATH.

```sh
npm ci
node render.mjs --crossing --character iris
node render.mjs --story crossing.story.json
```

The commands write `demo.mp4`. Set `HOOK_OUTPUT` before rendering to choose another destination. The [story file](crossing.story.json) controls the scene, character and four caption beats. Character JSON paths are relative to the story file.

| Scene | Run | Preview |
| --- | --- | --- |
| The Crossing | `node render.mjs --crossing` | [Cliff jump](crossing.mp4) |
| Orbital Rescue | `node render.mjs --orbit` | [Timed rescue](orbit.mp4) |
| Gravity Challenge | `node render.mjs --gravity` | [Gravity flip](gravity.mp4) |
| Trampoline | `node render.mjs` | [Rebound](demo.mp4) |

Append four quoted lines to replace the scene captions. Use `{seconds}` in the opening line of Orbital Rescue to insert the countdown.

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

## Compare opening hooks

Both previews show the opening 2.5 seconds of **Last Delivery**.

| A · Question | B · Immediate stakes |
| --- | --- |
| ![Can she catch it?](previews/delivery-hook-a.gif) | ![The parcel is slipping](previews/delivery-hook-b.gif) |
| Opens a question the rooftop catch can answer. | Names the visible danger as the parcel starts moving. |

The chase begins at 2.5 seconds, and the delivery shot starts at 6.5 seconds. Both variants use the same movement and sound. All 225 raw frames after the opening shot matched in the render check.

```sh
node hook-variants.mjs films/delivery/last-delivery.json "CAN SHE CATCH IT?" "THE PARCEL IS SLIPPING"
```

This writes two sibling storyboards plus MP4, GIF and WebVTT previews for each. Only the opening caption changes. Positions, cut points, wardrobe, soundtrack and later captions keep the same storyboard values. Existing variant storyboards are protected from overwrite. Use a differently named copy of the original for another pair.

For viewer testing, keep the title, cover, placement and audience comparable, and change only the opening line. Compare **Stayed to watch** first, then compare retention around the parcel catch. Record sample sizes and traffic sources. Different upload slots can skew results. [YouTube Analytics definitions](https://support.google.com/youtube/answer/12220281)

### Reference snapshot

[December 2026 trend notes and replay check](TRENDS.md) cover serialized stories, recurring characters and repeatable motion.

The public December 2026 index showed roughly 15.3M views for Alan Becker's December 12 matchup and 27.8K for Chikn Nuggit's December 11 sponsored cookie episode. They support exploring two different openings: an immediately legible conflict or a recurring character in an everyday situation. The counts cover different channels and formats and cannot measure either video's hook. Use those premises to design variants, then measure your own retention. [Animation vs. Sonic](https://www.youtube.com/watch?v=Kyhr9mNSQUk) · [Chikn Nuggit cookie episode](https://www.youtube.com/watch?v=BWsLLunhqCA)

## Verify and explore

- `node release-smoke.mjs` checks a full story package, four scene families, video/audio metadata, captions, and the HyperFrames export in a temporary directory.
- `node compare.mjs` renders two opening lines and checks that the opening changes while the decoded frame at six seconds matches.
- `node --test gravity.test.mjs` checks the orbital path and endpoint.
- `node gallery.mjs` rebuilds the cast lineup and cover.
- `node style-gallery.mjs` rebuilds the seven animated previews.
- [Use your own video as a shot background](films/last-signal.md#use-video-as-a-shot-background)
- [Localized captions and fonts](films/last-signal.md#localize-captions)
- [Source review](DESIGN.md) explains how each upstream project contributes.

### What informed this scene

On 28 December 2026 the indexed [Animation vs. Sonic](https://www.youtube.com/watch?v=Kyhr9mNSQUk) upload from December 12 showed 15,253,712 views. Its title pairs two recognizable subjects. [The Dark Age](https://www.youtube.com/watch?v=QCZjNqtnGmM) from November 7 showed 26,372,510 views and identifies itself as episode 14. The first premise can be understood from the matchup. The second gives returning viewers a specific place in a series. Both come from one established channel with different exposure windows. These counts cannot isolate an opening effect or predict Shorts retention.

Try the self-contained question "CAN YOU FLIP GRAVITY?" against "GRAVITY TEST 03" for a returning audience. Compare retention at the upside-down pose near second three and replay rate at eight seconds. Keep the second through fourth lines fixed.
