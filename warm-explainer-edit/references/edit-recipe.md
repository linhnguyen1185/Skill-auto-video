# Edit recipe — biến transcript thành timeline (cách "đạo diễn" một video)

## A. Chia khối nội dung → chọn layout
Đọc transcript, gán mỗi câu một **vai trò**, rồi chọn layout + element theo bảng:

| Vai trò câu nói | Layout | Element / caption | Ví dụ |
|---|---|---|---|
| Hook (câu đầu, hứa hẹn kết quả + thời gian) | full + `blurIn` | caption y=0.10: small + **hero** (con số) ; `floatCards` 2 bên | "từ clip quay thô / 3 bước", thẻ video bay |
| Hướng dẫn thao tác trên máy | split + `screen` | caption cream giữa (từ khoá `*cam*`), dòng 2 creamSerif | "đưa *clip* vào thư mục / rồi gõ yêu cầu" |
| Số tiền / số lượng / điều kiện | brown | `statCard` (values đổi từ 0 → giá trị thật) | "0 bước → 3 bước" |
| Bước có cấu trúc (thư mục, sơ đồ) | split không screen | `folderTree` + caption `creamPill` | "Bước 1 · Video của tôi" |
| Câu khẳng định ngắn | full | small + serifBox | "trước khi xuất / xem lại một lượt" |
| Liệt kê công cụ / tính năng | split + screen | `stamp` số lượng + caption creamSerif đổi theo từng mục | "4 việc cần làm" |
| Chỉ dẫn hành động (bỏ file, dán prompt) | brown | `quote` 3 dòng | "❝ nói điều / bạn biết / rõ nhất" |
| Ngộ nhận / myth | full | `glassList` + strikeAt từng dòng | "Phải giỏi phần mềm" gạch ngang |
| Tỉ lệ / thực tế | full | `progress` | "bản nháp đầu: 70%" |
| Quy trình lặp | full | `chips` có mũi tên | cắt → phụ đề → nhạc |
| "Nhiều / rất nhiều" | full | `carousel` dải thumbnail trên đầu | nhiều clip, nhiều bản dựng |
| Sự thật gây sốc (%) | cream | `counter` 0→100 + impact SFX + cắt nhạc ngay sau | "đang xuất video: 0 → 100%" |
| Liệt kê phần đã tách | full | `checklist` | "Kiểm tra nhanh" |
| So sánh cũ vs mới | brown | `vsCards` | bằng tay vs tự động |
| CTA comment | brown | `commentCard` | "Bình luận để nhận hướng dẫn" |
| Portfolio / sản phẩm | cream | `grid` | lưới 9 video |
| CTA follow | full | `followCard` + caption serif "theo dõi nhé" | thẻ kênh + con trỏ |
| Ví dụ đời thường / bối cảnh cụ thể (không có screen recording) | broll | clip stock từ `fetch_broll.py` + caption y≈0.72 | "ngồi cả đêm sửa video" → "tired person laptop night" |

## B. Viết caption 2 tầng
1. Lấy câu nói, gạch bỏ hư từ ("thì", "là", "nha", "và", "để"…).
2. Tách **ngữ cảnh** (2–5 từ) và **từ khoá** (1–4 từ, là danh từ/động từ mạnh, con số).
3. `start` caption = thời điểm bắt đầu nói ngữ cảnh (lấy từ words[].s), dòng 2 `at` = thời điểm bắt đầu nói từ khoá.
4. `end` = trước caption kế tiếp 0–0.1s (caption nối tiếp nhau, gần như không hở).
5. Luân phiên style dòng 2: accent → serif → accent… Từ cảm xúc/ẩn dụ → serif rất to (100–140px) hoặc accent 84px.
6. Câu có danh sách nói nhanh → `perWord: true`.
7. Mỗi caption 1–3s. Câu dài >3s → tách thành 2 caption.

## C. Nhịp hình
- Bắt đầu mỗi scene ≈ đầu một câu (words[].s), chênh ≤0.1s.
- Punch-in (1.08–1.15) ở 1–2s cuối của câu then chốt khi layout full kéo dài.
- Trước một scene brown/cream nên là full; sau brown quay lại full hoặc split.
- 3 giây đầu phải có ít nhất: blurIn + hero + floatCards (hook thị giác).
- 2–3 giây cuối: followCard + caption serif.

## D. Âm thanh
- Giọng: prep.py đã xử lý (-16 LUFS), render.sh master -14 LUFS.
- Nhạc: `volume` 0.12 (≈ -20dB dưới giọng). Nếu nhạc có đoạn nhẹ/đoạn beat, căn đoạn beat vào ~35% thời lượng.
- Cao trào: `sfx` thêm `{"t": <ngay trước counter>, "file": "sfx/impact.wav", "volume": 0.7}` và `music.cuts` = [[t_cut, t_cut+1.0]] ngay sau câu chốt.
- autoSfx lo whoosh/pop/tick/ding/click/typing — chỉ thêm tay khi cần.

## E. Checklist trước khi render
- [ ] scenes phủ kín 0→duration, không chồng/không hở
- [ ] mọi file trong timeline tồn tại trong public/
- [ ] caption không trùng vùng với element cùng thời điểm (glassList/progress ở trên ⇒ caption y≥0.6)
- [ ] chính tả tiếng Việt đã soát
- [ ] still mỗi layout 1 khung: chữ không đè mặt
