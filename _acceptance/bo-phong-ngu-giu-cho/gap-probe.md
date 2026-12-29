---
slug: bo-phong-ngu-giu-cho
at: 2026-12-26T01:52:08Z
verdict: findings
p0: 1
p1: 4
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract, evals, decisions | Ô S16 bỏ trống có thuộc diện giữ chỗ không thì hồ sơ nói hai kiểu; số bù S08 đang sống không được nhắc [ghi-thuoc-tinh-s16-con-thieu#F1] | Nhà S16 bỏ trống vẫn bị S08 điền mà mọi phép đo xanh | Ma trận S16 × S08 × dòng bù cũ | fixed: mọi căn thuộc diện đều giữ trống, số bù cũ bị rút, số người ghi còn; AC-1, AC-4, AC-5, E1, E4, E5 sửa cùng định nghĩa; thêm dòng sổ |
| P1 | contract, decisions | Người duyệt không thấy tổng số dòng sẽ rút, và mức lệch cho phép nói ba kiểu [phan-khu-thay-cum#F1] | Duyệt 17.920 mà lượt áp rút nhiều hơn | Bảng số dòng sống theo nhóm, tổng ở câu hỏi | fixed: mức lệch một định nghĩa (1%, tối thiểu 5 ô); thẻ ghi 17.920 đo trên DB máy thu và nói rõ gian hàng chưa đếm trong DB; việc rút chuyển về Cổng Bằng chứng, nơi có tổng của lượt chạy thử |
| P1 | contract, evals | Đoạn từ bản chiếu lên cloud không ai đo | Máy thu sạch mà API vẫn trả 1 | Đồng bộ sang DB đích tạm đang có số 1 | fixed: thêm AC-9 và E11 bằng chính lệnh đồng bộ |
| P1 | contract, evals | Nhóm mã trống, mã lạ, không rõ cao thấp bị bỏ khỏi phép đo | Căn hộ thật có mã trống bị rút mà không ai biết | Bảng đếm theo mã kiểu nhà | fixed: đếm từng mã; mọi căn ở nhóm này nằm tầng 1, 2 và không căn nào khai là căn hộ; nhóm không rõ là 0; E2 so theo mã |
| P1 | contract, evals | Lời hứa về trang Danh bạ, soát diện tích, cổng Invest không có phép đo | Trang vẫn hiện 1 mà mọi phép đo xanh | Dựng lưới thật trước và sau | fixed: thêm AC-10, E12, E13 |
