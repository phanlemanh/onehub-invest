---
schema_version: 1
slug: mot-cua-goi-model
feature: "Bốn tệp chạy thật trong đường ống gọi model qua bộ chạy chung của agent: model theo cấu hình, trần tiền, ghi sổ lời gọi"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12, gõ tại phiên giám sát đợt msd-nam-vong: «build DO2 BT9»; giám sát đợt ghi ô"
decided_at: 2026-12-20T16:20:17Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT9
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT9 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng học: nhãn tự sinh, máy phân xử, người soát mẫu, từng ô lên nấc tự áp bằng chữ ký riêng — chưa có ngày.

Bốn tệp chạy thật trong đường ống gọi model qua bộ chạy chung của agent: model theo cấu hình, trần tiền, ghi sổ lời gọi

Vì sao: ADR-0020 điều 1: agent gọi model qua một cửa. Còn tệp gọi ngoài cửa thì không có một chỗ để đặt trần tiền, đổi model hay ghi xuất xứ.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Rào đếm 0 tệp chạy thật gọi model ngoài cửa (hôm nay 4); mỗi tệp chuyển có so kết quả trước và sau trên cùng mẫu; mỗi lời gọi có một dòng trong ai_calls» chưa?
- Kết quả nào là SỐNG: [đề xuất] Rào đếm 0 tệp chạy thật gọi model ngoài cửa (hôm nay 4); mỗi tệp chuyển có so kết quả trước và sau trên cùng mẫu; mỗi lời gọi có một dòng trong ai_calls
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Rào đếm 0 tệp chạy thật gọi model ngoài cửa (hôm nay 4); mỗi tệp chuyển có so kết quả trước và sau trên cùng mẫu; mỗi lời gọi có một dòng trong ai_calls» khi hết timebox
- Timebox: …
