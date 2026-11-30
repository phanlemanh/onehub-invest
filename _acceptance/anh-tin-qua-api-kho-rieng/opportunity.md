---
schema_version: 1
slug: anh-tin-qua-api-kho-rieng
feature: Ảnh tin đi qua API từ kho riêng, không trỏ thẳng đường CDN của nguồn
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-11-29T22:21:25Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB4
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB4 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt nap-bu-2911, mã PB4
Mốc: chưa gắn — việc này chưa thuộc mốc nào của kế hoạch; gắn nó vào một mốc, hoặc ghi vì sao chưa.

Ảnh tin đi qua API từ kho riêng, không trỏ thẳng đường CDN của nguồn

Vì sao: Nạp bù 29/11 — GS 25/11: «ảnh qua API để hàng PB4 (sau HT20)».

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Không URL ảnh nào trong trả về của API trỏ tên miền nguồn» chưa?
- Kết quả nào là SỐNG: [đề xuất] Không URL ảnh nào trong trả về của API trỏ tên miền nguồn
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Không URL ảnh nào trong trả về của API trỏ tên miền nguồn» khi hết timebox
- Timebox: …

## Đối chiếu S0 (chỉ đọc, main 71ba3d83b, bản chép M5 dữ liệu tới 28/11)

Chi tiết: `docs/research/pb4-anh-tin-qua-api-doi-chieu-3011.md`. Không ghi tên miền nguồn.

- **API hôm nay:**
  - `/v1/listings` trả `media: null` cho mọi tin (`data-api/src/routes/listings.ts:100`);
  - không đường nào khác của data-api trả URL ảnh;
  - 0 URL ảnh đi qua API, nên ngưỡng sống đúng hiển nhiên hôm nay.
- **URL còn trỏ CDN nguồn** (đếm trên máy thu; chưa đi ra API):
  - bảng `media`: 971.387/971.387 dòng (100%):
    - S06: 941.792 dòng, 149.383 tin, 1 host;
    - S03: 29.500 dòng, 6.044 tin, 50 host;
    - S05: 95 dòng, 21 tin, 22 host;
  - S01 `listings.photo_urls`: 971/989 tin.
- **Kho riêng đã có:**
  - 19.306 tệp ảnh S03 đã lưu trên máy thu (`media.local_file`);
  - không có ảnh thu nhỏ, thùng Supabase Storage hay bảng ánh xạ ảnh → khoá kho riêng;
  - bảng `media` không lên cloud (`pipeline/sync-cloud.mjs:743`).
- **Buộc làm ở Mac mini hoặc cần lời Mạnh:**
  1. sinh ảnh thu nhỏ, tên ngẫu nhiên, đẩy lên thùng công khai (pipeline; S06, S05, S01 phải tải về trước — làn thu);
  2. tạo thùng và chính sách truy cập trên Supabase (cloud, lời Mạnh — ROADMAP §3 mục 46 QĐ4);
  3. migration bảng ánh xạ, và đẩy bảng lên cloud qua `sync-cloud`;
  4. xem mẫu S06 có dấu tên nguồn, lọc ảnh giấy tờ (cùng điều kiện hàng AC1);
  5. sửa AGENTS luật 6 và ADR-0007 cho mặt API (hôm nay ảnh thu nhỏ chỉ ở `/ops`; lời 02/11 chỉ mở cho Invest).
- **Phần của M5 sau nền:**
  - data-api đọc bảng ánh xạ, dựng `media` RESO với URL kho riêng;
  - lưới chặn host ngoài kho riêng;
  - test 0 URL host nguồn trên mọi đường.

## Cổng Đáng

- Mạnh gõ ở phiên GS lúc 2026-11-29T22:21:25Z, nguyên văn «Làm cả bốn», trả lời câu «Cổng Đáng gom bốn hàng TT1, PB4,
  ON20, CG11: cho làm cả bốn không?».
- Phạm vi do GS phán (30/11):
  - PB4 CHỈ là mặt API: trường ảnh của `/v1/listings` đọc từ bảng ánh xạ ảnh kho riêng, không bao giờ trả URL trỏ tên
    miền nguồn; tin chưa có ảnh kho riêng thì `media: null`; có ca chiều đỏ khi cấy một URL nguồn.
  - Năm việc nền (ảnh thu nhỏ, thùng cloud, migration bảng ánh xạ + sync, soi mẫu S06 và lọc ảnh giấy tờ, sửa luật 6 và
    ADR-0007 cho mặt API) thuộc hàng AC1 `anh-tin-cong-khai` ở Mac mini; PB4 dựng trên AC1.
