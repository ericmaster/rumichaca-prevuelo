#!/usr/bin/env python3
"""Render rec.json + frames/ into a narrated MP4 with a dedicated bottom subtitle band.

Derived from /workspace/hackathon-kit/tools/narrated-video/render_demo.py:
  python3 docs/video/render_band.py WORKDIR AUDIO_DIR out.mp4 [--font Inter] [--fps 30] [--beats-json beats.json] [--band-height 140]

- App capture is VW x VH (e.g. 1920x940); zoom/pan crops strictly inside VW x VH.
- Adds a bottom #111827 band of band_height (default 1080 - VH) without stretching frames.
- Renders ASS subtitles (PlayRes OUT_W x OUT_H, BorderStyle=1, no opaque box) inside the bottom band.
"""
import argparse
import bisect
import json
import os
import subprocess
from PIL import Image


def escape_ass_text(s: str) -> str:
    return s.replace("{", "(").replace("}", ")")


def escape_ffmpeg_filter_path(p: str) -> str:
    return p.replace("\\", "\\\\").replace(":", "\\:").replace("'", "\\'")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("work")
    ap.add_argument("audio")
    ap.add_argument("out")
    ap.add_argument("--font", default="Inter")
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--beats-json")
    ap.add_argument("--zoom-dur", type=float, default=0.8)
    ap.add_argument("--extra-zoom", help="JSON [{vt,s,cx,cy,d}] video-time zoom keys")
    ap.add_argument("--band-height", type=int, default=None, help="Bottom subtitle band height in px (default 1080-VH)")
    A = ap.parse_args()

    J = lambda *p: os.path.join(A.work, *p)
    with open(J("rec.json"), encoding="utf-8") as fh:
        R = json.load(fh)

    T0 = R["T0"]
    VW, VH = int(R["VW"]), int(R["VH"])
    band_h = (1080 - VH) if A.band_height is None else A.band_height
    if band_h < 0:
        raise SystemExit(f"invalid --band-height {band_h} (must be >= 0)")
    OUT_W, OUT_H = VW, VH + band_h

    fr = R["frames"]
    fts = [f[0] - T0 for f in fr]
    ev = [dict(e, t=e["t"] - T0) for e in R["ev"]]
    beats = [e for e in ev if e["type"] == "beat"]
    TE = [e for e in ev if e["type"] == "end"][0]["t"]
    TS = beats[0]["t"] - 0.35
    FPS = A.fps
    D = A.zoom_dur
    dur = TE - TS

    zk = [(e["t"], e["s"], e["cx"], e["cy"], D) for e in ev if e["type"] == "zoom"]
    if A.extra_zoom:
        with open(A.extra_zoom, encoding="utf-8") as fh:
            zk += [(z["vt"] + TS, z["s"], z["cx"], z["cy"], z.get("d", D)) for z in json.load(fh)]
    zk.sort()

    def rect(s, cx, cy):
        w, h = VW / s, VH / s
        return (min(max(cx - w / 2, 0), VW - w), min(max(cy - h / 2, 0), VH - h), w)

    ease = lambda u: u * u * (3 - 2 * u) if u < 1 else 1

    def state_at(t):
        s = (0.0, 0.0, float(VW))
        pt = pg = None
        pd = D
        for kt, ks, kx, ky, kd in zk:
            if kt > t:
                break
            if pg is not None:
                u = ease(min(1, (kt - pt) / pd))
                s = tuple(a + (b - a) * u for a, b in zip(s, pg))
            pt, pg, pd = kt, rect(ks, kx, ky), kd
        if pg is not None:
            u = ease(min(1, (t - pt) / pd))
            s = tuple(a + (b - a) * u for a, b in zip(s, pg))
        return s

    # Audio
    ain, filt = [], []
    for i, b in enumerate(beats):
        ain += ["-i", os.path.join(A.audio, f"{b['k']}.wav")]
        d = int((b["t"] - TS + b["audioAt"]) * 1000)
        filt.append(f"[{i+1}:a]adelay={d}|{d}[a{i}]")
    filt.append("".join(f"[a{i}]" for i in range(len(beats))) + f"amix=inputs={len(beats)}:normalize=0,apad,atrim=0:{dur:.3f}[aout]")

    # Captions positioned strictly inside the bottom band (Alignment=2 bottom-center, BorderStyle=1)
    def ts(t):
        t = max(0, t)
        return f"{int(t//3600)}:{int(t%3600//60):02d}:{t%60:05.2f}"

    margin_v_2line = max(12, (band_h - 80) // 2) if band_h > 0 else 40
    margin_v_1line = max(12, (band_h - 40) // 2) if band_h > 0 else 40

    caps = [e for e in ev if e["type"] == "cap"]
    lines = []
    for i, c in enumerate(caps):
        raw_text = (c.get("text") or "").strip()
        if not raw_text:
            continue
        st = c["t"] - TS + 0.15
        nb = [b["t"] for b in beats if b["t"] > c["t"] + 0.01]
        en = min([caps[i + 1]["t"] - TS if i + 1 < len(caps) else dur - 0.1] + [x - TS - 0.05 for x in nb[:1]])
        if en - st < 0.5:
            continue
        txt = escape_ass_text(raw_text)
        raw_sub = (c.get("sub") or "").strip()
        if raw_sub:
            txt += r"\N{\fs28\b0\c&HFED2C7&}" + escape_ass_text(raw_sub)
            margin_v = 0
        else:
            margin_v = margin_v_1line
        style_name = "Title" if c.get("style") == "Title" else "Cap"
        lines.append(f"Dialogue: 0,{ts(st)},{ts(en)},{style_name},,0,0,{margin_v},,{{\\fad(180,180)}}{txt}")

    F = A.font
    ass_path = J("caps.ass")
    with open(ass_path, "w", encoding="utf-8") as fh:
        fh.write(
            f"""[Script Info]
ScriptType: v4.00+
PlayResX: {OUT_W}
PlayResY: {OUT_H}
WrapStyle: 0
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Cap,{F},40,&H00FFFFFF,&H00FFFFFF,&H40000000,&H00000000,-1,0,0,0,100,100,0,0,1,1,0,2,80,80,{margin_v_2line},1
Style: Title,{F},44,&H00FFFFFF,&H00FFFFFF,&H40000000,&H00000000,-1,0,0,0,100,100,0,0,1,1,0,2,80,80,{margin_v_1line},1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
            + "\n".join(lines)
            + "\n"
        )

    out_dir = os.path.dirname(os.path.abspath(A.out))
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)

    pad_part = f"pad={OUT_W}:{OUT_H}:0:0:color=#111827," if band_h > 0 else ""
    fade_out_st = max(0.0, dur - 0.5)
    vfilter = f"[0:v]{pad_part}ass={escape_ffmpeg_filter_path(ass_path)},fade=t=in:st=0:d=0.3,fade=t=out:st={fade_out_st:.2f}:d=0.5,format=yuv420p[vout]"

    cmd = [
        "ffmpeg", "-v", "error", "-y",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{VW}x{VH}", "-r", str(FPS), "-i", "-",
        *ain,
        "-filter_complex", ";".join(filt) + ";" + vfilter,
        "-map", "[vout]", "-map", "[aout]",
        "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-profile:v", "high", "-r", str(FPS),
        "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart",
        "-t", f"{dur:.3f}", A.out,
    ]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    cache = {}
    for k in range(int(dur * FPS)):
        t = TS + k / FPS
        i = max(0, bisect.bisect_right(fts, t) - 1)
        name = fr[i][1]
        if name not in cache:
            cache.clear()
            cache[name] = Image.open(J("frames", f"{name}.jpg")).convert("RGB").resize((VW, VH))
        im = cache[name]
        x, y, w = state_at(t)
        if w < VW - 0.5:
            h = w * VH / VW
            im = im.resize((VW, VH), Image.LANCZOS, box=(x, y, x + w, y + h))
        pr.stdin.write(im.tobytes())
    pr.stdin.close()
    pr.wait()
    if pr.returncode:
        raise SystemExit("ffmpeg failed")

    if A.beats_json:
        beats_dir = os.path.dirname(os.path.abspath(A.beats_json))
        if beats_dir:
            os.makedirs(beats_dir, exist_ok=True)
        out = []
        for i, b in enumerate(beats):
            s = b["t"] - TS
            e = (beats[i + 1]["t"] - TS) if i + 1 < len(beats) else dur
            out.append({"id": b["k"], "start": round(s, 3), "end": round(e, 3), "audio_at": round(s + b["audioAt"], 3), "dur": round(b["dur"], 2)})
        with open(A.beats_json, "w", encoding="utf-8") as fh:
            json.dump({"source": os.path.basename(A.out), "duration": round(dur, 2), "beats": out}, fh, indent=1)

    print("done", A.out, round(dur, 2), f"{OUT_W}x{OUT_H}")


if __name__ == "__main__":
    main()
