# ⛏️ Vực Sâu Cổ Ngữ — Echoes of the Deep (A1 → B1 Pixel RPG)

**Vực Sâu Cổ Ngữ** là game nhập vai thám hiểm hang động đánh theo lượt (**2D 16-bit Pixel Art RPG**), thiết kế tối ưu cho màn hình dọc 1 tay trên di động (Web / PWA / Android Capacitor), giúp luyện **từ vựng tiếng Anh chuẩn CEFR từ A1 → A2 → B1 theo ngữ cảnh**.

## Tính năng chính
- **60 Hang Động Địa Chất (`0m → 3.000m`, A1 → B1):**
  - *Tầng 1 (A1 — Map 01–15, `0–300m`)*: Tầng Ánh Sáng & Cửa Hang.
  - *Tầng 2 (A2 — Map 16–35, `300–1.200m`)*: Thành Phố Ngầm & Hầm Mỏ Cổ.
  - *Tầng 3 (B1 — Map 36–60, `1.200–3.000m`)*: Thánh Địa Pha Lê & Tâm Địa Cầu.
  - **6 bối cảnh hang động** đổi theo độ sâu, cơ chế **Đèn Pin (Light Gauge)**, **ngã rẽ 3 hướng** (*Đi Thẳng / Đi Sâu Tinh Anh / Leo Lên hồi phục*) và **Bản Đồ Hang 60 phòng phong cách Castlevania**.
- **60 Quái Vật 16-bit Pixel Art chia 5 nguyên tố (không có Slime):**
  - *Hỏa, Thủy, Bóng Tối, Thánh Quang, Địa Cổ* (12 quái mỗi hệ) với hiệu ứng tấn công riêng theo từng nguyên tố và công cụ chỉnh sửa pixel trực quan (`editor.html`).
- **Học từ vựng ngữ cảnh + Ôn tập thông minh SRS (5 cấp):**
  - 65 từ vựng cốt lõi `A1 → A2 → B1` kèm IPA, nghĩa tiếng Việt, câu ví dụ song ngữ và phát âm tiếng Anh (TTS).
  - 4 chế độ câu hỏi: *Ngữ cảnh*, *Điền khuyết*, *Đồng nghĩa*, *Trái nghĩa* — tự động chuyển câu tiếp theo sau khi trả lời.
  - **🏠 Nhà Ôn Từ (Flashcard SRS)** & **⚒️ Lò Rèn Chính Tả (Spelling Forge)**.
- **🌳 Cây Kỹ Năng tích hợp:**
  - **Nhóm Từ (6 nhánh):** Mở khóa để giải mờ đáp án (chỉ gợi ý ký tự/từ đầu–cuối khi bị mờ) và nhận chỉ số bị động.
  - **Cổ Ngữ (46 nút):** Cây kỹ năng dark-fantasy SVG tương tác nhúng trực tiếp (3 Đại Ấn *Đèn Pha Lê, Cổ Thụ Rễ Đá, Bia Cổ Ngữ*, hỗ trợ pan & pinch-to-zoom trên mobile).

---

## 🤖 Hỗ trợ từ AI

### Vai trò của AI trong quá trình xây dựng dự án
- **Thiết kế game & nội dung học thuật:** Xây dựng cốt truyện thám hiểm hang động 60 map theo chuẩn CEFR (`A1 → B1`), biên soạn dữ liệu từ vựng kèm câu ngữ cảnh song ngữ, từ đồng/trái nghĩa và cơ chế lặp lại ngắt quãng SRS 5 cấp.
- **Đồ họa 16-bit Pixel Art:** Hỗ trợ thiết kế và viết script tạo sprite Hiệp Sĩ cùng 60 quái vật 5 nguyên tố và công cụ Bestiary / Pixel Sprite Editor (`editor.html`).
- **Lập trình & tối ưu Mobile:** Triển khai toàn bộ engine chiến đấu HTML5 Canvas, hiệu ứng chiêu thức theo nguyên tố, chuyển cảnh 3 hướng, bản đồ Castlevania 60 phòng, Cây Kỹ Năng Cổ Ngữ 46 nút SVG nhúng trực tiếp và tối ưu giao diện dọc mobile (sẵn sàng đóng gói Android qua Capacitor).
- **Kiểm thử giao diện tự động:** Kiểm tra trực tiếp trên khung hình điện thoại (`412×915`), phát hiện và sửa lỗi bố cục, luồng tự chuyển câu và tương tác cảm ứng.

### Định hướng nâng cấp tính năng AI cho người chơi
- **Gia sư ngữ cảnh tức thì (AI Tutor):** Giải thích ngắn lý do chọn đáp án khi trả lời sai và gợi ý ví dụ sát đời sống.
- **Câu hỏi thích ứng (Adaptive Quiz):** Tự điều chỉnh độ khó và dạng bài theo các từ người chơi hay sai kết hợp SRS.
- **Luyện đặt câu tại Trại Lửa Trại:** Chấm ngữ pháp và góp ý cách diễn đạt tự nhiên khi người chơi đặt câu với từ vừa học.
- **Luyện phát âm & Nghe vọng (Echo Listening):** Đánh giá phát âm và điều chỉnh tốc độ đọc theo trình độ `A1 → B1`.

---

## Cách chạy thử (PC & Điện thoại qua Wi-Fi)

```powershell
npm.cmd install
npm.cmd run dev
```

Mở `http://localhost:5173` trên máy tính, hoặc mở địa chỉ **Network (`http://192.168.x.x:5173`)** trên trình duyệt điện thoại (cùng Wi-Fi) → chọn **Thêm vào màn hình chính (Add to Home Screen)** để chơi toàn màn hình như App.

---

## Đóng gói Android (`.apk`) bằng Capacitor

```powershell
npm.cmd run build
npx.cmd cap add android
npx.cmd cap sync android
npx.cmd cap open android
```
