---
schema_version: 1
feature: Ca kiểm lời gọi model nhận ra lỗi tên miền không có mà không phải chờ máy chủ tên miền của máy chạy
slug: ca-goi-model-khong-cho-ten-mien
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [cli]
status: machine-cleared
approved_by: Mạnh
approved_at: 2026-12-30
design_doc: docs/superpowers/specs/2026-12-30-ca-goi-model-khong-cho-ten-mien-design.md
lo_trinh_ma: HT117
---

# Acceptance Contract: ca-goi-model-khong-cho-ten-mien

## Context

Hàng HT117. Một ca kiểm của lớp trần tiền model đỏ 2 trong 3 lượt trọn bộ trên M5 đêm 29/12. Ca gọi một tên miền không có thật và phải chờ máy chủ tên miền trả lời;
máy chủ chậm hơn 5 giây thì ca đỏ, dù sản phẩm không sai. Hàng này sửa ca kiểm, không sửa mã chạy thật.

Nhật ký M5 cho thấy đúng lúc ca đỏ (00:36:47 ngày 30/12): hai máy chủ tên miền IPv6 không trả lời bốn lần hỏi, tới máy chủ IPv4 mới có trả lời, tổng cộng 6,2 giây.

Ca nằm trong `agent/tests/goi-model.test.ts`. Phép đo E4 của HT87 trần chung tiền model (Mạnh ký 24/12) có chạy tệp này.

Source input: lời giao của phiên giám sát 30/12, `docs/plan/lo-trinh.json` hàng HT117. Hàng nền, miễn số trên màn.

## Criteria

- **AC-1** (không phụ thuộc máy chủ tên miền) Given máy chủ tên miền không trả lời, When chạy tệp ca, Then mọi ca của tệp đạt (9 ca lúc viết), không ca nào bị bỏ qua, ca này
  xong dưới 3 giây. Trên macOS, dịch vụ tra tên của máy không nhận câu hỏi nào cho tên mới. Given trả lại tên cũ, Then ca đỏ vì quá hạn 5 giây, đúng dấu hiệu đã gặp trên M5.
- **AC-2** (vẫn canh đúng lỗi) Given gỡ nhánh nhận lỗi tên miền trong `laChuaNoi`, When chạy tệp ca, Then ca đỏ ở đúng câu hỏi về tên miền. Given gỡ nhánh nhận cổng đóng,
  Then ca đỏ ở đúng câu hỏi về cổng đóng.
- **AC-3** (chỉ sửa ca kiểm) Then ngoài hồ sơ, thiết kế, lộ trình và hai trang máy vẽ, tệp đổi duy nhất là `agent/tests/goi-model.test.ts`; trong đó chỉ một dòng cũ bị thay, hạn
  5 giây và đủ bảy câu hỏi `laChuaNoi` còn nguyên.

## Out of scope

- Mã chạy thật, gồm `laChuaNoi`: số đo cho thấy hàm đúng như HT87 đã ký.
- Chạy lại trọn E4 của HT87: tệp ca đã nằm trong bộ kiểm agent mà lượt chấm chạy; phần còn lại của E4 không đổi.
- Hai ca nhạy tải khác của kho (dead-man, KDM): là hàng riêng.

## Coverage

- Trục máy chủ tên miền: trả lời nhanh · im · trả lời chậm hơn hạn [thước CE: bảng số đo ngày 30/12 trong design doc] — AC-1, AC-2.
- Trục nhánh nhận lỗi của `laChuaNoi`: tên miền · cổng đóng · lỗi gộp hai địa chỉ · hết hạn nối · đứt sau khi gửi · quá giờ · không có lỗi [thước CE: bảy câu hỏi của ca] — AC-2, AC-3.
- Trục phạm vi tệp: ca kiểm · mã chạy thật [thước CE: danh sách tệp giữa hai commit cố định] — AC-3.

## Notes

- Ba tiêu chí, dưới mục tiêu 8–10 của kit: hàng chỉ thay một dòng của một ca, không có hàng cùng loại để gộp.
- Hàng này sửa tệp mà một phép đo Mạnh đã ký có chạy, nên cần Mạnh duyệt phạm vi. Điều phép đo ấy hỏi không đổi.
- Ngoài-1 (máy định tuyến 2026-12-30, đề xuất S4 known-limits): Người dùng không bị ảnh hưởng gì. Rủi ro là phép kiểm phạm vi vẫn có thể báo đạt nếu về sau có thay đổi ngoài phần kiểm thử của trợ lý AI lọt vào đợt này, nên người ký không nên chỉ dựa vào nó. — `_acceptance/ca-goi-model-khong-cho-ten-mien/rang/do.mjs`
