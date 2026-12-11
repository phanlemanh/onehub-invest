---
schema_version: 1
slug: canh-bao-day-node-on-dinh
feature: "Job cảnh báo đẩy trên máy thu vẫn chạy theo nhịp 5′ sau khi nâng node rồi xoá bản cũ: plist trỏ đường node ổn định, không đường mang số phiên bản"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: "Mạnh «mở hợp đồng mới» cho Ngoài-1 ở Cổng Bằng chứng VH1b 05/12 10:53Z (sổ trien-khai-canh-bao-day d-20261205T105333Z-15); GS cắt hàng VH15 vào MSV1 và giao P4 mở S1 06/12"
decided_at: 2026-12-05T10:53:33Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH15
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH15 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/vh1b-ngoai-0512.md#45a5f9bb8148ed4c7ae1b58fdc23f3f4b4eb6818` — chưa có trang: mã VH15
Mốc: S03 đứt thì có người được báo trong 35 phút — 08/12/2026.

Job cảnh báo đẩy trên máy thu vẫn chạy theo nhịp 5′ sau khi nâng node rồi xoá bản cũ: plist trỏ đường node ổn định, không đường mang số phiên bản

Vì sao: Ngoài-1 của VH1b (soát vòng 3 xếp high): bộ cài lấy process.execPath nên plist ghi đường node có số phiên bản; nâng node là bộ báo động câm mà kiem vẫn báo đã nạp. Mạnh chọn «mở hợp đồng mới» ở Cổng Bằng chứng 05/12.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Plist do bộ cài sinh ra không chứa đường node có số phiên bản (khuôn __NODE__ như các plist khác của kho); trên bản cài thử, đổi symlink node sang bản khác rồi xoá bản cũ, lượt kế vẫn ghi log và lệnh kiem báo đúng trạng thái; cấy lại đường có số phiên bản → test đỏ gọi tên» chưa?
- Kết quả nào là SỐNG: [đề xuất] Plist do bộ cài sinh ra không chứa đường node có số phiên bản (khuôn __NODE__ như các plist khác của kho); trên bản cài thử, đổi symlink node sang bản khác rồi xoá bản cũ, lượt kế vẫn ghi log và lệnh kiem báo đúng trạng thái; cấy lại đường có số phiên bản → test đỏ gọi tên
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Plist do bộ cài sinh ra không chứa đường node có số phiên bản (khuôn __NODE__ như các plist khác của kho); trên bản cài thử, đổi symlink node sang bản khác rồi xoá bản cũ, lượt kế vẫn ghi log và lệnh kiem báo đúng trạng thái; cấy lại đường có số phiên bản → test đỏ gọi tên» khi hết timebox
- Timebox: [đề xuất] 2026-12-08 (mốc S03 đứt thì có người được báo trong 35 phút)
