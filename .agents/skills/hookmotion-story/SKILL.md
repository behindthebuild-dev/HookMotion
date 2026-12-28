---
name: hookmotion-story
description: Turn a natural-language storyline into an editable HookMotion storyboard, a rendered vertical short, and an animated preview. Use when asked to make or revise a HookMotion story.
---

# Turn a storyline into a short

Read [the storyboard guide](../../../films/last-signal.md) and [the sample storyboard](../../../films/last-signal.json) for the supported fields. Work from the repository root. HookMotion renders with Node 24 and FFmpeg on PATH. Install the locked dependencies with `npm ci` if necessary.

1. Convert the user's outline into shots. Give the first shot a visible action or question, make the reversal visible, and show the outcome. Keep recurring actors and wardrobe in the top-level cast. Pick shot lengths and camera size based on the action. Use camera keyframes for a reveal or a change in framing and keep captions outside the camera move. Use concise captions in the requested language.
2. Write a storyboard JSON in a new project folder or the location the user named. Use distinct images and props when the locations or actions require them. Supply original or user-provided assets. Asset paths are relative to the storyboard. Use the footage option in the guide for a user-provided video background. For visuals more complex than the built-in poses, author dedicated artwork or explain the limitation.
3. Run `node story-preview.mjs path/to/story.json`. It renders a sibling MP4, WebVTT captions, a looping GIF, and PNG shot review sheets. Use the sheets to review the entire film and inspect any critical cut separately and check that each character, prop, and title remains legible. Revise the storyboard and render again if needed.
4. Return links to the MP4, the GIF, the shot review sheets, the WebVTT captions and the editable storyboard. When audio is requested, use the guide's timed cues for supplied or appropriately generated audio. Storyboards without cues render silently.
