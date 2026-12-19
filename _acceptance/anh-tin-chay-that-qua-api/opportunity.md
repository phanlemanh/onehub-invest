---
schema_version: 1
slug: anh-tin-chay-that-qua-api
feature: /v1/listings trên vnre.io trả ảnh thu nhỏ từ kho riêng cho tin S03 có ảnh đã qua cổng ảnh; tỉ lệ tin có ảnh đổi từ 0% lên con số đo thật
owner: phanlemanh@gmail.com
stage: discovery              # discovery | decided | archived
decision:         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: 
decided_at:     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: PB40
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng PB40 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` — chưa có trang: trang đợt cat-luot-anh-api-1512, mã PB40
Mốc: Phần sau của MSA — khách API thật: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

/v1/listings trên vnre.io trả ảnh thu nhỏ từ kho riêng cho tin S03 có ảnh đã qua cổng ảnh; tỉ lệ tin có ảnh đổi từ 0% lên con số đo thật

Vì sao: Đo 15/12: media_public ở máy thu 0 dòng trên 214.443 sale_offers, và vnre.io thiếu MEDIA_PUBLIC_BASE_URL, nên API trả media: null cho mọi tin. Mã PB4 và AC1 đã gộp, đã ký, nhưng lượt dựng thật chưa từng chạy. Mạnh gõ «Duyệt cắt hai hàng» 15/12 ở phiên giám sát.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Sáu bước xong, mỗi bước cloud có lời riêng của Mạnh và đủ năm thứ (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau): (1) DDL media_public trên cloud theo docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql; (2) tạo thùng ảnh công khai trên Supabase; (3) lượt dựng pipeline/anh-cong-khai.mjs --nguon S03 --dich supabase --model haiku, có lô thử nhỏ đo giá trước khi đặt trần chi phí; (4) sync-cloud đưa media_public lên cloud; (5) đặt MEDIA_PUBLIC_BASE_URL cho project vnre-data-api; (6) đo tỉ lệ tin có ảnh qua /v1/listings trên vnre.io, khác 0% và ghi số thật cạnh số máy thu» chưa?
- Kết quả nào là SỐNG: [đề xuất] Sáu bước xong, mỗi bước cloud có lời riêng của Mạnh và đủ năm thứ (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau): (1) DDL media_public trên cloud theo docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql; (2) tạo thùng ảnh công khai trên Supabase; (3) lượt dựng pipeline/anh-cong-khai.mjs --nguon S03 --dich supabase --model haiku, có lô thử nhỏ đo giá trước khi đặt trần chi phí; (4) sync-cloud đưa media_public lên cloud; (5) đặt MEDIA_PUBLIC_BASE_URL cho project vnre-data-api; (6) đo tỉ lệ tin có ảnh qua /v1/listings trên vnre.io, khác 0% và ghi số thật cạnh số máy thu
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Sáu bước xong, mỗi bước cloud có lời riêng của Mạnh và đủ năm thứ (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau): (1) DDL media_public trên cloud theo docs/ops/cloud-schema-catchup-2026-12-02-media-public.sql; (2) tạo thùng ảnh công khai trên Supabase; (3) lượt dựng pipeline/anh-cong-khai.mjs --nguon S03 --dich supabase --model haiku, có lô thử nhỏ đo giá trước khi đặt trần chi phí; (4) sync-cloud đưa media_public lên cloud; (5) đặt MEDIA_PUBLIC_BASE_URL cho project vnre-data-api; (6) đo tỉ lệ tin có ảnh qua /v1/listings trên vnre.io, khác 0% và ghi số thật cạnh số máy thu» khi hết timebox
- Timebox: …
