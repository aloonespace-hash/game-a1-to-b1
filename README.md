# ⚔️ Lexicon Blade — Game 2D Pixel Art Học Tiếng Anh B1 (Android)

**Lexicon Blade** là game nhập vai hầm ngục đánh theo lượt (Turn-based Pixel RPG) thiết kế tối ưu cho màn hình dọc 1 tay trên Android, giúp luyện **từ vựng tiếng Anh CEFR B1 theo ngữ cảnh**.

## Tính năng chính
- **Đồ họa 2D Pixel Art retro** vẽ bằng HTML5 Canvas sắc nét (`pixelated`), hoạt ảnh 2 khung hình, hiệu ứng chém kiếm, rung màn hình, hạt lửa và số sát thương bay lên.
- **Dàn quái hầm ngục đa dạng (không có Slime!)**:
  - *Tầng 1–3 (Hành Lang Đá Cổ)*: Goblin Đạo Tặc, Xương Cung Thủ, **Boss Thủ Lĩnh Nanh Sắt**
  - *Tầng 4–6 (Hầm Mộ Bóng Tối)*: Quỷ Bóng Đêm, Hiệp Sĩ Nguyền Rủa, **Boss Lãnh Chúa Ma Cà Rồng**
  - *Tầng 7–9+ (Pháo Đài Dung Nham)*: Chiến Binh Đá Cổ, Pháp Sư Hỏa Ngục, **Boss Rồng Hắc Diện Thạch**
- **Học từ vựng B1 theo ngữ cảnh + Ôn tập thông minh SRS**:
  - 45 từ vựng B1 cốt lõi với phiên âm IPA, nghĩa tiếng Việt, câu ví dụ & bản dịch đầy đủ.
  - 4 dạng câu hỏi xen kẽ: *Nghĩa trong ngữ cảnh*, *Điền từ vào câu*, *Từ đồng nghĩa (Synonym)* và *Từ trái nghĩa (Antonym)*.
  - Từ nào trả lời sai sẽ tự động được xếp lịch quay lại sau 2–3 lượt và lưu trong **📖 Sổ Từ Vựng B1**.
  - Hỗ trợ nút **🔊 Nghe phát âm tiếng Anh** (Text-to-Speech).
- **Chiều sâu chiến thuật RPG**:
  - Thanh tốc độ **⚡ CRIT** (trả lời nhanh tăng tỷ lệ chí mạng).
  - Chuỗi **🔥 Combo** tăng sát thương & thưởng vàng.
  - Kỹ năng: **⚡ Thánh Quang** (Chiêu cuối 2.3x sát thương + Làm choáng quái 1 lượt), **🧪 Bình Máu**, **🔮 Bùa 50/50**.
  - **⚒️ Lò Rèn Hầm Ngục** nâng cấp Kiếm, Giáp và mua vật phẩm.

---

## Cách chạy thử ngay (PC & Điện thoại Android qua Wi-Fi)

```powershell
npm.cmd install
npm.cmd run dev
```

Mở đường dẫn `http://localhost:5173` trên máy tính, hoặc mở địa chỉ **Network (`http://192.168.x.x:5173`)** trên Chrome của điện thoại Android (cùng Wi-Fi) → chọn **Thêm vào màn hình chính (Add to Home Screen)** để chơi toàn màn hình như App!

---

## Cách đóng gói thành ứng dụng Android (`.apk`) bằng Capacitor

1. Cài đặt **Android Studio** (có Android SDK).
2. Build bản web và tạo thư mục dự án Android (chỉ cần chạy `add android` lần đầu):

```powershell
npm.cmd run build
npx.cmd cap add android
npx.cmd cap sync android
```

3. Mở dự án Android trong Android Studio để chạy trên máy thật hoặc xuất file `.apk` (`Build > Build Bundle(s) / APK(s) > Build APK(s)`):

```powershell
npx.cmd cap open android
```
