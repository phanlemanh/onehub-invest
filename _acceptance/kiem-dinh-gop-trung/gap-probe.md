---
slug: kiem-dinh-gop-trung
at: 2026-12-02T03:27:40Z
verdict: findings
p0: 0
p1: 3
p2: 2
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | Trần tiền tính theo lượt: lượt hỏng (thoát 1, thoát 3) không ghi dòng tuần nên mỗi đêm gọi lại; lộ trình ghi «trong trần tiền PL34» khác trần riêng của Hỏi-2 | Một tuần Haiku trả JSON hỏng, bảy đêm mỗi đêm chi 1 USD — tổng 7 USD trong khi người ký hiểu 1 USD mỗi tuần | AC kèm eval: chạy lại cùng tuần sau lượt hỏng, tổng tiền ai_calls gom-mu-s03 của tuần không vượt trần đã ký | fixed: AC-4 đổi thành trần TUẦN cộng cả lượt hỏng, ca (c) thử lại; E4 thêm ca thử lại và chiều đỏ «VUOT TRAN TUAN»; Hỏi-2 ghi lại (dòng thay) nêu rõ trần tuần và lối khác «trong trần PL34»; Đường đo ghi lệch với lộ trình để người chọn |
| P1 | design | Bảng phủ ca toàn ô chờ số trong khi Hỏi-2, Hỏi-3 lấy căn cứ từ bảng | Người ký tiền và trần thẻ khi chưa có số thật; mẫu 360 bản chữ chạm trần tuần đầu | Điền đủ bảng phủ ca từ DB máy thu trước Cổng Phạm vi; Hỏi-2 ghi phép tính token | fixed: bảng đã đủ số từ bản chép DB máy thu ở M5 (GS chạy 02/12 03:30Z); Hỏi-2 ghi ~12 lời, ~55 nghìn token vào; Coverage bỏ nhãn CE chưa kiểm chứng |
| P1 | evals | E1 chỉ đếm nhãn rồi chia, không phải bộ so luật–model của lượt tuần; ngưỡng «thước nền cho ra lại số audit» xanh hiển nhiên | so-sanh.ts sai mẫu số mà E1 vẫn ra 20/80 và 6/40; GT5 dùng số tuần làm mốc với thước chưa neo số audit | (a) chạy lại số audit bằng hàm so tuần, hoặc (b) ghi rõ AC-1 không hiệu chuẩn thước | fixed (b): AC-1, design và Đường đo ghi rõ AC-1 chỉ chứng hàm đếm nhãn và Wilson, bộ so được ghim bằng ma trận AC-5; đo Haiku trên 120 nhãn người là hàng riêng (Out of scope) — nhãn nền chỉ có mức tin, không có nhóm từng bản chữ nên (a) không dựng được từ tệp |
| P2 | evals | Ca mã 75 của E9 không ghim kỳ vọng | Code cho gom chạy sau đêm PL34 hết giờ, test viết theo code vẫn xanh | Ma trận viết trước mỗi mã thoát (0, 1, 3, 4, 5, 75) một cột «gom chạy» | fixed: AC-7 và E9 ghim ma trận sáu mã — 0/1/3 chạy, 4/5/75 không chạy; chiều đỏ cho ca 75 |
| P2 | evals | E8 chỉ so băm sale_offer_records khi quyết thẻ gom: | Nhánh approved của data_quality ghi sang bảng khác, E8 vẫn xanh | Băm mọi bảng dữ liệu trước và sau mỗi trạng thái, đối chứng dương tiêm ghi silver_labels | fixed: E8 ba ca (approved, rejected, deferred), băm sáu bảng (sale_offer_records, stg_zalo_posts, silver_labels, properties, property_candidates, enrichment_proposals), đối chứng dương «BANG BI GHI silver_labels» |
