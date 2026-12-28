# The Last Signal

![Animated storyboard preview](last-signal.gif)

[Watch the full 10-second MP4](last-signal.mp4) · [Open the editable storyboard](last-signal.json)

A courier races to find a surviving signal, encounters a lookout and travels with them into dawn.

| Time | Shot | Direction |
| --- | --- | --- |
| 0–3s | The signal weakens | Follow the courier across a violet ridge. Let the signal dim while it moves alongside them. |
| 3–6.5s | Someone answers | Cut to a cyan skyline. The lookout approaches while the courier reaches toward the beacon as its light comes back. |
| 6.5–10s | They make it to dawn | Dissolve from the lookout shot into warm daylight as both characters move together. |

## Render an outline as a film

Copy [last-signal.json](last-signal.json) and replace its shots with your own. Each shot controls its duration, caption, style, background and ordered layers. Characters defined in the top-level cast keep their outfits across cuts.

- `seconds` sets the shot duration from 0.5 to 30 seconds. Shots play in file order.
- Set `"captionPlacement": "bottom"` on a shot to move the heading, caption and progress line below the action. The default is `"top"`. See shot one in [The Last Signal](last-signal.json).
- Use `captionKeys` for a text change without a cut. For example, `[{"t":3.7,"text":"GOT IT!"}]` keeps the opening `caption` until 3.7 seconds into the shot, then shows the new text. Times round to distinct 30 fps frames inside the shot. An empty string clears the caption. MP4 and WebVTT use the same cue boundaries.
- `background` optionally points to a local image. Omit it to use a procedural landscape for the selected style.
- `layers` can contain actors and local images. Add layers in back-to-front order. Image and character paths are relative to the storyboard.
- Image layers can attach to an earlier actor in the same shot with `"attach": {"actor":"courier","hand":"right"}`. The image keyframes then use offsets from the hand. The prop follows the pose, flip, rotation, and scale of the actor. Each referenced actor must appear once before the prop.
- Keyframes use local shot time `t`, pixel positions `x` and `y`, optional `scale`, rotation in degrees, and `opacity` from 0 (invisible) to 1 (fully visible). Actor positions anchor at the hips and images anchor at their centers.
- An optional `ease` controls the segment from that keyframe to the next. Use `linear` for steady motion, `easeIn` to accelerate, `easeOut` to slow down, or `easeInOut` for both. The default is `easeInOut`. The same options work for camera keyframes.
- Optional `camera` keyframes use the same timing as layer keyframes. Here `x` and `y` are the point to center and `scale` is zoom (at least 1). The camera respects the edges of the artwork. Captions stay fixed on screen.
- Set `fadeIn` in seconds to fade in from dark, or set `dissolve` to blend from the preceding shot's final picture. Dissolves last at least two frames. Captions and audio cues keep their timeline positions. Omit both settings for a hard cut.

- Actor poses support `walk`, `run`, `reach` and `hold`. Set `flip` to mirror an actor or image. Add actor `motionKeys` with increasing shot-local `t` values and a `pose` to blend stride and reach during a shot. An actor keeps its original `motion` when no motion keys are supplied.

Give your coding assistant a storyline and ask it to write a storyboard using this format. For example, “Create a vertical short where a mechanic spots a runaway delivery drone, races it to the roof, then catches it at sunrise. Use three shots and keep the mechanic's wardrobe consistent.” Describe any specific props or backgrounds you want it to provide.

From the repository root run:

```sh
node render.mjs --film films/last-signal.json
```

The command writes a 1080 × 1920 file named `film.mp4`. Set `HOOK_OUTPUT` to choose a destination.

## Add sound at specific moments

Set the optional top-level `audio` array to local narration, ambience, or sound effects:

```json
"audio": [
  {"file": "voice.wav", "start": 0.2, "gain": 1},
  {"file": "street.wav", "start": 0, "gain": 0.2, "fadeIn": 0.25, "fadeOut": 0.5},
  {"file": "door.wav", "start": 6.5, "offset": 0.1, "duration": 0.4, "gain": 0.8}
]
```

Paths are relative to the storyboard. `start` is time from the beginning of the film. `offset` skips into the source file and `duration` limits how much plays. All times are in seconds. Optional `fadeIn` and `fadeOut` soften the start and end of a cue. The fade-out uses the end of the trimmed cue or the available source audio, whichever ends first. Cues can overlap. The mix is limited and ends with the video. Omit `audio` for a silent MP4. GIF previews show the action without sound.

## Localize captions

Use the storyboard's optional `locale` and `font` fields for a language that needs a specific font. The font is a local file path relative to the storyboard. Choose a font that supports the caption script and that you have permission to use.

```json
"locale": "my",
"font": "fonts/myanmar-bold.ttf"
```

Captions wrap at locale-aware word boundaries. Use a newline in the JSON caption to set an explicit break. The MP4 renders the caption into the picture and the preview command also writes UTF-8 WebVTT captions. The sample preview used a locally installed Myanmar font.

![Two-line Burmese captions in Last Delivery](../previews/myanmar-captions.gif)

## Use video as a shot background

Add `footage` to a shot to play a local clip behind the storyboard layers:

```json
{
  "seconds": 3,
  "caption": "BACK ON LOCATION",
  "footage": {"file":"location.mp4","start":1.5,"audioGain":0.6},
  "layers": []
}
```

The file path is relative to the storyboard. `start` is the trim-in point in seconds and defaults to zero. Footage is center-cropped to the vertical frame, sampled at 30 fps, and held on its last frame if it ends before the shot does. Camera moves and actor, image and caption layers work over the footage. Set `audioGain` above zero to include the first audio stream at the same trim point. The gain defaults to zero (muted), and 1 is the original level. Source audio ends at the shot boundary and can mix with separate narration or sound cues. Use either `footage` or `background` in a shot.
