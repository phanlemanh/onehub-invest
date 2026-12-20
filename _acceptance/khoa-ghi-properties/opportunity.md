---
schema_version: 1
slug: khoa-ghi-properties
feature: "Các bước ghi properties (lượt đêm S06, lượt nạp nhanh S03, lượt chấm song song) giữ chung một khoá tư vấn: đụng khoá thì chờ có hạn hoặc bỏ lượt có ghi, không còn deadlock trong resolve-properties"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH7
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH7 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/van-hanh-on-dinh-1411.md#dc2bb68510586d8bebe7bd1e4f45ef2eb31139be` — chưa có trang: mã D8
Mốc: Vòng đêm: mỗi sáng kho đã gộp, nhóm, rút; lượt đêm tra được bước nào chạy, bao lâu, hỏng ở đâu — chưa có ngày.

Các bước ghi properties (lượt đêm S06, lượt nạp nhanh S03, lượt chấm song song) giữ chung một khoá tư vấn: đụng khoá thì chờ có hạn hoặc bỏ lượt có ghi, không còn deadlock trong resolve-properties

Vì sao: Lượt đêm S06 trước 14/11 hỏng bước resolve-properties do khoá chéo với job khác, không ai được báo.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Itest trên DB của lượt: hai tiến trình resolve-properties chạy cùng lúc → một chờ hay bỏ lượt có dòng log, 0 lỗi deadlock; quá hạn chờ → thoát có mã và dòng «bỏ lượt»; chạy đơn → kết quả như trước; đo thật 14 đêm: 0 deadlock trong log job đêm S06» chưa?
- Kết quả nào là SỐNG: [đề xuất] Itest trên DB của lượt: hai tiến trình resolve-properties chạy cùng lúc → một chờ hay bỏ lượt có dòng log, 0 lỗi deadlock; quá hạn chờ → thoát có mã và dòng «bỏ lượt»; chạy đơn → kết quả như trước; đo thật 14 đêm: 0 deadlock trong log job đêm S06
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Itest trên DB của lượt: hai tiến trình resolve-properties chạy cùng lúc → một chờ hay bỏ lượt có dòng log, 0 lỗi deadlock; quá hạn chờ → thoát có mã và dòng «bỏ lượt»; chạy đơn → kết quả như trước; đo thật 14 đêm: 0 deadlock trong log job đêm S06» khi hết timebox
- Timebox: …
