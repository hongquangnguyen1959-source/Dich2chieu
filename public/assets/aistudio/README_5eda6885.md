# Hai chiều — Web App Dịch Trực Tiếp (Tiếng Việt ⇄ Tiếng Anh ⇄ Tiếng Trung)

Ứng dụng Web dịch ngôn ngữ **hai chiều theo thời gian thực** giữa **Tiếng Việt**, **Tiếng Anh** và **Tiếng Trung (Giản thể & Phồn thể)** với giao diện tối giản, dịu mắt và dễ theo dõi.

## Tính năng nổi bật

- **Tự động nhận diện chiều dịch 2 chiều**: Chọn cặp ngôn ngữ (`VI ⇄ ZH`, `VI ⇄ EN`, `EN ⇄ ZH`), khi nói hoặc gõ bằng bất kỳ ngôn ngữ nào trong cặp, ứng dụng tự động nhận diện chiều nguồn → đích mà không cần bấm đảo chiều.
- **Luồng hội thoại trực quan**: Văn bản gốc chữ đen rõ nét, bản dịch màu cam san hô nổi bật kèm mốc thời gian (`Người nói 1 • 00:00`) và phiên âm **Pinyin** tự động cho chữ Hán.
- **Giọng nói & Bàn phím**: Hỗ trợ nhận diện giọng nói trực tiếp (`Web Speech Recognition`), tự động đọc to bản dịch (`Speech Synthesis`), tạm dừng/tiếp tục và khung gõ bàn phím nhanh.
- **Chế độ Phụ đề (`Phụ đề`)**: Hai thẻ song ngữ gõ dịch ngược xuôi theo thời gian thực.
- **100% Web tĩnh thuần trình duyệt**: Triển khai trực tiếp trên **GitHub Pages**, Vercel, Netlify hoặc mở trực tiếp tệp `index.html` / `dich-viet-anh-trung-standalone.html`.

## Cấu trúc tệp

- `index.html` — Giao diện chính của ứng dụng Web.
- `styles.css` — Thiết kế giao diện kem sáng / chế độ tối đáp ứng trên điện thoại và máy tính.
- `app.js` — Bộ xử lý dịch 2 chiều thời gian thực, nhận diện ngôn ngữ, Pinyin và giọng nói.
- `dich-viet-anh-trung-standalone.html` — Bản đóng gói trọn bộ trong 1 file HTML duy nhất.
