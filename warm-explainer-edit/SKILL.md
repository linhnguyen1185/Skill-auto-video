---
name: warm-explainer-edit
description: Edit video dọc 9:16 kiểu "Warm Tech Explainer" (talking head + caption 2 tầng blur-in, Playfair italic + Inter, nền kem/nâu ấm, cửa sổ macOS demo màn hình, thẻ kính glassmorphism, thẻ cam số liệu, sơ đồ thư mục, B-roll thẻ nghiêng, whoosh/pop SFX, jump-cut sạch theo từng từ, -14 LUFS). Ghép được nhiều clip (kể cả clip AI Veo/Flow) thành 1 reel, tự tìm B-roll stock Pexels/Pixabay, tự tổng hợp nhạc nền lo-fi house không bản quyền khớp mốc cảnh. Dùng khi người dùng muốn edit/dựng/ghép video TikTok/Reels/Shorts từ video quay nói chuyện theo đúng style này, hoặc nhắc "warm explainer", "nền kem nâu ấm", "caption blur-in", "phụ đề 2 dòng serif", "dùng skill video ghép mấy clip này", "thêm nhạc nền".
---

# Warm Tech Explainer — skill edit video

Phong cách video hướng dẫn tông kem–nâu ấm (thông số chi tiết: `references/style-spec.md`). Engine: **Remotion** (React → MP4) điều khiển bằng một file `timeline.json`. Script Python lo ghép clip, jump-cut, nhận dạng giọng, B-roll stock, nhạc nền tự tổng hợp.

```
SKILL_DIR = thư mục chứa file này
scripts/   prep.py (ghép+cắt+transcript) · transcribe.py · fetch_broll.py · gen_music.py · gen_sfx.sh · new_project.sh · render.sh · ffmpeg_path.sh
template/  Remotion project (src/ + public/timeline.json = timeline mẫu 39s, dùng gần đủ các element)
references/ style-spec.md (thông số) · timeline-schema.md (cú pháp) · edit-recipe.md (cách viết timeline)
```

## Yêu cầu môi trường
- Node ≥ 18 (`npm` truy cập registry). Lần render đầu Remotion tự tải Chrome Headless (~180MB).
- Python 3 + `pip install openai-whisper imageio-ffmpeg` (ffmpeg tự tìm qua `scripts/ffmpeg_path.sh`).
- Máy dùng proxy SSL: `transcribe.py` tự tải model bằng curl khi whisper lỗi chứng chỉ.
- Chrome Headless Shell tải hỏng/không chạy ("Target closed") → `render.sh` tự chuyển sang Google Chrome cài sẵn; với `npx remotion still/render` gọi tay thì đặt `REMOTION_BROWSER="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`.

## Quy trình (làm đủ 6 bước)

**1. Tạo project** — mỗi video một thư mục:
```bash
bash "$SKILL_DIR/scripts/new_project.sh" "<thư_mục_project>"
```

**2+3. Ghép + cắt + transcribe — một lệnh** (1 hoặc nhiều clip, theo thứ tự người dùng đưa):
```bash
python3 "$SKILL_DIR/scripts/prep.py" "<clip1>" ["<clip2>" ...] "<project>/public/raw.mp4" \
  --transcript-out "<project>/transcript.json" --vocab "Claude, prompt, <tên kênh>, <tên sản phẩm>"
```
- Nhiều clip → tự cân âm lượng từng clip (clip AI hay chênh 4–5 dB) rồi ghép; in `clip_starts` = mốc mỗi clip trên video đã cắt → dùng làm mốc đổi cảnh lớn / drop nhạc.
- Mặc định `--cut words`: cắt theo timestamp từng từ của whisper (đệm 0.12s trước / 0.12s sau, gộp khoảng nghỉ ≤ `--min-silence` 0.25s) → **không cụt chữ**, và transcript ghi ra đã khớp video cắt (không cần transcribe lại).
- `--cut silence` (dò lặng ffmpeg) chỉ dùng khi không có whisper: với clip AI (Veo/Flow) và giọng nhỏ nó **ăn mất âm đầu câu** ("Chỉ", "Cách"). `--no-cut` nếu người dùng đã tự cắt.
- Báo lại số giây đã cắt. Whisper đôi khi kéo dài 1 từ phủ lên khoảng nghỉ → nghe/đọc `keep`; còn quãng nghỉ dài thì chạy lại với `--min-silence 0.18`.
- Chỉ có video đã cắt sẵn: `transcribe.py "<project>/public/raw.mp4" "<project>/transcript.json" --model small --vocab "..."` (whisper chạy bằng python có cài openai-whisper, vd `python3.13`).

Đọc transcript, **sửa lỗi chính tả** whisper (tên riêng, thuật ngữ; vd "bộ nạo" → "bộ não") trước khi viết chữ. Tên công cụ/sản phẩm không chắc → giữ như nghe được và báo người dùng xác nhận.

**3b. B-roll tự động (Pexels + Pixabay, miễn phí bản quyền)**: đọc transcript, chọn 3–8 chỗ cần minh hoạ (danh từ cụ thể, hành động, "nhiều/rất nhiều", ví dụ). Viết `<project>/broll_plan.json` với truy vấn **tiếng Anh** 2–4 từ, cụ thể, có bối cảnh (vd "hands typing laptop night", không phải "work"), rồi chạy:
```bash
python3 "$SKILL_DIR/scripts/fetch_broll.py" "<project>" --plan "<project>/broll_plan.json"
#   xem trước không tải: --dry-run ;  đổi clip: --pick 1 ;  chỉ 1 nguồn: --source pexels
```
File về `public/broll/<id>.mp4|jpg` kèm `manifest.json` (tác giả, link). Thiếu API key thì script in hướng dẫn: key nằm ở `~/.config/warm-explainer/keys.env`. Nhắc người dùng dán **credit** script in ra vào caption bài đăng.
Cách đặt vào timeline:
- Câu minh hoạ 1.5–3s → scene `{"layout":"broll","media":"broll/b1.mp4","mediaStart":1}` + caption y≈0.72 (layout có sẵn gradient tối ở dưới).
- Minh hoạ phụ trong lúc vẫn thấy mặt → element `image` (video cũng được), nghiêng ±5°, viền 6px.
- Demo màn hình → `split` với `screen`. Nhiều clip → `carousel`/`grid`/`floatCards` (đều nhận video).
- Không quá 30% thời lượng là B-roll stock; mặt người nói vẫn là chính.

**4. Viết `public/timeline.json`** theo `references/edit-recipe.md` + `references/timeline-schema.md`.
Mở `template/public/timeline.json` làm mẫu cú pháp (39s, nội dung minh hoạ: phải thay hết lời và mốc thời gian theo transcript thật). Reel ngắn <15s (vd ghép 2 clip AI 8s): xem `references/example-short-reel.json` — 5 cảnh, 3 caption, quote + folderTree, nhạc drop đúng mốc đổi clip. Tóm tắt luật:
- Caption 2 tầng: dòng 1 ngữ cảnh (small) → dòng 2 từ khoá (accent/serif) hiện đúng lúc nói từ đó. KHÔNG chép nguyên câu.
- Đổi layout mỗi 3–6s, xoay vòng full → split → full → brown/cream → … Không để 2 cảnh `full` dài >8s liền mà không có element.
- Mỗi con số / so sánh / danh sách / bước → một element đồ hoạ.
- Media người dùng (screen recording, ảnh B-roll) chép vào `public/broll/`. Thiếu B-roll → dùng element đồ hoạ thay, hoặc hỏi người dùng.
- Nhạc: dùng file người dùng đưa (`volume` 0.10–0.14, thêm `cuts` 1 lần ở cao trào ~70% video + `sfx/impact.wav` ngay trước). Không có nhạc → **tự tổng hợp** lo-fi house không bản quyền, khớp mốc cảnh:
  ```bash
  python3 "$SKILL_DIR/scripts/gen_music.py" "<project>/public/music.wav" --dur <duration> \
    --drop <giây đổi cảnh/clip lớn, ~40–55%> --break <bắt đầu> <kết thúc quanh câu chốt> --bpm 124 --key F
  ```
  Rồi `"music": {"file": "music.wav", "volume": 0.1}` (không cần `cuts`, break đã nằm trong file). Intro êm → drop kick/bass (+10 dB) → tắt 0.2–0.3s trước từ chốt → crash vào lại. Đổi `--seed`/`--key` để có biến thể.

**5. Xem nhanh rồi render**:
```bash
cd "<project>" && npx remotion still Main out/check.png --frame=<N>   # soát vài khung (mỗi layout 1 khung)
bash "$SKILL_DIR/scripts/render.sh" "<project>" "<project>/out/final.mp4"
```
Xem các still bằng Read (ảnh) để kiểm tra chữ không đè mặt/tay/micro (người ngồi cao trong khung → caption y 0.72–0.76 thay vì 0.2), không tràn mép (lề an toàn 60px, tránh 250px dưới cùng & 180px trên cùng — vùng UI TikTok). Muốn chỉnh tay: `npx remotion studio` (mở trình duyệt, kéo timeline).

**6. Báo kết quả**: đường dẫn MP4, thời lượng, số caption/element, những chỗ cần người dùng cung cấp thêm (B-roll, nhạc, matte).

## Hiệu ứng đầu trồi khỏi thẻ (tuỳ chọn)
Layout `split` có thể tách nền người nói để đầu vượt ra mép trên thẻ. Cần video alpha `public/raw_matte.webm` (VP9 + alpha, cùng thời lượng) rồi đặt `"sourceMatte": "raw_matte.webm"`. Tạo bằng CapCut/Runway "Remove background" hoặc `rembg`/MediaPipe. Không có → thẻ vẫn đẹp, chỉ không có pop-out.

## Khi người dùng muốn đổi style
Màu/gradient/font ở `src/theme.ts`; animation ở `src/anim.ts`; hình học layout split ở `SPLIT` trong `src/components/Scenes.tsx`. Thêm element mới: viết component trong `Elements.tsx` và đăng ký vào `MAP`.
