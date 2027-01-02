# HookMotion

![HookMotion. Animated shorts and code-driven explainers, featuring Paper Lantern, Last Delivery and Gravity Loop.](previews/showcase/cover.jpg)

Make animated shorts with recurring characters, and build data explainers from editable scenes. Render locally to MP4 with timed dialogue, captions and effects.

[Try Demo — The Last Ticket](https://behindthebuild-dev.github.io/HookMotion/) · [Watch the 15-second reel](previews/showcase/hookmotion-reel.mp4) · [Browse the animated gallery](GALLERY.md) · [Start rendering](#start-rendering) · [Use an agent](INTEGRATIONS.md)

## Make a film from one idea

After cloning, run one command from the repository root:

```sh
node make-film.mjs "A courier returns a lost brass key before the last train leaves." --out output/my-film
```

Requires Node.js 24 with npm, FFmpeg with NVIDIA NVENC, ffprobe, uv, internet access and a signed-in Codex CLI. Sign in once with `codex login`. The command installs locked Node dependencies on a fresh clone and uses uv to run the pinned Burmese speech client. Codex receives the idea to write the storyboard, and Microsoft Edge TTS receives the dialogue to record it.

Each run writes an editable `storyboard.json`, eight voice takes, a music and effects mix in each MP4, Burmese SRT captions, and two complete 48-second videos. The widescreen file is `16x9.mp4` and the vertical file is `9x16.mp4`. Both use NVENC. Canvas draws the characters, props and backgrounds in HookMotion's 2D style. The workflow uses the bundled original instrumental score and places effects according to the storyboard.


## Launch clips

| The Last Ticket · 15s | Paper Lantern · 12s |
| --- | --- |
| [![The Last Ticket in widescreen and portrait](previews/launch/last-ticket.jpg)](previews/launch/The-Last-Ticket-15s.mp4) | [![A paper lantern lights the flooded market](previews/launch/paper-lantern.jpg)](previews/launch/Paper-Lantern-Burmese-12s.mp4) |
| [Watch the JSON edit and both renders](previews/launch/The-Last-Ticket-15s.mp4) · [Try Demo](https://behindthebuild-dev.github.io/HookMotion/) | [Watch with Burmese dialogue](previews/launch/Paper-Lantern-Burmese-12s.mp4) · [Full film](films/paper-lantern/preview.mp4) |


## Featured films

### The Fog Bell

[![May faces a dark lighthouse as a boat approaches the reef](films/fog-bell/preview.jpg)](films/fog-bell/the-fog-bell-16x9.mp4)

The lighthouse goes dark. May and U Htun have one steel tin and seconds to warn a boat heading for the reef. **48s · Burmese dialogue · VideoAgents × HookMotion**

[Watch 16:9](films/fog-bell/the-fog-bell-16x9.mp4) · [Watch 9:16](films/fog-bell/the-fog-bell-9x16.mp4) · [Storyboard and production notes](films/fog-bell/README.md)


| Paper Lantern | Last Delivery |
| --- | --- |
| [![A paper lantern lights a flooded market](previews/showcase/paper-lantern.jpg)](films/paper-lantern/preview.mp4) | [![A courier chases a slipping parcel across a rooftop](previews/showcase/last-delivery.jpg)](films/delivery/last-delivery.mp4) |
| A light drifts through a flooded market. **48s · Burmese dialogue** | A courier has one chance to catch a parcel. **10s · Rooftop chase** |
| [Watch film](films/paper-lantern/preview.mp4) · [Storyboard](films/paper-lantern/story.json) · [Re-render](INTEGRATIONS.md) | [Watch film](films/delivery/last-delivery.mp4) · [Storyboard](films/delivery/last-delivery.md) |

[The Last Signal](films/last-signal.md) · [The Crossing](crossing.mp4) · [Orbital Rescue](orbit.mp4) · [Gravity Loop](gravity.mp4) · [Whiteboard Explainer](whiteboard.mp4)

## Explainer Studio

[Try The Last Ticket in your browser](https://behindthebuild-dev.github.io/HookMotion/) to edit titles, captions and chart values, preview 16:9 or 9:16, and download the storyboard. No installation required.

Browse **133 Canvas and Three.js templates** for launch videos, animated maps, charts and more. Preview both aspect ratios, customize scene text and export the selected range. For a multi-scene explainer, start with the editable story below.

| The Last Ticket · Widescreen | The Last Ticket · Vertical |
| --- | --- |
| [![A route from Yangon to Singapore in 16:9](previews/showcase/last-ticket.jpg)](previews/explainer/last-ticket-16x9.mp4) | [![A map, chart and character reveal in 9:16](previews/explainer/last-ticket-9x16.webp)](previews/explainer/last-ticket-9x16.mp4) |
| [Watch 16:9](previews/explainer/last-ticket-16x9.mp4) | [Watch 9:16](previews/explainer/last-ticket-9x16.mp4) |

[Studio guide](EXPLAINER.md) · [Editable story](explainer/example.json) · [266 format checks](explainer/chrome-check.json)

## Start rendering

Install Node.js 24 and put FFmpeg and ffprobe on PATH. Local MP4 export defaults to NVIDIA NVENC on GPU 0. On systems without NVIDIA hardware, select the software encoder explicitly with `HOOKMOTION_ENCODER=software`. See [render and audio setup](EXPLAINER.md#studio).

```sh
git clone https://github.com/behindthebuild-dev/HookMotion.git
cd HookMotion
npm ci
node render.mjs --film films/last-signal.json
```

Open `film.mp4` to view the result. To browse Explainer templates, run `node explainer.mjs studio` and open [the local Studio](http://127.0.0.1:4173/).

## Make it yours

| Workflow | Where to start |
| --- | --- |
| Write a storyboard | [Copy a scene prompt](PROMPTS.md) or [build from a storyline](PRODUCTION.md#start-from-a-storyline). |
| Dress a recurring character | Choose Ash, Iris or Sol. Set the outfit, colors and custom artwork in a [character file](character.example.json). [Wardrobe guide](PRODUCTION.md#pick-your-lead) |
| Record Burmese dialogue | Add voice takes, mix them with a score and effects, and check the timing. [မြန်မာအသံ လမ်းညွှန်](speech/README.md) |
| Edit in HyperFrames | Export the finished picture and soundtrack as an editable composition. [Export guide](PRODUCTION.md#edit-in-hyperframes) |
| Test alternate openings | Compare two caption hooks with identical later shots. [A/B previews](GALLERY.md#compare-opening-hooks) |
| Import an episode storyboard | [VideoAgents bridge](VIDEOAGENTS.md) imports a board and renders a dual-aspect review animatic. |
| Render from an agent | [Codex, Claude Code, Antigravity and Gemini CLI](INTEGRATIONS.md) · [Remote MCP for Paper Lantern](REMOTE-MCP.md) |

[Production guide](PRODUCTION.md) · [Design and upstream sources](DESIGN.md) · [Render checks](https://github.com/behindthebuild-dev/HookMotion/actions/workflows/render-checks.yml)
