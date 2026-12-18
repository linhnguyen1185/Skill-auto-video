#!/usr/bin/env python3
"""
Tự tìm + tải B-roll miễn phí bản quyền từ Pexels và Pixabay (video dọc hoặc ảnh).

Dùng:
  # 1 truy vấn nhanh
  python3 fetch_broll.py "<project>" --query "typing on laptop" --type video
  # nhiều truy vấn theo kế hoạch (Claude viết từ transcript)
  python3 fetch_broll.py "<project>" --plan broll_plan.json

broll_plan.json:
  [{"id": "b1", "query": "laptop coding dark room", "type": "video", "t": 12.3, "dur": 2.5},
   {"id": "b2", "query": "folder icons desk", "type": "photo"}]
  - query: TIẾNG ANH, 2–4 từ, cụ thể (kho stock tìm tiếng Anh tốt nhất)
  - type: video | photo ; t/dur: chỉ ghi chú để Claude đặt vào timeline

Kết quả:
  <project>/public/broll/<id>.mp4|.jpg  +  <project>/public/broll/manifest.json (nguồn, tác giả, link -> credit)

API key (miễn phí):
  PEXELS_API_KEY  -> https://www.pexels.com/api/
  PIXABAY_API_KEY -> https://pixabay.com/api/docs/
  Đặt trong biến môi trường hoặc file ~/.config/warm-explainer/keys.env (dòng KEY=giá_trị).
Gọi mạng bằng curl (dùng chứng chỉ hệ thống macOS, chạy được sau proxy công ty).
"""
import argparse, json, os, subprocess, sys, urllib.parse

KEYS_FILE = os.path.expanduser("~/.config/warm-explainer/keys.env")
TARGET_W, TARGET_H = 1080, 1920


def load_keys():
    keys = {}
    if os.path.exists(KEYS_FILE):
        for line in open(KEYS_FILE):
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                keys[k.strip()] = v.strip().strip('"').strip("'")
    for k in ("PEXELS_API_KEY", "PIXABAY_API_KEY"):
        if os.environ.get(k):
            keys[k] = os.environ[k]
    return keys


def curl_json(url, headers=None):
    cmd = ["curl", "-sS", "--fail-with-body", "--max-time", "30", url]
    for h in headers or []:
        cmd[1:1] = ["-H", h]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"HTTP lỗi: {r.stdout[:200] or r.stderr[:200]}")
    return json.loads(r.stdout)


def curl_download(url, dst):
    tmp = dst + ".part"
    subprocess.run(["curl", "-sSL", "--fail", "--max-time", "300", "-o", tmp, url], check=True)
    os.replace(tmp, dst)


def score(w, h, orientation):
    """Ưu tiên đúng hướng, rồi gần 1080 cạnh ngắn nhất, tránh file quá nặng (4K)."""
    if not w or not h:
        return -1e9
    portrait = h >= w
    s = 0.0
    if orientation == "portrait":
        s += 1000 if portrait else 0
    elif orientation == "landscape":
        s += 1000 if not portrait else 0
    short = min(w, h)
    s -= abs(short - TARGET_W) / 10
    if short > 2200:
        s -= 200
    return s


# ---------------- Pexels ----------------
def pexels_video(q, key, orientation, n=8):
    p = urllib.parse.urlencode({"query": q, "per_page": n, "orientation": orientation, "size": "medium"})
    d = curl_json(f"https://api.pexels.com/videos/search?{p}", [f"Authorization: {key}"])
    out = []
    for v in d.get("videos", []):
        files = [f for f in v.get("video_files", []) if f.get("file_type") == "video/mp4" and f.get("link")]
        if not files:
            continue
        best = max(files, key=lambda f: score(f.get("width"), f.get("height"), orientation))
        out.append({"source": "pexels", "kind": "video", "id": v["id"], "url": best["link"],
                    "width": best.get("width"), "height": best.get("height"), "duration": v.get("duration"),
                    "author": (v.get("user") or {}).get("name"), "author_url": (v.get("user") or {}).get("url"),
                    "page": v.get("url"), "score": score(best.get("width"), best.get("height"), orientation) + min(v.get("duration") or 0, 15)})
    return out


def pexels_photo(q, key, orientation, n=8):
    p = urllib.parse.urlencode({"query": q, "per_page": n, "orientation": orientation})
    d = curl_json(f"https://api.pexels.com/v1/search?{p}", [f"Authorization: {key}"])
    out = []
    for ph in d.get("photos", []):
        src = ph.get("src") or {}
        url = src.get("portrait") if orientation == "portrait" else src.get("large2x") or src.get("original")
        out.append({"source": "pexels", "kind": "photo", "id": ph["id"], "url": url or src.get("original"),
                    "width": ph.get("width"), "height": ph.get("height"),
                    "author": ph.get("photographer"), "author_url": ph.get("photographer_url"),
                    "page": ph.get("url"), "score": score(ph.get("width"), ph.get("height"), orientation)})
    return out


# ---------------- Pixabay ----------------
def pixabay_video(q, key, orientation, n=10):
    p = urllib.parse.urlencode({"key": key, "q": q, "per_page": n, "safesearch": "true"})
    d = curl_json(f"https://pixabay.com/api/videos/?{p}")
    out = []
    for h in d.get("hits", []):
        vids = [v for v in (h.get("videos") or {}).values() if v.get("url")]
        if not vids:
            continue
        best = max(vids, key=lambda v: score(v.get("width"), v.get("height"), orientation))
        out.append({"source": "pixabay", "kind": "video", "id": h["id"], "url": best["url"],
                    "width": best.get("width"), "height": best.get("height"), "duration": h.get("duration"),
                    "author": h.get("user"), "author_url": f"https://pixabay.com/users/{h.get('user')}-{h.get('user_id')}/",
                    "page": h.get("pageURL"), "score": score(best.get("width"), best.get("height"), orientation) + min(h.get("duration") or 0, 15)})
    return out


def pixabay_photo(q, key, orientation, n=10):
    params = {"key": key, "q": q, "per_page": n, "safesearch": "true", "image_type": "photo"}
    if orientation in ("vertical", "portrait"):
        params["orientation"] = "vertical"
    elif orientation == "landscape":
        params["orientation"] = "horizontal"
    d = curl_json(f"https://pixabay.com/api/?{urllib.parse.urlencode(params)}")
    out = []
    for h in d.get("hits", []):
        out.append({"source": "pixabay", "kind": "photo", "id": h["id"], "url": h.get("largeImageURL") or h.get("webformatURL"),
                    "width": h.get("imageWidth"), "height": h.get("imageHeight"),
                    "author": h.get("user"), "author_url": f"https://pixabay.com/users/{h.get('user')}-{h.get('user_id')}/",
                    "page": h.get("pageURL"), "score": score(h.get("imageWidth"), h.get("imageHeight"), orientation)})
    return out


def search(item, keys, orientation, source):
    q, kind = item["query"], item.get("type", "video")
    results, errors = [], []
    order = [source] if source != "auto" else ["pexels", "pixabay"]
    for src in order:
        try:
            if src == "pexels" and keys.get("PEXELS_API_KEY"):
                fn = pexels_video if kind == "video" else pexels_photo
                results += fn(q, keys["PEXELS_API_KEY"], orientation)
            elif src == "pixabay" and keys.get("PIXABAY_API_KEY"):
                fn = pixabay_video if kind == "video" else pixabay_photo
                results += fn(q, keys["PIXABAY_API_KEY"], orientation)
        except Exception as e:  # một nguồn lỗi -> thử nguồn kia
            errors.append(f"{src}: {e}")
    return sorted(results, key=lambda r: -r["score"]), errors


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("project")
    ap.add_argument("--query"); ap.add_argument("--id")
    ap.add_argument("--type", default="video", choices=["video", "photo"])
    ap.add_argument("--plan", help="file JSON danh sách truy vấn")
    ap.add_argument("--orientation", default="portrait", choices=["portrait", "landscape", "square"])
    ap.add_argument("--source", default="auto", choices=["auto", "pexels", "pixabay"])
    ap.add_argument("--pick", type=int, default=0, help="chọn kết quả thứ n (0 = tốt nhất)")
    ap.add_argument("--dry-run", action="store_true", help="chỉ liệt kê, không tải")
    ap.add_argument("--mock", help="(test) thư mục chứa pexels_video.json... thay cho gọi API")
    a = ap.parse_args()

    keys = load_keys()
    if a.mock:  # chế độ test: đọc phản hồi mẫu thay vì gọi mạng
        global curl_json
        mock_dir = a.mock
        def curl_json(url, headers=None):  # noqa: F811
            name = ("pexels" if "pexels" in url else "pixabay") + ("_video" if "videos" in url else "_photo") + ".json"
            return json.load(open(os.path.join(mock_dir, name)))
        keys = {"PEXELS_API_KEY": "mock", "PIXABAY_API_KEY": "mock"}
    if not keys.get("PEXELS_API_KEY") and not keys.get("PIXABAY_API_KEY"):
        sys.exit("Chưa có API key. Tạo miễn phí:\n  Pexels : https://www.pexels.com/api/\n  Pixabay: https://pixabay.com/api/docs/\n"
                 f"rồi ghi vào {KEYS_FILE}:\n  PEXELS_API_KEY=...\n  PIXABAY_API_KEY=...")

    if a.plan:
        items = json.load(open(a.plan))
    elif a.query:
        items = [{"id": a.id or "b_" + "_".join(a.query.lower().split())[:30], "query": a.query, "type": a.type}]
    else:
        sys.exit("Cần --query hoặc --plan")

    out_dir = os.path.join(a.project, "public", "broll")
    os.makedirs(out_dir, exist_ok=True)
    man_path = os.path.join(out_dir, "manifest.json")
    manifest = json.load(open(man_path)) if os.path.exists(man_path) else {}
    used = {(m["source"], m["id"]) for m in manifest.values()}

    for it in items:
        res, errs = search(it, keys, a.orientation, a.source)
        res = [r for r in res if (r["source"], r["id"]) not in used] or res  # tránh trùng clip giữa các truy vấn
        if not res:
            print(f"✗ {it['id']}: không có kết quả cho '{it['query']}' {('; '.join(errs))}")
            continue
        r = res[min(a.pick, len(res) - 1)]
        ext = ".mp4" if r["kind"] == "video" else ".jpg"
        fname = f"{it['id']}{ext}"
        if a.dry_run:
            for i, x in enumerate(res[:5]):
                print(f"  [{i}] {x['source']:7} {x['kind']} {x['width']}x{x['height']} {x.get('duration') or ''}s  {x['page']}")
            continue
        curl_download(r["url"], os.path.join(out_dir, fname))
        used.add((r["source"], r["id"]))
        manifest[it["id"]] = {**{k: r[k] for k in ("source", "kind", "id", "width", "height", "author", "author_url", "page")},
                              "duration": r.get("duration"), "query": it["query"], "file": f"broll/{fname}",
                              "t": it.get("t"), "dur": it.get("dur")}
        print(f"✓ {it['id']}: broll/{fname}  ({r['source']} {r['width']}x{r['height']}, {r.get('author')})")

    if not a.dry_run:
        json.dump(manifest, open(man_path, "w"), ensure_ascii=False, indent=1)
        credits = sorted({f"{m['author']} ({m['source'].capitalize()})" for m in manifest.values()})
        print("\nCredit gợi ý cho caption bài đăng:\nB-roll: " + ", ".join(credits))


if __name__ == "__main__":
    main()
