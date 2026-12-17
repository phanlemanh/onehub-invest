---
slug: bac-b1-chi-khu-cap-phuong
at: 2026-12-01T07:55:00Z
verdict: findings
p0: 0
p1: 4
p2: 1
---
## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design, evals | Lời khai «không chỉ mục hay cột sinh nào dùng hàm» không có eval; chưa soát bên gọi khai IMMUTABLE | Bên gọi IMMUTABLE bị gập hằng hay nằm trong chỉ mục, view vật hoá thì tin chỉ tới tỉnh vẫn ở B1 mà mọi eval xanh | soát pg_depend, pg_index, pg_attribute, pg_matviews; in provolatile bên gọi | fixed: soát pg_proc máy thu thấy offer_data_level là bên gọi IMMUTABLE duy nhất — 146 hạ nó xuống STABLE, tệp lùi trả lại; E5 soát phụ thuộc kỳ vọng 0 và in provolatile |
| P1 | contract, evals | E6 chạy giao dịch trên DB máy thu không khai khoá s4, lock_timeout, statement_timeout; đo thời gian một lần, cache nóng, chỉ 610 | Giao dịch giữ khoá chặn lượt đêm; đo chậm lệch vì cache | chạy dưới s4 với hai timeout; ba lần đo xen kẽ so trung vị trên 610, data_level_units, câu đơn vị DO1 | fixed: AC-6 và E6 thêm khoá s4, lock_timeout 5s, statement_timeout 10 phút, ba lần đo xen kẽ, ngưỡng từng câu; 600 không gọi offer_core_complete nên không đo |
| P1 | design, evals | Tệp lùi viết theo thân 056 nhưng không đối chiếu với định nghĩa đang chạy trên máy thu | Định nghĩa máy thu lệch kho thì lùi trả về thân khác | băm pg_get_functiondef trước áp và sau tệp lùi trong giao dịch lùi trên máy thu | fixed: E6 áp tệp lùi trong cùng giao dịch, băm trước và sau phải bằng nhau |
| P1 | contract, evals | AC-8, E8 chỉ phủ lối A của Hỏi-1; E8 hỏi việc phải chạy lệnh | Ký lối B mà không AC nào kiểm đổi thang; E8 đạt vì README có chữ | chốt Hỏi-1 trước khi ký; tách vế chạy lệnh sang eval script | human-gate1: Hỏi-1 phải chốt ở Cổng Phạm vi — chọn B thì sửa hợp đồng (thêm AC đổi mã thang) và duyệt lại. fixed: thêm E9 chạy sao-luu.sh, kiem-sau.sql; E8 chỉ hỏi điều đọc được trong năm tệp |
| P2 | contract | Vế nhãn «chỉ tới tỉnh» của ngưỡng DF7 không có đường đo; câu đếm độc lập có thể chép cùng vị từ | Ngưỡng không có số; phường mang region_type khác bị xếp B0 sai mà vẫn xanh | ghi ngoài phạm vi hay đường đo; đếm theo bảng region_type | fixed: Out of scope ghi vế nhãn (DA14 hiện «Chỉ tới tỉnh» ở khung Mức gắn); E6 in bảng region_type × số tin trước khi so |
