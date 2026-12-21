---
schema_version: 1
slug: script-kiem-dung-tren-mac-mini
feature: Script kiểm khởi động DB và độ tươi cho kết quả đúng trên máy thu mới
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: HT7
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng HT7 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/sau-audit-2411.md#6e145d12c86ce47415c0c2b11b3d4cea0567d842` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng thu: mỗi nguồn có lịch và chuẩn đầu ra, lệch thì có người biết; khối thu đứng riêng trong bản chép chỉ có thư mục của nó — chưa có ngày.

Script kiểm khởi động DB và độ tươi cho kết quả đúng trên máy thu mới

Vì sao: Audit 24/11 §11: check-db-autostart tìm nhãn colima của máy cũ nên đỏ giả. PR #528.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên máy thu mới: check-db-autostart live xanh khi DB tự lên được, đỏ khi không; check-freshness không còn đỏ giả do đường dẫn máy cũ» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên máy thu mới: check-db-autostart live xanh khi DB tự lên được, đỏ khi không; check-freshness không còn đỏ giả do đường dẫn máy cũ
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên máy thu mới: check-db-autostart live xanh khi DB tự lên được, đỏ khi không; check-freshness không còn đỏ giả do đường dẫn máy cũ» khi hết timebox
- Timebox: …
