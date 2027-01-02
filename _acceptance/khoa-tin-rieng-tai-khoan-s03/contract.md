---
schema_version: 1
feature: Thêm tài khoản thu S03 thì khoá tin nhắn riêng có sẵn; bộ canh đỏ khi thiếu khoá hoặc khi kênh vừa tự trả lời
slug: khoa-tin-rieng-tai-khoan-s03
owner: phanlemanh@gmail.com
risk_tier: T3
surfaces: [cli, config]
status: approved
approved_by: Mạnh
approved_at: 2026-12-31
design_doc: docs/superpowers/specs/2026-12-30-khoa-tin-rieng-tai-khoan-s03-design.md
---

# Acceptance Contract: khoa-tin-rieng-tai-khoan-s03

## Context

Ngày 30/12, 15:29, một tài khoản thu S03 được thêm từ trang Ops của máy thu. Nút thêm không ghi khoá tin nhắn riêng, mà plugin kênh mặc định
«pairing»: ai nhắn riêng thì máy tự trả một đoạn tiếng Anh kèm mã ghép. Lúc 16:22 và 16:23 tài khoản ấy đã trả lời hai người. Mạnh là người phát
hiện và gỡ nó lúc 20:50. Trong cả quãng ấy bộ canh 5 phút vẫn báo «ok», vì nó không kiểm khoá này và trả mã ghép không phải một lượt agent.

Tài khoản chính có khoá, đặt tay từ sự cố 30/10. Không gì giữ cho tài khoản thêm sau cũng có.

Hàng nền: không con số nào trên màn đổi.

Source input: giám sát mở hàng ngày 30/12/2026; bản dò sự cố trong thư mục ghi chú chung của đợt.

## Criteria

- AC-1: Given cấu hình kênh S03 ở bất kỳ bố cục nào, có hay không có tài khoản đang thiếu khoá, When Ops thêm tài khoản, bật hay tắt nhóm, hoặc gỡ
  một tài khoản khác, Then ngay ở lần ghi ấy mọi tài khoản trong cấu hình mang khoá tin nhắn riêng ở giá trị «disabled»; không có lần ghi nào để lại
  tài khoản thiếu khoá.
- AC-2: Given một tài khoản, hoặc cấp kênh, đang đặt khoá ở giá trị khác «disabled», When Ops ghi cấu hình vì bất kỳ việc gì, Then lần ghi bị từ chối, nêu đúng
  lớp vi phạm, tệp cấu hình giữ nguyên từng byte; And When chính tài khoản ấy bị gỡ, Then vẫn gỡ được.
- AC-3: Given kênh và tài khoản đều đang bật mà khoá có hiệu lực không phải «disabled», tính cả thừa hưởng từ cấp kênh, When bộ canh chạy, Then bộ canh đỏ trong cùng nhịp 5
  phút, dòng ghi nêu thứ tự tài khoản chứ không nêu tên hay mã của nó.
- AC-4: Given kênh S03 vừa trả một mã ghép mới, dù cấu hình trông đúng, When bộ canh chạy, Then bộ canh đỏ trong cùng nhịp; lần chạy đầu sau khi cài
  chỉ ghi mốc, nên hai yêu cầu ghép ngày 30/12 không làm nó đỏ; And When bộ canh không đọc được kho yêu cầu ghép ba nhịp liền, Then nó gửi cảnh báo cho
  người mà không tắt gì; dòng ghi không mang mã ghép hay danh tính người nhắn.
- AC-5: Given cấu hình đúng và không có yêu cầu ghép mới, When bộ canh chạy, Then nó vẫn báo «ok», dòng ok nói thêm số tài khoản có khoá; mọi lớp canh
  cũ cho cùng kết quả như trước vòng, và mọi phép đo đã ký của bộ canh, của trang Ops S03 chạy xanh mà không sửa một chữ.
- AC-6: Given máy thu thật, When chạy riêng hai phép kiểm mới ở chế độ chỉ đọc, Then chúng báo «ok» trước khi gộp; hồ sơ áp có đủ lệnh áp, số chạy
  thử, sao lưu trước, cách lùi, lệnh kiểm sau.

## Coverage

Hai trục: tài khoản vào cấu hình bằng đường nào × khoá đang ở giá trị gì. Số đếm từ mã và cấu hình máy thu ngày 30/12.

| Ô | Hiện có | Ca kiểm |
|---|---|---|
| Nút thêm tài khoản, không ghi khoá | 1 lần thật (30/12) | AC-1 |
| Nút thêm tài khoản phải tự dựng tài khoản chính | 0; nhánh có trong mã | AC-1 |
| Ops ghi việc khác khi có tài khoản đang thiếu khoá | 0 | AC-1 |
| Bật nhóm cho tài khoản chưa có trong cấu hình | 0; mã từ chối trước khi ghi | không cần ca |
| Bố cục cũ không có danh sách tài khoản | 0 từ 21/10 | AC-1: ghi khoá ở cấp kênh; AC-3 không phủ, xem Notes |
| Khoá đặt giá trị khác, hoặc rỗng, ở tài khoản hay ở cấp kênh | 0 | AC-2, AC-3 |
| Tài khoản thêm tay hay bằng trình cài đặt của gateway, không qua Ops | 0 | AC-3 |
| Khoá thừa hưởng từ cấp kênh | 0 | AC-3: coi là có khoá |
| Tài khoản đang tắt, hoặc cả kênh đang tắt | 0 | AC-3: không đỏ, vì không nhận tin |
| Khoá đúng mà vẫn trả mã ghép | 0 | AC-4 |
| Người đã được trả mã nhắn lại sau 60 phút | 0 | AC-4: đỏ, vì máy trả mã mới |
| Kho của gateway bận, chưa có hay đổi khuôn | 0 | AC-4: nhắc; ba nhịp liền thì cảnh báo |
| Tệp phép kiểm mới bị thiếu hay lỗi | 0 | AC-5: dòng ok ghi «tin riêng KHÔNG KIỂM» và có cảnh báo |

Ai đọc đầu ra phía sau: gateway nạp cấu hình trong dưới 1 giây; bộ đẩy cảnh báo đọc tệp cảnh báo của bộ canh; trang Ops, thước đo nguồn và bộ khói đọc
dòng ok.

## Out of scope

- Thêm lại hay quét QR cho tài khoản thu thứ hai.
- Đổi cấu hình đang chạy của tài khoản chính, khởi động lại gateway.
- Vá thêm plugin kênh để ghi nhật ký mỗi lần tự trả lời; vòng này đọc bảng yêu cầu ghép thay cho nhật ký.
- Thứ tự đăng xuất rồi gỡ tài khoản: đã đúng, lỗi thấy ngày 30/12 là của lần bấm gỡ thứ hai.
- Thêm một ô khoá tin nhắn riêng trên trang Ops.

## Notes

- Mức nghiêm: chạm an toàn S03. Phép đo chỉ chạy trên cấu hình chép, kho giả và openclaw giả trong thư mục tạm; không chạy trọn bộ canh trên HOME
  thật, vì khi đỏ nó tắt gateway.
- «Đỏ» nghĩa là bộ canh tắt gateway và báo như các lớp cũ (Mạnh chọn ở Cổng Phạm vi 31/12/2026).
- Khi đỏ vì mã ghép, mốc không tự tiến: người đọc rồi xử mốc thì bộ canh mới xanh lại, như lớp canh lượt agent. Lệnh xử mốc nằm trong hồ sơ áp.
- Tệp bộ canh chạy từ checkout chính, nên gộp vào main rồi kéo về là áp ngay, không qua bước cài. Lùi bằng một commit hoàn lại.
- Gộp rồi kéo là bộ canh mới chạy ở nhịp 5 phút kế, cần lời riêng của Mạnh, sau khi VHZ3 xong.
- Đoạn canh cũ bị ghim băm trong một phép đo đã ký, nên phép kiểm mới nằm ở tệp riêng.
- Bố cục không có danh sách tài khoản: cấu hình giả của các phép đo đã ký dùng đúng bố cục ấy và không có khoá, nên bộ canh không đỏ mà ghi «không xét»
  ở dòng ok; cấp kênh khai rõ giá trị sai thì vẫn đỏ. AC-4 vẫn bắt được nếu kênh trả lời.
- Bộ canh chạy 5 phút một lần, nên tài khoản thêm ngoài Ops có thể trả lời người nhắn trong tối đa 5 phút trước khi bị bắt.
- Làn thi công: phần Ops do LL viết, phần bộ canh giao ZV, LL soát.
