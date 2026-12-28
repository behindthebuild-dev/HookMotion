---
name: paper-lantern
description: Render the full 48-second HookMotion Paper Lantern short with two Burmese voices, original music and effects. Use for a Paper Lantern preview or a HookMotion installation smoke test.
---

# Render Paper Lantern

Work in the root of a checkout of [HookMotion](https://github.com/behindthebuild-dev/HookMotion). The plugin supplies this workflow and the checkout supplies the renderer and film assets. If needed, clone it into the user's workspace. It needs Node.js 24 and FFmpeg with libx264 and ffprobe.

1. Run `npm ci` from the checkout if the locked dependencies are missing.
2. Run `node paper-lantern.mjs` from the checkout. Pass a different output directory as the single argument when requested.
3. Report the rendered preview and full MP4 paths from the command. It verifies 48 seconds of audio and video and 1,440 picture frames. Report an error if rendering fails.

The bundled film uses two Nara Mini takes, an original score and timed Foley. For a new script, use the repository's [storyboard and Burmese dialogue workflow](https://github.com/behindthebuild-dev/HookMotion/blob/main/INTEGRATIONS.md).
