# Style spec — "Warm Tech Explainer" 

Tất cả số đo quy về khung **1080×1920, 30fps**.

## 1. Nhịp dựng (pacing)
| Chỉ số | Giá trị mục tiêu |
|---|---|
| Khoảng lặng dài nhất | < 250ms (jump-cut cắt sạch mọi hơi thở) |
| Đổi layout lớn | **mỗi 3–6s** đổi 1 kiểu khung |
| Chữ trên màn hình | gần như **liên tục 100%** thời lượng, mỗi cụm 1–3s |
| Hook | 0–4s: blur-in mặt + một con số khổng lồ + 2 thẻ video bay 2 bên |
| Cấu trúc | Hook → các bước → phá ngộ nhận → con số/so sánh → CTA comment → CTA follow |

## 2. Bốn layout (lặp xen kẽ)
1. **full** – mặt full khung. Caption ở y≈0.62–0.70 (ngang ngực, dưới cằm). Có punch-in 1.08–1.15 ở các câu nhấn.
2. **split** (demo màn hình) – nền kem gradient, **cửa sổ macOS** chứa screen recording ở trên (x88 y196 w904 h560, bo 18, bóng nâu nhạt), **caption giữa** (y≈0.47–0.50), **thẻ mặt** ở dưới (x118 y1398 w844 h480, bo 22, viền trắng). Có thể tách nền để **đầu trồi ra khỏi mép trên thẻ** (pop-out) → `sourceMatte`.
3. **brown** – nền là chính video nói chuyện **blur ~40px + phủ nâu** (#6B3E22→#2A170C), lưới mờ 72px, quầng sáng cam giữa, bokeh, vignette. Dùng cho: thẻ số, trích dẫn lớn, so sánh VS, CTA comment.
4. **cream** – nền kem #FBF4EE + đốm đào mờ trôi chậm. Dùng cho bộ đếm % với vòng chấm halftone, lưới thumbnail.

Chuyển cảnh: **blur-dissolve 8 frame** (mờ 24px + scale 1.06 + fade). Cảnh mở đầu: khung hình mờ 18px → nét trong 14 frame.

## 3. Typography
| Style | Font | Cỡ (px@1080) | Màu |
|---|---|---|---|
| small (dòng 1) | Inter SemiBold 600 | 44–50 | trắng + bóng mềm |
| accent (dòng 2) | Inter ExtraBold 800, tracking −0.025em | 60–84 | gradient #FFFFFF→#FFD2BA |
| serif | **Playfair Display Bold Italic** 800 | 64–110 | gradient #FFE9DC→#F4A783 |
| serifBox | Playfair italic trong hộp kính | 50–64 | như serif |
| hero | Inter Black 900, −0.05em | 170–190 | gradient trắng→đào + extrude 3D 9 lớp #E9B497/#C98463 |
| cream (trên nền kem) | Inter Bold 700 | 44–56 | nâu #5A3A28, từ khoá cam #E07B45 |
| creamSerif | Playfair italic | 60–82 | gradient #F0A060→#D9652B |
| creamPill | Playfair italic trong "viên" trắng nổi | 56–70 | cam, viền đào, bóng nâu |

**Quy tắc caption 2 tầng** (quan trọng nhất): KHÔNG phải phụ đề nguyên văn. Mỗi câu nói → rút thành
- dòng 1 = ngữ cảnh ngắn (small, 2–5 từ),
- dòng 2 = **từ khoá ăn tiền** (accent hoặc serif, to gấp 1.5–2×), xuất hiện **trễ hơn** đúng lúc người nói nói từ đó.
Xen kẽ sans ↔ serif cho dòng 2 để tạo nhịp. Có lúc thêm dòng 3 rất to .

## 4. Animation chữ
- **Blur-in**: blur 12→0px, opacity 0→1, translateY 14→0, scale 1.08→1, 9 frame, ease `cubic-bezier(.16,1,.3,1)`, stagger từng từ 2 frame (perWord: 4 frame).
- **Exit**: blur 0→10 + fade, 6 frame. Không có kiểu "bật" thô.
- Số đổi giá trị: scale 1.18→1 + vòng chấm nở + sparkle ✦.
- Gạch ngang myth: thanh đỏ #E0555A chạy trái→phải 8 frame, chữ mờ đi 35%.

## 5. Thành phần đồ hoạ (element)
floatCards (thẻ video nghiêng ±7° viền trắng 5px, trôi lên xuống) · statCard (thẻ cam #D9714D viền đào + glow) · folderTree (thư mục nâu + nhãn + chú thích serif) · glassList (hộp kính + gạch ngang) · progress (thanh % kính) · chips (chip + mũi tên đào) · counter (số 0→100% + halftone) · checklist (tick tròn) · vsCards · quote (❝ + serif/sans trộn) · commentCard (ô comment gõ chữ + thẻ tài liệu) · followCard (thẻ kênh + con trỏ bấm Follow) · carousel (dải thumbnail chạy ngang phía trên) · phoneFan · grid · stamp (tag kính xoay) · image.

**Glass**: fill rgba(70,40,25,.38), backdrop blur 16px, viền 2px rgba(255,222,200,.55), inner highlight.

## 6. Âm thanh
| Thuộc tính | Mục tiêu |
|---|---|
| Loudness tích hợp | **−14 LUFS**, TP −1, LRA thấp (giọng nén chặt) |
| Giọng | mono giữa, compressor mạnh, không khoảng lặng |
| Nhạc nền | stereo, thấp hơn giọng ~20dB. 1/3 đầu nhẹ (không bass), sau đó **bass/beat vào** (120–135 BPM) |
| Điểm nhấn | hit trầm (impact) ở câu chốt, **cắt hẳn nhạc ~1s** rồi nhạc vào lại mạnh hơn |
| SFX | whoosh mỗi lần đổi layout, pop khi chữ to/thẻ hiện, tick khi chữ nhỏ, ding khi số đổi, click chuột ở nút Follow, gõ phím ở ô comment |

Gợi ý nhạc: lo-fi/chill electronic 120–135 BPM, không lời, có đoạn build-up — dùng nhạc có quyền (thư viện TikTok/CapCut, Epidemic, Artlist…).
