---
schema_version: 1
slug: dong-bo-cloud-day-canh-bao
feature: Thước «Đồng bộ cloud» của check-freshness (HT27) đỏ thì bộ đẩy cảnh báo VH1 mở đúng một issue trong kho riêng tư, nhắc lại theo nhịp VH1 và tự đóng khi thước xanh, nên chủ kho được báo mà không cần ai chạy check-freshness
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 «Đưa nó vào vòng», trả lời báo cáo của giám sát về việc phụ P1-1 (nối thước Đồng bộ cloud của HT27 vào bộ đẩy cảnh báo VH1 sau khi VH5 gộp); giám sát đợt msd-nam-vong ghi ô"
decided_at: 2026-12-20T15:30:02Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH18
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH18 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` — chưa có trang: mã VH18
Mốc: Vòng canh: hỏng thì có người biết, mọi lượt chạy nhìn thấy được trên Ops, máy đề xuất bước xử — chưa có ngày.

Thước «Đồng bộ cloud» của check-freshness (HT27) đỏ thì bộ đẩy cảnh báo VH1 mở đúng một issue trong kho riêng tư, nhắc lại theo nhịp VH1 và tự đóng khi thước xanh, nên chủ kho được báo mà không cần ai chạy check-freshness

Vì sao: P1 đề nghị 20/12 (việc phụ P1-1 khi làm HT27): HT27 làm check-freshness đỏ nhưng chỉ người chạy lệnh mới thấy. Mạnh gõ 20/12 «Đưa nó vào vòng».

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Cấy N lượt đồng bộ cloud hỏng liên tiếp trên bản chép log: check-freshness đỏ thước Đồng bộ cloud và một lượt canh-bao-day mở đúng 1 issue (chỉ mã, giờ, tên điều kiện, qua soát tầng A); chạy lại cùng trạng thái không mở issue thứ hai; thước xanh lại thì issue tự đóng; một lượt hỏng lẻ dưới ngưỡng N không mở issue» chưa?
- Kết quả nào là SỐNG: [đề xuất] Cấy N lượt đồng bộ cloud hỏng liên tiếp trên bản chép log: check-freshness đỏ thước Đồng bộ cloud và một lượt canh-bao-day mở đúng 1 issue (chỉ mã, giờ, tên điều kiện, qua soát tầng A); chạy lại cùng trạng thái không mở issue thứ hai; thước xanh lại thì issue tự đóng; một lượt hỏng lẻ dưới ngưỡng N không mở issue
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Cấy N lượt đồng bộ cloud hỏng liên tiếp trên bản chép log: check-freshness đỏ thước Đồng bộ cloud và một lượt canh-bao-day mở đúng 1 issue (chỉ mã, giờ, tên điều kiện, qua soát tầng A); chạy lại cùng trạng thái không mở issue thứ hai; thước xanh lại thì issue tự đóng; một lượt hỏng lẻ dưới ngưỡng N không mở issue» khi hết timebox
- Timebox: …
