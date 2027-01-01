# VideoAgents and HookMotion

VideoAgents owns episodic development and review. HookMotion turns its storyboard board into an editable local draft and renders it with repeatable frame timing. The bridge targets [VideoAgents 1.0.52 at commit f5d480e](https://github.com/AgenticsWorld/VideoAgents/tree/f5d480ed9b0c235eaf8786a201b8724b13c8c86e). It exchanges JSON with the separate VideoAgents application. The HookMotion package contains no VideoAgents runtime source. Upstream is [GPL-3.0-only](https://github.com/AgenticsWorld/VideoAgents/blob/f5d480ed9b0c235eaf8786a201b8724b13c8c86e/pyproject.toml).

## Architecture review

| Area | VideoAgents | HookMotion integration |
| --- | --- | --- |
| Development | Episodic adaptation, world and asset references, screenplay, shot breakdown, whitebox and revisions. | Read the reviewed board to keep episode order, shot identity, action and framing tied to the exported draft. |
| Rendering | Provider-driven visuals and dialogue, existing footage, code motion graphics, animatics and versioned post-production. | Render review cards as native 16:9 and 9:16. The result is editable JSON using the same timeline and exporter as HookMotion Explainer. |
| Duration | A draft board can be split into several final cuts. Some shots have final timing and others still have draft timing. | Emit one scene per final cut in listed order. Fall back to the draft duration when there are no final cuts. Record frame boundaries and duration source for each cut. |
| Audio | Dialogue, narration and a separate sound workflow. | Preserve dialogue and speaker labels in the shot index. The board supplies dialogue text rather than timed audio. The preview is silent. |
| Runtime | The web gateway proxies a FastAPI service and live events. SQLite stores control state, while the project directory holds creative assets. | Connect to the local board endpoint or import a saved JSON response. Preview processing runs in the HookMotion CLI and uses the selected FFmpeg encoder. |
| Review and release | Human checkpoints with revision feedback. The commit gate records and surfaces output changes during agent runs. | Each run uses a new output directory. A completed render has a readiness manifest, sample layout reports, and fully decoded output. Creative approval and external publishing remain separate actions. |

The protocol shape was traced from the [preview endpoint](https://github.com/AgenticsWorld/VideoAgents/blob/f5d480ed9b0c235eaf8786a201b8724b13c8c86e/services/api/app.py) to [board normalization](https://github.com/AgenticsWorld/VideoAgents/blob/f5d480ed9b0c235eaf8786a201b8724b13c8c86e/modules/storyboard_board.py). See upstream's [architecture](https://github.com/AgenticsWorld/VideoAgents/blob/f5d480ed9b0c235eaf8786a201b8724b13c8c86e/docs/ARCHITECTURE.md), [storyboard board](https://github.com/AgenticsWorld/VideoAgents/blob/f5d480ed9b0c235eaf8786a201b8724b13c8c86e/docs/storyboard_board.md) and [commit gate](https://github.com/AgenticsWorld/VideoAgents/blob/f5d480ed9b0c235eaf8786a201b8724b13c8c86e/docs/commit_gate.md).

## Run

Install HookMotion dependencies with `npm ci`. The MP4 path uses FFmpeg NVENC by default. See [Explainer Studio setup](EXPLAINER.md#studio).

```sh
node videoagents.mjs preview films/videoagents-board.example.json --out output/ferry-review
```

The bundled board is an original fixture. With VideoAgents already running locally, replace the fixture with the project's board API:

```sh
node videoagents.mjs preview --project ferry-lights --episode ep01 --port 8630 --out output/ferry-live
```

Use `import` in place of `preview` to write editable story and shot metadata without encoding. Use `--aspect 9:16` or `--aspect 16:9` for a single format. For scripts that need a local Unicode font, pass `--font /path/to/font.ttf`. Only the operator-selected font is copied. Render a revised JSON from the same folder with `node explainer.mjs render output/ferry-review/story.json --strict --out output/ferry-revised`.

The bridge reads only normalized board JSON. It does not execute project-supplied commands or follow URLs embedded in the response. It leaves paid generation, scheduling, account credentials and publishing inside upstream or the operator's existing workflow. Use `--project-root /path/to/videoagents/project` to include finished storyboard sketches. The bridge copies only the referenced local PNG, JPEG or WebP files under `assets/storyboard` and preserves the source aspect inside the review card. Whitebox camera data and generated footage still need their own mappings.

## Production evidence

The fixture contains one final cut and one draft cut. Expected runtime is 150 frames at 30 fps. The acceptance checks cover actual frames and full decoding in both aspects, shot lineage, duration-source selection, empty or invalid data, duplicate destinations and compatibility with the existing renderer. Live upstream version compatibility is tracked separately from the fixture.
