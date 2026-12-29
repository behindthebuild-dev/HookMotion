#!/usr/bin/env python3
"""
explainer-video · core/audio/synth_audio.py
100% Pure-Code Procedural Foley SFX (MIT).
Zero sample packs or external API keys required — generates 48kHz stereo WAVs via NumPy & SciPy.
"""

import argparse
import json
import math
import os
import wave
import numpy as np
from scipy import signal

SR = 48000


def soft_clip(x: np.ndarray, drive: float = 1.0) -> np.ndarray:
    return np.tanh(x * drive)


def adsr_env(n: int, attack: float, decay: float, sustain: float, release: float) -> np.ndarray:
    a = max(1, int(attack * SR))
    d = max(1, int(decay * SR))
    r = max(1, int(release * SR))
    s_len = max(0, n - a - d - r)
    if a + d + r > n:
        scale = n / float(a + d + r)
        a = max(1, int(a * scale))
        d = max(1, int(d * scale))
        r = max(1, n - a - d)
        s_len = 0
    env = np.concatenate([
        np.linspace(0.0, 1.0, a, endpoint=False),
        np.linspace(1.0, sustain, d, endpoint=False),
        np.full(s_len, sustain),
        np.linspace(sustain, 0.0, r, endpoint=True),
    ])
    if len(env) < n:
        env = np.pad(env, (0, n - len(env)))
    return env[:n]


def stereo_pan(mono: np.ndarray, pan: float = 0.0) -> np.ndarray:
    """Equal-power stereo panner (-1.0 left .. +1.0 right)."""
    angle = (np.clip(pan, -1.0, 1.0) + 1.0) * (math.pi / 4.0)
    left = mono * math.cos(angle)
    right = mono * math.sin(angle)
    return np.stack([left, right], axis=-1)


# ---------------------------------------------------------------------------
# 14 Studio Foley Sound Effects
# ---------------------------------------------------------------------------

def synth_sfx(kind: str, seed: int = 42, pan: float = 0.0) -> np.ndarray:
    rng = np.random.default_rng(seed)
    k = kind.lower().strip()

    if k == "whoosh":
        dur = 0.36
        n = int(dur * SR)
        noise = rng.standard_normal(n)
        b, a = signal.butter(3, [220 / (SR / 2), 2600 / (SR / 2)], btype="band")
        swept = signal.lfilter(b, a, noise)
        t = np.linspace(0, 1, n)
        env = np.sin(np.pi * t) ** 1.8
        # Subtle stereo motion
        left = swept * env * np.linspace(1.0, 0.45, n)
        right = swept * env * np.linspace(0.45, 1.0, n)
        return np.stack([left, right], axis=-1) * 0.34

    if k == "pop":
        dur = 0.11
        n = int(dur * SR)
        t = np.arange(n) / SR
        freq = 160 + 460 * np.exp(-t * 42)
        phase = 2 * np.pi * np.cumsum(freq) / SR
        sig = np.sin(phase) * np.exp(-t * 32)
        return stereo_pan(sig * 0.42, pan)

    if k in ("click", "ui_click"):
        dur = 0.045
        n = int(dur * SR)
        t = np.arange(n) / SR
        sig = (np.sin(2 * np.pi * 1850 * t) * 0.65 + np.sin(2 * np.pi * 3400 * t) * 0.35) * np.exp(-t * 130)
        return stereo_pan(sig * 0.35, pan)

    if k in ("keystroke", "typewriter"):
        dur = 0.055
        n = int(dur * SR)
        t = np.arange(n) / SR
        burst = rng.standard_normal(n) * np.exp(-t * 170)
        b, a = signal.butter(2, [900 / (SR / 2), 5500 / (SR / 2)], btype="band")
        sig = signal.lfilter(b, a, burst) + np.sin(2 * np.pi * 920 * t) * np.exp(-t * 140) * 0.3
        return stereo_pan(sig * 0.32, pan)

    if k in ("marker", "highlighter"):
        dur = 0.28
        n = int(dur * SR)
        t = np.linspace(0, 1, n)
        noise = rng.standard_normal(n)
        b, a = signal.butter(2, [1600 / (SR / 2), 6200 / (SR / 2)], btype="band")
        felt = signal.lfilter(b, a, noise) * (np.sin(np.pi * t) ** 0.7)
        return stereo_pan(felt * 0.18, pan)

    if k == "riser":
        dur = 0.85
        n = int(dur * SR)
        t = np.linspace(0, 1, n)
        freq = 140 * (4.2 ** (t ** 1.7))
        phase = 2 * np.pi * np.cumsum(freq) / SR
        noise = rng.standard_normal(n)
        b, a = signal.butter(2, [400 / (SR / 2), 4500 / (SR / 2)], btype="band")
        shimmer = signal.lfilter(b, a, noise) * (t ** 2.2) * 0.35
        sig = (np.sin(phase) * 0.55 + shimmer) * (t ** 1.6) * np.linspace(1.0, 0.0, n) ** 0.12
        return stereo_pan(sig * 0.32, pan)

    if k in ("sub_drop", "impact", "stomp"):
        dur = 0.58
        n = int(dur * SR)
        t = np.arange(n) / SR
        freq = 44 + 125 * np.exp(-t * 19)
        phase = 2 * np.pi * np.cumsum(freq) / SR
        punch = rng.standard_normal(n) * np.exp(-t * 85) * 0.25
        sig = soft_clip(np.sin(phase) * np.exp(-t * 6.2) + punch, 1.35)
        return stereo_pan(sig * 0.48, pan)

    if k == "chime":
        dur = 0.65
        n = int(dur * SR)
        t = np.arange(n) / SR
        sig = (
            np.sin(2 * np.pi * 880 * t) * 0.55
            + np.sin(2 * np.pi * 1318.5 * t) * 0.30
            + np.sin(2 * np.pi * 1760 * t) * 0.15
        ) * np.exp(-t * 5.8)
        return stereo_pan(sig * 0.30, pan)

    if k == "radar_ping":
        dur = 0.52
        n = int(dur * SR)
        t = np.arange(n) / SR
        sig = np.sin(2 * np.pi * 1480 * t) * np.exp(-t * 7.5) * (1 - np.exp(-t * 250))
        return stereo_pan(sig * 0.28, pan)

    if k in ("paper_flip", "paper"):
        dur = 0.19
        n = int(dur * SR)
        t = np.linspace(0, 1, n)
        noise = rng.standard_normal(n)
        b, a = signal.butter(2, [1200 / (SR / 2), 7500 / (SR / 2)], btype="band")
        crisp = signal.lfilter(b, a, noise) * np.exp(-((t - 0.22) ** 2) / 0.035)
        return stereo_pan(crisp * 0.26, pan)

    if k == "data_tick":
        dur = 0.032
        n = int(dur * SR)
        t = np.arange(n) / SR
        sig = np.sin(2 * np.pi * 2450 * t) * np.exp(-t * 210)
        return stereo_pan(sig * 0.22, pan)

    if k == "glitch":
        dur = 0.14
        n = int(dur * SR)
        t = np.arange(n) / SR
        sq = np.sign(np.sin(2 * np.pi * (320 + 900 * ((t * 37) % 1)) * t))
        sig = sq * np.exp(-t * 18)
        return stereo_pan(sig * 0.20, pan)

    if k == "shutter":
        dur = 0.12
        n = int(dur * SR)
        t = np.arange(n) / SR
        c1 = rng.standard_normal(n) * np.exp(-t * 160)
        c2 = np.roll(rng.standard_normal(n) * np.exp(-t * 180), int(0.042 * SR))
        c2[: int(0.042 * SR)] = 0
        return stereo_pan((c1 + c2) * 0.25, pan)

    # Default: stamp
    dur = 0.26
    n = int(dur * SR)
    t = np.arange(n) / SR
    thud = np.sin(2 * np.pi * (65 + 180 * np.exp(-t * 38)) * t) * np.exp(-t * 16)
    snap = rng.standard_normal(n) * np.exp(-t * 95) * 0.45
    return stereo_pan(soft_clip(thud + snap, 1.4) * 0.42, pan)


# ---------------------------------------------------------------------------
def write_wav_stereo(path: str, audio: np.ndarray):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    clipped = np.clip(audio, -0.99, 0.99)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


