---
schema_version: 1
slug: cloud-sync-tang-dan-va-tran
feature: Cloud nhận tin mới trong 1–2′ nhờ đẩy theo updated_at, mỗi lượt có trần thời gian
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # chưa ký — GS 01/12 (trả lời P2-197): không có lời riêng của Mạnh cho HT10; gom Cổng Đáng vào thẻ Cổng Phạm vi, khuyến nghị build (mục 69 câu 4 xếp HT10 vào MSV2, hạn 06/12)
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT10
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT10 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/tin-tuc-thoi-2411.md#3914441459c65e017c20bd1167635e62db3d2bb8` — chưa có trang: mã HT10
Mốc: Tin S03, S06 lên màn trong vài phút: S03 trung vị ≤ 15′, S06 ≤ 30′ — chưa có ngày.

Cloud nhận tin mới trong 1–2′ nhờ đẩy theo updated_at, mỗi lượt có trần thời gian

Vì sao: Audit 24/11 (A9, H4): chép lại toàn bộ 22 bảng mỗi lượt, 990–1.284 s, không trần.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên máy thu: lượt cloud-sync chỉ chép dòng đổi kể từ lần trước, nhịp thật ≤ 2′ cho tin mới (hôm nay 35–40′ vì chép lại ~1 triệu dòng); lượt quá trần thì dừng và báo; bộ soát đường cloud vẫn xanh» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên máy thu: lượt cloud-sync chỉ chép dòng đổi kể từ lần trước, nhịp thật ≤ 2′ cho tin mới (hôm nay 35–40′ vì chép lại ~1 triệu dòng); lượt quá trần thì dừng và báo; bộ soát đường cloud vẫn xanh
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên máy thu: lượt cloud-sync chỉ chép dòng đổi kể từ lần trước, nhịp thật ≤ 2′ cho tin mới (hôm nay 35–40′ vì chép lại ~1 triệu dòng); lượt quá trần thì dừng và báo; bộ soát đường cloud vẫn xanh» khi hết timebox
- Timebox: …
