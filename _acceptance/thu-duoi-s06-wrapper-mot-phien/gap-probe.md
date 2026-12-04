---
slug: thu-duoi-s06-wrapper-mot-phien
at: 2026-11-28T17:10:54Z
verdict: findings
p0: 0
p1: 3
p2: 1
---
## Findings
| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | evals E1b, E5 · probe hop-dong-co · sổ d-4 | Không phép đo nào cho thấy bộ thu thật thoát ngay sau một phiên khi có --mot-lan; căn cứ d-4 trích chú thích | vòng lặp thật ngủ nốt nhịp 5 phút trước khi xét motLan → mọi vòng quá hạn 240 giây, thoát 7, không tới chọn-nạp, mà E1/E1b/E5 vẫn xanh | probe đo thứ tự motLan trước chờ nhịp và chạy ca bộ thu thật một phiên | fixed: hop-dong-co.mjs kiểm «if (motLan) break;» đứng trước «await sleep(cho)» trong chayDoi và chạy ca test của chính bộ thu (chayDoi thật, I/O giả) đòi 1 phiên 1 snapshot; dòng sổ mới trích dòng mã, thay d-4 |
| P1 | ap-nap-bu.md Cách lùi · probe ap · sổ | pg_restore --clean đè hai bảng dùng chung; E7 khớp NOT IN trong câu văn | lượt nạp ngày sau mốc sao lưu bị xoá khi lùi | cách lùi có đích; E7 đỏ khi khối lệnh lùi có restore hay xoá cả bảng; lọc sổ nạp khớp trong khối lệnh | fixed: cách lùi gỡ đúng id vừa nạp và trả dòng stg cũ đã chép; ap.mjs đỏ LUI DE CA BANG, khớp trong khối lệnh; dòng sổ cách lùi kho_dao true |
| P1 | contract AC-2 · ca TREO · dot-bien | Bước KILL sau ân hạn và trap TERM không có AC, ca, đột biến | bộ thu lờ TERM → wrapper kẹt ở wait; launchd TERM wrapper → bộ thu mồ côi | ca shim lờ TERM, ca TERM wrapper giữa bước thu, hai đột biến | fixed: AC-2 thêm hai vế; hai ca test mới; dot-bien.mjs thêm bo-kill, bo-trap |
| P2 | contract Coverage · sổ d-5 | Hạn 240 giây theo vùng, ngưỡng 10 phút chưa so với trần một vòng nhiều vùng | ba vùng nguồn chậm → vòng hợp lệ bị báo lượt cũ treo, thoát 8 | ghi trần một vòng theo số vùng | fixed: Coverage thêm trục số vùng và phép tính trần; Notes dặn nâng CU_TREO_PHUT khi mở từ ba vùng |
