# HookMotion
Render a silent vertical cartoon with editable four-beat captions. Requires Node 24 and FFmpeg with H.264 on PATH.

    npm ci
    node render.mjs "CAN HE FLY?" "NO WINGS." "ONE BOUNCE" "IS ENOUGH."

Writes demo.mp4 (overwrites the sample). Edit the pose endpoints and gravity in render.mjs to change the action. Check preview before publication.

## Design rationale
[YouTube's 2026 microdrama report](https://blog.youtube/culture-and-trends/the-evolution-of-web-series-on-youtube-microdramas/) reports 6.5B+ first-half views. Test a question against a direct prediction using the same ending. Compare viewed versus swiped away and retention at the reversal. This sample has no audience measurements.

## Integration boundary
See audit.txt for GitHub API metadata. Only four of the sixteen references run here. Matter drives the fall, GSAP the rebound, anime.js the arm spread and Three vectors the star field. Native canvas plus FFmpeg avoids browser timing drift.

Director suggests beat planning, free_stick_man suggests joint chains, Studio suggests offline presets and stickman-skill suggests narration. No skill code imported. Two would duplicate drawing, Konva suits an interactive editor, Zdog suits rounded props and Lottie needs authored assets. Motion Canvas, Remotion and HyperFrames each own timeline/export so adding all would require reconciling frame clocks. p5 introduces another draw loop. Review individual terms before distribution, particularly GSAP and Remotion. Blank license fields indicate unresolved metadata.

## Compare opening lines

Run `node compare.mjs` with libx264 and ffprobe installed. It replaces question.mp4 and prediction.mp4, checks both dimensions and frame counts and compares decoded frames at 0 and 6 seconds. The default encoder starts a fresh group of pictures every two seconds so the opening caption can change independently of the payoff.

[YouTube's April 2026 animation report](https://blog.youtube/culture-and-trends/independent-animation-trends-report/) found 61% of surveyed animation fans aged 14–24 liked independent YouTube series at least as much as studio series. Keep the hero recognizable between episodes. [YouTube's microdrama analysis](https://blog.youtube/culture-and-trends/the-evolution-of-web-series-on-youtube-microdramas/) reports over 70% growth in related views in some APAC markets. The short sample compresses the tension into a fall, a rescue at 2.6 seconds and a rebound at 3 seconds. Test whether a deadline beats an open question by comparing retention immediately before the rescue across comparable audiences. Geography and traffic source can confound separate uploads.

## Orbital rescue

![Eight sampled frames](orbit.png)

    node render.mjs --orbit

Set HOOK_OUTPUT to orbit.mp4 to keep demo.mp4. Pass four quoted captions after --orbit to change the script. Use {seconds} in the opening line for a three-second countdown. Two.js interpolates the rescue path, Konva stores the cable geometry and stroke, and Zdog renders the rotating pod directly into the canvas. The Node renderer reads the line attributes and draws the segment without a DOM stage.

[Source review for all 16 projects](DESIGN.md)
