# The Last Signal

![Animated storyboard preview](last-signal.gif)

[Watch the full 10-second MP4](last-signal.mp4) · [Open the editable storyboard](last-signal.json)

A courier races to find a surviving signal, encounters a lookout and travels with them into dawn.

| Time | Shot | Direction |
| --- | --- | --- |
| 0–3s | The signal weakens | Follow the courier across a violet ridge. Animate the signal prop alongside them. |
| 3–6.5s | Someone answers | Cut to a cyan skyline. The lookout approaches while the courier reaches toward the beacon. |
| 6.5–10s | They make it to dawn | Cut to warm daylight and animate both characters moving together. |

## Render an outline as a film

Copy [last-signal.json](last-signal.json) and replace its shots with your own. Each shot controls its duration, caption, style, background and ordered layers. Characters defined in the top-level cast keep their outfits across cuts.

- `seconds` sets the shot duration from 0.5 to 30 seconds. Shots play in file order.
- `background` optionally points to a local image. Omit it to use a procedural landscape for the selected style.
- `layers` can contain actors and local images. Add layers in back-to-front order. Image and character paths are relative to the storyboard.
- Keyframes use local shot time `t`, pixel positions `x` and `y`, optional `scale` and rotation in degrees. Actor positions anchor at the hips and images anchor at their centers.
- Optional `camera` keyframes use the same timing as layer keyframes. Here `x` and `y` are the point to center and `scale` is zoom (at least 1). The camera respects the edges of the artwork. Captions stay fixed on screen.
- Set `fadeIn` in seconds to fade a shot's picture in from dark. Leave it out for a hard cut.

- Actor poses support `walk`, `run`, `reach` and `hold`. Set `flip` to mirror an actor or image.

Give your coding assistant a storyline and ask it to write a storyboard using this format. For example, “Create a vertical short where a mechanic spots a runaway delivery drone, races it to the roof, then catches it at sunrise. Use three shots and keep the mechanic's wardrobe consistent.” Describe any specific props or backgrounds you want it to provide.

From the repository root run:

```sh
node render.mjs --film films/last-signal.json
```

The command writes a silent 1080 × 1920 file named `film.mp4`. Set `HOOK_OUTPUT` to choose a destination.
