# Source review and integration decisions

The render clock advances at 30 fps. Fixed scenes have 240 frames and a storyboard has the sum of its rounded shot lengths. The trampoline simulation takes two 60 Hz physics ticks per output frame. The renderer paints a single RGBA buffer per frame. This lets a caption change leave later animation intact. A second independent clock would introduce drift during slow exports. Source links track upstream HEAD. These are selected entry points, not full upstream test runs.

## [atharv01h/Stickman-Studio](https://github.com/atharv01h/Stickman-Studio/blob/HEAD/src/animation/scene_composer.py)

SceneComposer separates scene duration from global frame position. Keep the stage index local to each shot while the star field uses elapsed time. A future cut should reset pose progress without resetting the background.

## [juliangarnier/anime](https://github.com/juliangarnier/anime/blob/HEAD/src/animation/animation.js)

JSAnimation inherits timer behavior. Sampling eases.inOutQuad directly makes the arm pose reproducible even when encoding stalls. Check both endpoints before changing the reach interval.

## [krishnagoswami52/stickman-skill](https://github.com/krishnagoswami52/stickman-skill/blob/HEAD/skills/stickman/SKILL.md)

The film planning step motivates a brief with a danger, a reversal and a visible resolution. In orbit the oxygen cue sets stakes and the cable connects to the raised hand. Changing captions alone cannot animate a different prop.

## [doorlessai/stickman-video-director](https://github.com/doorlessai/stickman-video-director/blob/HEAD/README.md)

The director distinguishes generated footage and code-driven production. HookMotion takes the code route so the exact hand location can also drive a cable endpoint. A generated clip would require tracking that hand separately.

## [i-amraj/free_stick_man_video_skill](https://github.com/i-amraj/free_stick_man_video_skill/blob/HEAD/.agents/skills/captions-overlay/SKILL.md)

Drop, rail and embedded captions solve different occlusion problems. Our rail reserves the top area after an earlier title crossed the head. Preview long translated strings because fillText compresses wide text.

## [konvajs/konva](https://github.com/konvajs/konva/blob/HEAD/src/Stage.ts)

Stage manages layers and input. Headless export reads Line geometry directly to avoid a second canvas. The two-point cable adapter assumes a straight stroke. Curved paths require actual curve tracing.

## [greensock/GSAP](https://github.com/greensock/GSAP/blob/HEAD/src/gsap-core.js)

GSAP parseEase returns a reusable curve. Back overshoot briefly pushes the hero above the target, so allow clearance beyond the nominal landing and guard the lower time bound.

## [jonobr1/two.js](https://github.com/jonobr1/two.js/blob/HEAD/src/two.js)

Two supports multiple rendering backends. Clone vectors before lerp so later frames retain the original start and destination. Compute the hand after applying the climb to avoid a detached cable.

## [metafizzy/zdog](https://github.com/metafizzy/zdog/blob/HEAD/js/canvas-renderer.js)

Canvas path rendering works with an existing context. The pod rotates its marker ring in local coordinates. Save and restore around its transform to avoid rotating the captions.

## [mrdoob/three.js](https://github.com/mrdoob/three.js/blob/HEAD/src/math/Vector3.js)

Vector3 stores the star coordinates. Depth scales radius and motion amplitude. This scene uses screen coordinates and has no perspective camera. Cache static vectors for longer sequences.

## [airbnb/lottie-web](https://github.com/airbnb/lottie-web/blob/HEAD/player/js/animation/AnimationItem.js)

AnimationItem.goToAndStop accepts frame seeks. For browser overlays use asset fps times elapsed seconds, wait for data readiness, and freeze at the final valid frame. DOM and external image loading need a separate preload step.

## [motion-canvas/motion-canvas](https://github.com/motion-canvas/motion-canvas/blob/HEAD/packages/core/src/app/Player.ts)

Player.requestSeek queues a change. A preview must wait for playback to update before capturing a frame. Keep the exported MP4 as the reference when comparing a preview to the offline renderer.

## [liabru/matter-js](https://github.com/liabru/matter-js/blob/HEAD/src/core/Engine.js)

Engine.update accepts milliseconds. With zero air friction, 180 steps at 60 Hz accumulate 4525 units under default gravity. Scaling those units to 330 pixels places the sphere at the bed. The rebound uses art-directed easing, so changing gravity requires recalibration.

## [processing/p5.js](https://github.com/processing/p5.js/blob/HEAD/src/core/main.js)

p5 setup and draw suggest a useful sketch lifecycle. A browser sketch should use noLoop and redraw for scrubbing so wall time cannot move the scene during a paused preview.

## [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes/blob/HEAD/README.md)

The exporter supplies a seekable composition timeline. Custom Lottie overlays use composition time relative to the overlay start. The exporter loads the player in its own scope so the composition timeline drives each frame.

## [remotion-dev/remotion](https://github.com/remotion-dev/remotion/blob/HEAD/packages/renderer/src/render-media.ts)

renderMedia coordinates encoding and caption tracks. Use one encoder per export. A React consumer can import the finished clip and add separate localized tracks. Review the upstream license for team use.


## Current pipeline

| Upstream | Role and verification entry point |
| --- | --- |
| Stickman Video Director | Scene brief and gallery-first presentation ([README](README.md)) |
| Free Stick Man Video Skill | Caption placement and articulated limbs ([cast rig](cast.mjs), [whiteboard](whiteboard.mjs)) |
| Stickman Studio | Scene presets and local rendering ([style gallery](style-gallery.mjs)) |
| stickman-skill | Reusable character profiles and staged action ([story skill](.agents/skills/hookmotion-story/SKILL.md)) |
| anime.js | Arm timing and rescue approach ([rescue](rescue.mjs)) |
| Two.js | Rescue trajectory ([rescue](rescue.mjs)) |
| Konva | Cable geometry and stroke ([rescue](rescue.mjs)) |
| GSAP | Rebound easing in the trampoline scene ([renderer](render.mjs)) |
| Zdog | Rescue pod drawing ([rescue](rescue.mjs)) |
| Three.js | Layered star coordinates |
| Lottie | Optional seekable SVG overlay in the HyperFrames render |
| Motion Canvas | Cliff collapse timing ([motion module](motion.mjs), [crossing](crossing.mjs)) |
| Matter.js | Trampoline fall |
| p5.js | Seeded ridge detail ([motion module](motion.mjs), [crossing](crossing.mjs)) |
| Remotion | Frame interpolation for gravity and crossing scenes |
| HyperFrames | Verified MP4 render from an exported video, audio track and timed overlay |

The first four sources informed independently implemented workflows. Node uses selected runtime modules from the rendering libraries. For deployment, check the installed licenses and the terms of your chosen renderer, in particular [Remotion](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md) and [GSAP](https://gsap.com/licensing/).
