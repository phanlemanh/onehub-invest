---
slug: chm-api-sau-insights-410
at: 2026-12-02T05:00:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
claims_input: ok
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | decisions | Câu mục tiêu không quyết cách giữ thước (giữ 9 ô, không sửa hồ sơ đã ký) | Cổng hỏi sao không bỏ ô hay sửa script | Dòng sổ riêng có căn cứ | fixed: hai dòng sổ mới (giữ 9 ô — một-lối; không sửa script và hồ sơ đã ký — một-lối), dòng cũ bị thay |
| P1 | opportunity, contract | Ô insights ra khỏi đột biến trông như gỡ chiều đỏ (ngưỡng CHẾT) | Người ký kết luận chiều đỏ bị gỡ để xanh | Dòng đối chiếu ngưỡng CHẾT | fixed: contract thêm mục «Đối chiếu ngưỡng CHẾT» nêu chiều còn, chiều thay, vì sao không mất độ nhạy (ô so status === 410 nên 200, 404, 500 đều đỏ) |
| P1 | evals E3, AC-3 | Danh sách tệp được đổi và base không tường minh | E3 đỏ vì config.yaml, hay base sai | Liệt kê tệp, base origin/main | fixed: AC-3 liệt kê tệp (gồm dòng ht44_pham_vi của config.yaml), base merge-base HEAD origin/main |
| P2 | evals E1/E2 | Lời hứa thân giống hệt không thấy trong expected | Thân khác giữa hai mã vẫn xanh | Expected nêu assert so thân | fixed: E1 nêu assert thân mã dài bằng thân mã ngắn ở ô insights (có sẵn trong itest) |
| P2 | opportunity, E1 | Ngưỡng xanh trên main đo trên nhánh | main đỏ sau gộp mà evidence xanh | Ghi chạy lại sau gộp | fixed: Notes ghi bằng chứng đo trên nhánh, lượt ghim lại của GS chạy chm_api trên main sau gộp |
