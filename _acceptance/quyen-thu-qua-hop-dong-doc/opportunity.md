---
schema_version: 1
slug: quyen-thu-qua-hop-dong-doc
feature: Khối thu hỏi «nguồn này có được thu không» qua một hợp đồng đọc thay vì đọc thẳng bảng của đường ống
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT12
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT12 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` · `onehub-invest-tri-thuc:wiki/chu-de/tach-khoi-thu.md#b39c8d51f0cb46e15c77e87bd84f57fff4bb4c63` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết; khối thu đứng riêng trong bản chép chỉ có thư mục của nó — chưa có ngày.

Khối thu hỏi «nguồn này có được thu không» qua một hợp đồng đọc thay vì đọc thẳng bảng của đường ống

Vì sao: Đây là điểm hợp đồng thứ hai giữa khối thu và đường ống; còn đọc thẳng bảng thì khối thu không đứng riêng được.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Khối thu chạy đúng khi DB đường ống vắng, dùng bản quyền thu gần nhất có ghi tuổi; nguồn bị tạm dừng trong sổ nguồn ngừng thu trong không quá một nhịp» chưa?
- Kết quả nào là SỐNG: [đề xuất] Khối thu chạy đúng khi DB đường ống vắng, dùng bản quyền thu gần nhất có ghi tuổi; nguồn bị tạm dừng trong sổ nguồn ngừng thu trong không quá một nhịp
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Khối thu chạy đúng khi DB đường ống vắng, dùng bản quyền thu gần nhất có ghi tuổi; nguồn bị tạm dừng trong sổ nguồn ngừng thu trong không quá một nhịp» khi hết timebox
- Timebox: …
