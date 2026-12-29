# Run HookMotion from your agent

For a cloud agent, see [Paper Lantern Remote MCP](REMOTE-MCP.md).

[Watch Paper Lantern](films/paper-lantern/preview.mp4), a 48-second vertical short about a paper lantern that brings light back to a flooded market.

Clone this repository, open it as your project and run `npm ci`. Use Node.js 24 and put FFmpeg and ffprobe on PATH. Local MP4 export uses NVIDIA NVENC by default. For a machine without an NVIDIA encoder, explicitly set `HOOKMOTION_ENCODER=software` and use an FFmpeg build with libx264. The demo renders offline after dependency installation using the bundled storyboard, two Nara Mini voice takes, music and effects.

## Codex

From the checkout, add its [local marketplace](.agents/plugins/marketplace.json) and install the plugin.

```sh
codex plugin marketplace add .
codex plugin add hookmotion@hookmotion-local
```

Open or restart Codex in the checkout. Ask it to use the **HookMotion plugin's Paper Lantern skill** to render the full preview. [Codex packaging reference](https://developers.openai.com/plugins/build/plugins)

## Claude Code

From the checkout, add its [marketplace](.claude-plugin/marketplace.json) and install the plugin.

```sh
claude plugin marketplace add .
claude plugin install hookmotion@hookmotion-local
```

Start Claude Code in the checkout and invoke `/hookmotion:paper-lantern`. To load it for a single session, use `claude --plugin-dir ./plugins/hookmotion`. [Claude Code installation reference](https://code.claude.com/docs/en/plugins/install)

## Antigravity

Open the checkout as an Antigravity workspace and invoke `/paper-lantern` or ask the agent to render the full preview with the [workspace skill](.agents/skills/paper-lantern/SKILL.md). The skill is discovered in `.agents/skills`. [Antigravity skills reference](https://antigravity.google/docs/skills/)

## Gemini CLI

From the HookMotion checkout, link the extension and start a new Gemini CLI session in the same directory.

```sh
gemini extensions link .
gemini
```

Run `/hookmotion:paper-lantern` and approve the displayed render command. It uses the checkout's renderer and bundled media and writes both MP4s under `output/gemini-paper-lantern/`. You can also install the extension with `gemini extensions install https://github.com/behindthebuild-dev/HookMotion`, then run it from your HookMotion checkout. [Gemini CLI extensions](https://geminicli.com/docs/extensions/reference/) · [Custom commands](https://geminicli.com/docs/cli/custom-commands/)

## Run the same render directly

```sh
node paper-lantern.mjs
```

The command writes `output/paper-lantern/Paper-Lantern-Full.mp4` at 1080 × 1920 and `Paper-Lantern-Preview.mp4` at 540 × 960. Pass another output directory as the sole argument. Each output contains 48 seconds of picture and audio. The command checks duration, picture dimensions, 1,440 frames and full decoding.

## Make a different story

- Edit the [storyboard](films/paper-lantern/story.json) or use the [storyboard guide](films/last-signal.md) to build a new one.
- Set each speaker's preset in a [dialogue manifest](films/paper-lantern/dialogue.json). Follow the [Burmese voice guide](speech/README.md) to generate your own Nara Mini takes or use your own recordings.
- Place speech over a film with music and effects using [a cue manifest](films/paper-lantern/cues.json) and `node speech/mix.mjs`. Paper Lantern's soundtrack contains the original Sound score and Foley.

Paper Lantern uses [Padauk Bold](https://software.sil.org/padauk/) by SIL International under the [SIL Open Font License](films/paper-lantern/OFL.txt). The demo audio includes Nara Mini `thazin` and `ko-banyar` voices across eight clips. Model downloads and private Sound continuation files stay outside the sample.

## Verify the integrations

Use a separate output directory for each host so an earlier render cannot mask a failed command. In Codex ask for `output/codex-test`, in Claude Code invoke `/hookmotion:paper-lantern output/claude-test`, and in Antigravity invoke `/paper-lantern output/antigravity-test`. Each session needs its own active sign-in. For local packaging checks, run `claude plugin validate --strict plugins/hookmotion` and `claude plugin validate --strict .claude-plugin/marketplace.json`. These commands check local installation metadata. The public Claude directory separately requires a plugin license for submission.
