#!/usr/bin/env python3
"""
Bước 2: Nhận dạng lời thoại tiếng Việt với timestamp TỪNG TỪ (openai-whisper).

Dùng:
  python3 transcribe.py out/raw_cut.mp4 out/transcript.json [--model small|medium|large-v3]

Kết quả transcript.json:
  {"text": "...", "segments":[{"start","end","text","words":[{"w","s","e"}]}]}
Nếu tải model bị lỗi SSL (mạng công ty), script tự tải lại model bằng curl vào ~/.cache/whisper.
Whisper hay sai chính tả tiếng Việt (vd "Chrome" thay vì "prompt") -> LUÔN soát lại khi viết caption.
"""
import argparse, json, os, subprocess, sys, tempfile

URLS = {
    "small": "https://openaipublic.azureedge.net/main/whisper/models/9ecf779972d90ba49c06d968637d720dd632c55bbf19d441fb42bf17a411e794/small.pt",
    "medium": "https://openaipublic.azureedge.net/main/whisper/models/345ae4da62f9b3d59415adc60127b97c714f32e89e936602e85993674d08dcb1/medium.pt",
    "large-v3": "https://openaipublic.azureedge.net/main/whisper/models/e5b1a55b89c1367dacf97e3e19bfd829a01529dbfdeefa8caeb59b3f1b81dadb/large-v3.pt",
}

def ffmpeg_bin():
    here = os.path.dirname(os.path.abspath(__file__))
    return subprocess.check_output(["bash", os.path.join(here, "ffmpeg_path.sh")], text=True).strip()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("dst")
    ap.add_argument("--model", default="small")
    ap.add_argument("--lang", default="vi")
    ap.add_argument("--vocab", default="Claude, Claude Code, prompt, skill, token, editor, AI, video, folder",
                    help="từ khoá/tên riêng để whisper nghe đúng (thêm tên kênh, sản phẩm...)")
    a = ap.parse_args()
    FF = ffmpeg_bin()
    # whisper gọi "ffmpeg" qua PATH -> thêm thư mục chứa ffmpeg
    os.environ["PATH"] = os.path.dirname(FF) + os.pathsep + os.environ["PATH"]
    if os.path.basename(FF) != "ffmpeg":
        link = os.path.join(tempfile.gettempdir(), "wee_ffmpeg_bin")
        os.makedirs(link, exist_ok=True)
        tgt = os.path.join(link, "ffmpeg")
        if not os.path.exists(tgt): os.symlink(FF, tgt)
        os.environ["PATH"] = link + os.pathsep + os.environ["PATH"]

    import whisper
    cache = os.path.expanduser("~/.cache/whisper")
    os.makedirs(cache, exist_ok=True)
    pt = os.path.join(cache, f"{a.model}.pt")
    try:
        model = whisper.load_model(a.model)
    except Exception as e:
        if a.model in URLS:
            print(f"Tải model qua curl ({e.__class__.__name__})...", file=sys.stderr)
            subprocess.run(["curl", "-sSL", "-o", pt, URLS[a.model]], check=True)
            model = whisper.load_model(pt)
        else:
            raise
    wav = os.path.join(tempfile.gettempdir(), "wee_audio16k.wav")
    subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", "-i", a.src, "-vn", "-ac", "1", "-ar", "16000", wav], check=True)
    r = model.transcribe(wav, language=a.lang, word_timestamps=True, condition_on_previous_text=False,
                         initial_prompt=f"Video hướng dẫn tiếng Việt. Từ khoá: {a.vocab}.")
    out = {"text": r["text"].strip(), "segments": []}
    for s in r["segments"]:
        out["segments"].append({
            "start": round(s["start"], 2), "end": round(s["end"], 2), "text": s["text"].strip(),
            "words": [{"w": w["word"].strip(), "s": round(w["start"], 2), "e": round(w["end"], 2)} for w in s.get("words", [])],
        })
    os.makedirs(os.path.dirname(os.path.abspath(a.dst)), exist_ok=True)
    json.dump(out, open(a.dst, "w"), ensure_ascii=False, indent=1)
    for s in out["segments"]:
        print(f'{s["start"]:7.2f}-{s["end"]:7.2f}  {s["text"]}')

if __name__ == "__main__":
    main()
