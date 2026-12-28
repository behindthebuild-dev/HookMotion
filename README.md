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
