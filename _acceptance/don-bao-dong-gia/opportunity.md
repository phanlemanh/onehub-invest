---
schema_version: 1
slug: don-bao-dong-gia
feature: "Job launchd chỉ thoát khác 0 khi có lỗi thật: bước đo hay đọc model (mau-soat-cuon-chieu, doc-gop-hang-ngay) lỗi thành WARN có đếm, S10/S11 chưa có bộ nạp hiện «chưa thu» thay «quá hạn», S01 dừng có chủ ý hiện «tạm dừng»"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: VH5
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng VH5 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/van-hanh-on-dinh-1411.md#dc2bb68510586d8bebe7bd1e4f45ef2eb31139be` — chưa có trang: mã D6
Mốc: Vòng đêm: mỗi sáng kho đã gộp, nhóm, rút; lượt đêm tra được bước nào chạy, bao lâu, hỏng ở đâu — chưa có ngày.

Job launchd chỉ thoát khác 0 khi có lỗi thật: bước đo hay đọc model (mau-soat-cuon-chieu, doc-gop-hang-ngay) lỗi thành WARN có đếm, S10/S11 chưa có bộ nạp hiện «chưa thu» thay «quá hạn», S01 dừng có chủ ý hiện «tạm dừng»

Vì sao: Đo 14/11: cloud-sync đỏ 38 lượt liền vì bước đọc model, zalo-import đỏ cùng kiểu, S10/S11/S01 đỏ thường trực — đỏ thật không ai phân biệt, và một kênh đẩy gửi mọi thứ này sẽ bị tắt tiếng.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Cấy lỗi bước đọc model: cloud-sync và zalo-import thoát 0, dòng WARN có đếm; lặp ≥ N lượt → điều kiện của VH1 bật; cấy lỗi sync-cloud thật: vẫn thoát khác 0 (giữ AU3); check-freshness: S10/S11 «chưa thu», S01 «tạm dừng», không vào danh sách quá hạn; phát lại 7 ngày log: mọi job thoát 0 trừ lỗi thật» chưa?
- Kết quả nào là SỐNG: [đề xuất] Cấy lỗi bước đọc model: cloud-sync và zalo-import thoát 0, dòng WARN có đếm; lặp ≥ N lượt → điều kiện của VH1 bật; cấy lỗi sync-cloud thật: vẫn thoát khác 0 (giữ AU3); check-freshness: S10/S11 «chưa thu», S01 «tạm dừng», không vào danh sách quá hạn; phát lại 7 ngày log: mọi job thoát 0 trừ lỗi thật
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Cấy lỗi bước đọc model: cloud-sync và zalo-import thoát 0, dòng WARN có đếm; lặp ≥ N lượt → điều kiện của VH1 bật; cấy lỗi sync-cloud thật: vẫn thoát khác 0 (giữ AU3); check-freshness: S10/S11 «chưa thu», S01 «tạm dừng», không vào danh sách quá hạn; phát lại 7 ngày log: mọi job thoát 0 trừ lỗi thật» khi hết timebox
- Timebox: …
