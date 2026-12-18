---
schema_version: 1
slug: data-api-doi-khong-gian-ma-nha
feature: Lập trình viên của khách API nhận mã nhà (universalPropertyId) trong không gian tên của VNRE thay cho urn:onehub:upi:, và việc đổi xong TRƯỚC khi cấp khoá thật đầu tiên cho đối tác, để không đối tác nào lưu mã cũ
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB37
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB37 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/cong-nha-phat-trien-1212.md#38c3958ffeb40cf1f092ddae506b99e5502147d2` — chưa có trang: mã PB37
Mốc: Phần sau của MSA — khách API thật: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Lập trình viên của khách API nhận mã nhà (universalPropertyId) trong không gian tên của VNRE thay cho urn:onehub:upi:, và việc đổi xong TRƯỚC khi cấp khoá thật đầu tiên cho đối tác, để không đối tác nào lưu mã cũ

Vì sao: Hỏi-1 của PB36, Mạnh duyệt 13/12 08:40Z: PB36 giữ urn:onehub:upi: và mở hàng riêng đổi trước khi cấp khoá thật đầu tiên. Đổi mã nhà là đổi định danh đã phát cho mọi toà; đối tác lưu mã ấy nên đổi sau khi cấp khoá thật là phá khách. Lời Mạnh 13/12: «không còn danh tính onehub».

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Mọi kết quả /v1/properties và README trả mã nhà trong không gian tên mới của VNRE; không còn dòng toà nào mang urn:onehub:upi: trên DB máy thu và cloud; ràng buộc khuôn UPI của DB, bộ đúc mã của pipeline, app và test theo khuôn mới; danh sách miễn urn:onehub:upi: trong test của PB36 được gỡ và test vẫn xanh; có cách lùi và sao lưu trước khi ghi lại dữ liệu» chưa?
- Kết quả nào là SỐNG: [đề xuất] Mọi kết quả /v1/properties và README trả mã nhà trong không gian tên mới của VNRE; không còn dòng toà nào mang urn:onehub:upi: trên DB máy thu và cloud; ràng buộc khuôn UPI của DB, bộ đúc mã của pipeline, app và test theo khuôn mới; danh sách miễn urn:onehub:upi: trong test của PB36 được gỡ và test vẫn xanh; có cách lùi và sao lưu trước khi ghi lại dữ liệu
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Mọi kết quả /v1/properties và README trả mã nhà trong không gian tên mới của VNRE; không còn dòng toà nào mang urn:onehub:upi: trên DB máy thu và cloud; ràng buộc khuôn UPI của DB, bộ đúc mã của pipeline, app và test theo khuôn mới; danh sách miễn urn:onehub:upi: trong test của PB36 được gỡ và test vẫn xanh; có cách lùi và sao lưu trước khi ghi lại dữ liệu» khi hết timebox
- Timebox: …
