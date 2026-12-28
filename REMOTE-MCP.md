# Paper Lantern Remote MCP

This demo renders the repository's public Paper Lantern film on a worker and returns a playable Preview MP4 link. It retains the eight Burmese Nara Mini takes, music and timed effects. The worker runs one job per process. Subsequent requests reuse its state and output. Restart the worker to render again after an update or failure.

## Run the worker

Install Node.js 24 and FFmpeg with libx264 and ffprobe on the worker. From the repository root run:

```sh
npm ci
node remote-mcp.mjs
```

The server listens on `127.0.0.1:8787`. For a remote client, point an HTTPS reverse proxy or tunnel at the loopback address and start the server with `HOOKMOTION_PUBLIC_URL` set to the HTTPS origin. Set `PORT` if you use a different loopback port. Preserve the public Host header or replace it with the loopback Host. Use Streamable HTTP at `/mcp` with JSON POST responses. The generated `/preview.mp4` supports byte-range requests.

The example endpoint is unauthenticated and accepts only the fixed public sample. Use it for a public demo or behind your deployment's access controls. The worker exposes neither arbitrary input paths nor arbitrary uploads. The MP4 link works while the worker and its proxy are running.

## Render and verify with an MCP client

```sh
node remote-mcp-smoke.mjs http://127.0.0.1:8787/mcp
```

Pass your HTTPS MCP endpoint instead to test the remote route. Optionally pass a local reference MP4 as the second argument if you expect a byte-for-byte match. FFmpeg encoder builds can produce different hashes.

- `render_paper_lantern` starts the job and returns its state promptly.
- `paper_lantern_status` returns the progress. When ready it provides the preview URL, duration, frame count, and SHA-256.

## Gemini Tasks and Dots

Use an account and workspace that allow custom apps. In Gemini web, add the HTTPS MCP endpoint under Connected Apps, then select the custom app in a Task. In ChatGPT, connect the endpoint as a custom MCP app and make it available to your Dot under the workspace's plugin controls. If your Dot can hand off to Codex on the worker machine, it can also have Codex call the MCP service directly. [Gemini custom apps](https://support.google.com/gemini/answer/17209137) · [ChatGPT custom MCP](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) · [Dots permissions](https://help.openai.com/en/articles/20001529-dots-privacy-security-and-safety-faqs)

> Use the HookMotion connector to call render_paper_lantern. Check paper_lantern_status until it is ready. Return the generated Preview link, duration, and SHA-256. Report a failure if the render fails.

In a Gemini Task, select **Allow once** when prompted to run the render tool. In Dots, open **Plugins → Add → Add custom MCP server** and connect the HTTPS `/mcp` endpoint. Select **No authentication** only for an endpoint intentionally exposed as a public demo. Then send the prompt to the Dot.

Live tests in Gemini Tasks and Dots each returned a generated Preview link, 1,440 frames, and SHA-256 `efbe358f38cd3e1ec4fa0f7b5e692d6736d061a4f02f4d80eb1e77b2a6c3403c`. The Dots run started with a fresh worker. Its Preview URL served MP4 byte ranges over HTTPS, and the worker's output decoded successfully with 48.000 seconds of video and audio. The output matched the Codex, Antigravity, and Gemini CLI Preview hashes. The [bundled Preview MP4](films/paper-lantern/preview.mp4) has the same hash and stays available independently of the test tunnel.
