---
schema_version: 1
slug: canh-bao-day-kho-rieng-nhan
feature: Token gửi cảnh báo trên máy thu chỉ có quyền trên một kho riêng chỉ để nhận cảnh báo; nó không còn ghi được mã vào kho điều phối
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build
decided_by: "Mạnh «mở hợp đồng mới» cho Ngoài-2 ở Cổng Bằng chứng VH1b 05/12 10:53Z (sổ trien-khai-canh-bao-day d-20261205T105333Z-16); GS cắt hàng VH17 vào MSV1 và giao P4 mở S1 06/12"
decided_at: 2026-12-05T10:53:33Z
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH17
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH17 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/vh1b-ngoai-0512.md#45a5f9bb8148ed4c7ae1b58fdc23f3f4b4eb6818` — chưa có trang: mã VH17
Mốc: S03 đứt thì có người được báo trong 35 phút — 08/12/2026.

Token gửi cảnh báo trên máy thu chỉ có quyền trên một kho riêng chỉ để nhận cảnh báo; nó không còn ghi được mã vào kho điều phối

Vì sao: Ngoài-2 của VH1b: repository_dispatch đòi quyền Contents ghi, và tệp xử lý của workflow nằm ngoài .github/workflows/ nên token lộ là đẩy được mã vào kho chứa lệnh các phiên chạy. Mạnh chọn «mở hợp đồng mới» ở Cổng Bằng chứng 05/12.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Sự cố thử có tên vẫn mở đúng 1 issue ≤ 35′ qua kho nhận mới và tự đóng khi hồi; thử đẩy một commit vào kho điều phối bằng token ấy bị từ chối; token cũ có quyền Contents trên kho điều phối đã thu hồi; runbook docs/ops/canh-bao-day.md ghi đúng kho và quyền» chưa?
- Kết quả nào là SỐNG: [đề xuất] Sự cố thử có tên vẫn mở đúng 1 issue ≤ 35′ qua kho nhận mới và tự đóng khi hồi; thử đẩy một commit vào kho điều phối bằng token ấy bị từ chối; token cũ có quyền Contents trên kho điều phối đã thu hồi; runbook docs/ops/canh-bao-day.md ghi đúng kho và quyền
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Sự cố thử có tên vẫn mở đúng 1 issue ≤ 35′ qua kho nhận mới và tự đóng khi hồi; thử đẩy một commit vào kho điều phối bằng token ấy bị từ chối; token cũ có quyền Contents trên kho điều phối đã thu hồi; runbook docs/ops/canh-bao-day.md ghi đúng kho và quyền» khi hết timebox
- Timebox: [đề xuất] 2026-12-08 (mốc S03 đứt thì có người được báo trong 35 phút)
