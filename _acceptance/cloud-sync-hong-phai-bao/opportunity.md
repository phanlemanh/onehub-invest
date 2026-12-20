---
schema_version: 1
slug: cloud-sync-hong-phai-bao
feature: Lượt đồng bộ cloud hỏng quá N lần mỗi giờ thì check-freshness đỏ và chủ kho được báo
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT27
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT27 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nap-bu-2911.md#345efb4ae09810268a2df633421d873fed2ea589` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng canh: hỏng thì có người biết, mọi lượt chạy nhìn thấy được trên Ops, máy đề xuất bước xử — chưa có ngày.

Lượt đồng bộ cloud hỏng quá N lần mỗi giờ thì check-freshness đỏ và chủ kho được báo

Vì sao: Nạp bù 29/11 — GS cắt 25/11 (U1, sau HT9).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Cấy N lượt hỏng liên tiếp thì check-freshness thoát 1» chưa?
- Kết quả nào là SỐNG: [đề xuất] Cấy N lượt hỏng liên tiếp thì check-freshness thoát 1
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Cấy N lượt hỏng liên tiếp thì check-freshness thoát 1» khi hết timebox
- Timebox: …
