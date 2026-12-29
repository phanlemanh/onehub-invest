---
slug: ghi-thuoc-tinh-s16-con-thieu
at: 2026-12-23T10:12:44Z
verdict: findings
p0: 1
p1: 6
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | design, contract, evals | Hai lý do giữ chồng nhau ở bốn khu, và design nói giữ mọi ô loại nhà trong khi AC-3 cho ghi mặt bằng | E1 hay E3 đỏ dù mã làm đúng design | Bảng chéo bốn khu; ca một toà đủ ba loại | fixed: shophouse xét trước, chỉ giữ ô quy ra nhà. Đếm lại: bốn khu có 1.739 nhà và 109 shophouse, không loại khác, nên các mốc giữ nguyên; E3 có ca này |
| P1 | design, evals | Chạy lại sau DA12 có thể bỏ sót căn nếu S16 thu thêm một lần thiếu chúng | Ô trống mãi mà lệnh in 0 ô giữ | Buộc DA80 trước lượt ghi nốt | fixed: ghi nốt sau DA12 và DA80, vào design, lời in của lệnh, ngoài phạm vi, ghi chú hàng DA12 |
| P1 | design | Mốc toà đang ở bản chiếu có thể cũ | Giữ nhầm hoặc huỷ lượt ghi | Làm tươi trước khi lấy mốc | rejected: đã tra trên bản chép, registry_buildings và v_toa_l4 là view đọc trực tiếp; chỉ registry_units và ba bảng khác là bảng làm tươi. Ghi rõ vào design |
| P1 | contract, evals | Mốc đo trước DA77, áp thật sau DA77 | Số trên trang lệch, luật lệch là dừng | E1 trên bản chép đã áp DA77 | fixed: E1 áp 181 và DA77 trước; mốc từng dự án đổi sang căn có số của S16 |
| P1 | decisions | 430 căn dịch vụ thương mại thấp tầng ghi mặt bằng mà không có dòng quyết định | Người duyệt tưởng chỉ 519 căn liên quan | Dòng quyết định có căn cứ | fixed: thêm dòng sổ, nêu ở thẻ |
| P1 | decisions | Câu hỏi thiếu giá từng lối và gộp hai lời | Mạnh chọn mà không biết DA12 chưa có ngày, hay phải viết lại hồ sơ | Tách hai câu | fixed: Hỏi-1 viết lại, thêm Hỏi-2 về cho số lên cloud |
| P1 | contract, evals | Lùi rồi ghi lại chưa đo; run_id của lượt hay của lần thu chưa nói | Lùi xong ghi lại ra 0 dòng mà báo thành công | Lùi, ghi lại, so băm | fixed: E12 đo; run_id là của lượt chạy; chỉ mục duy nhất chỉ tính dòng còn sống nên ghi lại được. Giới hạn: câu lùi không dựng lại dòng cũ đã bị rút, hôm nay là 0 dòng |
| P2 | design | Chạy thử không còn chỉ đọc | Chạy trùng lượt khác trên máy thu | Giữ khoá, in thời gian | fixed: chạy thử trên máy thu cũng phải giữ s4; E1 in thời gian. Không dựng lại bản chiếu nên không ghi 310 nghìn dòng |
| P2 | evals | Vế cloud của AC-2 và vế lùi của AC-9 chỉ đo ở E1 khai AC-1; thẻ soát không có ngưỡng | E2, E10 xanh mà vế ấy chưa chứng | Tách eval | fixed: thêm E11 cho AC-2, E12 cho AC-9; trần 30 thẻ |
