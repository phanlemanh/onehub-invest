---
slug: thu-tung-cot-nam-bang-danh-ba
at: 2026-12-27T14:10:13Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, AC-4, decisions | Lệnh so đếm dòng bị bỏ sót vào «đổi sau lượt» rồi thoát 0 | Lượt tăng dần bỏ sót một lô dòng, người trực đọc «khớp» | Bản sao đồng bộ thấy dòng đổi mà không gửi | fixed: lệnh nhớ băm dòng khác sổ giữa hai lần đo, nói «bỏ sót» và gọi tên bảng ở lần sau; chưa có lần đo trước thì thoát 3; ca bo-sot, khong-bao-oan, tep-nho (E9); một dòng sổ |
| P1 | E4, E5, AC-4, AC-5 | Lượt chen vào giữa lúc so không có ca; mã thoát khi một phía ghi được; thiếu nhãn (cross-layer) | Báo lệch giả hay khớp giả trên hai thời điểm | Lượt chạy trọn giữa hai lần đọc: thoát 3 | fixed: ca chen-vao, ghim câu KHÔNG KẾT LUẬN; E8 cho AC-5; hai nhãn |
| P1 | design, E1 | Không nói cột phía máy thu lấy từ đâu; paths thiếu | View máy thu thêm cột mà cloud chưa có, bộ thử vẫn xanh | Thêm cột chỉ ở máy thu thì đỏ | fixed: E1 ghi cột đọc từ view do migration dựng, ca cot-la, thêm tệp cloud vào paths. rejected: db/migrations vào paths, vì bộ thử chạy ở mọi PR trong CI nên migration mới tự bị thử |
| P2 | E1, E3, Coverage | Số 151 không có gốc; ca cột lạ chưa chứng; đủ ràng buộc chưa đếm | Ràng buộc thứ ba không ai thử | Đọc ràng buộc từ lược đồ | fixed: in số theo kiểu đổi, ca cot-la, «2 trên 2» đọc từ lược đồ |
| P2 | E6 | Cổng chết không chứng được «không nối» | Bước nhận diện nối rồi nuốt lỗi | Cổng đếm số lần nối | fixed: chặng 4 dùng cổng đếm, đối chứng đếm được 1 |
