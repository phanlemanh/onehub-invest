---
schema_version: 1
slug: job-step-gio-dong-ho
feature: Dòng JOB STEP của lượt nạp ghi thêm giờ đồng hồ (trường luc ISO cuối dòng) để đo được khúc «tệp snapshot → bảng nạp» của S03
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # Mạnh duyệt 17/12 làm MSD1 vòng thu và ZC29 ở làn thu (giám sát chuyển, ROADMAP §3 mục 79)
decided_by: giám sát đợt dot0-cam-mau theo lời Mạnh duyệt 17/12 «làm mốc MSD1 vòng thu + ZC29 ở làn thu»; LL ghi ô
decided_at: 2026-12-17T08:34:57Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: ZC29
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng ZC29 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/tin-tuc-thoi-2411.md#3914441459c65e017c20bd1167635e62db3d2bb8` — chưa có trang: mã ZC29
Mốc: chưa gắn trên lộ trình — ZC29 là gốc của chuỗi BT5 sổ lượt chạy S06 (MSD3), chặn cả MSD2 và MSD5 (docs/plan/ra-sau-moc-msd-1712.md §2); khoá hàng của MSD3 chưa liệt ZC29, giám sát sửa ở lượt lộ trình kế.

Dòng JOB STEP của lượt nạp ghi thêm giờ đồng hồ (trường luc ISO cuối dòng) để đo được khúc «tệp snapshot → bảng nạp» của S03

Vì sao: HỎI claudedp-0512-12 (ZV 05/12): log không có giờ đồng hồ nên khúc giữa không tách được; ZV ước rẻ — một dòng ở scripts/lib/job-step.sh + nới regex test; không plist, không restart. GS cắt 05/12.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Log lượt nạp nhanh S03 có giờ bắt đầu, kết thúc của từng bước; bộ đọc thời lượng cũ vẫn chạy» chưa?
- Kết quả nào là SỐNG: [đề xuất] Log lượt nạp nhanh S03 có giờ bắt đầu, kết thúc của từng bước; bộ đọc thời lượng cũ vẫn chạy
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Log lượt nạp nhanh S03 có giờ bắt đầu, kết thúc của từng bước; bộ đọc thời lượng cũ vẫn chạy» khi hết timebox
- Timebox: hai ngày máy kể từ Cổng Phạm vi (mã đã có trên nhánh ZV từ 05/12; vòng này chỉ còn hồ sơ và hai bộ đọc neo cuối dòng).
