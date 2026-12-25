---
schema_version: 1
slug: test-hop-dong-hai-phia
feature: "Test hợp đồng thu chạy ở hai phía và giữ luật chỉ thêm: khối thu chỉ ghi thứ hợp lệ, bước nạp đọc được mọi phiên bản hợp lệ, thay đổi sửa nghĩa trường cũ làm đỏ"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-25T10:27:01Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT4
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT4 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` · `onehub-invest-tri-thuc:wiki/chu-de/tach-khoi-thu.md#b39c8d51f0cb46e15c77e87bd84f57fff4bb4c63` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết; khối thu đứng riêng trong bản chép chỉ có thư mục của nó — chưa có ngày.

Test hợp đồng thu chạy ở hai phía và giữ luật chỉ thêm: khối thu chỉ ghi thứ hợp lệ, bước nạp đọc được mọi phiên bản hợp lệ, thay đổi sửa nghĩa trường cũ làm đỏ

Vì sao: Trong 30 ngày tới 15/12, 19 trên 33 lượt thu vào main kéo theo đường ống; chỗ dính nằm ở khâu tích hợp. Test hai phía cho làn thu tự biết mình còn hợp lệ mà không cần đường ống soát.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Hai bộ test xanh trên CI trên snapshot mẫu của từng phiên bản còn hợp lệ; ca sửa nghĩa trường cũ và ca bỏ trường bắt buộc đều đỏ» chưa?
- Kết quả nào là SỐNG: [đề xuất] Hai bộ test xanh trên CI trên snapshot mẫu của từng phiên bản còn hợp lệ; ca sửa nghĩa trường cũ và ca bỏ trường bắt buộc đều đỏ
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Hai bộ test xanh trên CI trên snapshot mẫu của từng phiên bản còn hợp lệ; ca sửa nghĩa trường cũ và ca bỏ trường bắt buộc đều đỏ» khi hết timebox
- Timebox: …
