---
schema_version: 1
slug: anh-tin-cong-khai
feature: Nhà đầu tư thấy ảnh đầu của tin rao trên thẻ tin ở cổng Invest
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-02T03:40:00Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: AC1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng AC1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt tin-rao-0511
Mốc: Căn giá tốt theo vị trí và thông số trên Invest: tầng, diện tích suy ra, hướng, view, nội thất, ảnh — 10/12/2026.

Nhà đầu tư thấy ảnh đầu của tin rao trên thẻ tin ở cổng Invest

Vì sao: Đo 02/11: 39.920/39.965 tin có ảnh; ảnh đầu khoảng 0,7 GB theo mẫu 40 ảnh S03. Thẻ ListingCard đã có ô ảnh.

## Hiện trạng (bản chép máy thu M5, 02/12, chỉ đọc) và việc kéo theo

- Bảng `media`: S06 980.104 dòng ảnh của 155.731 tin, 311.212 dòng ảnh đầu, **0 tệp ở máy** (chỉ URL CDN nguồn); S03 31.068 dòng
  của 6.537 tin, 20.694 tệp ở máy; S05 95 dòng.
- PB4 (`anh-tin-qua-api-kho-rieng`, đã ký) dựng mặt API trên bảng giả lập và **chờ AC1** dựng phần thật: thùng ảnh công khai,
  ảnh thu nhỏ (đề xuất webp 480 px, tên tệp ngẫu nhiên), migration bảng ánh xạ `media_public` + sync, soi mẫu S06 xem dấu tên nguồn,
  lọc ảnh giấy tờ, sửa luật 6 / ADR-0007 cho mặt API.
- Việc cần lời riêng của Mạnh ngoài Cổng Đáng: tiền và nơi đặt thùng ảnh (cloud), DDL trên Supabase, việc tải ảnh S06 (làn ZCode,
  qua điều phối liên làn). Phần chạy trên DB máy thu và sync là việc Mac mini; M5 làm được phần cổng Invest và test.
- Hàng T3 (ra người dùng thật) và rộng: khuyến nghị cắt thành hai vòng — (1) nền: thùng, ảnh thu nhỏ, bảng ánh xạ, lọc giấy tờ,
  mẫu S06 (Mac mini + ZCode); (2) mặt Invest: ảnh đầu trên thẻ tin (M5), mở khi (1) có ảnh thật trên cloud.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: thẻ tin trên Invest có hiện ảnh đầu cho phần lớn tin, từ thùng của mình, không lộ nguồn và không lộ giấy tờ?
- Kết quả nào là SỐNG: ≥ 80% tin hiện công khai trên cloud có ảnh đầu trên thẻ; 0 URL tên miền nguồn trong HTML và cloud; mẫu ≥ 100
  ảnh S06 người xem không thấy dấu tên nguồn (hoặc dấu đã che); ảnh giấy tờ trong mẫu bị lọc hết.
- Kết quả nào là CHẾT: mẫu S06 mang dấu tên nguồn mà không che được, hoặc chi phí thùng vượt mức Mạnh chốt.
- Timebox: vòng nền (1) trong mốc MS5c 10/12; vòng mặt Invest (2) theo khi có ảnh thật trên cloud.

## Quyết định Cổng Đáng

Mạnh gõ ở phiên GS khoảng 03:40Z 02/12, GS chuyển nguyên văn: «Cổng Đáng: CG14 build · CG12 build · AC1 build vòng 1 · GC3 build · GT4 build».
Phạm vi: chỉ vòng 1 — phần nền (thùng ảnh, ảnh thu nhỏ, bảng ánh xạ, lọc giấy tờ, mẫu S06); vòng 2 mặt Invest mở khi có ảnh thật trên cloud.
