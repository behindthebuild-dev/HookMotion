"""Render each storyboard line into an independent Burmese take."""
import asyncio
import json
import sys
from pathlib import Path

import edge_tts

VOICES = ("my-MM-NilarNeural", "my-MM-ThihaNeural")


async def main(folder):
    story = json.loads((folder / "storyboard.json").read_text(encoding="utf-8"))
    for index, shot in enumerate(story["shots"], start=1):
        destination = folder / f"voice-{index:02d}.mp3"
        voice = VOICES[shot["speaker"]]
        for rate in ("+6%", "+23%"):
            await asyncio.wait_for(
                edge_tts.Communicate(shot["line"], voice, rate=rate).save(str(destination)),
                timeout=45,
            )
            import subprocess
            length = float(subprocess.check_output([
                "ffprobe", "-v", "error", "-show_entries", "format=duration",
                "-of", "csv=p=0", str(destination)
            ]))
            if 0.3 <= length <= 5.35:
                break
        else:
            raise ValueError(f"Shot {index} dialogue does not fit its six-second slot")
        shot["duration"] = length
        shot["audio"] = destination.name
        print(f"Voice {index}: {length:.2f} s", flush=True)
    (folder / "storyboard.json").write_text(
        json.dumps(story, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    asyncio.run(main(Path(sys.argv[1])))
