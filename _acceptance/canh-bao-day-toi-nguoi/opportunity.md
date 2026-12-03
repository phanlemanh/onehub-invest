---
schema_version: 1
slug: canh-bao-day-toi-nguoi
feature: Khi một điều kiện vận hành có tên đỏ (S03 DOWN quá 30′ ban ngày hay 60′ đêm, L6 a/b, L5b DB, Kev, job FAIL mới, dòng chuẩn AUTH FAIL [S0x], facts không đẩy quá 45′), một issue mở trong kho riêng tư trên GitHub, mỗi điều kiện đúng một issue, nhắc lại mỗi 6 giờ và tự đóng khi hồi; nội dung chỉ mã S0x, giờ và tên điều kiện, qua bộ soát tầng A
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build           # Mạnh 30/11 08:21:09Z ở phiên PT.LT: «Theo khuyến nghị» trả lời câu 6 của ban-giao/lap-lai-lo-trinh-theo-moc-20261130.md («Cổng Đáng gom: HT32, HT51, VH1, …») → build; GS ghi LUAT.md đợt dot0-cam-mau
decided_by: Mạnh
decided_at: 2026-11-30T08:21:09Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/van-hanh-on-dinh-1411.md#eb303dba3f2a1fe94c9b060c3c89011e9284103f` — chưa có trang: mã D1
Mốc: S03 đứt thì có người được báo trong 35 phút — chưa có ngày.

Khi một điều kiện vận hành có tên đỏ (S03 DOWN quá 30′ ban ngày hay 60′ đêm, L6 a/b, L5b DB, Kev, job FAIL mới, dòng chuẩn AUTH FAIL [S0x], facts không đẩy quá 45′), một issue mở trong kho riêng tư trên GitHub, mỗi điều kiện đúng một issue, nhắc lại mỗi 6 giờ và tự đóng khi hồi; nội dung chỉ mã S0x, giờ và tên điều kiện, qua bộ soát tầng A

Vì sao: Sự cố 13–14/11: máy phát hiện đúng lúc (heartbeat DOWN, L6 a/b) nhưng đầu ra chỉ là tệp log và một banner macOS — 34 giờ không ai được báo. Mạnh chọn kênh 14/11 (D1 «Theo khuyến nghị»): issue trong kho riêng tư, qua tier-a-guard.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Tái hiện sự cố 13/11 trên bản chép log (khuôn harness canh-bao-s03-ngung-thu): issue mở ≤ 35′ sau lúc rơi, đúng 1 issue, nhắc sau 6 giờ, tự đóng khi heartbeat up; cấy tên nguồn thật hay định danh tài khoản thu vào nội dung: lệnh dừng trước khi gửi (tier-a-guard), không issue nào mở; fixture một dòng AUTH FAIL [S02] → 1 issue; chạy lại cùng trạng thái không mở issue thứ hai; tuần khoẻ phát lại từ log: ≤ 5 cảnh báo» chưa?
- Kết quả nào là SỐNG: [đề xuất] Tái hiện sự cố 13/11 trên bản chép log (khuôn harness canh-bao-s03-ngung-thu): issue mở ≤ 35′ sau lúc rơi, đúng 1 issue, nhắc sau 6 giờ, tự đóng khi heartbeat up; cấy tên nguồn thật hay định danh tài khoản thu vào nội dung: lệnh dừng trước khi gửi (tier-a-guard), không issue nào mở; fixture một dòng AUTH FAIL [S02] → 1 issue; chạy lại cùng trạng thái không mở issue thứ hai; tuần khoẻ phát lại từ log: ≤ 5 cảnh báo
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Tái hiện sự cố 13/11 trên bản chép log (khuôn harness canh-bao-s03-ngung-thu): issue mở ≤ 35′ sau lúc rơi, đúng 1 issue, nhắc sau 6 giờ, tự đóng khi heartbeat up; cấy tên nguồn thật hay định danh tài khoản thu vào nội dung: lệnh dừng trước khi gửi (tier-a-guard), không issue nào mở; fixture một dòng AUTH FAIL [S02] → 1 issue; chạy lại cùng trạng thái không mở issue thứ hai; tuần khoẻ phát lại từ log: ≤ 5 cảnh báo» khi hết timebox
- Timebox: …
