#!/usr/bin/env python3
"""
Bước 2: Ghép (nếu nhiều clip) + chuẩn hoá + JUMP-CUT video nói chuyện.

- Nhiều clip: chuẩn hoá âm lượng TỪNG clip (-18 LUFS) rồi ghép theo thứ tự -> không chênh tiếng giữa các clip
- Đưa về 1080x1920, 30fps, 9:16 (crop giữa nếu khác tỉ lệ)
- Cắt khoảng lặng, 2 chế độ:
    --cut words   (mặc định nếu có whisper) cắt theo timestamp TỪNG TỪ -> không bao giờ cụt chữ,
                  kể cả clip AI (Veo/Flow) hay giọng nhỏ; ghi luôn transcript đã dời thời gian (--transcript-out)
    --cut silence dò lặng bằng ffmpeg (nhanh, không cần whisper; có thể ăn mất âm đầu chữ nhỏ tiếng)
    --cut none    (= --no-cut) chỉ chuẩn hoá
- Mỗi chỗ cắt có fade 20–40ms -> không lụp bụp
- Xử lý giọng: highpass 80Hz, de-ess nhẹ, compressor, loudnorm -16 LUFS (master cuối lên -14)

Dùng:
  python3 prep.py clip1.mp4 [clip2.mp4 ...] <project>/public/raw.mp4 \
      [--cut words|silence|none] [--transcript-out <project>/transcript.json] [--vocab "..."] [--model small]
      [--min-silence 0.25] [--thresh -35] [--pad 0.06]
In "clip_starts" = giây bắt đầu mỗi clip trên video đã cắt (mốc đổi cảnh / drop nhạc).
In ra JSON danh sách đoạn giữ lại.
"""
import argparse, json, re, subprocess, sys, os, shutil, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))


def ffmpeg_bin():
    return subprocess.check_output(["bash", os.path.join(HERE, "ffmpeg_path.sh")], text=True).strip()


def whisper_python():
    """Tìm python có cài openai-whisper (máy có thể có nhiều bản python)."""
    for c in [sys.executable, "python3.13", "python3.12", "python3.11", "python3"]:
        p = shutil.which(c) or (c if os.path.exists(c) else None)
        if p and subprocess.run([p, "-c", "import whisper"], capture_output=True).returncode == 0:
            return p
    return None


def duration(FF, f):
    info = subprocess.run([FF, "-hide_banner", "-i", f], capture_output=True, text=True).stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", info)
    if not m:
        sys.exit(f"Không đọc được video: {f}\n{info.strip().splitlines()[-1] if info.strip() else ''}")
    return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])


def run_filter(FF, inputs, graph, tail, tmpdir):
    fs = os.path.join(tmpdir, "filters.txt")
    open(fs, "w").write(graph)
    base = [FF, "-hide_banner", "-loglevel", "error", "-y"]
    for i in inputs: base += ["-i", i]
    # ffmpeg >= 7: "-/filter_complex <file>"; bản cũ: "-filter_complex_script <file>"
    if subprocess.run(base + ["-/filter_complex", fs] + tail).returncode != 0:
        subprocess.run(base + ["-filter_complex_script", fs] + tail, check=True)


def join(FF, clips, dst, tmpdir):
    norm = "fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1"
    g = ""
    for i in range(len(clips)):
        g += f"[{i}:v]{norm}[v{i}];[{i}:a]loudnorm=I=-18:TP=-2,aresample=48000,aformat=channel_layouts=stereo[a{i}];"
    g += "".join(f"[v{i}][a{i}]" for i in range(len(clips))) + f"concat=n={len(clips)}:v=1:a=1[v][a]"
    run_filter(FF, clips, g, ["-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "14", "-preset", "fast",
                              "-c:a", "aac", "-b:a", "256k", dst], tmpdir)


def keep_from_silence(FF, src, dur, a):
    out = subprocess.run([FF, "-hide_banner", "-i", src, "-af",
                          f"highpass=f=100,silencedetect=n={a.thresh}dB:d={a.min_silence}", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
    sil = list(zip(starts, ends + [dur] * (len(starts) - len(ends))))
    keep, cur = [], 0.0
    for s, e in sil:
        s2, e2 = s + a.pad, e - a.pad
        if s2 > cur: keep.append((cur, s2))
        cur = max(cur, e2)
    if cur < dur: keep.append((cur, dur))
    return keep


def keep_from_words(words, dur, a):
    """Giữ từng từ (+đệm 0.12s trước / 0.12s sau), gộp nếu 2 từ cách nhau <= min-silence."""
    keep = []
    for w in words:
        s, e = max(0.0, w["s"] - 0.12), min(dur, w["e"] + 0.12)
        if keep and w["s"] - keep[-1][2] <= a.min_silence:
            keep[-1] = (keep[-1][0], max(keep[-1][1], e), w["e"])
        else:
            keep.append((s, e, w["e"]))
    out = []
    for s, e, _ in keep:  # chống chồng lấn do đệm
        if out and s < out[-1][1]: s = out[-1][1]
        out.append((s, e))
    return out


def mapper(keep):
    """Hàm đổi thời gian video thô (đã ghép) -> thời gian video đã cắt."""
    offs, acc = [], 0.0
    for s, e in keep: offs.append((s, e, acc)); acc += e - s
    def m(t):
        for s, e, o in offs:
            if t < s: return round(o, 3)
            if t <= e: return round(o + t - s, 3)
        return round(acc, 3)
    return m


def remap(tr, keep):
    """Dời timestamp transcript sang thời gian video đã cắt."""
    m = mapper(keep)
    segs = []
    for sg in tr["segments"]:
        ws = [{"w": w["w"], "s": m(w["s"]), "e": m(w["e"])} for w in sg.get("words", [])]
        segs.append({**sg, "start": ws[0]["s"] if ws else m(sg["start"]), "end": ws[-1]["e"] if ws else m(sg["end"]), "words": ws})
    return {**tr, "segments": segs}


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="+", help="clip1 [clip2 ...] dst.mp4")
    ap.add_argument("--cut", choices=["words", "silence", "none"], default=None)
    ap.add_argument("--no-cut", action="store_true")
    ap.add_argument("--transcript-out", help="(chế độ words) ghi transcript đã khớp video cắt -> bỏ qua bước transcribe")
    ap.add_argument("--model", default="small")
    ap.add_argument("--vocab", default=None)
    ap.add_argument("--min-silence", type=float, default=0.25)
    ap.add_argument("--thresh", type=float, default=-35.0, help="ngưỡng dB coi là lặng (chế độ silence)")
    ap.add_argument("--pad", type=float, default=0.06)
    a = ap.parse_args()
    if len(a.paths) < 2: sys.exit("Cần ít nhất: <input> <dst>")
    clips, dst = a.paths[:-1], a.paths[-1]
    FF = ffmpeg_bin()
    tmp = tempfile.mkdtemp(prefix="wee_prep_")
    os.makedirs(os.path.dirname(os.path.abspath(dst)), exist_ok=True)

    src = clips[0]
    starts, acc = [], 0.0
    for c in clips: starts.append(acc); acc += duration(FF, c)
    if len(clips) > 1:
        src = os.path.join(tmp, "joined.mp4"); join(FF, clips, src, tmp)
    dur = duration(FF, src)

    mode = "none" if a.no_cut else a.cut
    wpy = None
    if mode in (None, "words"):
        wpy = whisper_python()
        if not wpy:
            if mode == "words": sys.exit("Chế độ words cần openai-whisper (pip install openai-whisper)")
            print("(không có whisper -> dùng --cut silence)", file=sys.stderr)
        mode = "words" if wpy else "silence"

    tr = None
    if mode == "words":
        tj = os.path.join(tmp, "tr.json")
        cmd = [wpy, os.path.join(HERE, "transcribe.py"), src, tj, "--model", a.model]
        if a.vocab: cmd += ["--vocab", a.vocab]
        subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL)
        tr = json.load(open(tj))
        words = [w for sg in tr["segments"] for w in sg.get("words", [])]
        keep = keep_from_words(words, dur, a) if words else [(0.0, dur)]
    elif mode == "silence":
        keep = keep_from_silence(FF, src, dur, a)
    else:
        keep = [(0.0, dur)]
    keep = [(round(s, 3), round(e, 3)) for s, e in keep if e - s > 0.12]

    norm = "fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1"
    voice = "highpass=f=80,deesser=i=0.4,acompressor=threshold=-20dB:ratio=3.5:attack=8:release=120:makeup=4,loudnorm=I=-16:TP=-1.5:LRA=6,aresample=48000"
    g = ""
    for i, (s, e) in enumerate(keep):
        fo = max(0.0, e - s - 0.04)
        g += (f"[0:v]trim={s}:{e},setpts=PTS-STARTPTS[v{i}];"
              f"[0:a]atrim={s}:{e},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st={fo:.3f}:d=0.04[a{i}];")
    g += "".join(f"[v{i}][a{i}]" for i in range(len(keep))) + f"concat=n={len(keep)}:v=1:a=1[vc][ac];"
    g += f"[vc]{norm}[v];[ac]{voice}[a]"
    run_filter(FF, [src], g, ["-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
                              "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", dst], tmp)

    if tr is not None and a.transcript_out:
        json.dump(remap(tr, keep), open(a.transcript_out, "w"), ensure_ascii=False, indent=1)
    shutil.rmtree(tmp, ignore_errors=True)
    newdur = sum(e - s for s, e in keep)
    print(json.dumps({"clips": len(clips), "mode": mode, "input_duration": round(dur, 3), "output_duration": round(newdur, 3),
                      "removed": round(dur - newdur, 3), "segments_kept": len(keep), "keep": keep,
                      "clip_starts": [mapper(keep)(t) for t in starts],
                      "transcript": a.transcript_out if tr is not None else None}, ensure_ascii=False))


if __name__ == "__main__":
    main()
