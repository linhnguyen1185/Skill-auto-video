# timeline.json — schema & cheat-sheet

Mọi thời gian = **giây trên video đầu ra** (sau jump-cut). File: `<project>/public/timeline.json`. Media đặt trong `<project>/public/`.

```jsonc
{
  "fps": 30, "width": 1080, "height": 1920, "duration": 39,
  "source": "raw.mp4",            // talking head đã prep (giọng lấy từ file này)
  "sourceMatte": null,            // "raw_matte.webm" (VP9 alpha) -> đầu trồi khỏi thẻ ở layout split
  "music": {"file": "music.mp3", "volume": 0.12, "cuts": [[26.0, 27.0]]},  // cuts = đoạn tắt nhạc để nhấn
  "autoSfx": true, "sfxVolume": 1,
  "scenes":   [ {start,end,layout,...} ],
  "punchIns": [ {"start":16,"end":17,"scale":1.14,"origin":"50% 30%"} ],
  "captions": [ ... ],
  "elements": [ ... ],
  "sfx": [ {"t": 22.4, "file": "sfx/impact.wav", "volume": 0.7} ]  // sfx thủ công thêm vào auto
}
```

## scenes (phủ kín 0 → duration, không hở)
| layout | tuỳ chọn |
|---|---|
| `full` | `zoom` (1.0–1.15), `blurIn` (cảnh đầu) |
| `split` | `screen`: ảnh/video quay màn hình (`"blank"` = cửa sổ trắng, bỏ trống = không có cửa sổ), `screenStart` (giây), `facePos` ("50% 24%") |
| `brown` | nền nâu từ video blur — luôn đi kèm 1 element lớn (statCard/quote/vsCards/commentCard) |
| `cream` | nền kem — đi kèm counter/grid |
| `broll` | `media` (video/ảnh trong public/, thường từ fetch_broll.py), `mediaStart` (giây trong clip), `mediaPos` ("50% 50%" vị trí crop), `zoomOut` (zoom 1.12→1 thay vì 1→1.12) |

## captions
```jsonc
{"start": 13.5, "end": 17.0, "y": 0.64, "x": 0.5, "align": "center",
 "lines": [
   {"text": "nhiều người nghĩ", "style": "small"},
   {"text": "dựng video phải khó", "style": "accent", "at": 14.2, "perWord": true, "size": 60}
 ]}
```
- `style`: small · accent · serif · serifBox · cream · creamSerif · creamPill · hero
- `cream`: bọc từ trong `*sao*` để tô cam: `"đưa *clip* vào thư mục"`
- `y` gợi ý: full 0.62–0.70 · split 0.47–0.50 (hoặc 0.69 nếu cửa sổ cao) · tiêu đề trên cùng 0.10
- Không để 2 caption cùng vùng chồng thời gian (trừ khi một cái ở y≈0.1 làm tiêu đề).

## elements (field chung: type, start, end)
| type | field riêng |
|---|---|
| floatCards | images[2–4] |
| statCard | label, values[], switchAt, icon? |
| folderTree | step, root, note, children[{name,sub,at,subAt}] |
| glassList | y, items[{text,at,strikeAt?}] |
| progress | label, value, y |
| chips | x, y, items[{text,at}] (item giữa to nhất) |
| counter | label, from, to, suffix, countAt, countFrames |
| checklist | title, y, items[{text,checkAt}] |
| vsCards | left{big,label,sub}, right{...}, rightAt |
| quote | lines[{text,at}] — `*serif to*`, `_sans đậm_`, còn lại serif thường |
| commentCard | typed, typeAt, caption, cardTitle, cardSub, placeholder |
| followCard | name, handle, logo, clickAt, button, done |
| carousel | images[], y, speed |
| phoneFan | images[], y |
| grid | images[], cols |
| stamp | text, x, y, rotate, size |
| image | file, x, y, w, h, rotate, fromX, fromY, radius, border |

## auto SFX (autoSfx: true)
whoosh trước mỗi scene 0.12s · pop cho dòng chữ to & element · tick cho caption chỉ có chữ nhỏ · ding ở statCard.switchAt · riser ở counter · click ở followCard · typing ở commentCard · scratch ở glassList.strikeAt · tick ở checklist.checkAt.
