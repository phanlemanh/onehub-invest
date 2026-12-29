---
schema_version: 1
slug: luot-chay-tren-ops
feature: "Người vận hành mở trang Thu thập trên Ops và thấy lượt chạy 7 ngày của từng nguồn S0x: giờ, thời lượng, kết quả; lượt hỏng chỉ ra bước hỏng"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit: 93fd5193bb612c34b0cc9c307893b97e782aa148     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition: keep     # keep | archive
lo_trinh_ma: BT6b
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT6b của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng canh: hỏng thì có người biết, mọi lượt chạy nhìn thấy được trên Ops, máy đề xuất bước xử — chưa có ngày.

Người vận hành mở trang Thu thập trên Ops và thấy lượt chạy 7 ngày của từng nguồn S0x: giờ, thời lượng, kết quả; lượt hỏng chỉ ra bước hỏng

Vì sao: Sổ lượt chạy dừng ở DB thì người vận hành không có gì để nhìn. Vòng canh cần mọi lượt chạy nhìn thấy được.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên Ops máy thu: số lượt trên màn khớp sổ lượt chạy; cấy một lượt hỏng ở bước nạp thì màn hiện đúng bước đó; có trạng thái trống, đang tải và lỗi; số nguồn có lượt chạy 7 ngày trên màn từ 0 lên mọi nguồn đang thu» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên Ops máy thu: số lượt trên màn khớp sổ lượt chạy; cấy một lượt hỏng ở bước nạp thì màn hiện đúng bước đó; có trạng thái trống, đang tải và lỗi; số nguồn có lượt chạy 7 ngày trên màn từ 0 lên mọi nguồn đang thu
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên Ops máy thu: số lượt trên màn khớp sổ lượt chạy; cấy một lượt hỏng ở bước nạp thì màn hiện đúng bước đó; có trạng thái trống, đang tải và lỗi; số nguồn có lượt chạy 7 ngày trên màn từ 0 lên mọi nguồn đang thu» khi hết timebox
- Timebox: …
