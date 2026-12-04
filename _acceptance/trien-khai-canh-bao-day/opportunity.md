---
schema_version: 1
slug: trien-khai-canh-bao-day
feature: "Bộ cảnh báo đẩy tới người của VH1 chạy thật trên máy thu theo nhịp 5′: một sự cố có tên mở đúng một issue trong kho riêng tư trong 35′ và tự đóng khi hồi"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: "Mạnh «Theo khuyến nghị» 30/11 16:43Z (ghi_chu VH1b lo-trinh.json; GS dẫn ở P4-232)"
decided_at: 2026-11-30T16:43:00Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH1b
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH1b của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/no-cong-3011.md#db61d77a49d6262ff3d232bfbf05dcb7cbbad6d8` — chưa có trang: mã VH1b
Mốc: S03 đứt thì có người được báo trong 35 phút — chưa có ngày.

Bộ cảnh báo đẩy tới người của VH1 chạy thật trên máy thu theo nhịp 5′: một sự cố có tên mở đúng một issue trong kho riêng tư trong 35′ và tự đóng khi hồi

Vì sao: VH1 ghi: plist 5′ là bước triển khai sau gộp, cần lời Mạnh. Merge ≠ đang chạy: thiếu bước này thì sự cố như 13–14/11 (34 giờ không ai được báo) vẫn không đến người.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Sau khi cài: lượt chạy đầu ghi log trên máy thu, không mở issue khi mọi điều kiện xanh; một điều kiện thử có tên (cấy trên bản chép log theo khuôn VH1) mở đúng 1 issue ≤ 35′ và tự đóng; gỡ cài trả máy về như trước (không còn job, không còn token trên đĩa ngoài chỗ đã chốt)» chưa?
- Kết quả nào là SỐNG: [đề xuất] Sau khi cài: lượt chạy đầu ghi log trên máy thu, không mở issue khi mọi điều kiện xanh; một điều kiện thử có tên (cấy trên bản chép log theo khuôn VH1) mở đúng 1 issue ≤ 35′ và tự đóng; gỡ cài trả máy về như trước (không còn job, không còn token trên đĩa ngoài chỗ đã chốt)
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Sau khi cài: lượt chạy đầu ghi log trên máy thu, không mở issue khi mọi điều kiện xanh; một điều kiện thử có tên (cấy trên bản chép log theo khuôn VH1) mở đúng 1 issue ≤ 35′ và tự đóng; gỡ cài trả máy về như trước (không còn job, không còn token trên đĩa ngoài chỗ đã chốt)» khi hết timebox
- Timebox: …
