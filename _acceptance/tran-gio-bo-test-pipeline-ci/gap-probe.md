---
slug: tran-gio-bo-test-pipeline-ci
at: 2027-01-01T22:42:54Z
verdict: findings
p0: 0
p1: 3
p2: 1
---

# Phản biện context sạch: tran-gio-bo-test-pipeline-ci

Một tác tử mới, chỉ đọc contract, evals, sổ quyết định và bài học từ hồ sơ trước. Không có câu nào chỉ người mới trả lời được.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E3 | Lấy lượt CI mới nhất khớp băm tệp, không buộc vào PR này | PR khác đã lấy main có ca đỏ của riêng nó; đợt ghim lại E3 đỏ dù hàng này không sai | Chỉ xét lượt của PR này, băm ghim trong moc.json | fixed: E3 chỉ xét PR ghim trong moc.json, có chiều xanh khi PR khác đỏ. Vế lượt bị huỷ do commit mới không xảy ra: ci-test.yml không khai concurrency |
| P1 | evals E3 | Bước so băm không có chiều đỏ; job chưa xong cũng chưa có | So băm luôn đúng thì lượt xanh còn trần 30 được nhận, AC-2 đạt mà chưa ai đo | Lượt xanh thật của commit trần 30 phải đỏ; lượt còn job chưa xong phải đỏ | fixed: thêm hai chiều đỏ, chạy trên kết quả GitHub thật lưu trong probes |
| P1 | evals E1 | Chỉ so trước và sau một commit, trong khi AC-1 hứa cho cả thay đổi | Commit thứ hai thêm một ca vào ci-bo-qua.json; E1 và E3 vẫn xanh | So cả nhánh; thêm ci-bo-qua.json vào paths và chiều đỏ | fixed: E1 so hai đầu nhánh, chỉ ci-test.yml được đổi; E3 đọc danh sách tệp của PR; thêm hai chiều đỏ và paths |
| P2 | evals E1 | Ghim cứng trần năm job kia trên cây, cùng lỗi [chin-phep-do-cu-do-san#F1] | Hàng sau nâng trần job agent hợp lệ thì ghim lại hồ sơ này đỏ oan | Chỉ so năm trần ở hai đầu nhánh | fixed: trên cây chỉ kiểm job pipeline; có chiều xanh khi job agent đổi sang 40 |
