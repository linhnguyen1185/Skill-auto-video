# Skill Auto Video – Dựng video dọc tự động cho Claude Code

Đưa clip quay thô cho Claude, nhận lại video 9:16 đã cắt khoảng lặng, có phụ đề 2 tầng, đồ họa chuyển động, nhạc nền và tiếng động. Phù hợp với TikTok, Reels và Shorts.

<p align="center"><img src="docs/images/demo.gif" width="300" alt="Video mẫu dựng bằng skill: người nói, phụ đề và sơ đồ chuyển động"></p>

| Clip thô | Sau khi dựng |
|:---:|:---:|
| <img src="docs/images/truoc.jpg" width="260" alt="Khung hình clip thô chưa có chữ"> | <img src="docs/images/sau.jpg" width="260" alt="Cùng khung hình sau khi thêm phụ đề"> |

> Tên skill khi gọi trong Claude Code là `warm-explainer-edit`.

## Skill làm được gì

- **Ghép nhiều clip** và cân âm lượng giữa các clip.
- **Cắt khoảng lặng theo từng từ**, hạn chế bị cụt chữ.
- **Phụ đề 2 tầng**: dòng nhỏ là ngữ cảnh, dòng to là từ khóa, hiện đúng lúc nói.
- **17 loại đồ họa**: thẻ số, sơ đồ, danh sách gạch bỏ, bộ đếm, thẻ so sánh, trích dẫn, ô bình luận, thẻ theo dõi…
- **Tự tạo nhạc nền và tiếng động**, không cần tải nhạc ngoài.
- **Lấy cảnh minh họa** từ Pexels và Pixabay (tùy chọn, cần API key miễn phí).
- **Xuất MP4** 1080×1920, âm lượng khoảng −14 LUFS.

## Hình ảnh các hiệu ứng

| Mở đầu | Chia đôi màn hình | Thẻ số |
|:---:|:---:|:---:|
| <img src="docs/images/mo-dau.jpg" width="230" alt="Mở đầu với chữ lớn và hai thẻ ảnh nghiêng"> | <img src="docs/images/chia-doi.jpg" width="230" alt="Cửa sổ màn hình ở trên, người nói ở dưới"> | <img src="docs/images/the-so.jpg" width="230" alt="Thẻ cam hiển thị con số lớn"> |
| **Sơ đồ** | **Phụ đề hộp kính** | **Chuỗi bước** |
| <img src="docs/images/so-do.jpg" width="230" alt="Sơ đồ thư mục ba nhánh"> | <img src="docs/images/phu-de.jpg" width="230" alt="Phụ đề hai tầng, từ khóa trong hộp kính"> | <img src="docs/images/chuoi-buoc.jpg" width="230" alt="Ba bước nối nhau bằng mũi tên"> |
| **Gạch bỏ hiểu lầm** | **Bộ đếm** | **Danh sách kiểm tra** |
| <img src="docs/images/gach-bo.jpg" width="230" alt="Ba dòng chữ bị gạch ngang"> | <img src="docs/images/bo-dem.jpg" width="230" alt="Bộ đếm phần trăm trên nền kem"> | <img src="docs/images/kiem-tra.jpg" width="230" alt="Danh sách có dấu tích"> |
| **So sánh** | **Trích dẫn** | **Kêu gọi bình luận** |
| <img src="docs/images/so-sanh.jpg" width="230" alt="Hai thẻ so sánh trước và sau"> | <img src="docs/images/trich-dan.jpg" width="230" alt="Câu trích dẫn lớn trên nền nâu"> | <img src="docs/images/binh-luan.jpg" width="230" alt="Ô bình luận tự gõ chữ"> |

## Cài đặt

### Cần có trước

| Phần mềm | Kiểm tra bằng lệnh |
|---|---|
| [Claude Code](https://claude.com/claude-code) | `claude --version` |
| [Node.js](https://nodejs.org) 18 trở lên | `node --version` |
| [Python](https://www.python.org) 3 | `python3 --version` |
| Google Chrome (nên có, dùng dự phòng khi dựng hình) | – |

Skill được làm và thử trên **macOS**. Linux và Windows (qua WSL) chưa được thử.

### Bước 1. Tải skill về máy

```bash
git clone https://github.com/linhnguyen1185/Skill-auto-video.git
```

```bash
mkdir -p ~/.claude/skills && cp -R Skill-auto-video/warm-explainer-edit ~/.claude/skills/
```

Không dùng Git? Tải [file đóng gói](dist/warm-explainer-edit.skill) rồi giải nén vào `~/.claude/skills/`:

```bash
mkdir -p ~/.claude/skills && unzip ~/Downloads/warm-explainer-edit.skill -d ~/.claude/skills/
```

> Nếu máy đã có thư mục `~/.claude/skills/warm-explainer-edit`, hãy chuyển nó đi nơi khác trước khi cài.

### Bước 2. Cài phần nhận dạng giọng nói và ffmpeg

```bash
python3 -m pip install openai-whisper imageio-ffmpeg
```

### Bước 3. Kiểm tra

Mở một phiên Claude Code **mới** rồi gõ `/warm-explainer-edit`. Nếu skill hiện trong danh sách là đã cài xong.

Lần dựng đầu tiên sẽ lâu hơn vì máy phải tải Remotion, trình duyệt dựng hình và mô hình nhận dạng giọng nói.

## Cách dùng

1. Mở Claude Code trong thư mục chứa video.
2. Kéo thả clip vào khung chat.
3. Gõ yêu cầu bằng tiếng Việt, ví dụ:

> Dùng skill warm-explainer-edit dựng video này, cắt khoảng lặng, thêm phụ đề và nhạc nền.

> Dùng skill warm-explainer-edit ghép 2 clip này thành một video, clip 1 trước, clip 2 sau.

> Dùng skill warm-explainer-edit dựng video này. Tên kênh là "…", cuối video kêu gọi bình luận chữ "Tư vấn".

> Sửa phụ đề ở giây 12 thành "…", rồi xuất lại.

Video hoàn chỉnh nằm ở `<thư mục dự án>/out/final.mp4`.

### Mẹo để video đẹp hơn

- Quay dọc 9:16, đủ sáng, giọng rõ, ít tiếng ồn.
- Chừa khoảng trống ở ngực hoặc trên đầu để đặt chữ.
- Nói trước tên riêng, tên sản phẩm cho Claude để phụ đề viết đúng.
- Gửi kèm ảnh sản phẩm hoặc video quay màn hình nếu có.
- **Luôn xem và nghe lại trước khi đăng**, nhất là chính tả, con số và tên riêng.

## Cảnh minh họa từ Pexels và Pixabay (tùy chọn)

1. Lấy API key miễn phí tại [Pexels](https://www.pexels.com/api/) hoặc [Pixabay](https://pixabay.com/api/docs/).
2. Tạo file `~/.config/warm-explainer/keys.env` với nội dung:

```
PEXELS_API_KEY=key_của_bạn
PIXABAY_API_KEY=key_của_bạn
```

Chỉ cần một trong hai key. Không gửi key vào khung chat và không đưa file này lên GitHub.

## Tùy chỉnh

| Muốn đổi | Sửa file |
|---|---|
| Màu sắc, phông chữ | `template/src/theme.ts` |
| Chuyển động của chữ | `template/src/anim.ts` |
| Đồ họa | `template/src/components/Elements.tsx` |
| Bố cục khung hình | `template/src/components/Scenes.tsx` |
| Nội dung và thời điểm của một video | `public/timeline.json` trong dự án video |

Cú pháp đầy đủ: [timeline-schema.md](warm-explainer-edit/references/timeline-schema.md). Cách chọn bố cục theo lời nói: [edit-recipe.md](warm-explainer-edit/references/edit-recipe.md).

## Lỗi thường gặp

| Hiện tượng | Cách xử lý |
|---|---|
| `externally-managed-environment` khi cài bằng pip | Tạo môi trường riêng: `python3 -m venv ~/whisper-env && source ~/whisper-env/bin/activate`, cài lại Bước 2, rồi mở Claude Code từ chính cửa sổ đó |
| `ffmpeg không tìm thấy` | Chạy lại Bước 2, hoặc `brew install ffmpeg` |
| `Target closed` khi dựng hình | Cài Google Chrome. Skill tự chuyển sang dùng Chrome |
| Phụ đề sai chính tả | Nhận dạng giọng nói có thể nghe nhầm. Gửi câu đúng cho Claude sửa |
| Claude không nhận ra skill | Kiểm tra có file `~/.claude/skills/warm-explainer-edit/SKILL.md`, rồi mở phiên mới |

## Cấu trúc repo

```
warm-explainer-edit/     skill để cài vào Claude Code
├── SKILL.md             quy trình Claude làm theo
├── scripts/             cắt ghép, nhận dạng giọng, tạo nhạc, xuất video
├── template/            mẫu dự án Remotion
└── references/          tài liệu phong cách và cú pháp
docs/images/             ảnh minh họa
dist/                    file .skill đóng gói sẵn
```

## Giấy phép

- **Mã nguồn và tài liệu:** [MIT](LICENSE). Bạn được dùng, sửa, chia sẻ và dùng cho việc kinh doanh, miễn là giữ dòng bản quyền.
- **Hình ảnh tác giả** trong `docs/images/`: giữ toàn quyền, không thuộc MIT. Xem [điều khoản](docs/images/LICENSE.md).
- **Remotion** (công cụ dựng hình) có [giấy phép riêng](https://www.remotion.dev/license): miễn phí cho cá nhân, doanh nghiệp tối đa 3 người và tổ chức phi lợi nhuận đủ điều kiện; doanh nghiệp từ 4 người cần mua giấy phép. Điều kiện có thể thay đổi, hãy xem trang chính thức.
- Cảnh từ Pexels, Pixabay theo điều khoản của từng trang.

Ảnh minh họa được cắt từ video của chính tác giả, trong đó clip gốc được tạo bằng AI. Repo không chứa hình ảnh, âm thanh hay video của người khác.

## Tác giả

**Linh Kều AI** – [github.com/linhnguyen1185](https://github.com/linhnguyen1185)

Thấy lỗi hoặc có góp ý? Hãy mở một [Issue](https://github.com/linhnguyen1185/Skill-auto-video/issues).
