import asyncio
import json
import math
import random
import struct
import subprocess
import wave
from pathlib import Path

import edge_tts

VOICES = [
    "en-US-AndrewMultilingualNeural",
    "en-US-AndrewNeural",
    "en-US-GuyNeural",
]
RATE = "+0%"
FPS = 30

ROOT = Path(__file__).resolve().parents[3]
VIDEO_DIR = ROOT / "apps" / "video"
PUBLIC_AUDIO = VIDEO_DIR / "public" / "audio"
OUT_VIDEOS = ROOT / "videos"

SEGMENTS = [
    {
        "id": "act1_q1",
        "act": 1,
        "beat": 1,
        "padBeforeSec": 0.30,
        "padAfterSec": 0.40,
        "text": "Why do online stores block AI shopping agents? Because bot farms spin up thousands of fake wallets and drain every member discount in seconds.",
        "captions": [
            "Why do online stores block AI shopping agents?",
            "Bot farms spin up thousands of fake wallets and drain discounts in seconds.",
        ],
    },
    {
        "id": "act1_q2",
        "act": 1,
        "beat": 2,
        "padBeforeSec": 0.25,
        "padAfterSec": 0.40,
        "text": "And why are real people afraid to let AI shop for them? Because giving an AI your password, card, or wallet key is one trick away from losing everything.",
        "captions": [
            "And why are people afraid to let AI shop for them?",
            "Giving an AI raw passwords or cards is one trick away from draining your wallet.",
        ],
    },
    {
        "id": "act1_q3",
        "act": 1,
        "beat": 3,
        "padBeforeSec": 0.25,
        "padAfterSec": 0.40,
        "text": "What if one cryptographic seal proved you're a real human — and protected every dollar your agent spends?",
        "captions": [
            "What if one seal proved you're a real human",
            "and protected every dollar your agent spends?",
        ],
    },
    {
        "id": "act2_problem",
        "act": 2,
        "beat": 1,
        "padBeforeSec": 0.30,
        "padAfterSec": 0.45,
        "text": "Today, AI commerce is stuck on both sides. Merchants can't tell real human buyers from bot farms, and buyers can't trust AI agents with raw passwords, cards, or unlimited budgets.",
        "captions": [
            "AI commerce is stuck on both sides of checkout.",
            "Sellers can't tell real human buyers from bot farms.",
            "Buyers can't trust AI with raw passwords or unlimited wallets.",
        ],
    },
    {
        "id": "act3_solution",
        "act": 3,
        "beat": 1,
        "padBeforeSec": 0.30,
        "padAfterSec": 0.45,
        "text": "Meet Mohar — live on Celo Mainnet across Web and native Android. Mohar gives merchants one-per-human member pricing that bots can't fake, and gives buyers zero-secret checkout with instant fingerprint approval on their phone.",
        "captions": [
            "Meet Mohar — live on Celo Mainnet across Web & Android.",
            "1-per-human member pricing that bots and clones can't fake.",
            "Zero-secret checkout with instant phone fingerprint approval.",
        ],
    },
    {
        "id": "act4_how_it_works",
        "act": 4,
        "beat": 1,
        "padBeforeSec": 0.30,
        "padAfterSec": 0.45,
        "text": "Every order passes through Mohar's AI firewall and five live safety checks. Safe purchases finish automatically inside Agent Vault — so your AI never sees a password or card number. Anything over budget or suspicious freezes instantly and pops a real fingerprint prompt on your Android phone.",
        "captions": [
            "Mohar's AI firewall checks every purchase across 5 live guards.",
            "Safe orders finish via Agent Vault — zero passwords or cards exposed.",
            "Suspicious orders freeze and pop a fingerprint prompt on Android.",
        ],
    },
    {
        "id": "act5_core_mechanism",
        "act": 5,
        "beat": 1,
        "padBeforeSec": 0.30,
        "padAfterSec": 0.45,
        "text": "Under the hood on Celo Mainnet, four layers work as one. Self Agent ID proves one unique human per discount and stops duplicate agents cold. Agent Vault hides every secret behind strict spend caps. Our native Android app adds real hardware fingerprint control. And Celo stablecoins settle instant local-currency rebates at a fraction of card fees.",
        "captions": [
            "Self Agent ID: 1 unique human per deal — bots & clones stopped.",
            "Agent Vault: zero-secret logins, strict caps & live Celo payments.",
            "Android Guardian: hardware fingerprint approval & 1-tap freeze.",
            "Celo Mainnet: gasless stablecoin payments & 2 bps local rebates.",
        ],
    },
    {
        "id": "act6_architecture",
        "act": 6,
        "beat": 1,
        "padBeforeSec": 0.30,
        "padAfterSec": 0.40,
        "text": "Web storefront, native Android app, AI firewall, and live Celo Mainnet settlement — all synchronized in real time and independently verifiable with one command.",
        "captions": [
            "Web Storefront + Native Android App + AI Firewall + Celo Mainnet.",
            "Synchronized in real time and verifiable with one command.",
        ],
    },
    {
        "id": "act6_live_demo",
        "act": 6,
        "beat": 2,
        "padBeforeSec": 0.25,
        "padAfterSec": 0.70,
        "text": "Zero leaked passwords. Zero bot farms. Zero surprise charges. Now let's see Mohar live on Celo Mainnet.",
        "captions": [
            "Zero leaked passwords. Zero bot farms. Zero surprise charges.",
            "Now let's watch Mohar live on Celo Mainnet.",
        ],
    },
]


def run(cmd: list[str]) -> str:
    res = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return res.stdout.strip()


def probe_duration(path: Path) -> float:
    out = run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ]
    )
    return float(out)


def fmt_srt_time(seconds: float) -> str:
    ms = int(round(max(0.0, seconds) * 1000))
    hrs = ms // 3600000
    ms %= 3600000
    mins = ms // 60000
    ms %= 60000
    secs = ms // 1000
    ms %= 1000
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{ms:03d}"


def generate_ambient_bed(dest: Path, total_sec: float) -> None:
    sr = 48000
    n_samples = int((total_sec + 2.0) * sr)
    raw_wav = dest.with_suffix(".raw.wav")
    freqs = [(65.41, 0.36), (98.00, 0.24), (130.81, 0.16), (146.83, 0.10)]
    with wave.open(str(raw_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        chunk = 48000
        for start in range(0, n_samples, chunk):
            end = min(n_samples, start + chunk)
            frames = bytearray()
            for i in range(start, end):
                t = i / sr
                lfo_l = 0.78 + 0.22 * math.sin(2.0 * math.pi * 0.08 * t)
                lfo_r = 0.78 + 0.22 * math.sin(2.0 * math.pi * 0.08 * t + 1.1)
                fade_in = min(1.0, t / 2.2)
                fade_out = min(1.0, max(0.0, (n_samples - i) / (2.5 * sr)))
                env = fade_in * fade_out
                val_l = 0.0
                val_r = 0.0
                for idx, (f, amp) in enumerate(freqs):
                    val_l += amp * math.sin(2.0 * math.pi * f * t)
                    val_r += amp * math.sin(2.0 * math.pi * (f * (1.0 + 0.0012 * (idx + 1))) * t + 0.4)
                s_l = int(max(-32767, min(32767, val_l * lfo_l * env * 2200)))
                s_r = int(max(-32767, min(32767, val_r * lfo_r * env * 2200)))
                frames += struct.pack("<hh", s_l, s_r)
            wf.writeframes(frames)

    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(raw_wav),
            "-af",
            "lowpass=f=260,volume=-6dB",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(dest),
        ]
    )
    raw_wav.unlink(missing_ok=True)


def generate_whoosh(dest: Path) -> None:
    sr = 48000
    dur = 0.42
    n_samples = int(dur * sr)
    raw_wav = dest.with_suffix(".raw.wav")
    rng = random.Random(42)
    with wave.open(str(raw_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        frames = bytearray()
        for i in range(n_samples):
            p = i / n_samples
            env = math.sin(math.pi * p) ** 2.2
            sweep = math.sin(2.0 * math.pi * (140.0 + 360.0 * p) * (i / sr))
            noise = rng.uniform(-1.0, 1.0)
            s = int(max(-32767, min(32767, (0.45 * sweep + 0.55 * noise) * env * 4200)))
            frames += struct.pack("<hh", s, s)
        wf.writeframes(frames)

    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(raw_wav),
            "-af",
            "bandpass=f=420:width_type=h:w=360,volume=-10dB",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(dest),
        ]
    )
    raw_wav.unlink(missing_ok=True)


async def synthesize_with_retry(text: str, out_mp3: Path) -> str:
    last_err: Exception | None = None
    for voice in VOICES:
        for attempt in range(3):
            try:
                comm = edge_tts.Communicate(text, voice=voice, rate=RATE)
                await asyncio.wait_for(comm.save(str(out_mp3)), timeout=22.0)
                if out_mp3.exists() and out_mp3.stat().st_size > 1000:
                    return voice
            except Exception as err:
                last_err = err
                await asyncio.sleep(1.2 * (attempt + 1))
    raise RuntimeError(f"TTS synthesis failed across voices: {last_err}")


async def synth_all() -> None:
    PUBLIC_AUDIO.mkdir(parents=True, exist_ok=True)
    OUT_VIDEOS.mkdir(parents=True, exist_ok=True)

    manifest_segments = []
    srt_entries = []
    srt_idx = 1
    cursor_frame = 0
    used_voice = VOICES[0]

    for seg in SEGMENTS:
        raw_mp3 = PUBLIC_AUDIO / f"{seg['id']}.raw.mp3"
        final_wav = PUBLIC_AUDIO / f"{seg['id']}.wav"

        used_voice = await synthesize_with_retry(seg["text"], raw_mp3)
        await asyncio.sleep(0.35)

        run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(raw_mp3),
                "-af",
                "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11",
                "-ar",
                "48000",
                "-ac",
                "2",
                str(final_wav),
            ]
        )
        raw_mp3.unlink(missing_ok=True)

        speech_sec = probe_duration(final_wav)
        pad_before = seg["padBeforeSec"]
        pad_after = seg["padAfterSec"]
        total_sec = pad_before + speech_sec + pad_after
        if seg["id"] == "act6_live_demo" and total_sec < 4.2:
            pad_after += 4.2 - total_sec
            total_sec = 4.2

        duration_frames = max(30, int(math.ceil(total_sec * FPS)))
        audio_start_frame = int(round(pad_before * FPS))
        speech_frames = int(round(speech_sec * FPS))

        captions = seg["captions"]
        total_chars = sum(len(c) for c in captions) or 1
        cue_cursor_sec = pad_before
        caption_cues = []
        for c_idx, line in enumerate(captions):
            share = (len(line) / total_chars) * speech_sec
            c_start = cue_cursor_sec
            c_end = pad_before + speech_sec if c_idx == len(captions) - 1 else cue_cursor_sec + share
            caption_cues.append(
                {
                    "text": line,
                    "startFrame": int(round(c_start * FPS)),
                    "endFrame": int(round(c_end * FPS)),
                }
            )
            global_start = (cursor_frame / FPS) + c_start
            global_end = (cursor_frame / FPS) + c_end
            srt_entries.append(
                f"{srt_idx}\n{fmt_srt_time(global_start)} --> {fmt_srt_time(global_end)}\n{line}\n"
            )
            srt_idx += 1
            cue_cursor_sec = c_end

        manifest_segments.append(
            {
                "id": seg["id"],
                "act": seg["act"],
                "beat": seg["beat"],
                "audioFile": f"audio/{seg['id']}.wav",
                "startFrame": cursor_frame,
                "durationFrames": duration_frames,
                "audioStartFrame": audio_start_frame,
                "speechFrames": speech_frames,
                "speechDurationSec": round(speech_sec, 3),
                "totalDurationSec": round(duration_frames / FPS, 3),
                "captions": caption_cues,
            }
        )
        cursor_frame += duration_frames
        print(f"Synthesized {seg['id']}: speech={speech_sec:.2f}s, seq={duration_frames}f ({duration_frames/FPS:.2f}s)")

    total_sec = cursor_frame / FPS
    generate_ambient_bed(PUBLIC_AUDIO / "ambient-bed.wav", total_sec)
    generate_whoosh(PUBLIC_AUDIO / "whoosh.wav")

    manifest = {
        "fps": FPS,
        "width": 1920,
        "height": 1080,
        "voice": used_voice,
        "totalFrames": cursor_frame,
        "totalDurationSec": round(total_sec, 3),
        "ambientFile": "audio/ambient-bed.wav",
        "whooshFile": "audio/whoosh.wav",
        "segments": manifest_segments,
    }

    manifest_path = VIDEO_DIR / "src" / "audio-manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    srt_path = OUT_VIDEOS / "explainer.srt"
    srt_path.write_text("\n".join(srt_entries), encoding="utf-8")

    print(f"\nDONE! Total duration: {total_sec:.2f}s ({cursor_frame} frames @ {FPS}fps)")


if __name__ == "__main__":
    asyncio.run(synth_all())
