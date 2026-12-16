---
slug: thuoc-vong-phut
at: 2026-12-16T01:30:00Z
verdict: findings
p0: 0
p1: 3
p2: 2
---

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | design | Mốc model đọc lấy giờ nhãn khi chưa có phát biểu model, nên không tách «đọc mà không đổi gì» với «đã đọc mà lượt transform chưa áp»; giờ phát biểu là giờ chèn, chưa phải giờ commit | Nhãn 00:00, lượt sync 00:15 xếp tin xong trong khi API còn trả tin chưa làm giàu; lượt 07:00 áp nhãn làm mốc nhảy lùi; số báo thấp | M3 đòi một lượt transform sau nhãn, chưa có thì nhóm chưa đọc; khai chiều lệch giờ chèn | fixed: M3 = phát biểu model sau nhãn, không có thì phát biểu đầu của lượt transform kế, chưa có thì chưa đọc (design §2, AC-2, E2 thêm trục lượt transform); giờ chèn trước commit khai ở design §8 chiều báo thấp ≤ một lượt transform; sổ dòng mới supersedes dòng M3 cũ |
| P1 | evals | E8 nhận «chưa tới» mọi ngày, không cận dưới cho nhóm xong; nhãn ở E1, E2 cấy tay đúng vị từ bên đọc | Bộ ghi thật lưu prompt_version khác vị từ 461, mọi tin rơi vào chưa đọc mà E1, E2, E8 vẫn xanh | E8 thêm nhóm xong > 0 ở ngày D-3 về trước và số nhãn khớp vị từ = số nhãn bộ ghi đã ghi; E2 cấy nhãn qua bộ ghi thật; chiều đỏ trượt vị từ | fixed: AC-8 và E8 thêm hai assert + chiều đỏ «không nhãn nào khớp»; E2 cấy nhãn qua câu ghi của agent/src/enrich, PROMPT_VERSION nhập từ prompt.ts |
| P1 | design | Nhập vị từ từ pipeline/sync-cloud.mjs (script ghi cloud) mà không AC nào bảo đảm nạp module không chạy lượt sync | Thân sync chạy cấp module thì mỗi lần đo là một lượt sync lên cloud và một dòng mới trong log mà M4 đọc | AC-7 thêm nạp lệnh không nối cloud, không ghi log; E7 kiểm log chép giữ nguyên, chiều đỏ bản sao chạy thân cấp module | fixed: tệp đã có rào chỉ chạy khi gọi trực tiếp; AC-7 và E7 thêm phép kiểm + chiều đỏ «nạp vị từ chạy sync»; sổ ghi vì sao không tách module |
| P2 | contract | Hợp đồng chưa ghi hai vế của Hỏi-2 mà đồ thử đã nướng vế khuyến nghị | Mạnh chọn lối thêm cột giờ nạp mà không AC nào nói mốc lấy từ đâu, E1 vẫn xanh trên định nghĩa đã bác | AC ghi mốc theo Hỏi-2 với hai vế | fixed: AC-2 ghi hai vế của Hỏi-2 (khuyến nghị: giờ thu của bài sớm nhất, đổi tên hai chặng; lối khác: chờ hàng cột giờ nạp, E1 đổi nguồn mốc) |
| P2 | contract | Chưa định nghĩa tuổi của tin chưa tới ở từng chặng, không cố định được giờ chạy | Hai cách hiện thực ra hai X khác nhau; ca hôm nay chập chờn quanh 00:00 giờ VN | AC-4 định nghĩa tuổi; biến giờ chạy cho test; E4 thêm trục chặng, E6 thêm ca 23:59 và 00:01 | fixed: AC-4 và design §3 định nghĩa tuổi = giờ chạy trừ mốc đã kẹp liền trước; biến THUOC_VONG_PHUT_LUC; E4 thêm trục năm chặng, E6 thêm hai ca quanh nửa đêm |
