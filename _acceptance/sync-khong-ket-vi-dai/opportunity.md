---
schema_version: 1
slug: sync-khong-ket-vi-dai
feature: Đồng bộ cloud không dừng cả lượt khi bảng dải diện tích offer_area_band co vì luật chặn của dải suy ra đã ghi sổ, luật chặn không lật qua lại quanh ngưỡng, và luật «dưới 80 % thì chặn cả loại» được xét lại với số tin rời danh sách của từng phương án
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-11T06:55:00Z    # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT64
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT64 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/sync-dai-1112.md#7c952cd4463a8db6dc6b4fcbb1f04e254259a2fe` — chưa có trang: mã HT64
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Đồng bộ cloud không dừng cả lượt khi bảng dải diện tích offer_area_band co vì luật chặn của dải suy ra đã ghi sổ, luật chặn không lật qua lại quanh ngưỡng, và luật «dưới 80 % thì chặn cả loại» được xét lại với số tin rời danh sách của từng phương án

Vì sao: Sự cố 11/12: lượt nạp S03 04:03Z chặn cả loại rent_lt (173/217 = 79,7 % < 80 %), offer_area_band 2.948 → 460, rào tụt shrinkVerdict dừng mọi lượt sync 04:33Z–07:04Z, 25 bảng cloud đứng ở 04:12Z; gỡ nhanh bằng xoá có lọc trên cloud. Lúc đo lại vẫn 174/218 = 79,8 %, một hai tin thử là lật.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Cấy một lượt co offer_area_band có dòng sổ của bước dải suy ra: sync qua rào tụt; cùng lượt co không sổ: vẫn dừng; một loại dao động một hai tin quanh ngưỡng qua nhiều lượt nạp: tập ô bị chặn không đổi; số tin thuê dài hạn S03 trong danh sách công khai đo trước, sau bằng lệnh khai ở hợp đồng» chưa?
- Kết quả nào là SỐNG: [đề xuất] Cấy một lượt co offer_area_band có dòng sổ của bước dải suy ra: sync qua rào tụt; cùng lượt co không sổ: vẫn dừng; một loại dao động một hai tin quanh ngưỡng qua nhiều lượt nạp: tập ô bị chặn không đổi; số tin thuê dài hạn S03 trong danh sách công khai đo trước, sau bằng lệnh khai ở hợp đồng
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Cấy một lượt co offer_area_band có dòng sổ của bước dải suy ra: sync qua rào tụt; cùng lượt co không sổ: vẫn dừng; một loại dao động một hai tin quanh ngưỡng qua nhiều lượt nạp: tập ô bị chặn không đổi; số tin thuê dài hạn S03 trong danh sách công khai đo trước, sau bằng lệnh khai ở hợp đồng» khi hết timebox
- Timebox: [đề xuất] chưa gắn mốc; thứ tự gộp sau HT50, trước PL35 (lời Mạnh 11/12)

## Cổng Đáng

Mạnh gõ ở phiên GS, nguyên văn «Sync cloud, mở hàng sửa bền: mở, xếp sau HT50, xét lại cả luật chặn cả loại ở Cổng Phạm vi». Giờ: GS ghi «khoảng 06:55Z» trong tin giao U1 (tin tới phiên U1 lúc 2026-12-11T07:00:54Z theo transcript phiên U1); decided_at lấy giờ GS ghi, là giờ gần đúng. Ngưỡng ở trên giữ bản đề xuất; xét lại luật chặn cả loại là câu hỏi Cổng Phạm vi.
