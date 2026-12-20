---
schema_version: 1
slug: so-luot-chay-s06
feature: "Sổ lượt chạy cho S06: mỗi bước của mỗi lượt là một dòng trong DB máy thu (job, nguồn, bước, bắt đầu, kết thúc, mã thoát), nạp từ dòng JOB STEP sẵn có trong log, không thêm lệnh ghi vào job"
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build        # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: "Mạnh — nguyên văn 20/12 trong dòng duyệt thẻ khởi tạo đợt msd-nam-vong: «build: nhip-song-db-khong-ghi-cay-kho khoa-ghi-properties don-bao-dong-gia cloud-sync-hong-phai-bao so-luot-chay-s06 so-luot-chay-moi-job luot-chay-tren-ops do-s10-tren-stg thuoc-van-hanh-nguon-kho so-nguon-s11-s08-dung-trang-thai script-kiem-dung-tren-mac-mini ops-cloud-hien-s03»; giám sát đợt ghi ô"
decided_at: 2026-12-20T15:14:29Z    # ISO UTC — giờ giám sát ghi ô, ngay sau khi Mạnh gõ
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: BT5
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng BT5 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/nen-ba-tang-1512.md#a84d6d72612cc62d4fea891599331f2b79178ee7` · `onehub-invest-tri-thuc:wiki/dot/msd-nam-vong.md#3ab548d119488879ed5a6f80d9306218c8f84b3e`
Mốc: Vòng đêm: mỗi sáng kho đã gộp, nhóm, rút; lượt đêm tra được bước nào chạy, bao lâu, hỏng ở đâu — chưa có ngày.

Sổ lượt chạy cho S06: mỗi bước của mỗi lượt là một dòng trong DB máy thu (job, nguồn, bước, bắt đầu, kết thúc, mã thoát), nạp từ dòng JOB STEP sẵn có trong log, không thêm lệnh ghi vào job

Vì sao: Hôm nay 0% lượt chạy tra được bằng truy vấn: muốn biết đêm qua hỏng ở đâu phải đọc log. Job cố ý không ghi sổ riêng, nên sổ nạp từ dòng JOB STEP đã có.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Trên máy thu: 100% dòng JOB STEP của S06 trong 7 ngày có trong sổ; câu «lượt nào hỏng ở bước nào» trả lời bằng một truy vấn; job không đổi một dòng» chưa?
- Kết quả nào là SỐNG: [đề xuất] Trên máy thu: 100% dòng JOB STEP của S06 trong 7 ngày có trong sổ; câu «lượt nào hỏng ở bước nào» trả lời bằng một truy vấn; job không đổi một dòng
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Trên máy thu: 100% dòng JOB STEP của S06 trong 7 ngày có trong sổ; câu «lượt nào hỏng ở bước nào» trả lời bằng một truy vấn; job không đổi một dòng» khi hết timebox
- Timebox: …
