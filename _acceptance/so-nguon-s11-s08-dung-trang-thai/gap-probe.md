---
slug: so-nguon-s11-s08-dung-trang-thai
at: 2026-12-21T12:09:26Z
verdict: findings
p0: 0
p1: 10
p2: 3
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E1, E3, E6 | Không phép đo nào kiểm ô lý do và ghi chú trên dòng S08 thật; fixture gõ tay chữ cũ | Chữ thật khác một ký tự thì 179 bỏ qua chữ, mọi phép đo vẫn xanh mà sổ máy thu còn «Chưa thu»; bản lùi trả sai chữ | So trên dòng thật của bản chép, trước và sau, rồi lùi, lệch 0 ô | fixed: thêm E8 trên dòng thật; chụp chữ cũ kèm md5 vào probes/s08-truoc.json, E1 và E6 dùng tệp ấy; bước áp so md5 trước |
| P1 | evals E4 | Có thể xanh vì rỗng: chấm lại sau khi máy thu đã áp thì trước và sau là một; không chạy lại bước đo thì tập đỏ đứng yên | Thẻ S08 đỏ lọt vào báo cáo ngày mà phép đo vẫn xanh | Đặt S08 về trước 179, chạy bước nguồn kho hai phía, thêm đối chứng cho tập đỏ | fixed: E4 đủ ba điều ấy |
| P1 | contract Coverage, evals | Không tiêu chí nào chạy test sổ nguồn dù thiết kế nói nó đỏ sau khi áp | Quên sửa test thì bộ test scripts đỏ ở mọi hồ sơ ngay sau khi áp | Chạy test ấy trên bản chép ở hai trạng thái, thêm chiều đỏ | fixed: thêm AC-8 và E9 |
| P1 | contract Đường đo, sổ quyết định | Ngưỡng Cổng Đáng «reason của S08 khớp lần thu gần nhất» bị đổi mà câu hỏi cho người không nói (cùng dạng [noi-du-an-s06#F1]) | Người duyệt tưởng ngưỡng cũ còn nguyên, tới nghiệm thu lại tranh | Nêu trong câu hỏi, đường đo chép ngưỡng cũ và ghi thay bằng gì | fixed: Hỏi-1 nêu rõ ngưỡng đổi; Đường đo chép ngưỡng gốc |
| P2 | contract AC-3, evals E3, E7 | «Đạt, 0 cảnh báo» phụ thuộc lần thu mới, không chỉ phụ thuộc 179 | Lần thu tới giảm quá 5% thì phép đo đỏ dù 179 đúng | So với trạng thái tính riêng từ hai lần thu cuối | fixed: AC-3, E3, E7 so với trạng thái tính riêng |
| P1 | design 3b, contract AC-7 | Vế S07: trên cloud bảng nguồn mất hàng S07 chứ không hiện «Tạm dừng» | Người xem cloud tưởng S07 bị xoá, không có nút bật lại | Đọc ops-cloud.ts: bảng dựng từ hàng độ tươi | accepted: ghi giới hạn ở design, contract Notes và Out of scope; thẻ nguồn kho trên cloud vẫn hiện S07 |
| P1 | contract AC-10, evals E11 | Nói phần lên cloud chỉ đổi một ô, thật ra đổi ba chỗ | Đo đúng câu chữ thì đỏ, đo như E11 cũ thì xanh mà không thấy | So trọn bản tin và gói cloud, đòi đúng ba khác biệt | fixed: AC-10 kê ba chỗ, E11 so nội dung |
| P1 | contract AC-2, AC-9 | Hai tiêu chí trái nhau khi sổ không có dòng S08 | Người viết mã buộc vế S07 phụ thuộc vế S08 | Ca không có dòng S08, S07 vẫn tạm dừng | fixed: tách hai vế, thêm ca vào E10 |
| P1 | contract AC-9, evals E10 | Áp lại 179 sau khi người đã bật lại S07 thì S07 bị dừng lần nữa | Mạnh cho thu lại, bản thu đầu chưa về, 179 áp lại | Ca dừng, bật lại, áp lại | fixed: 179 bỏ qua khi có lệnh bật lại đã áp; hỏi lại lời Mạnh trước khi áp |
| P1 | contract AC-9 | Mốc 05/12 không nói cột nào, nguồn nào, múi giờ nào | Mốc lệch bảy giờ, hoặc không thấy bản thu dùng nguồn chung | Ca hai cách nhận bản thu, hai múi giờ | fixed: ghi rõ cột, mốc, hợp hai cách |
| P1 | evals E11 | Lượt khô của sync-cloud chỉ in số đếm, băm số đếm thì xanh rỗng | Nội dung danh bạ đổi mà số dòng giữ | Đối chứng sửa một ô, giữ số dòng | fixed: băm nội dung từng bảng, thêm đối chứng |
| P2 | evals E4, E9 | Hai phép đo nêu S07 mà không đo được S07 | Người đọc tưởng đã có bằng chứng | So ô độ tươi quá hạn của báo cáo ngày | fixed: E4 đo ô ấy; AC-8 ghi NK5-AC-7 là hồi quy |
| P2 | contract AC-6, evals E5, E6 | Luật lùi S07 chưa rõ; lệnh đo có thể gửi cảnh báo thật | S07 về đang thu mà còn điều kiện bật lại; probe bắn tin ra ngoài | Ca chỉ sửa điều kiện bật lại; gỡ biến gửi tin | fixed: ba ô S07 lùi cùng nhau; E5 gỡ WEBHOOK_URL |
