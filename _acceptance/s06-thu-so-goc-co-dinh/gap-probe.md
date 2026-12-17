---
slug: s06-thu-so-goc-co-dinh
at: 2026-12-05T08:45:00Z
verdict: findings
p0: 0
p1: 1
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract | AC «dữ liệu cũ không bị dời» ban đầu chỉ dựa lời công cụ in sha256 hai tệp state, không phủ hai kho bản thu | Lượt ghép hay ai dọn nhầm thư mục seller-v5 mà sha256 state vẫn khớp — AC xanh sai | Chụp danh sách tệp + sha256 cả bốn chỗ trước/sau, đếm mất/đổi | fixed: AC-3 + `do.mjs --raw` chụp ba chỗ (state ZV, bản thu ZV, bản thu chính), in số tệp và băm gộp |
| P2 | evals | E1 chỉ đếm 64 ca — xoá ca 0512-4 và thêm một ca khác vẫn 64 | Lượt sửa sau xoá ca «ghi một lần» mà tổng không đổi | Ghim năm ca theo tên + cấy bỏ dòng rút batch phải đúng một ca đỏ | fixed: `--duong-ra` ghim tên và hai phép cấy |
| P2 | evals | Ca DB của tệp danh sách việc từng chạy tay trên DB chung (zt khai 03/12, 05/12) | Chạy lại ngoài s4 đụng DB máy thu | E4 chạy qua `db-thu.sh --chay-trong` (cụm dùng một lần); E5 ghi rõ chỉ dưới s4 | fixed: cmd E4 bọc db-thu; E5 khai trong expected và Notes |
