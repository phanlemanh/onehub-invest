---
slug: gom-tin-thue-cung-can
at: 2026-12-30T01:27:20Z
verdict: findings
p0: 0
p1: 8
p2: 2
---

# Phản biện ngữ cảnh sạch

Người đọc: một tác tử con chỉ đọc thiết kế, hợp đồng, phép đo, sổ quyết định, mã gom hiện có và bài học từ hồ sơ trước. Hai phát hiện đầu lúc nêu là P0; phiên thợ đã sửa, nên bảng ghi mức P1. Phần sửa do chính phiên thợ đọc lại một lượt theo lời giám sát 30/12; chưa có người đọc độc lập.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract AC-3, evals E3, design §5 | «Lặp có bằng chứng về 0» không nói loại trừ gì (nêu là P0) | Người viết phép đếm nới cho trùng luật gom, số 0 đúng theo định nghĩa | Định nghĩa cặp có dấu nhận và không trái; in phần cố ý giữ hai dòng, có trần; bỏ dấu ảnh thì phải đỏ | fixed: AC-3, E3, §5 viết lại; đo 15 cặp thuê, 23 cặp bán giữ hai dòng |
| P1 | contract AC-2, design §3 | Không nói đếm ảnh dùng tràn trên tập nào (nêu là P0) | Ảnh phối cảnh ở 40 tin, 3 tin có nhãn: máy thấy 3 và gom ba căn | Đếm trên mọi tin S03; ca 3 tin có nhãn, 5 tin không nhãn | fixed: AC-2, E2 nêu tập đếm và ca; số trên mọi tin đo lại ở bước dựng |
| P1 | contract AC-1 | Chữ giống mà hai bên có ảnh rời nhau vẫn gom | Một người có hai căn cùng kiểu, dán cùng câu, mỗi bài một bộ ảnh | Đếm số cặp; ca chữ trùng ảnh rời; ca bắc cầu trộn có và thiếu m² | fixed: chữ không đủ khi ảnh rời; đo 0 cặp; E1, E2 thêm ca |
| P1 | contract AC-4, evals E4, design §2 | Người đọc không được xem ảnh; 2,9% bị gọi là ước lượng mức sai | Người đọc ghi «cùng căn» vì máy bảo chung ảnh | Mở ảnh, xếp loại ảnh; ngưỡng riêng cho nhóm chỉ dựa vào ảnh | fixed: AC-4, E4 thêm; §2 ghi mức tối thiểu 2,9%, 10,2% nếu tính lệch giá |
| P1 | design §3, contract AC-2 | S503 và S5.03 bị coi là hai toà | Cùng căn, cùng ảnh mà vẫn tách, phép đếm không báo | Quy mã toà về một dạng; bốn chuỗi vào E2 | fixed: luật và ca đã thêm; mở ba cặp trái ra xem, cả ba khác toà hay khu thật |
| P1 | contract AC-2, nhom-cung-can.mjs | Một mã khớp là hết trái, kể cả mã môi giới | Chung mã môi giới, khác tầng, vẫn một nhóm | Tách mã môi giới khỏi mã toà, mã căn; hai ca vào E2, E3 | fixed: luật tách cho tin thuê; tin bán giữ như GT19 |
| P1 | design §7, evals GT19 | Phép đo của GT19 sẽ đỏ vì đòi mọi nhóm là tin bán và ghim câu cũ | Khi gấp thì nới phép đo đã ký | Chạy lại phép đo GT19 với ngưỡng cũ | fixed: §7 nêu tệp; thêm AC-7, E8 |
| P1 | contract AC-5, evals E5 | Lỗi phía thuê xoá luôn nhóm bán; không diễn tập lùi | Mục Bán bật từ 544 về 720 dòng mà phép đo vẫn xanh | Hai điểm lưu; so nhóm bán ở ca lỗi; diễn tập lùi | fixed: AC-5, E5, AC-7, E8 |
| P2 | contract AC-1 | Mã trục mất tên toà | «XX05» của hai toà khớp nhau | Đòi mã trục có tên toà | fixed: AC-1, E1; số không đổi |
| P2 | contract AC-2 | Căn thật được bảy người rao cùng ảnh vẫn bảy dòng | Dòng lặp còn trên màn | In số ảnh bị loại | fixed: E3 in số này |
