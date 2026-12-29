# HookMotion gallery

[HookMotion](README.md) · [Production guide](PRODUCTION.md) · [133 Explainer styles](EXPLAINER.md)

[![15-second HookMotion reel featuring Paper Lantern, Last Delivery, The Crossing, Gravity Loop and The Last Ticket](previews/showcase/hookmotion-reel.webp)](previews/showcase/hookmotion-reel.mp4)

The reel is a silent montage of rendered frames. The individual films below have their own playback links and editable sources.

## Short films

| Paper Lantern | Last Delivery | The Last Signal |
| --- | --- | --- |
| [![Paper Lantern](previews/showcase/paper-lantern.jpg)](films/paper-lantern/preview.mp4) | [![Last Delivery](previews/showcase/last-delivery.jpg)](films/delivery/last-delivery.mp4) | [![The Last Signal](previews/showcase/last-signal.jpg)](films/last-signal.mp4) |
| 48 seconds · Burmese dialogue and sound. [Storyboard](films/paper-lantern/story.json) | 10 seconds · A rooftop chase. [Storyboard](films/delivery/last-delivery.md) | A signal from across the storm. [Storyboard](films/last-signal.md) |

## Action studies

| The Crossing | Orbital Rescue | Gravity Loop |
| --- | --- | --- |
| [![The Crossing](previews/showcase/crossing.jpg)](crossing.mp4) | [![Orbital Rescue](previews/showcase/orbit.jpg)](orbit.mp4) | [![Gravity Loop](previews/showcase/gravity.jpg)](gravity.mp4) |
| [Watch](crossing.mp4) · [Scene preset](crossing.story.json) | [Watch](orbit.mp4) · [Scene prompt](PROMPTS.md#orbital-rescue) | [Watch](gravity.mp4) · [Scene prompt](PROMPTS.md#gravity-loop) |

## Style gallery

Click a moving preview to open its [copyable prompt](PROMPTS.md). The first four previews use the same cliff jump to show how the art direction changes the scene. All previews come from the local renderer.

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

## Explainers and launch scenes

[![The Last Ticket](previews/explainer/last-ticket-16x9.webp)](previews/explainer/last-ticket-16x9.mp4)

A server race told through a map, a chart and a character reveal. [Vertical MP4](previews/explainer/last-ticket-9x16.mp4) · [Storyboard](explainer/example.json) · [Browse the template gallery](EXPLAINER.md#selected-styles)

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

Run `node showcase.mjs` to rebuild the posters and reel from the published videos. The reel uses the same NVIDIA encoder as the local render command.
