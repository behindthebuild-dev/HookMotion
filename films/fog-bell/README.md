# The Fog Bell

A lighthouse goes dark as a boat approaches the reef. May and U Htun have a broken bell, one steel tin and seconds to make themselves heard.

**48 seconds · Burmese dialogue · 30 fps**

[Watch 16:9](the-fog-bell-16x9.mp4) · [Watch 9:16](the-fog-bell-9x16.mp4) · [Burmese subtitles](the-fog-bell.my.srt)

## Production

The [episode](episode.json) contains the dialogue and action of eight six-second cuts. VideoAgents 1.0.52 read the [source board](storyboard.json) and [final shot list](shot_list.json) through its board API. The HookMotion bridge imported the [shot index](shot-index.json). That index supplies the cut boundaries and verifies the dialogue used by the custom animation. The HookMotion cast performs the scenes in separate portrait and landscape layouts.

May and U Htun use the Burmese Nilar and Thiha neural voices. Sound produced the original instrumental score and storm Foley. Three timed metal strikes punctuate the boat's turn. Burmese captions use the bundled Padauk font.

## Re-render

From the repository root with Node 24, FFmpeg, ffprobe and an NVIDIA NVENC device:

```sh
npm ci
node films/fog-bell/render.mjs output/fog-bell
```

Output includes two 1,440-frame MP4s and an SRT. To rebuild the board import from a local VideoAgents project, place the source board and final shot list in its `directing/ep01` directory, then use the [VideoAgents bridge guide](../../VIDEOAGENTS.md).
