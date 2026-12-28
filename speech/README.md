# မြန်မာအသံ · Burmese dialogue

ဇာတ်ကောင်တစ်ယောက်စီအတွက် အသံရွေးပြီး စကားတစ်ကြောင်းစီကို WAV ဖိုင်အဖြစ် ထုတ်ပါ။ ကိုယ်တိုင်သွင်းထားတဲ့ အသံကိုလည်း ဗီဒီယိုထဲ တိုက်ရိုက်ထည့်နိုင်ပါတယ်။

Run these commands from HookMotion with Node 24, Git, FFmpeg and ffprobe on PATH. The mixer alone needs only Node and FFmpeg. Keep the models and recordings outside your public repository.

## 1. Install the local voice engine

```sh
npm ci
git clone https://github.com/kowinhtike/SagaPyaw.git ../SagaPyaw
git -C ../SagaPyaw checkout ec87ab2f32c1139ab11f39d283e1550ffed0e1c3
npm ci --prefix ../SagaPyaw --omit=dev
node ../SagaPyaw/tools/fetch_models.mjs ko-banyar thazin
```

Download only the voices you need. Each needs about 181 MiB. The four presets are `ko-banyar`, `thazin`, `shoon` and `htet-myat`. If a download stops early, rerun the fetch command with `--force` for that voice. Set `HOOKMOTION_NARA_MODELS` to use a different directory containing one folder per voice with `encoder.onnx`, `decoder.onnx` and `voice.json`.

## 2. Record each line

Edit [the dialogue example](dialogue.example.json) in UTF-8. Give each line a unique lowercase ID and use the same preset for each character. Unicode is the default. Set `"encoding": "zawgyi"` only for Zawgyi input. English phrases use the eSpeak NG pronunciation frontend.

```sh
node speech/synthesize.mjs ../SagaPyaw speech/dialogue.example.json ../takes
```

The script writes or replaces a mono WAV per ID and prints each duration. Listen to the takes before placing them. Shorten a line or allow more time if a speaker runs past a cut.

## 3. Mix the film

Use [the cue example](cues.example.json) with your WAV files. Paths are relative to the manifest. You can point any cue to a recorded WAV. Use a film with music and effects already mixed in.

```sh
node speech/mix.mjs crossing.mp4 speech/cues.example.json ../dubbed.mp4
```

All times are seconds. `start` sets the movie time, `offset` skips the start of the source, and `duration` caps the finished line. `speed` changes pace from 0.5 to 2 with pitch preservation. `gain` is a linear multiplier from 0 to 4. Set `fadeIn` and `fadeOut` for short transitions. The mixer copies the picture, lowers the existing soundtrack during speech and writes AAC audio. Use a separate output path.

## 4. Check a take with Myanmar ASR

Download the [ONNX graph](https://huggingface.co/thura2/freococo-myanmar-asr-onnx/resolve/e5041e673745d9fcd62872710820c22d8ccb9307/freococo.onnx) and [vocabulary](https://huggingface.co/thura2/freococo-myanmar-asr-onnx/resolve/e5041e673745d9fcd62872710820c22d8ccb9307/vocab.json) into `../myanmar-asr` with their original filenames.

```sh
node speech/transcribe.mjs ../SagaPyaw ../myanmar-asr ../takes/guide.wav
```

The script resamples to mono at 16 kHz and prints the decoded syllables. Check an isolated line against the script. Recognition errors are possible, especially on names and short phrases. Review timing and delivery by ear.

## Credits

- [Nara Mini v1](https://huggingface.co/YeeNyunn/nara-mini-v1) by YeeNyunn / Nara Audio, based on [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) by hexgrad. Apache 2.0.
- [SagaPyaw](https://github.com/kowinhtike/SagaPyaw) by kowinhtike, Apache 2.0. Its Node entry point uses the WASM backend of Microsoft's [ONNX Runtime Web](https://github.com/microsoft/onnxruntime), MIT.
- [phonemizer.js](https://github.com/xenova/phonemizer.js) by Xenova, Apache 2.0, with [eSpeak NG](https://github.com/espeak-ng/espeak-ng), GPL v3.
- [Rabbit Converter](https://github.com/Rabbit-Converter/Rabbit) via [rabbit-node](https://www.npmjs.com/package/rabbit-node), MIT.
- [Myanmar ASR](https://huggingface.co/freococo/myanmar_asr) by freococo and [ONNX export](https://huggingface.co/thura2/freococo-myanmar-asr-onnx) by thura2, Apache 2.0.
