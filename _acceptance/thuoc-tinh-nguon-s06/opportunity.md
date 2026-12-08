---
schema_version: 1
slug: thuoc-tinh-nguon-s06
feature: Nhà đầu tư mở Trang tin S06 trên Invest và thấy nội thất, pháp lý, hướng, tầng lấy từ trường nguồn, kèm nhãn nguồn
owner: phanlemanh@gmail.com
stage: decided              # discovery | decided | archived
decision: build         # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-05T10:57:46Z     # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: TS1
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng TS1 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/audit-truong-tin-3011.md#482ecb06f1ee3f22e0020f7ffe09b7db86226e1c` — chưa có trang: mã TS1
Mốc: Căn giá tốt theo vị trí và thông số trên Invest: tầng, diện tích suy ra, hướng, view, nội thất, ảnh — 13/12/2026.

Nhà đầu tư mở Trang tin S06 trên Invest và thấy nội thất, pháp lý, hướng, tầng lấy từ trường nguồn, kèm nhãn nguồn

Vì sao: Audit 30/11 (L5, L6, L7): bốn trường có trong bản thô S06 nhưng dừng ở stg, canonical floor_raw S06 = 0; CG12 lọc trên Ops cũng cần chúng.

## Lời đã có và lời còn thiếu

- Đã có: Mạnh 30/11 «Đồng ý» xếp tám hàng vào lộ trình (ROADMAP §3 mục 70, PR #622).
- Còn thiếu: mục 70 ghi rõ lời ấy KHÔNG phủ chữ ký Cổng Đáng từng hàng, và không phủ DDL, ghi dữ liệu trên cloud của TS1.
- Vì vậy chưa thiết kế, chưa viết mã.

## Số đã có (audit 30/11, phụ lục P3; P2 chưa đo lại)

Trên 95.616 tin S06 hiện được: nội thất 44.586 · pháp lý 39.066 · hướng 12.616 · tầng 3.757. Đây là số tin CÓ khoá, chưa lọc giá trị rỗng
hay rác, nên là trần. Số dùng được: chưa đo, đếm ở S1.

## Phạm vi đề nghị

1. Máy thu: đọc bốn trường từ tin thô thành cột chuẩn, kèm xuất xứ. `floor_raw` và `direction_faces` đã khai trong `pipeline/mappings.yaml`;
   nội thất mới là trường nhãn (`furnished`, DD `Furnished`); pháp lý chưa thấy khai, tra DD 2.1 ở S1.
2. Cloud: thêm cột, nới `CLOUD_ALLOW`. DDL và lượt ghi cloud cần lời riêng của Mạnh.
3. Trang tin S06: hiện bốn trường kèm nhãn nguồn.

Ngoài phạm vi: S03 (SV2); bộ lọc Ops (CG12, dựng trên TS1); data-api; kiểu căn, tình trạng bàn giao.

## Trùng với hàng khác

- HT10 cùng sửa `pipeline/sync-cloud.mjs`: HT10 gộp trước, TS1 lấy main rồi thêm cột; TS1 chỉ thêm tên cột vào danh sách cho phép.
- GC3 cùng sửa `sync-cloud.mjs` và Trang tin: gộp sau thì giải xung đột, chạy lại phần ấy.
- PL38 cùng chạm `pipeline/transform-chotot.mjs`, chỉ là dự đoán trước thiết kế: TS1 làm sau PL38.

## Hỏi ở Cổng Đáng

- Hỏi-1: làm TS1 bây giờ, hay tách riêng tầng (3.757 tin, trường đã khai) sang MS3 làm trước? Khuyến nghị làm cả TS1.
- Hỏi-2: nếu chưa cho DDL cloud, TS1 vẫn làm phần máy thu rồi dừng? Khuyến nghị có; màn Invest chỉ đổi sau lời cloud.

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Số tin hiện được có từng trường trên màn từ 0 lên, khớp đếm cột chuẩn ở máy thu sau khi lọc giá trị rỗng (trần 30/11 theo khoá thô: nội thất 44.586 · pháp lý 39.066 · hướng 12.616 · tầng 3.757); floor_raw S06 không còn 0. Lệnh đo: phụ lục P3 của docs/research/audit-truong-tin-invest-3011.md» chưa?
- Kết quả nào là SỐNG: [đề xuất] Số tin hiện được có từng trường trên màn từ 0 lên, khớp đếm cột chuẩn ở máy thu sau khi lọc giá trị rỗng (trần 30/11 theo khoá thô: nội thất 44.586 · pháp lý 39.066 · hướng 12.616 · tầng 3.757); floor_raw S06 không còn 0. Lệnh đo: phụ lục P3 của docs/research/audit-truong-tin-invest-3011.md
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Số tin hiện được có từng trường trên màn từ 0 lên, khớp đếm cột chuẩn ở máy thu sau khi lọc giá trị rỗng (trần 30/11 theo khoá thô: nội thất 44.586 · pháp lý 39.066 · hướng 12.616 · tầng 3.757); floor_raw S06 không còn 0. Lệnh đo: phụ lục P3 của docs/research/audit-truong-tin-invest-3011.md» khi hết timebox
- Timebox: [đề xuất] 2026-12-13 (mốc Căn giá tốt theo vị trí và thông số trên Invest: tầng, diện tích suy ra, hướng, view, nội thất, ảnh)

## Quyết định Cổng Đáng

- 2026-12-05: Mạnh gõ ở phiên P2 nguyên văn «Làm TS1» (date -u ngay sau khi nhận: 10:57:46Z). P2 đọc là trả lời Hỏi-1 theo khuyến
  nghị: làm cả TS1, không tách riêng tầng sang MS3.
- Hỏi-2 (DDL và ghi trên cloud) CHƯA có lời: TS1 làm phần máy thu trước; phần cloud hỏi riêng ở Cổng Phạm vi.
