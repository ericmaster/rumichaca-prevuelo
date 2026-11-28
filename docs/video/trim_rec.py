#!/usr/bin/env python3
"""Trim recording windows delimited by {type: 'trim', on: true|false} from rec.json.

Usage:
  python3 docs/video/trim_rec.py WORKDIR [--out-workdir DIR]

Reads WORKDIR/rec.json (leaving it untouched), writes WORKDIR/rec.trimmed.json,
and optionally writes DIR/rec.json + symlink DIR/frames -> WORKDIR/frames.
"""
import argparse
import json
import os
import sys


def fail(msg: str) -> None:
    print(f"trim_rec.py error: {msg}", file=sys.stderr)
    raise SystemExit(1)


def parse_trim_windows(ev: list[dict]) -> list[tuple[float, float]]:
    windows: list[tuple[float, float]] = []
    open_t: float | None = None

    for idx, e in enumerate(ev):
        if e.get("type") != "trim":
            continue
        on = e.get("on")
        t = e.get("t")
        if not isinstance(on, bool):
            fail(f"trim event #{idx} missing boolean 'on': {e!r}")
        if not isinstance(t, (int, float)):
            fail(f"trim event #{idx} missing numeric 't': {e!r}")
        t_val = float(t)
        if on:
            if open_t is not None:
                fail(f"unbalanced trim: nested on=true at t={t_val:.3f} (previous on=true at t={open_t:.3f})")
            open_t = t_val
        else:
            if open_t is None:
                fail(f"unbalanced trim: on=false without matching on=true at t={t_val:.3f}")
            if t_val < open_t:
                fail(f"invalid trim window: on=false at t={t_val:.3f} precedes on=true at t={open_t:.3f}")
            if windows and open_t < windows[-1][1]:
                fail(
                    f"overlapping trim windows: [{open_t:.3f}, {t_val:.3f}] overlaps "
                    f"[{windows[-1][0]:.3f}, {windows[-1][1]:.3f}]"
                )
            windows.append((open_t, t_val))
            open_t = None

    if open_t is not None:
        fail(f"unbalanced trim: unclosed on=true at t={open_t:.3f}")

    return windows


def trim_events(ev: list[dict]) -> list[dict]:
    in_trim = False
    open_t = 0.0
    cum = 0.0
    out_ev: list[dict] = []

    for e in ev:
        if e.get("type") == "trim":
            t_val = float(e["t"])
            if e["on"]:
                in_trim = True
                open_t = t_val
            else:
                in_trim = False
                cum += t_val - open_t
            continue
        if in_trim:
            continue
        copied = dict(e)
        copied["t"] = copied["t"] - cum
        out_ev.append(copied)

    return out_ev


def trim_frames(frames: list, windows: list[tuple[float, float]]) -> list:
    out_frames = []
    for f in frames:
        ts = float(f[0])
        if any(a <= ts <= b for a, b in windows):
            continue
        shift = sum(b - a for a, b in windows if b < ts)
        out_frames.append([ts - shift, f[1]])
    return out_frames


def main() -> None:
    ap = argparse.ArgumentParser(description="Remove trim windows from rec.json")
    ap.add_argument("work", help="Input recording workdir containing rec.json and frames/")
    ap.add_argument("--out-workdir", help="Optional derived workdir with trimmed rec.json and symlinked frames/")
    args = ap.parse_args()

    rec_path = os.path.join(args.work, "rec.json")
    if not os.path.isfile(rec_path):
        fail(f"missing {rec_path}")

    with open(rec_path, encoding="utf-8") as fh:
        rec = json.load(fh)

    for key in ("T0", "frames", "ev", "VW", "VH"):
        if key not in rec:
            fail(f"rec.json missing required key {key!r}")

    windows = parse_trim_windows(rec["ev"])
    total_trimmed = sum(b - a for a, b in windows)

    out_ev = trim_events(rec["ev"])
    out_frames = trim_frames(rec["frames"], windows)

    trimmed = {
        "T0": rec["T0"],
        "frames": out_frames,
        "ev": out_ev,
        "VW": rec["VW"],
        "VH": rec["VH"],
    }

    trimmed_path = os.path.join(args.work, "rec.trimmed.json")
    with open(trimmed_path, "w", encoding="utf-8") as fh:
        json.dump(trimmed, fh, indent=1)

    outputs = [trimmed_path]

    if args.out_workdir:
        out_dir = args.out_workdir
        os.makedirs(out_dir, exist_ok=True)
        out_rec_path = os.path.join(out_dir, "rec.json")
        with open(out_rec_path, "w", encoding="utf-8") as fh:
            json.dump(trimmed, fh, indent=1)

        src_frames = os.path.abspath(os.path.join(args.work, "frames"))
        dst_frames = os.path.join(out_dir, "frames")
        if os.path.islink(dst_frames):
            os.unlink(dst_frames)
        elif os.path.exists(dst_frames):
            fail(f"destination frames path exists and is not a symlink: {dst_frames}")
        os.symlink(src_frames, dst_frames)
        outputs.append(out_rec_path)

    print(
        f"trimmed {len(windows)} window(s), total={total_trimmed:.2f}s, "
        f"frames {len(rec['frames'])}->{len(out_frames)}, "
        f"events {len(rec['ev'])}->{len(out_ev)} -> {', '.join(outputs)}"
    )


if __name__ == "__main__":
    main()
