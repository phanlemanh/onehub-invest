---
schema_version: 1
slug: cong-anh-khong-giu-du-lieu
feature: Cổng ảnh gửi ảnh tin rao qua Gateway kèm cờ không giữ dữ liệu, không huấn luyện, và khoá nhà cung cấp cho DeepSeek, như hai đường gửi ảnh tin rao khác
owner: phanlemanh@gmail.com
stage: decided                # discovery | decided | archived
decision: build   # build | iterate | park | kill — người ký Cổng 0 điền
decided_by: Mạnh
decided_at: 2026-12-15T06:50:39Z # ISO UTC
prototype:
  base_commit:     # điểm cắt nhánh proto khỏi nhánh chính — guard diffBase khi keep
  disposition:     # keep | archive
lo_trinh_ma: AC4
lo_trinh_tep: docs/plan/lo-trinh.json
---

## Vấn đề & ai gặp

Mở từ hàng AC4 của «Lộ trình onehub-invest» (`docs/plan/lo-trinh.json`).
Nguồn: `onehub-invest-tri-thuc:wiki/nen/nen-chung.md#a29a37b46e61d73aa661ebee868f6a753e1d8d52` · `onehub-invest-tri-thuc:wiki/nen/quyet-dinh.md#484c7d45fd05b60e832fdfec32e37e900c5a83b9` · `onehub-invest-tri-thuc:wiki/dot/ac1-ngoai-0812.md#b1bd275b03c71f523fd1603afcfaa68f35ebe95e` — chưa có trang: mã AC4
Mốc: Phần sau của MS5c — giá tốt theo vị trí và thông số: các hàng cắt khỏi mốc lõi ngày 02/12, chưa có hạn — chưa có ngày.

Cổng ảnh gửi ảnh tin rao qua Gateway kèm cờ không giữ dữ liệu, không huấn luyện, và khoá nhà cung cấp cho DeepSeek, như hai đường gửi ảnh tin rao khác

Vì sao: Ngoài-3 của AC1 (soát vòng 3, P2, agent/src/agents/cong-anh.ts:41-48): hoiCong không mang cờ nào, lệch điều kiện gửi đã chốt ở vlm-anh-s03.ts và doc-gop-s03/cau-hinh.ts, mà cổng lại là đường nhận lớp ảnh dễ là giấy tờ. Mạnh chọn «mở hợp đồng mới» ở Cổng Bằng chứng 08/12 (sổ d-20261208T031847Z-83).

## Ngưỡng chết / ngưỡng UAT

- Câu hỏi phép đo trả lời: [đề xuất] đã đạt «Mọi lời gọi của cổng ảnh mang providerOptions.gateway với zeroDataRetention và disallowPromptTraining; với DeepSeek có only baseten và reasoning none; test cổng assert providerOptions theo từng mã model, bỏ cờ → test đỏ gọi tên» chưa?
- Kết quả nào là SỐNG: [đề xuất] Mọi lời gọi của cổng ảnh mang providerOptions.gateway với zeroDataRetention và disallowPromptTraining; với DeepSeek có only baseten và reasoning none; test cổng assert providerOptions theo từng mã model, bỏ cờ → test đỏ gọi tên
- Kết quả nào là CHẾT: [đề xuất] chưa đạt «Mọi lời gọi của cổng ảnh mang providerOptions.gateway với zeroDataRetention và disallowPromptTraining; với DeepSeek có only baseten và reasoning none; test cổng assert providerOptions theo từng mã model, bỏ cờ → test đỏ gọi tên» khi hết timebox
- Timebox: trước lượt dựng ảnh thật đầu tiên của PB40 (ảnh tin chạy thật qua API); mốc MS5c theo PR #778

## Quyết định Cổng Đáng

Mạnh gõ «Duyệt cắt hai hàng» ngày 15/12 ở phiên giám sát: (1) kéo AC4 lên làm ngay ở dãy P2, (2) cắt hàng PB40 ảnh tin chạy thật qua API. Giờ ghi `decided_at` là giờ giám sát ghi lời ấy vào nhật ký đợt `dieu-phoi-dot0-cam-mau` (LUAT.md, dòng 2026-12-15T06:50:39Z); giờ Mạnh gõ không có trong tay phiên này. Ngưỡng trên là ngưỡng đề xuất từ `bat_khi` của hàng, chốt ở Cổng Phạm vi.
