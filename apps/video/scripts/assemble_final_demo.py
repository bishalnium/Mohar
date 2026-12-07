"""
Mohar Final Hybrid Demo Assembler
Takes the newly rendered Remotion Explainer (videos/explainer.mp4) plus the user's
4 raw live screen/mobile recordings in videos/clips/ (clip1.mp4 .. clip4.mp4),
synthesizes matching en-US-AndrewMultilingualNeural voiceovers for each clip,
automatically time-matches (speeds up or adjusts) every clip to its exact voiceover
duration at 1920x1080 30fps (cleanly framing vertical phone captures on an obsidian
canvas), and stitches:
  1) videos/mohar-final-demo.mp4 (Full Explainer + 4 Voiced Live Clips)
  2) videos/mohar-x-60s.mp4      (Punchy 60s Highlight Cut for X / Twitter)
"""

import asyncio
import json
import subprocess
import sys
from pathlib import Path

import edge_tts

VOICE = "en-US-AndrewMultilingualNeural"
ROOT = Path(__file__).resolve().parents[3]
VIDEOS_DIR = ROOT / "videos"
CLIPS_DIR = VIDEOS_DIR / "clips"
WORK_DIR = VIDEOS_DIR / "_assembly"

LIVE_CLIPS = [
    {
        "id": "clip1",
        "file": "clip1.mp4",
        "label": "LIVE DEMO 01 · SELF AGENT ID #289 & SIBLING #291 SYBIL BLOCK",
        "voiceover": (
            "First, on Mohar live on Celo Mainnet, an unsigned bot is immediately blocked with HTTP 403 before prices are revealed. "
            "Next, Self Agent ID number 289 — verified on-chain via an Indian e-Aadhaar zero-knowledge proof — unlocks NeuralNest's discounted developer kit and settles point-zero-zero-two USDC gaslessly on Celoscan. "
            "When sibling agent number 291 from the exact same human tries to claim a second rebate, Mohar catches the shared ZK nullifier and blocks it with HTTP 429 before any payment settles."
        ),
    },
    {
        "id": "clip2",
        "file": "clip2.mp4",
        "label": "LIVE DEMO 02 · AGENT VAULT BLACKOUT, CAP REFUSAL & USEBUY.AI TX",
        "voiceover": (
            "Second, inside Agent Vault on Celo Mainnet, Mohar authenticates into Hacker News using inert mock tokens under full blackout redaction — the AI never sees a raw password or card number. "
            "When a request exceeds its spending cap, Agent Vault refuses it with price-over-max and zero spend. "
            "With owner approval, our funded Agent Vault wallet settles point-zero-zero-five USDC on Celoscan to buy live Reddit market intelligence from usebuy.ai."
        ),
    },
    {
        "id": "clip3",
        "file": "clip3.mp4",
        "label": "LIVE DEMO 03 · GEMINI AI FIREWALL + ANDROID 120 FPS FINGERPRINT 2FA",
        "voiceover": (
            "Third, watch what happens when a hostile prompt injection tries to force a 199-dollar upsell on an untrusted host. "
            "Gemini 3.5 Flash-Lite flags it as a critical threat and pauses checkout at HTTP 202. "
            "Instantly, Mohar's native 120 FPS Kotlin Compose Android companion app pops a hardware BiometricPrompt sheet — one tap on Reject and Freeze locks the entire agent globally with HTTP 423."
        ),
    },
    {
        "id": "clip4",
        "file": "clip4.mp4",
        "label": "LIVE DEMO 04 · NEURALNEST STOREFRONT, PROOF LEDGER & VERIFY:MAINNET",
        "voiceover": (
            "Finally, NeuralNest Developer Desk lists real discounted developer kits on Mohar Store with live two-basis-point Textile FX quotes and stored license delivery. "
            "Every receipt lives on our public Proof Ledger, and any judge can verify all four Celo Mainnet transactions, ERC-8004 identity 10307, and Self Agents 289 and 291 in seconds with npm run verify:mainnet."
        ),
    },
]


def run(cmd: list[str]) -> str:
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Command failed ({res.returncode}): {' '.join(cmd)}\n{res.stderr[-800:]}")
    return res.stdout.strip()


def probe_video(path: Path) -> tuple[float, int, int]:
    out = run(
        [
            "ffprobe",
            "-v",
            "error",
            "-select_streams",
            "v:0",
            "-show_entries",
            "stream=width,height:format=duration",
            "-of",
            "json",
            str(path),
        ]
    )
    info = json.loads(out)
    dur = float(info["format"]["duration"])
    st = info["streams"][0]
    return dur, int(st["width"]), int(st["height"])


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


async def synth_voice(text: str, out_wav: Path) -> float:
    raw_mp3 = out_wav.with_suffix(".raw.mp3")
    comm = edge_tts.Communicate(text, voice=VOICE, rate="+4%")
    await comm.save(str(raw_mp3))
    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(raw_mp3),
            "-af",
            "silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_silence=0.05:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5:LRA=11,apad=pad_dur=0.45",
            "-ar",
            "48000",
            "-ac",
            "2",
            str(out_wav),
        ]
    )
    raw_mp3.unlink(missing_ok=True)
    return probe_duration(out_wav)


async def main() -> None:
    WORK_DIR.mkdir(parents=True, exist_ok=True)
    explainer_path = VIDEOS_DIR / "explainer.mp4"
    if not explainer_path.exists():
        raise FileNotFoundError(f"Missing {explainer_path}")

    # Normalize explainer to identical stream params (1920x1080 30fps h264 yuv420p + aac 48k stereo)
    norm_explainer = WORK_DIR / "00_explainer.mp4"
    run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(explainer_path),
            "-vf",
            "scale=1920:1080:force_original_aspect_ratio=decrease,pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#070B12,fps=30,format=yuv420p",
            "-c:v",
            "libx264",
            "-preset",
            "medium",
            "-crf",
            "18",
            "-c:a",
            "aac",
            "-ar",
            "48000",
            "-ac",
            "2",
            "-b:a",
            "192k",
            str(norm_explainer),
        ]
    )

    assembled_segments = [norm_explainer]
    x_highlights = []

    for idx, spec in enumerate(LIVE_CLIPS, start=1):
        src = CLIPS_DIR / spec["file"]
        if not src.exists():
            # Allow any matching extension (.mkv, .mov, .webm)
            matches = list(CLIPS_DIR.glob(f"{spec['id']}.*"))
            if matches:
                src = matches[0]
            else:
                print(f"[SKIP] Missing {src} — place your recording there to include {spec['id']}.")
                continue

        vo_wav = WORK_DIR / f"{spec['id']}_vo.wav"
        vo_dur = await synth_voice(spec["voiceover"], vo_wav)
        vid_dur, w, h = probe_video(src)

        # Compute exact speed ratio so the entire raw clip fits vo_dur cleanly
        pts_factor = vo_dur / max(vid_dur, 0.1)
        speed_x = vid_dur / max(vo_dur, 0.1)
        print(
            f"[{spec['id']}] raw={vid_dur:.2f}s ({w}x{h}) -> vo={vo_dur:.2f}s (speed={speed_x:.2f}x)"
        )

        # Fit cleanly inside 1920x1080 obsidian canvas (handles both desktop 16:9 and portrait phone recordings!)
        vf = (
            f"setpts={pts_factor:.6f}*PTS,"
            "scale=1920:1080:force_original_aspect_ratio=decrease,"
            "pad=1920:1080:(ow-iw)/2:(oh-ih)/2:color=#070B12,"
            "fps=30,format=yuv420p"
        )
        out_seg = WORK_DIR / f"{idx:02d}_{spec['id']}.mp4"
        run(
            [
                "ffmpeg",
                "-y",
                "-i",
                str(src),
                "-i",
                str(vo_wav),
                "-map",
                "0:v:0",
                "-map",
                "1:a:0",
                "-vf",
                vf,
                "-c:v",
                "libx264",
                "-preset",
                "medium",
                "-crf",
                "18",
                "-c:a",
                "aac",
                "-ar",
                "48000",
                "-ac",
                "2",
                "-b:a",
                "192k",
                "-t",
                f"{vo_dur:.3f}",
                str(out_seg),
            ]
        )
        assembled_segments.append(out_seg)
        x_highlights.append(out_seg)

    concat_list = WORK_DIR / "concat.txt"
    concat_list.write_text(
        "\n".join(f"file '{p.as_posix()}'" for p in assembled_segments) + "\n",
        encoding="utf-8",
    )
    final_out = VIDEOS_DIR / "mohar-final-demo.mp4"
    run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_list),
            "-c",
            "copy",
            str(final_out),
        ]
    )
    print(f"\nDONE! Master hybrid demo saved: {final_out} ({probe_duration(final_out):.1f}s)")

    if x_highlights:
        x_list = WORK_DIR / "x_concat.txt"
        x_list.write_text(
            "\n".join(f"file '{p.as_posix()}'" for p in x_highlights) + "\n",
            encoding="utf-8",
        )
        x_out = VIDEOS_DIR / "mohar-x-60s.mp4"
        run(
            [
                "ffmpeg",
                "-y",
                "-f",
                "concat",
                "-safe",
                "0",
                "-i",
                str(x_list),
                "-c",
                "copy",
                str(x_out),
            ]
        )
        print(f"DONE! X / Twitter live demo highlight saved: {x_out} ({probe_duration(x_out):.1f}s)")


if __name__ == "__main__":
    asyncio.run(main())
