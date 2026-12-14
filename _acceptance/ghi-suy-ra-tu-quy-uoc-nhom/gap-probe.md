---
slug: ghi-suy-ra-tu-quy-uoc-nhom
at: 2026-12-02T04:10:00Z
verdict: findings
p0: 2
p1: 3
p2: 0
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P0 | contract | Dòng sổ ngưỡng thay «≥ 95% trên mẫu nhãn GC0» của câu giao bằng trạng thái dat của GCQ1 (cận dưới Wilson ≥ 0,80) và ghi nguồn một-lối, trong khi lối khác còn sống; hai ngưỡng chỉ trùng ở n ≈ 30, ở n lớn dat chỉ đòi khoảng 85–87% | TN-012 có 100 nhãn toà đúng 87 vẫn dat, GCQ2 ghi toà cả nhóm; Mạnh ký tưởng đường đo đã giữ 95% | Dòng chỉ-người chọn dat thuần hay dat cộng tỉ lệ điểm ≥ 0,95; lối 95% thêm ô AC-1 và AC-9 in tỉ lệ, n | human-gate1: Hỏi-2 (dòng sổ mới thay dòng ngưỡng cũ); hợp đồng viết theo lối khuyến nghị — AC-1 ô duoi-95, AC-9 in n và tỉ lệ điểm |
| P0 | contract | Dòng bỏ dự án, phân khu ghi nguồn mục-tiêu bằng câu chú thích tệp TG2, không quyết; TG2 ghi dự án ngoài ngưỡng cho mọi thẻ đã duyệt nên «không tính B2 cho nhóm chưa bật» bị vi phạm, AC-4 xanh theo định nghĩa | Nhóm chưa bật vẫn vào B2 nhờ dự án từ thẻ; Mạnh ký tưởng AC-4 phủ lời B2 | Dòng chỉ-người giữ TG2 hay chuyển sang ngưỡng; Đường đo ghi B2 chỉ phủ toà; AC-9 in số tin chịu ảnh hưởng | human-gate1: Hỏi-3 (dòng sổ mới thay dòng bỏ cũ); Đường đo sửa «chỉ phủ phần toà»; AC-9 in số tin nhóm chưa bật có dự án rule dia-chi-the-nhom |
| P1 | evals | Fixture E2–E7 dựng bảng quy ước GCQ1 bằng tay theo giao diện kế hoạch, GCQ1 chưa có mã | GCQ1 gộp với cột khác, ca GCQ2 xanh trên fixture giả, DB thật ghi 0 dòng | Fixture dựng bằng bộ nạp và bộ đo thật của GCQ1 | fixed: AC-2 và E2 đòi quy ước nạp, đo bằng khaiQuyUoc + doQuyUoc thật của GCQ1, cấm INSERT tay vào hai bảng quy ước; GCQ1 gộp trước GCQ2 (GS đã gỡ chặn PL18) |
| P1 | contract | Thẻ nghỉ, quy ước bị xoá, toà ngoài dự án của thẻ, mã lý do không khớp: không AC, không eval | Thẻ A nghỉ mà toà vẫn sống; bí danh trỏ toà dự án khác được ghi | AC-3 thêm thẻ nghỉ; AC-1 thêm ô ngoài dự án, ghim lý do | fixed: AC-3 (d) thẻ bác hay nghỉ → rút tat-quy-uoc; AC-1 ô ngoai-du-an + khong-khop + toa-nghi, đột biến thứ tư; «quy ước bị xoá» không xảy ra (bảng chỉ thêm, trigger 152) — gỡ khỏi D5 |
| P1 | contract | AC-9 tự xếp không ngưỡng trong khi ô Định vị toà là con số trên màn của mốc | 0 nhóm bật, 3.648 → 3.648, hàng ký xong mà mốc không nhích | AC-9 có điều kiện đạt khi có nhóm dat, đỏ khi 0 nhóm | fixed: AC-9 đỏ «bật mà không tin nào lên toà» khi có nhóm dat mà số không tăng, thoát khác 0 «0 nhóm bật toà — con số trên màn không đổi» khi 0 nhóm |
