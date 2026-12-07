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
        "label": "LIVE DEMO 01 · REAL HUMAN PROOF & ANTI-SYBIL BLOCK",
        "voiceover": (
            "First, watch Mohar stop bots and duplicate accounts live on Celo Mainnet. "
            "An unverified bot is turned away immediately before prices are even shown. "
            "Next, a verified human agent unlocks the member discount and settles a real gasless USDC payment on Celoscan. "
            "When a second agent belonging to the exact same human tries to double-claim, Mohar recognizes the shared human proof and blocks it before any payment happens."
        ),
    },
    {
        "id": "clip2",
        "file": "clip2.mp4",
        "label": "LIVE DEMO 02 · ZERO-SECRET AGENT VAULT & SPEND CAP",
        "voiceover": (
            "Second, inside Agent Vault on Celo Mainnet, Mohar signs into a live website using placeholder tokens under full blackout redaction — the AI never sees a real password or card number. "
            "When a request goes over its spending cap, Agent Vault blocks it immediately with zero money spent. "
            "With owner approval, our funded Agent Vault wallet settles a live USDC payment on Celoscan for real market intelligence."
        ),
    },
    {
        "id": "clip3",
        "file": "clip3.mp4",
        "label": "LIVE DEMO 03 · AI FIREWALL & ANDROID FINGERPRINT FREEZE",
        "voiceover": (
            "Third, watch what happens when a hostile prompt injection tries to sneak a 199-dollar charge past your agent. "
            "Safe small purchases clear automatically, while Mohar's AI firewall catches the attack instantly and holds the checkout for phone confirmation. "
            "One tap on Reject and Freeze from the paired Motorola Android app locks the entire agent globally with an HTTP 423 kill-switch."
        ),
    },
    {
        "id": "clip4",
        "file": "clip4.mp4",
        "label": "LIVE DEMO 04 · STOREFRONT, LOCAL REBATES & ON-CHAIN VERIFY",
        "voiceover": (
            "Finally, merchants can list member deals on Mohar Store with instant local-currency rebates and real license delivery. "
            "Every transaction is logged publicly on our Proof Ledger, and anyone can verify all four Celo Mainnet transactions and both Self human proofs in seconds with one command."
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
            "fast",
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
