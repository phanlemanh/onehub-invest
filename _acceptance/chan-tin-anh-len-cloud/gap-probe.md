---
slug: chan-tin-anh-len-cloud
at: 2026-12-21T10:35:55Z
verdict: findings
p0: 0
p1: 5
p2: 0
---

# Phản biện context sạch — HT69 chặn tin ảnh lên cloud

Một tác tử tươi đọc đúng năm tệp (thiết kế, hợp đồng, evals, sổ, bài học hồ sơ trước), không đọc mã.

## Findings

| Sev | Artifact | Thiếu gì | Kịch bản fail | Thước đo | Xử lý |
|---|---|---|---|---|---|
| P1 | contract, evals E2 | Nhánh «giữ nguyên» ở Hỏi-1 mâu thuẫn AC-2; tổ hợp giữ + xoá không xử | Mạnh giữ 199 dòng thì phép soát đỏ mãi; chọn thêm xoá thì lệnh dọn tự khoá | Bảng bốn tổ hợp, danh sách ngoại lệ có tên | fixed: bảng tổ hợp ở Notes; AC-2, E2 có ngoại lệ; giữ + xoá ghi là không chọn được |
| P1 | contract AC-3, AC-8, evals E3 | Không AC nào đo dòng đã có trên cloud bị loại; lượt đếm sau không xin lời | Đường ghi bỏ bước xoá dòng thừa thì dữ liệu gửi sạch mà 199 dòng còn nguyên | Cloud giả nạp sẵn dòng, đọc lại sau trọn lượt | fixed: AC-3, E3 đo trên cloud giả ở hai kiểu đồng bộ; Hỏi-1 xin luôn lượt đếm chỉ đọc |
| P1 | decisions, contract | Hai câu hỏi nói điều suy ra như đã đo, thiếu hậu quả | Duyệt cả hai, tin là lùi được, trong khi dòng gốc đã mất | Mỗi câu đủ số đo, phần suy ra, cách lùi, lối giữ | fixed: viết lại hai dòng sổ bằng supersedes |
| P1 | contract AC-4, evals E4 | Lớp bảng mang mã tin chưa khép: ghi bảy mà liệt sáu, so ngưỡng, ngoài CI; test canh cũ không ai chạy | Bảng mới quên khai thì rò lại đúng kiểu cũ | So đúng tập tên, thêm khoá ngoại, nằm trong npm test, chạy test canh cũ | fixed: đo lại lược đồ là sáu; AC-4, E4 so tập và khoá ngoại, vào npm test; thêm E11 (đỏ trước vòng, đã chạy) |
| P1 | contract AC-9, evals E9 | Thiếu nhãn cross-layer, không đọc lại DB sau dọn, không nhắc public_media_key | Để sót 6 dòng nhóm dùng chung hay khoá trỏ tệp đã xoá mà vẫn xanh | Đọc lại DB; ba bản sao phá | fixed: AC-9, E9 thêm nhãn, assert DB và ba chiều đỏ |
