---
name: hookmotion-explainer
description: Turn a topic, dataset, product or repository into a HookMotion explainer with charts, narration, captions and widescreen and portrait exports.
---

Read EXPLAINER.md from the HookMotion repository root. Search the catalog with `node explainer.mjs list QUERY` and inspect choices with `node explainer.mjs spec ID`.

Write a storyboard using explainer/example.json as the schema. Open with the question or conflict, show the evidence in a chart, map or scene, then resolve the opening question. Use the supplied values and original or user-provided media. Select timed speech, caption and effect cues.

Check both formats, fix layout issues and render both MP4s with `node explainer.mjs render STORY.json --strict --out output/NAME`. For WebGL templates use the local Explainer Studio with a GPU-enabled browser. Verify the produced files and return links to both videos and their editable source.
