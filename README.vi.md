# Loopuff

[简体中文](README.zh.md) · [繁體中文](README.zh-Hant.md) · [English](README.md) · [Deutsch](README.de.md) · [Español](README.es.md) · [Français](README.fr.md) · [Tiếng Việt](README.vi.md) · [Русский](README.ru.md) · [Українська](README.uk.md) · [العربية](README.ar.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

Học lập trình và Tolang qua trò chơi.

Đọc mã, dự đoán kết quả, sửa chương trình rồi tự giải bài toán mới mà không cần mẫu.

[shixilin.com/games/loopuff](https://shixilin.com/games/loopuff/vi/)

[Phi vụ kho báu](https://shixilin.com/games/loopuff/vi/play/vault/) có ba cơ chế nối tiếp. Dùng kết quả tính để mở khóa, thử đặt tên cho giá trị và gửi tín hiệu theo thứ tự. Có manh mối mới để chơi lại, lưu mã và ba dấu ấn.

[Điều phối Cảng sao](https://shixilin.com/games/loopuff/vi/play/dispatch/): Định tuyến hàng hóa bằng điều kiện, vòng lặp, hàm và các tin nhắn phối hợp với nhau. Mỗi vòng mới mang đến dữ liệu điều phối mới.

[Đột nhập ngân hàng](https://shixilin.com/games/loopuff/vi/play/heist/): Viết một chiến lược biết quan sát bảo vệ tuần tra và mang chiếc cặp ra ngoài. Mỗi quyết định đều làm thay đổi một lượt chơi diễn ra liên tục.

## Mã hiện có

Mười ba nhiệm vụ bao quát kiến thức lập trình nền tảng, điều kiện, vòng lặp, hàm và phản hồi trong Tolang, sau đó đến thông điệp và cơ chế nhận kết hợp. Mỗi nhiệm vụ đều có phần dự đoán, giải thích, chỉnh sửa và một bài tập tự làm; bốn nhiệm vụ đầu còn yêu cầu tự viết một chương trình ngắn từ trình soạn thảo trống. Khóa học và giao diện hỗ trợ 11 ngôn ngữ. Chương trình chạy cục bộ trong một trình thông dịch phục vụ giảng dạy có giới hạn, không phải trình biên dịch Tolang đầy đủ hay TVM. Các bài tập tự làm kiểm tra đầu ra thực tế và việc vận dụng những khái niệm được yêu cầu để tạo ra đầu ra đó; tốc độ gõ không ảnh hưởng đến điểm số.

Bài tự viết được chấm trên thang 100 điểm theo khả năng chạy, kết quả và yêu cầu của bài. Có thể sửa rồi nộp lại; tốc độ gõ hay việc giống mã mẫu không ảnh hưởng đến điểm.

Ở nhiệm vụ thứ tư, kết quả chương trình quyết định khoảng cách nhảy của plane. Chạy mã, quan sát điểm đáp rồi sửa phép tính để đến hòn đảo nổi.

## Phát triển

```sh
npm test
npm run build
npm run dev
```

## Quy tắc ngôn ngữ

Giao diện, bài học, câu hỏi, gợi ý và lỗi dùng ngôn ngữ đã chọn. Tên tiếng Trung giản thể là 环灵, phồn thể là 環靈; các ngôn ngữ khác dùng Loopuff. Không dịch tên định danh hoặc dấu trong mã. Văn bản Ả Rập viết từ phải sang trái, mã luôn từ trái sang phải.

## Giấy phép

[PolyForm Noncommercial 1.0.0](LICENSE)

PolyForm Noncommercial 1.0.0. Sử dụng thương mại cần được cho phép riêng bằng văn bản.

Phát triển bởi Shixi Lin.
