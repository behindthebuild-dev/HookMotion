# Explainer Studio

HookMotion includes the 133 scene demos and director guides from [Explainer Video](https://github.com/doorlessai/explainer-video), an MIT-licensed library by Crazy Mei. The [upstream revision](https://github.com/doorlessai/explainer-video/tree/342e7a0d4ec2924d45d6bac742a09133706b5198) is pinned. The upstream license is in [explainer/LICENSE](explainer/LICENSE).

## Choose a workflow

| Workflow | Use it for |
| --- | --- |
| Studio | Preview and export individual templates, including Three.js, GLB models, maps and physics. |
| Story JSON | Build a multi-scene explainer from your own data, captions, time cues, audio and HookMotion characters. |
| Thumbnail editor | Draft and compare three covers from your footage or a supplied image. |
| Local MCP | Search the catalog, read a director guide and open the interactive catalog in compatible hosts. |

The browser pipeline preserves the upstream Canvas and WebGL implementations. Scene time is set by frame number and the composited frames go to FFmpeg as RGBA. This avoids a per-frame PNG compression round trip. The storyboard pipeline uses the same chart, map and text primitives with a Canvas adapter for Node. The two formats use native compositions and distinct safe areas.

## Studio

Install Node 24 and FFmpeg with NVIDIA NVENC, then run:

```sh
npm ci
node explainer.mjs studio
```

Open [Studio](http://127.0.0.1:4173/). Search by subject or collection, play or scrub, and switch between widescreen and portrait. Use **Check both formats** to sample for clipped or overlapping text, blank frames and static output. Set **From** and **To** for a clip. An optional local mixed audio file begins at the first exported frame. Enable **Template effects** for the cues inside the selected interval. **Narrate template online** uses the template script and requires Edge TTS and an export of the full scene. Review the script before enabling the online voice option. Export saves MP4, an animated WebP, a still, a QA report and an SRT when captions exist in `output/studio`.

The default encoder is H.264 NVENC on GPU 0. The app probes the device and stops if encoding is unavailable. Canvas 2D drawing, audio, automation and readbacks still use CPU. Chrome controls WebGL hardware selection. GPU-free CI and the existing hosted Paper Lantern worker explicitly select `HOOKMOTION_ENCODER=software`.

### Customize a scene

In Studio, open **Customize text, timed captions and repository data**. The `replace` object maps exact template text to user text. The `captions` array uses `{start,end,text}` in seconds. Some textures, mesh labels and baked lettering are part of the artwork and require editing the template source.

Run `node explainer.mjs launch . --style github-3d-skyline` to get two Studio links populated from this checkout. The links contain the metadata, so review it before sharing. You can also run `node explainer.mjs repo .` with a local checkout, a public GitHub slug, or an HTTPS website you want to read. Paste the result as `payload` and load **CLI Terminal Launch**, **GitHub 3D Skyline** or **MacBook 3D Showcase**. Inspect the metadata before publishing.

## Compose from a script and data

```sh
node explainer.mjs list map
node explainer.mjs spec 3d-globe-network
node explainer.mjs check explainer/example.json --strict
node explainer.mjs render explainer/example.json --strict --out output/last-ticket
```

The [example](explainer/example.json) tells a nine-second story in a map, a response-time chart and a character reveal. Scene modes include `bars`, `line`, `donut`, `route`, `flow`, `blocks` and `type`. A palette comes from the chosen style. Use `mode: "demo"` for Canvas templates supported by the Node adapter. Templates requiring a browser or WebGL export through Studio. An `actor` can be `iris`, `ash`, `sol` or the relative path to a [custom character](character.example.json). Use `font` for a local Unicode font such as Noto Sans Myanmar.

Each aspect gets an MP4, still and QA report. Add `--preview` for a lightweight WebP. An explicit `captions` array adds burned captions and SRT. Text boxes and designated obstacles are sampled at eight times per scene. Strict mode rejects failed samples. Watch the final video to catch layout and pacing issues between samples.

### Dialogue and sound

Use `audio` cues with local files and fields such as `start`, `gain` and `fadeOut`. This supports a recorded cast, a supplied score and effects. For generated Foley or narrated audio, set `sound.events` to a list of `{t,sfx,gain,pan}` and optionally set `sound.voice` to a recorded track. Python with NumPy and SciPy is required for `sound`. Set `HOOK_PYTHON` to the executable if it differs from `python`.

For aligned speech, install `edge-tts` as well and use `sound.speech` with `text` or timed `lines: [{at,text}]`, plus an optional `voice`. Speech text is sent to the voice service unless offline mode is selected. Aligned phrase captions serve as defaults. The optional upstream OpenSpeaker adapter supports multiple speakers with a user-supplied API key and explicit network opt-in. See its `--help`. For Burmese dialogue using HookMotion recordings and the existing speech workflow, see [Paper Lantern](INTEGRATIONS.md).

## Thumbnail drafts

```sh
node explainer/vendor/skills/explainer-video/scripts/thumbnail.mjs --topic "The last seat" --video output/last-ticket-16x9.mp4 --at 1,4,7 --out output/covers
```

Open `output/covers/open.html` to compare the three drafts. Use `--vertical` for 9:16, `--reference 046` with your own source footage to adapt a composition, or import the saved project for revisions. To view original reference case 046, first run `node explainer/references.mjs 046`, then use `--case 046 --mode code` with a fresh output directory. The downloader checks the pinned Git object before saving it. Reference materials are useful for study and depend on the original artwork.

## Local MCP

Register a stdio server with command `node` and a single argument pointing to the absolute path of `explainer/vendor/core/mcp/server.mjs`. The server offers `list_explainer_styles`, `get_style_spec` and `open_explainer_studio`. Hosts with MCP Apps can display the embedded catalog. Video exports run through the local Studio or CLI. The hosted Paper Lantern endpoint remains a fixed-demo workflow.
## Selected styles

| Animated infographics | Desktop stickman |
| --- | --- |
| ![Animated chart composition](previews/explainer/infographics-flat-motion.webp) | ![Stickman on a desktop stage](previews/explainer/desktop-stickman-studio.webp) |
| **Ancient civilization map** | **Illustrated history** |
| ![Animated historical map](previews/explainer/ancient-civ-mapboard.webp) | ![Illustrated history scene](previews/explainer/illustrated-civilization-story.webp) |

## Verification and integration choices

- The [Chrome catalog audit](explainer/chrome-check.json) contains 266 results. It tests two distinct, nonblank frames per style and aspect at 17% and 69% of each timeline. This samples layout in the bundled demos. It cannot certify custom edits or every frame.
- The nine-second story exports contain H.264 NVENC video (270 frames per aspect) and AAC effects. Separate tests covered a 3D Studio clip, a Studio audio upload and time-aligned neural narration.
- The Node adapter shares character and audio support with HookMotion. Studio handles the browser-specific demos, including their DOM and WebGL dependencies. An entire mixed-WebGL storyline still requires exporting its scenes through Studio and assembling the sequence. The original upstream headless renderer has been replaced with the local Studio workflow.
- The thumbnail kit supports local A/B/C projects and opt-in source references. The paid OpenSpeaker adapter is bundled and its help path works. A paid request requires credentials and an explicit opt-in.
